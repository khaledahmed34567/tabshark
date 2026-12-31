/* node tools/build.mjs           makes dist/site.mjs, and docs/ from the API's definition
   node tools/build.mjs --check   changes nothing; fails if docs/ is behind the code */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import * as P from "../apex-site/src/pages.mjs";
import * as D from "../apex-site/src/docs.mjs";
import { ICONS } from "../apex-site/src/icons.mjs";
import { MARK } from "../apex-site/src/logo.mjs";
import { API, GROUPS } from "../apex-api/definition.mjs";
import { VERSION } from "../apex-api/lib.mjs";
const root = new URL("../", import.meta.url), at = (p) => new URL(p, root), src = (f) => readFileSync(at("apex-site/src/" + f), "utf8");
const docs = { "docs/api.en.md": D.markdown("en"), "docs/api.ar.md": D.markdown("ar"), "docs/openapi.json": JSON.stringify(D.openapi(VERSION), null, 2) + "\n" };
if (process.argv.includes("--check")) {
  const late = Object.entries(docs).filter(([f, t]) => !existsSync(at(f)) || readFileSync(at(f), "utf8") !== t).map(([f]) => f);
  console.log(late.length ? "behind the code: " + late.join(", ") + ". Run npm run build." : "docs match the code"); process.exit(late.length ? 1 : 0);
}
mkdirSync(at("docs"), { recursive: true }); mkdirSync(at("dist"), { recursive: true });
for (const [f, t] of Object.entries(docs)) writeFileSync(at(f), t);

const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, FILES = {}, js = "text/javascript; charset=utf-8", md = "text/markdown; charset=utf-8";
for (const f of readdirSync(at("apex-site/assets"))) FILES["/assets/" + f] = { b64: readFileSync(at("apex-site/assets/" + f)).toString("base64"), type: TYPES[f.split(".").pop()], keep: true };
const plain = (s) => s.replace(/^export /gm, "");
const text = { "apex.css": [src("apex.css") + (existsSync(at("apex-site/src/console.css")) ? src("console.css") : ""), "text/css; charset=utf-8"], "base.js": [src("base.js"), js], "snippets.js": [plain(src("snippets.mjs")), js], "home.js": [src("home.js"), js], "door.js": [src("door.js"), js], "verify.js": [src("verify.js"), js], "feedback.js": [src("feedback.js"), js], "session.js": [src("session.js"), js], "signin.js": [src("signin.js"), js], "qr.js": [src("qr.js"), js], "programs.js": [plain(src("programs.mjs")), js], "connect.js": [src("connect.js"), js], "ask.js": [src("ask.js"), js], "report.js": [src("report.js"), js], "console.js": [src("console.js"), js],
  "definition.js": [`const API_LIST = ${JSON.stringify(API.filter((e) => !e.hidden && ["rows", "files", "key"].includes(e.group)))};\nconst API_GROUPS = ${JSON.stringify(GROUPS)};\n`, js],
  "icon.svg": [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path fill="#E3A72F" d="M100 4C168 3 197 32 196 100C197 168 168 197 100 196C32 197 3 168 4 100C3 32 32 3 100 4Z"/><path fill="#1D1A15" fill-rule="evenodd" transform="translate(-74.500 4.500)" d="${MARK}"/></svg>`, "image/svg+xml"] };
for (const [k, d] of Object.entries(ICONS)) text[`kit-${k}.svg`] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#1D1A15" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><style>.a{fill:#F3C766}.d{fill:#C98A22}</style>${d}</svg>`, "image/svg+xml"];
for (const [f, [t, type]] of Object.entries(text)) FILES["/assets/" + f] = { text: t, type, keep: !/\.svg$/.test(f) };
const v = createHash("sha256").update(JSON.stringify(FILES)).digest("hex").slice(0, 10);
FILES["/openapi.json"] = { text: docs["docs/openapi.json"], type: "application/json; charset=utf-8" }; FILES["/docs.md"] = { text: docs["docs/api.en.md"], type: md }; FILES["/ar/docs.md"] = { text: docs["docs/api.ar.md"], type: md };
const MAKE = { "/": P.home, "/signin/": P.signin, "/console/": P.console_, "/verify/": P.verify, "/feedback/": P.feedback, "/check/": P.check, "/privacy/": P.privacy, "/terms/": P.terms, "/404/": P.notFound, "/docs/": D.start, "/docs/keys/": D.keys, "/docs/reference/": D.reference, "/docs/errors/": D.errors, "/docs/examples/": D.examples }, PAGES = {};
for (const [p, make] of Object.entries(MAKE)) for (const l of ["en", "ar"]) PAGES[(l === "ar" ? "/ar" : "") + p] = make(l).replace(/%V%/g, v).replace(/(\/assets\/[\w-]+\.(?:webp|jpg|svg))(?=")/g, "$1?v=" + v);
const open = Object.keys(PAGES).filter((p) => !/signin|console|404/.test(p));
FILES["/sitemap.xml"] = { text: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${open.map((p) => `<url><loc>https://apex.tabshark.cv${p}</loc></url>`).join("")}</urlset>`, type: "application/xml" };
FILES["/robots.txt"] = { text: "User-agent: *\nAllow: /\nDisallow: /v1/\nSitemap: https://apex.tabshark.cv/sitemap.xml\n", type: "text/plain" };
writeFileSync(at("dist/site.mjs"), `export const PAGES = ${JSON.stringify(PAGES)};\nexport const FILES = ${JSON.stringify(FILES)};\n`);
console.log(`${Object.keys(PAGES).length} pages, ${Object.keys(FILES).length} files, version ${v}`);
