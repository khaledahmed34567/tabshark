/* A small Markdown renderer for the licence guide: headings, lists, tables,
   blockquote callouts, bold, inline code and links. No dependencies, no
   surprises: the page is built from the guide the writer approved. */

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

export function mdToHtml(md) {
  const lines = String(md).replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  const flushPara = (buf) => { if (buf.length) out.push(`<p>${inline(buf.join(" "))}</p>`); buf.length = 0; };
  const para = [];

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { flushPara(para); i++; continue; }

    /* > [!note] text  — a callout, the same shape the lessons use */
    if (/^>\s*\[!(\w+)\]/.test(line)) {
      flushPara(para);
      const kind = line.match(/^>\s*\[!(\w+)\]/)[1];
      const body = [line.replace(/^>\s*\[!\w+\]\s*/, "")];
      i++;
      while (i < lines.length && /^>\s?/.test(lines[i])) { body.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`<div class="lic-note lic-note-${esc(kind)}">${inline(body.join(" ").trim())}</div>`);
      continue;
    }

    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      flushPara(para);
      const n = h[1].length;
      out.push(`<h${n} class="lic-h${n}">${inline(h[2])}</h${n}>`);
      i++;
      continue;
    }

    if (/^---+$/.test(line.trim())) { flushPara(para); out.push("<hr>"); i++; continue; }

    /* table: a header row, a separator, then rows */
    if (/^\|/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      flushPara(para);
      const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) { rows.push(cells(lines[i])); i++; }
      out.push(`<div class="lic-table-wrap"><table class="lic-table"><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }

    /* lists */
    if (/^\s*[-*]\s+/.test(line)) {
      flushPara(para);
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      out.push(`<ul class="lic-ul">${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ul>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      flushPara(para);
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      out.push(`<ol class="lic-ol">${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ol>`);
      continue;
    }

    para.push(line.trim());
    i++;
  }
  flushPara(para);
  return out.join("\n");
}
