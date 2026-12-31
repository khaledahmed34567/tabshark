/* Two-factor: TOTP (RFC 6238), its secret sealed with AES-GCM, and the recovery codes. */
import { utf8, b64url } from "./lib.mjs";

export const TOTP = { step: 30, digits: 6, skew: 1, issuer: "Apex", recovery: 10 };
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function b32encode(bytes) {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) { value = (value << 8) | b; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  return bits > 0 ? out + B32[(value << (5 - bits)) & 31] : out;
}
function b32decode(text) {
  let bits = 0, value = 0; const out = [];
  for (const ch of String(text).toUpperCase().replace(/[^A-Z2-7]/g, "")) { value = (value << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
const unb64url = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function codeAt(secret, counter) {
  const key = await crypto.subtle.importKey("raw", b32decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8), dv = new DataView(buf);
  dv.setUint32(0, Math.floor(counter / 4294967296)); dv.setUint32(4, counter >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf)), off = sig[sig.length - 1] & 15;
  const bin = ((sig[off] & 127) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
  return String(bin % 10 ** TOTP.digits).padStart(TOTP.digits, "0");
}

/* the counter a right code belongs to, or null. A counter already used is never accepted again. */
export async function matchCode(secret, code, last) {
  const digits = String(code || "").replace(/\D/g, "");
  if (!secret || digits.length !== TOTP.digits) return null;
  const t = Math.floor(Date.now() / (TOTP.step * 1000));
  for (let c = t - TOTP.skew; c <= t + TOTP.skew; c++) if (!(last && c <= Number(last)) && (await codeAt(secret, c)) === digits) return c;
  return null;
}

async function sealKey(env) {
  if (!env.ELEVATE_KEY) throw new Error("no_secret");
  return crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", utf8("apex-totp:" + env.ELEVATE_KEY)), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
export async function seal(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64url(iv) + "." + b64url(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await sealKey(env), utf8(text)));
}
export async function unseal(env, blob) {
  const [iv, ct] = String(blob || "").split(".");
  if (!iv || !ct) return "";
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64url(iv) }, await sealKey(env), unb64url(ct))); } catch { return ""; }
}

export const newSecret = () => b32encode(crypto.getRandomValues(new Uint8Array(20)));
export function newRecoveryCode() { const r = b32encode(crypto.getRandomValues(new Uint8Array(5))); return r.slice(0, 4) + "-" + r.slice(4, 8); }
