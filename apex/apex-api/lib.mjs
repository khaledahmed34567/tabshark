/* Small helpers every route uses. */
export const VERSION = "2.0.0";

/* Pages that may use the signed-in calls from another host. The calls that take a key are open to any page:
   a key is sent on purpose, never by the browser on its own. */
const ORIGINS = new Set(["https://apex.tabshark.cv", "https://orca.tabshark.cv", "https://www.orca.tabshark.cv", "http://localhost:8788", "http://127.0.0.1:8788"]);

const enc = new TextEncoder();
export const utf8 = (s) => enc.encode(s);
export const now = () => Date.now();
export const minuteKey = () => String(Math.floor(Date.now() / 60000));
export const dayKey = (t) => new Date(t || Date.now()).toISOString().slice(0, 10);
export const byteLen = (s) => enc.encode(s).length;

export function rid(prefix, bytes = 12) {
  return prefix + [...crypto.getRandomValues(new Uint8Array(bytes))].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function sha256hex(text) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function hmac(data, secret) {
  if (!secret) throw new Error("no_secret");
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

/* same length, same time, whatever the difference is */
export function same(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

export function cors(origin, open) {
  const h = {
    "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-api-key,x-orca-lang,x-orca-elevated",
    "access-control-expose-headers": "x-ratelimit-limit,x-ratelimit-remaining,x-ratelimit-reset,x-quota-reads-limit,x-quota-reads-remaining,x-quota-writes-limit,x-quota-writes-remaining,x-storage-limit-bytes,x-storage-used-bytes,retry-after",
    "access-control-max-age": "86400",
    vary: "origin",
  };
  if (open) h["access-control-allow-origin"] = "*";
  else if (origin && ORIGINS.has(origin)) h["access-control-allow-origin"] = origin;
  return h;
}

export function json(obj, status = 200, extra = {}) {
  const h = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  for (const [k, v] of Object.entries(extra)) h.set(k, String(v));
  return new Response(JSON.stringify(obj), { status, headers: h });
}

export const fail = (status, error, detail, more = {}, headers = {}) => json({ ok: false, error, detail, ...more }, status, headers);

export const BODY_BYTES = 64 * 1024;

export async function readJson(req, limit = BODY_BYTES) {
  if (Number(req.headers.get("content-length") || 0) > limit) return { error: "too_large" };
  const text = await req.text();
  if (byteLen(text) > limit) return { error: "too_large" };
  if (!text.trim()) return { body: {} };
  try {
    const body = JSON.parse(text);
    if (body === null || typeof body !== "object" || Array.isArray(body)) return { error: "bad_json" };
    return { body };
  } catch { return { error: "bad_json" }; }
}

export function fromBase64(text) {
  const bin = atob(String(text || "").replace(/^data:[^,]*,/, "").replace(/\s+/g, ""));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function toBase64(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}
