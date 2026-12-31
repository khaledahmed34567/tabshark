/* Whole programs a student can run as they are. The connect guide hands them out; tests/programs.test.mjs runs every one of them.
   The key is read from APEX_KEY and is never written inside a file. */
const row = (r) => JSON.stringify(r);
export const PROGRAMS = {
  Python: {
    file: "apex_start.py", run: { win: "py apex_start.py", nix: "python3 apex_start.py" }, check: { win: "py --version", nix: "python3 --version" }, get: "https://www.python.org/downloads/",
    code: (t, r) => `import json, os, urllib.error, urllib.request

KEY = os.environ.get("APEX_KEY") or exit("Set APEX_KEY first.")
HOME = os.environ.get("APEX_URL", "https://apex.tabshark.cv")

def apex(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(HOME + path, data, method=method, headers={
        "x-api-key": KEY, "content-type": "application/json", "user-agent": "apex-start"})
    try:
        with urllib.request.urlopen(req) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        exit("Apex said no: " + json.load(e)["detail"])

row = json.loads(${JSON.stringify(row(r))})
saved = apex("POST", "/v1/rows", {"table": "${t}", "row": row})
print("Saved", saved["id"])

for r in apex("GET", "/v1/rows/${t}?limit=5")["rows"]:
    print("-", {k: v for k, v in r.items() if not k.startswith("_")})
print("Rows in the table:", apex("GET", "/v1/rows/${t}:count")["count"])
`,
  },
  JavaScript: {
    file: "apex-start.mjs", run: { win: "node apex-start.mjs", nix: "node apex-start.mjs" }, check: { win: "node --version", nix: "node --version" }, get: "https://nodejs.org/",
    code: (t, r) => `const KEY = process.env.APEX_KEY, HOME = process.env.APEX_URL || "https://apex.tabshark.cv";
if (!KEY) throw new Error("Set APEX_KEY first.");

async function apex(method, path, body) {
  const res = await fetch(HOME + path, {
    method,
    headers: { "x-api-key": KEY, "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const answer = await res.json();
  if (!answer.ok) throw new Error("Apex said no: " + answer.detail);
  return answer;
}

const saved = await apex("POST", "/v1/rows", { table: "${t}", row: ${row(r)} });
console.log("Saved", saved.id);

const { rows } = await apex("GET", "/v1/rows/${t}?limit=5");
console.table(rows);
console.log("Rows in the table:", (await apex("GET", "/v1/rows/${t}:count")).count);
`,
  },
  "C#": {
    file: "Program.cs", before: "dotnet new console -o ApexStart", folder: "ApexStart", run: { win: "dotnet run --project ApexStart", nix: "dotnet run --project ApexStart" }, check: { win: "dotnet --version", nix: "dotnet --version" }, get: "https://dotnet.microsoft.com/download",
    code: (t, r) => `using System.Text;
using System.Text.Json;

var key = Environment.GetEnvironmentVariable("APEX_KEY") ?? throw new Exception("Set APEX_KEY first.");
var home = Environment.GetEnvironmentVariable("APEX_URL") ?? "https://apex.tabshark.cv";
using var http = new HttpClient();
http.DefaultRequestHeaders.Add("x-api-key", key);

async Task<JsonElement> Apex(string method, string path, string? body = null)
{
    var req = new HttpRequestMessage(new HttpMethod(method), home + path);
    if (body != null) req.Content = new StringContent(body, Encoding.UTF8, "application/json");
    var res = await http.SendAsync(req);
    var answer = JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
    if (!answer.GetProperty("ok").GetBoolean()) throw new Exception("Apex said no: " + answer.GetProperty("detail"));
    return answer;
}

var saved = await Apex("POST", "/v1/rows", """
${JSON.stringify({ table: t, row: r })}
""");
Console.WriteLine("Saved " + saved.GetProperty("id"));

var list = await Apex("GET", "/v1/rows/${t}?limit=5");
foreach (var r in list.GetProperty("rows").EnumerateArray()) Console.WriteLine("- " + r);
Console.WriteLine("Rows in the table: " + (await Apex("GET", "/v1/rows/${t}:count")).GetProperty("count"));
`,
  },
  Java: {
    file: "ApexStart.java", run: { win: "java ApexStart.java", nix: "java ApexStart.java" }, check: { win: "java --version", nix: "java --version" }, get: "https://adoptium.net/",
    code: (t, r) => `import java.net.URI;
import java.net.http.*;

public class ApexStart {
    static final String KEY = System.getenv("APEX_KEY");
    static final String HOME = System.getenv().getOrDefault("APEX_URL", "https://apex.tabshark.cv");

    static String apex(String method, String path, String body) throws Exception {
        var req = HttpRequest.newBuilder(URI.create(HOME + path))
            .header("x-api-key", KEY).header("content-type", "application/json")
            .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body))
            .build();
        var res = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() >= 300) throw new RuntimeException("Apex said no: " + res.body());
        return res.body();
    }

    public static void main(String[] args) throws Exception {
        if (KEY == null) throw new RuntimeException("Set APEX_KEY first.");
        System.out.println("Saved " + apex("POST", "/v1/rows", ${JSON.stringify(JSON.stringify({ table: t, row: r }))}));
        System.out.println(apex("GET", "/v1/rows/${t}?limit=5", null));
        System.out.println("Rows in the table: " + apex("GET", "/v1/rows/${t}:count", null));
    }
}
`,
  },
};

/* the next thing to build: a small site over one table. The key stays on the computer that runs it. */
export const WEBAPP = {
  file: "apex-site.mjs", run: "node apex-site.mjs",
  code: (t, fields, rtl) => `// A small site over your "${t}" table. Run it, then open http://localhost:3000
import { createServer } from "node:http";

const KEY = process.env.APEX_KEY, HOME = process.env.APEX_URL || "https://apex.tabshark.cv", PORT = process.env.PORT || 3000;
const TABLE = "${t}", FIELDS = ${JSON.stringify(fields)};
if (!KEY) throw new Error("Set APEX_KEY first.");

async function apex(method, path, body) {
  const res = await fetch(HOME + path, { method, headers: { "x-api-key": KEY, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const answer = await res.json();
  if (!answer.ok) throw new Error(answer.detail);
  return answer;
}
const safe = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const typed = (type, v) => (v === "" ? null : type === "number" ? Number(v) : type === "boolean" ? v === "true" : v);

async function page(problem = "") {
  const { rows } = await apex("GET", \`/v1/rows/\${TABLE}?limit=200\`);
  return \`<!doctype html><html${rtl ? ' lang="ar" dir="rtl"' : ' lang="en"'}><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>\${TABLE}</title>
<style>body{font:17px/1.6 system-ui;max-width:900px;margin:40px auto;padding:0 20px;background:#f7f4ed;color:#1d1a15}table{width:100%;border-collapse:collapse;background:#fff}td,th{padding:10px;border-bottom:1px solid #ded3bc;text-align:start}form.add{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}input{font:inherit;padding:8px 12px;border:2px solid #ded3bc;border-radius:10px;min-width:0}button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:8px 18px;background:#e3a72f;cursor:pointer}.bad{color:#a3301f}</style>
<h1>\${TABLE}</h1><p class="bad">\${safe(problem)}</p>
<form class="add" method="post" action="/add">\${FIELDS.map(([name, type]) => \`<input name="\${name}" placeholder="\${name}\${type === "boolean" ? " (true / false)" : ""}"\${type === "number" ? ' type="number" step="any"' : ""}>\`).join("")}<button>${rtl ? "ضيف" : "Add"}</button></form>
<table><tr>\${FIELDS.map(([name]) => \`<th>\${name}</th>\`).join("")}<th></th></tr>\${rows.map((r) => \`<tr>\${FIELDS.map(([name]) => \`<td>\${safe(r[name])}</td>\`).join("")}<td><form method="post" action="/delete"><button name="id" value="\${r._id}">${rtl ? "امسح" : "Delete"}</button></form></td></tr>\`).join("")}</table></html>\`;
}

createServer(async (req, res) => {
  const html = (body, status = 200) => res.writeHead(status, { "content-type": "text/html; charset=utf-8" }).end(body);
  try {
    if (req.method === "GET") return html(await page());
    let text = ""; for await (const part of req) text += part;
    const form = new URLSearchParams(text);
    if (req.url === "/add") await apex("POST", "/v1/rows", { table: TABLE, row: Object.fromEntries(FIELDS.map(([name, type]) => [name, typed(type, form.get(name) ?? "")])) });
    if (req.url === "/delete") await apex("DELETE", \`/v1/rows/\${TABLE}/\${encodeURIComponent(form.get("id"))}\`);
    res.writeHead(303, { location: "/" }).end();
  } catch (e) { try { html(await page(e.message), 502); } catch { html(safe(e.message), 502); } }
}).listen(PORT, "127.0.0.1", () => console.log("Open http://localhost:" + PORT));
`,
};
