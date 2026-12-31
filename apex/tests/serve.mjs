/* npm run dev: the real Worker on this machine, over the in-memory world.
   Sign in as anyone in world.mjs with /signin/#ticket=... through /_as/<name>. Fonts: FONTS=<folder> if you have them. */
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { env, totp } from "./world.mjs";
import worker from "../apex-api/worker.mjs";
const port = Number(process.env.PORT || 8790);
http.createServer(async (q, s) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  const u = new URL(q.url, "https://apex.tabshark.cv"); let r;
  const f = /^\/fonts\/([\w-]+\.\w+)$/.exec(u.pathname), who = /^\/_as\/(\w+)$/.exec(u.pathname), code = /^\/_code\/(\w+)$/.exec(u.pathname);
  if (f) r = process.env.FONTS && existsSync(process.env.FONTS + "/" + f[1]) ? new Response(readFileSync(process.env.FONTS + "/" + f[1])) : new Response("", { status: 404 });
  else if (u.pathname === "/cursor.js") r = new Response("", { headers: { "content-type": "text/javascript" } });
  else if (who) r = new Response(`<script>sessionStorage["apex.door"]='"x"';location="${u.searchParams.get("l") === "ar" ? "/ar" : ""}/signin/#ticket=ticket-${who[1]}-0123456789&s=x"</script>`, { headers: { "content-type": "text/html" } });
  else if (code) r = new Response(totp(code[1], Number(u.searchParams.get("step") || 0)));
  else r = await worker.fetch(new Request(u, { method: q.method, headers: { ...q.headers, "cf-connecting-ip": "127.0.0.1" }, body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
  s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
