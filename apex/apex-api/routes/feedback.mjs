/* The rating form and the live check. Both work on Apex's own project, the one FEEDBACK_KEY opens:
   its owner reads the ratings in the dashboard like any other table. */
import { json, fail, now, sha256hex, dayKey } from "../lib.mjs";
import { keyOf, bumpRate, counter, bumpCounter } from "../auth.mjs";
import { limitsFor } from "../limits.mjs";
import { insertMany, drop } from "./rows.mjs";

const RATINGS_A_DAY = 5, CHECKS_A_MINUTE = 6;
const caller = async (req) => (await sha256hex("apex:" + dayKey() + (req.headers.get("cf-connecting-ip") || "unknown"))).slice(0, 24);
async function house({ env, db }) {
  if (!env.FEEDBACK_KEY) return null;
  const k = await keyOf(new Request("https://apex.tabshark.cv/", { headers: { "x-api-key": env.FEEDBACK_KEY } }), db);
  return k.key ? { ...k.key, L: limitsFor(k.key.account_plan, env) } : null;
}
const OFF = () => fail(503, "feedback_off", "This page is not switched on right now.");

export async function rate(c) {
  const b = c.body, text = (k, n) => String(b[k] ?? "").trim().slice(0, n), stars = Number(b.stars), email = text("email", 120);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail(400, "bad_request", "stars is a whole number from 1 to 5.");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, "bad_request", "That email does not look right.");
  const by = "fb:" + await caller(c.req); if (await counter(c.db, by) >= RATINGS_A_DAY) return fail(429, "rate_limited", "Enough ratings from this connection for today.");
  const h = await house(c); if (!h) return OFF();
  const r = await insertMany({ db: c.db, L: h.L }, h.project_id, h.account_id, "feedback", [{ stars, comment: text("comment", 1000), name: text("name", 80), email, page: text("page", 40), at: new Date(now()).toISOString() }]);
  if (r.error) return OFF();
  await bumpCounter(c.db, by);
  return json({ ok: true }, 201);
}

/* writes a row, reads it back, erases it, and says how long each took */
export async function check(c) {
  if (await bumpRate(c.db, "chk:" + await caller(c.req)) > CHECKS_A_MINUTE) return fail(429, "rate_limited", "Too many checks. Wait a minute.", {}, { "retry-after": 60 });
  const h = await house(c); if (!h) return OFF();
  const text = String(c.body.text ?? "").trim().slice(0, 200) || "ping", t0 = now();
  const w = await insertMany({ db: c.db, L: h.L }, h.project_id, h.account_id, "checks", [{ text }]); if (w.error) return OFF();
  const t1 = now(), back = await c.db.prepare("SELECT data FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?").bind(h.project_id, "checks", w.ids[0]).first();
  const t2 = now(); await drop(c, h.project_id, "checks", w.ids[0]);
  return json({ ok: true, text: back ? JSON.parse(back.data).text : null, same: !!back && JSON.parse(back.data).text === text, write_ms: t1 - t0, read_ms: t2 - t1, erase_ms: now() - t2 });
}
