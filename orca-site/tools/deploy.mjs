/* One command to ship a content drop: lessons + PDFs + page numbers + build + deploy.
 * Usage: node tools/deploy.mjs --ar lessons.ar.json --en lessons.en.json \
 *                              --ar-pdf Orca-AR.pdf --en-pdf Orca-EN.pdf [--skip-deploy]
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = "/workspace/orca";
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const skipDeploy = process.argv.includes("--skip-deploy");

const arL = arg("--ar"), enL = arg("--en"), arP = arg("--ar-pdf"), enP = arg("--en-pdf");
if (!arL || !enL) { console.error("need --ar and --en lesson files"); process.exit(1); }

// 1. lessons: point the generator at the new files
let mk = fs.readFileSync(path.join(ROOT, "tools/make-lessons.mjs"), "utf8");
mk = mk.replace(/(const AR = JSON\.parse\(fs\.readFileSync\(")[^"]+(")/, `$1${arL}$2`);
mk = mk.replace(/(const EN = JSON\.parse\(fs\.readFileSync\(")[^"]+(")/, `$1${enL}$2`);
fs.writeFileSync(path.join(ROOT, "tools/make-lessons.mjs"), mk);
const lessonsOut = execFileSync("node", [path.join(ROOT, "tools/make-lessons.mjs")], { encoding: "utf8" }).trim();
console.log("lessons:", lessonsOut);

// 2. books: copy the PDFs where the books worker reads them, read the real page counts
const BOOKS = "/tmp/books2/books";
fs.mkdirSync(BOOKS, { recursive: true });
const meta = {};
for (const [lang, src, name] of [["ar", arP, "Orca-Complete-Guide-AR.pdf"], ["en", enP, "Orca-Complete-Guide-EN.pdf"]]) {
  if (!src) continue;
  fs.copyFileSync(src, path.join(BOOKS, name));
  const info = execFileSync("pdfinfo", [path.join(BOOKS, name)], { encoding: "utf8" });
  const pages = Number(/Pages:\s+(\d+)/.exec(info)[1]);
  const bytes = fs.statSync(path.join(BOOKS, name)).size;
  meta[lang] = { pages, mb: (bytes / 1048576).toFixed(1), bytes };
}
const metaPath = path.join(ROOT, "src/content/books.mjs");
const current = fs.existsSync(metaPath) ? fs.readFileSync(metaPath, "utf8") : "";
const merged = {};
for (const lang of ["ar", "en"]) {
  const m = /"ar":\{[^}]*\}/.exec(current);
  merged[lang] = meta[lang] || (m ? JSON.parse("{" + m[0] + "}").ar : { pages: 0, mb: "0" });
}
fs.writeFileSync(metaPath, `export const BOOKMETA = ${JSON.stringify(merged)};\n`);
console.log("books:", JSON.stringify(merged));

// 3. build + bundle
execFileSync("node", [path.join(ROOT, "src/build.mjs")], { stdio: "inherit" });
execFileSync("node", [path.join(ROOT, "tools/bundle.mjs")], { stdio: "inherit" });

if (skipDeploy) process.exit(0);

// 4. deploy both workers with the TabShark token from the vault
const ACCOUNT = "__CF_ZONE_ID__";
const vault = fs.readdirSync("/home/sandbox/.vault").find((d) => d.startsWith("cloudflare-api-token") && fs.existsSync(`/home/sandbox/.vault/${d}/password`));
if (!vault) { console.error("no cloudflare token in the vault"); process.exit(1); }
const token = process.env.CF_API_TOKEN || (() => { const v = fs.readdirSync("/home/sandbox/.vault").find(d => fs.existsSync(`/home/sandbox/.vault/${d}/password`)); return fs.readFileSync(`/home/sandbox/.vault/${v}/password`, "utf8").trim(); })();
fs.copyFileSync("/tmp/worker.mjs", "/workspace/orca/.worker.mjs");
const worker = fs.readFileSync("/workspace/orca/.worker.mjs");

const booksFiles = fs.readdirSync(BOOKS);
const enc = {};
for (const f of booksFiles) enc["/books/" + f] = Buffer.from(fs.readFileSync(path.join(BOOKS, f))).toString("base64");
const booksScript = `const F=${JSON.stringify(enc)};
const NEW="https://www.orca.tabshark.cv";
export default { async fetch(req){
  const u=new URL(req.url); const p=decodeURIComponent(u.pathname);
  if(req.headers.get("x-orca-proxy")==="1"){
    if(!F[p]) return new Response("Not found",{status:404});
    const body=Uint8Array.from(atob(F[p]),c=>c.charCodeAt(0));
    return new Response(body,{status:200,headers:{"content-type":"application/pdf","cache-control":"public,max-age=60,must-revalidate"}});
  }
  const to = p==="/books/Orca-Complete-Guide-AR.pdf" ? "/ar/book/download/orca-ar.pdf"
           : p==="/books/Orca-Complete-Guide-EN.pdf" ? "/en/book/download/orca-en.pdf" : p;
  return Response.redirect(NEW+to+u.search,301);
}};`;

async function put(script, files) {
  const fd = new FormData();
  fd.append("metadata", new Blob([JSON.stringify({
    main_module: Object.keys(files)[0],
    compatibility_date: "2024-11-01",
    bindings: script === "orca-preview" ? [
      { type: "ai", name: "AI" },
      { type: "kv_namespace", name: "BUDGET", namespace_id: "__KV_NAMESPACE_ID__" },
      { type: "service", name: "CAPTCHA", service: "tabshark-otp", entrypoint: "captcha" },
      { type: "service", name: "MAILER", service: "tabshark-otp", entrypoint: "mailer" },
      { type: "plain_text", name: "SECURITY_INBOX", text: "__SECURITY_INBOX__" },
    ] : [],
  })], { type: "application/json" }));
  for (const [name, body] of Object.entries(files)) fd.append(name, new Blob([body], { type: "application/javascript+module" }), name);
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/scripts/${script}`, {
    method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: fd,
  });
  const j = await r.json();
  console.log(script, r.status, j.success ? "ok" : JSON.stringify(j.errors));
  if (!j.success) process.exit(1);
}
await put("orca-books", { "books-worker.mjs": booksScript });
await put("orca-preview", { "worker.mjs": worker });

/* The PDFs sit behind the edge cache; purge the two download URLs so a new
   edition is served the moment it is uploaded. */
const ZONE = "__CF_ZONE_ID__";
try {
  const pr = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE}/purge_cache`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ files: [
      "https://www.orca.tabshark.cv/ar/book/download/orca-ar.pdf",
      "https://www.orca.tabshark.cv/en/book/download/orca-en.pdf",
    ] }),
  });
  const pj = await pr.json();
  console.log("purge:", pj.success ? "ok" : JSON.stringify(pj.errors));
} catch (e) {
  console.log("purge failed:", e.message);
}
