/* Apex, powered by TabShark. One Worker: the API under /v1 and the site around it.
   The pages, images and openapi.json come from apex-site, built into dist/site.mjs by tools/build.mjs. */
import { api } from "./router.mjs";
import { PAGES, FILES } from "../dist/site.mjs";

const HOME = "https://apex.tabshark.cv", SHARK = "https://tabshark.cv";
/* TabShark's own fonts and pointer are licensed for its sites, so they are fetched from there and never kept in this repo */
const BORROWED = /^\/(fonts\/(Khalaya|RB-(Regular|Bold|Light))\.ttf|fonts\/tsmono-(400|700)\.woff2|cursor\.js)$/;
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const safe = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "x-frame-options": "DENY" };

async function borrow(path) {
  const r = await fetch(SHARK + path, { cf: { cacheEverything: true, cacheTtl: 86400 } });
  return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": r.ok ? "public, max-age=604800" : "no-store", "x-content-type-options": "nosniff" } });
}

function site(path) {
  const file = FILES[path];
  if (file) return new Response(file.b64 ? bytes(file.b64) : file.text, { headers: { ...safe, "content-type": file.type, "cache-control": file.keep ? "public, max-age=31536000, immutable" : "public, max-age=300" } });
  /* /en/... is an older address of the English pages */
  if (/^\/en(\/|$)/.test(path)) return Response.redirect(HOME + (path.slice(3) || "/"), 301);
  const at = path.endsWith("/") ? path : path + "/";
  const page = PAGES[at] || (/^\/(ar\/)?verify\//.test(at) ? PAGES[at.startsWith("/ar/") ? "/ar/verify/" : "/verify/"] : null);
  if (PAGES[at] && at !== path) return Response.redirect(HOME + at, 301);
  return new Response(page || PAGES[path.startsWith("/ar/") ? "/ar/404/" : "/404/"], { status: page && !at.endsWith("/404/") ? 200 : 404, headers: { ...safe, "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60" } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname === "/v1/health") url.pathname = "/health";
    const path = url.pathname;
    const isApi = path === "/v1" || path.startsWith("/v1/") || path === "/health";
    if (isApi) return api(req, env, url);
    /* the API's first host, and the docs that used to sit on the Orca site */
    const old = /^\/(en|ar)\/docs\/api(?:\/(.*))?$/.exec(path);
    if (old && url.hostname !== "apex.tabshark.cv") {
      const name = /^assets\/([\w.-]+)$/.exec(old[2] || "");
      if (name) return site("/assets/" + name[1]);
      const to = { "": "", keys: "keys/", reference: "reference/", errors: "errors/", examples: "examples/" }[(old[2] || "").replace(/\/$/, "")] ?? "";
      return Response.redirect(`${HOME}/${old[1] === "ar" ? "ar/" : ""}docs/${to}`, 301);
    }
    if (url.hostname === "api.orca.tabshark.cv" && path === "/") return api(new Request(url.origin + "/v1", req), env, new URL("/v1", url));
    if (req.method === "OPTIONS") return new Response(null, { status: 204 });
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    if (BORROWED.test(path)) return borrow(path);
    return site(path);
  },
};
