/* One call, written in every language we show. Used by the docs, the front page and the dashboard. */
export const LANGS = ["curl", "JavaScript", "Python", "C#", "Orca"];
export function snippet(lang, { method, url, key = "YOUR_KEY", body, auth = "key", orca }) {
  const j = body === undefined ? "" : JSON.stringify(body), pretty = body === undefined ? "" : JSON.stringify(body, null, 2), H = auth === "key" ? ["x-api-key", key] : auth === "public" ? null : ["authorization", "Bearer YOUR_SESSION"];
  if (lang === "curl") return [`curl${method === "GET" ? "" : " -X " + method} "${url}"`, H && `  -H "${H[0]}: ${H[1]}"`, j && '  -H "content-type: application/json"', j && `  -d '${j.replace(/'/g, "'\\''")}'`].filter(Boolean).join(" \\\n");
  if (lang === "JavaScript") return `const res = await fetch("${url}", {\n  method: "${method}",${H || j ? `\n  headers: { ${[H && `"${H[0]}": "${H[1]}"`, j && '"content-type": "application/json"'].filter(Boolean).join(", ")} },` : ""}${j ? `\n  body: JSON.stringify(${pretty.replace(/\n/g, "\n  ")}),` : ""}\n});\nconsole.log(await res.json());`;
  if (lang === "Python") { const py = pretty.replace(/("(?:[^"\\]|\\.)*")|\btrue\b|\bfalse\b|\bnull\b/g, (m, s) => s || { true: "True", false: "False", null: "None" }[m]); return `import requests\n\nres = requests.${method.toLowerCase()}(\n    "${url}",${H ? `\n    headers={"${H[0]}": "${H[1]}"},` : ""}${j ? `\n    json=${py.replace(/\n/g, "\n    ")},` : ""}\n)\nprint(res.json())`; }
  if (lang === "C#") return `using var http = new HttpClient();${H ? `\nhttp.DefaultRequestHeaders.TryAddWithoutValidation("${H[0]}", "${H[1]}");` : ""}\nvar req = new HttpRequestMessage(new HttpMethod("${method}"), "${url}");${j ? `\nreq.Content = new StringContent("""\n${pretty}\n""", System.Text.Encoding.UTF8, "application/json");` : ""}\nvar res = await http.SendAsync(req);\nConsole.WriteLine(await res.Content.ReadAsStringAsync());`;
  if (lang === "Orca" && orca) return `use apex\n\nlet d = apex.open("${orca.project || "my-project"}")\nsay d.insert("${orca.table}", ${JSON.stringify(orca.row).replace(/","/g, '", "')})\nsay d.count("${orca.table}")`;
  return "";
}
