import re, html, urllib.request, pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs"
API_HOST = "https://api.orca.tabshark.cv"

def get(url):
    req = urllib.request.Request(url, headers={"user-agent": "Mozilla/5.0 orca-docs-build"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8")

def split(page):
    i = page.index('<main id="main">')
    j = page.index("</main>") + len("</main>")
    return page[:i], page[j:]

EN_TPL = get("https://orca.tabshark.cv/en/docs/")
AR_TPL = get("https://orca.tabshark.cv/ar/docs/")
EN_HEAD, EN_FOOT = split(EN_TPL)
AR_HEAD, AR_FOOT = split(AR_TPL)

SIDEBAR = {
 "en": [("Overview", "/en/docs/api/"), ("Keys", "/en/docs/api/keys/"),
        ("Reference", "/en/docs/api/reference/"), ("Errors and limits", "/en/docs/api/errors/"),
        ("Examples", "/en/docs/api/examples/")],
 "ar": [("نظرة عامة", "/ar/docs/api/"), ("المفاتيح", "/ar/docs/api/keys/"),
        ("المرجع", "/ar/docs/api/reference/"), ("الأخطاء والحدود", "/ar/docs/api/errors/"),
        ("أمثلة", "/ar/docs/api/examples/")],
}

def head_for(lang, head, slug, title, desc):
    other = "ar" if lang == "en" else "en"
    url = f"https://orca.tabshark.cv/{lang}/docs/api/{slug}"
    url_other = f"https://orca.tabshark.cv/{other}/docs/api/{slug}"
    h = head
    h = re.sub(r"<title>.*?</title>", f"<title>{html.escape(title)} · Orca</title>", h, count=1, flags=re.S)
    h = re.sub(r'<meta name="description" content="[^"]*">',
               f'<meta name="description" content="{html.escape(desc)}">', h, count=1)
    h = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="en" href="[^"]*">', f'<link rel="alternate" hreflang="en" href="https://orca.tabshark.cv/en/docs/api/{slug}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="ar" href="[^"]*">', f'<link rel="alternate" hreflang="ar" href="https://orca.tabshark.cv/ar/docs/api/{slug}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="x-default" href="[^"]*">', f'<link rel="alternate" hreflang="x-default" href="https://orca.tabshark.cv/en/docs/api/{slug}">', h, count=1)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{html.escape(title)} · Orca">', h, count=1)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{html.escape(desc)}">', h, count=1)
    h = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', h, count=1)
    icons = ('<link rel="icon" type="image/png" sizes="32x32" href="/en/docs/api/assets/favicon-32.png">'
             '<link rel="icon" type="image/png" sizes="16x16" href="/en/docs/api/assets/favicon-16.png">'
             '<link rel="apple-touch-icon" href="/en/docs/api/assets/icon.png">')
    h = h.replace("</head>", icons + "</head>", 1)
    return h

def sidebar(lang, current_slug):
    items = []
    for label, href in SIDEBAR[lang]:
        cur = ' aria-current="page"' if href.endswith("/docs/api/" + current_slug) or (current_slug == "" and href.endswith("/docs/api/")) else ""
        items.append(f'<a href="{href}"{cur}>{label}</a>')
    title = "Apex API" if lang == "en" else "واجهة Apex"
    return f'<aside class="docs-nav"><strong>{title}</strong>{"".join(items)}</aside>'

def page(lang, slug, title, desc, body):
    head, foot = (EN_HEAD, EN_FOOT) if lang == "en" else (AR_HEAD, AR_FOOT)
    brand = ('<div class="apex-brand" style="margin:0 0 12px">'
             '<img src="/en/docs/api/assets/logo.png" alt="Apex" style="height:44px;width:auto;display:block"></div>')
    if 'class="lic-body">' in body:
        body = body.replace('class="lic-body">', 'class="lic-body">' + brand, 1)
    html_out = head_for(lang, head, slug, title, desc) + '<main id="main">' + body + "</main>" + foot
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{lang}-{slug.strip('/').replace('/', '-') or 'index'}.html"
    path.write_text(html_out, encoding="utf-8")
    return path
