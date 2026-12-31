/* ---- the Orca assistant ------------------------------------------------
   Workers AI only. Prompts live in src/content/assistant/*.txt and are inlined
   here at bundle time. The budget lives in KV so it survives isolates. */
const CAP_USER = 20, CAP_SITE = 250, WINDOW_MS = 3 * 3600 * 1000;
/* The site-wide budget is counted in tokens, not questions: the free Workers AI
   allowance is a neuron budget and a token count is the number we can actually
   read back from the binding. 300k tokens a day at ~1.4k a question is about
   300 questions on the 70b model (measured ~800 tokens a question), inside the
   free tier with room for the retry path. */
const CAP_TOKENS = 240000;
const SYS = { ar: __SYS_AR__, en: __SYS_EN__ };
const BAD = /(\bprint\s*\(|console\.log\s*\(|\bdef\s+[A-Za-z_]|\bfunction\s+[A-Za-z_]|اطبع\s*\()/;
/* Quality first: the 70b answers far better; the small model is the fallback
   for when it errors or the output filter rejects its answer twice. */
const MODELS = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fast",
  "@cf/meta/llama-4-scout-17b-16e-instruct"];

function jn(status, obj, cors) { return new Response(JSON.stringify(obj), { status, headers: cors }); }

/* The site-wide day counter is a soft cap: reading it on every message is what
   burned the free KV budget. It is read at most once a minute per isolate and
   written behind the same window. The per-visitor counter stays live, because
   that one has to be exact. */
const DAY = { day: "", used: 0, tokens: 0, readAt: 0, dirty: 0, tokDirty: 0 };

async function dayCounters(env, day) {
  const now = Date.now();
  if (DAY.day !== day) { DAY.day = day; DAY.used = 0; DAY.tokens = 0; DAY.readAt = 0; DAY.dirty = 0; DAY.tokDirty = 0; }
  if (now - DAY.readAt < 60000) return;
  DAY.readAt = now;
  try {
    const [d, t] = await Promise.all([env.BUDGET.get("d:" + day), env.BUDGET.get("tok:" + day)]);
    DAY.used = (parseInt(d || "0", 10) || 0) + DAY.dirty;
    DAY.tokens = (parseInt(t || "0", 10) || 0) + DAY.tokDirty;
  } catch (e) {}
}

async function flushDay(env, day, force) {
  const now = Date.now();
  try {
    if (force || DAY.dirty >= 5 || now - DAY.readAt > 55000) {
      if (DAY.dirty) { await env.BUDGET.put("d:" + day, String(DAY.used), { expirationTtl: 172800 }); DAY.dirty = 0; }
      if (DAY.tokDirty) { await env.BUDGET.put("tok:" + day, String(DAY.tokens), { expirationTtl: 172800 }); DAY.tokDirty = 0; }
    }
  } catch (e) {}
}

async function budget(env, ip) {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  if (!env || !env.BUDGET) return { left: CAP_USER, reset: now + WINDOW_MS };
  const pKey = "u:" + ip;
  let p = { n: 0, reset: now + WINDOW_MS };
  try {
    const raw = await env.BUDGET.get(pKey);
    if (raw) p = JSON.parse(raw);
  } catch (e) {}
  if (now >= p.reset) p = { n: 0, reset: now + WINDOW_MS };
  await dayCounters(env, day);
  const used = DAY.used;
  if (used >= CAP_SITE) return { stop: "site", reset: p.reset };
  if (p.n >= CAP_USER) return { stop: "user", left: 0, reset: p.reset };
  p.n += 1;
  DAY.used += 1;
  DAY.dirty += 1;
  try {
    await env.BUDGET.put(pKey, JSON.stringify(p), { expirationTtl: 4 * 3600 });
    await flushDay(env, day, false);
  } catch (e) {}
  return { left: CAP_USER - p.n, reset: p.reset };
}

async function askModel(env, messages) {
  let last = "";
  for (const model of MODELS) {
    /* the primary gets a second chance: a burst of calls sometimes trips a
       transient error, and dropping to the small model costs answer quality */
    for (let attempt = 0; attempt < (model === MODELS[0] ? 2 : 1); attempt++) {
    try {
      const out = await env.AI.run(model, { messages: messages, max_tokens: 420 });
      const reply = (out && (out.response || out.result || "")) || "";
      const u = (out && out.usage) || {};
      const tin = Number(u.prompt_tokens || 0), tout = Number(u.completion_tokens || 0);
      if (reply) {
        console.log(JSON.stringify({ ev: "assistant", model: model, in: tin, out: tout, total: tin + tout }));
        return { reply: reply, model: model, tokens: tin + tout };
      }
    } catch (e) {
      last = String((e && e.message) || e).slice(0, 160);
      console.log(JSON.stringify({ ev: "assistant_error", model: model, error: last }));
    }
    }
  }
  throw new Error(last || "no model");
}

async function assistant(req, env) {
  try { return await assistantInner(req, env); }
  catch (e) { return new Response(JSON.stringify({ error: "crash", detail: String((e && e.stack) || e).slice(0, 400) }), { status: 500, headers: { "content-type": "application/json", "access-control-allow-origin": "*" } }); }
}

async function peek(env, ip) {
  const now = Date.now();
  let p = { n: 0, reset: now + WINDOW_MS };
  if (env && env.BUDGET) {
    try {
      const raw = await env.BUDGET.get("u:" + ip);
      if (raw) p = JSON.parse(raw);
    } catch (e) {}
  }
  if (now >= p.reset) p = { n: 0, reset: now + WINDOW_MS };
  return { left: Math.max(0, CAP_USER - p.n), reset: p.reset };
}

async function assistantInner(req, env) {
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "content-type": "application/json" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method === "GET") return jn(200, await peek(env, req.headers.get("cf-connecting-ip") || "anon"), cors);
  if (!env || !env.AI) return jn(503, { error: "unavailable" }, cors);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const lang = body.lang === "ar" ? "ar" : "en";
  const msg = String(body.message || "").slice(0, 2000);
  if (!msg.trim()) return jn(400, { error: "empty" }, cors);
  const who = req.headers.get("cf-connecting-ip") || "anon";
  const day = new Date().toISOString().slice(0, 10);
  let spent = 0;
  if (env && env.BUDGET) {
    try { await dayCounters(env, day); spent = DAY.tokens; } catch (e) {}
  }
  if (spent >= CAP_TOKENS) return jn(429, { error: "busy", left: 0, reset: Date.now() + WINDOW_MS }, cors);
  const b = await budget(env, who);
  if (b.stop) return jn(429, { error: b.stop === "site" ? "busy" : "limit", left: 0, reset: b.reset }, cors);
  const lesson = String(body.lesson || "").slice(0, 120);
  const context = String(body.context || "").slice(0, 2400);
  const code = String(body.code || "").slice(0, 1200);
  const parts = [];
  if (lesson) parts.push((lang === "ar" ? "الدرس: " : "Lesson: ") + lesson);
  if (context) parts.push((lang === "ar" ? "نص الدرس:\n" : "Lesson text:\n") + context);
  if (code) parts.push((lang === "ar" ? "كود المستخدم:\n" : "The user's code:\n") + code);
  parts.push((lang === "ar" ? "السؤال: " : "Question: ") + msg);
  const sys = SYS[lang] || SYS.en;
  const messages = [{ role: "system", content: sys }, { role: "user", content: parts.join("\n\n") }];
  const fix = lang === "ar"
    ? "أعد كتابة الرد بكود أوركا بس. الطباعة في أوركا: say \"مرحبا\""
    : "Rewrite the answer with Orca code only. Printing in Orca is: say \"hello\"";
  try {
    let res = await askModel(env, messages);
    let reply = res.reply;
    if (BAD.test(reply)) {
      res = await askModel(env, messages.concat([
        { role: "assistant", content: reply },
        { role: "user", content: fix }
      ]));
      reply = res.reply;
      if (BAD.test(reply)) {
        return jn(200, { reply: lang === "ar"
          ? "مش عارف أصيغ ده صح. جرّب تسألني عن جزء معين في الدرس، زي «say بتطبع إزاي؟»."
          : "I cannot shape that one correctly. Try asking about one part of the lesson, like how say prints.", left: b.left, reset: b.reset }, cors);
      }
    }
    if (env && env.BUDGET && res.tokens) {
      DAY.tokens += res.tokens;
      DAY.tokDirty += 1;
      try { await flushDay(env, day, false); } catch (e) {}
    }
    return jn(200, { reply: reply, left: b.left, reset: b.reset, model: res.model, tokens: res.tokens }, cors);
  } catch (e) {
    return jn(502, { error: "model", detail: String((e && e.message) || e).slice(0, 120) }, cors);
  }
}
