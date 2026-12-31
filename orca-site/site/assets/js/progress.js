/* Lesson progress: it is recorded on this device as the visitor reads, and
   pushed to the TabShark account when there is a session. Signing in on a
   second device pulls what the account already has. */

/* The account endpoint is built but not live yet: flip this to true the day
   the API answers on /v1/progress. Until then everything stays on the device. */
const API_LIVE = true;

const STEP = "orca.lesson.";
const DONE = "orca.done.";
const KEY = "orca.session";
const API = "https://api.tabshark.cv";
const DIRTY = "orca.progress.dirty";

export function readSession() {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw && JSON.parse(raw);
    return s && s.idToken ? s : null;
  } catch { return null; }
}

function token() {
  const s = readSession();
  return s ? s.idToken : "";
}

/* Everything this device knows, in one object. */
export function snapshot() {
  const out = { steps: {}, done: {} };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(STEP)) out.steps[k.slice(STEP.length)] = Number(localStorage.getItem(k) || 0);
      else if (k.startsWith(DONE)) {
        const id = k.slice(DONE.length);
        if (localStorage.getItem(k) === "1") out.done[id] = 1;
      }
    }
  } catch {}
  return out;
}

export function summary() {
  const s = snapshot();
  return { done: Object.keys(s.done).length, started: Object.keys(s.steps).length };
}

function merge(remote) {
  if (!remote || typeof remote !== "object") return 0;
  let changed = 0;
  const steps = remote.steps || {};
  const done = remote.done || {};
  for (const id of Object.keys(steps)) {
    const local = Number(localStorage.getItem(STEP + id) || 0);
    const next = Number(steps[id] || 0);
    if (next > local) { localStorage.setItem(STEP + id, String(next)); changed++; }
  }
  for (const id of Object.keys(done)) {
    if (done[id] && localStorage.getItem(DONE + id) !== "1") { localStorage.setItem(DONE + id, "1"); changed++; }
  }
  return changed;
}

function readDirty() {
  try { return JSON.parse(localStorage.getItem(DIRTY) || "{}") || {}; } catch { return {}; }
}
function writeDirty(d) {
  try { localStorage.setItem(DIRTY, JSON.stringify(d)); } catch {}
}

/* One lesson changed: remember it for the next push. The API takes one lesson
   per request: {lesson, step, done}. */
export function record(lesson, step, done) {
  const d = readDirty();
  d[String(lesson).replace(/[^A-Za-z0-9._:-]/g, "-").slice(0, 64)] = {
    step: Math.max(0, Math.min(999, Number(step) || 0)),
    done: !!done,
  };
  writeDirty(d);
  touch();
}

async function req(method, body) {
  const t = token();
  if (!t) return { ok: false, reason: "no-session" };
  try {
    const r = await fetch(`${API}/v1/progress`, {
      method,
      headers: { "content-type": "application/json", authorization: `Bearer ${t}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, reason: "network" };
  }
}

/* Push everything that changed since the last successful push. */
export async function push() {
  if (!API_LIVE || !token()) return false;
  const dirty = readDirty();
  const ids = Object.keys(dirty).slice(0, 500);
  /* nothing waiting is a success, not a failure: the button used to report an
     error for a visitor who had simply finished nothing yet */
  if (!ids.length) return true;
  let sent = 0;
  for (const lesson of ids) {
    const { step, done } = dirty[lesson];
    const r = await req("POST", { lesson, step, done });
    if (r.ok) { delete dirty[lesson]; sent++; }
    else if (r.status === 401) break;
  }
  writeDirty(dirty);
  if (sent) {
    try { localStorage.setItem("orca.progress.synced", String(Date.now())); } catch {}
    window.dispatchEvent(new CustomEvent("orca:progress"));
  }
  return sent > 0;
}

/* Pull what the account has and merge it under the local copy. */
export async function pull() {
  if (!API_LIVE || !token()) return 0;
  const r = await req("GET");
  if (!r.ok || !r.data) return 0;
  const items = Array.isArray(r.data.items) ? r.data.items : [];
  let changed = 0;
  for (const it of items) {
    if (!it || !it.lesson) continue;
    const id = String(it.lesson);
    const local = Number(localStorage.getItem(STEP + id) || 0);
    const remote = Number(it.step || 0);
    if (remote > local) { localStorage.setItem(STEP + id, String(remote)); changed++; }
    if (it.done && localStorage.getItem(DONE + id) !== "1") { localStorage.setItem(DONE + id, "1"); changed++; }
  }
  if (changed) window.dispatchEvent(new CustomEvent("orca:progress"));
  return changed;
}

let timer = null;
export function touch() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { push(); }, 4000);
}

window.addEventListener("orca:session", () => { pull().then(() => push()); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") push(); });
window.addEventListener("load", () => { if (token()) pull(); }, { once: true });
