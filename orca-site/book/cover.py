"""The cover of the Orca book: cream sky and a still water line over a rendered scene.
   python3 cover.py <scene.png> <out dir>  -> cover-{ar,en}.html"""
import sys,base64,io,pathlib
from PIL import Image, ImageEnhance
import math
ROOT=pathlib.Path(__file__).resolve().parent.parent
src=Image.open(sys.argv[1]).convert("RGB"); out=pathlib.Path(sys.argv[2])
# grade: deep blacks at the bottom, a touch more colour
lut=[round(255*max(0,min(1,(x/255-.035)/.93))**1.22) for x in range(256)]
g=src.point(lut*3); g=ImageEnhance.Color(g).enhance(1.08)
b=io.BytesIO(); g.save(b,"JPEG",quality=93); IMG="data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()
wm=(ROOT/"site/assets/img/wordmark.svg").read_text()
F=str(ROOT/"site/fonts")+"/"
T={"ar":dict(dir="rtl",kick="لغة برمجة من تابشارك",title="الدليل الكامل",sub="من أول سطر إلى لغة كاملة",tag="سطح هادئ، قوة عميقة",ed="الإصدار الأول · 2026"),
   "en":dict(dir="ltr",kick="A programming language by TabShark",title="The Complete Guide",sub="From your first line to a whole language",tag="Calm surface. Deep power.",ed="Edition 1 · 2026")}
# the still surface: long low swells
def swell(y,amp,ph,W=1000):
    pts=[(x, y+amp*math.sin(x/150+ph)+amp*.5*math.sin(x/61+ph*2.1)) for x in range(-20,W+21,10)]
    return "M"+" L".join(f"{x} {v:.1f}" for x,v in pts)
WL=452
BOAT='''<g transform="translate(262 %d) rotate(-1.6) scale(.86)">
<ellipse cx="0" cy="26" rx="92" ry="9" fill="#06183f" opacity=".45"/>
<circle cx="63" cy="-66" r="54" fill="url(#lamp)"/>
<path d="M-104 -20 C-92 -15 -62 -9 -10 -8 C40 -7 78 -13 108 -30 C102 -2 84 20 58 24 C14 30 -44 28 -70 20 C-90 13 -100 -2 -104 -20Z" fill="#1b1830"/>
<path d="M-98 -13 C-60 -3 48 2 102 -21" fill="none" stroke="#F59E0B" stroke-width="3.6" stroke-linecap="round"/>
<path d="M-88 4 C-50 14 40 16 88 0" fill="none" stroke="#46425e" stroke-width="2" stroke-linecap="round"/>
<path d="M63 -14 C64 -34 62 -54 64 -78 C65 -86 74 -87 76 -79" fill="none" stroke="#1b1830" stroke-width="3.4" stroke-linecap="round"/>
<path d="M69 -78 C69 -80 83 -80 83 -78 L85 -62 C84 -58 68 -58 67 -62Z" fill="#FFC04D" stroke="#1b1830" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M-40 -10 C-46 -32 -40 -52 -24 -56 C-10 -59 0 -48 3 -34 L24 -26 C28 -24 27 -18 22 -18 L0 -22 L2 -9Z" fill="#2E6BFF"/>
<path d="M-40 -10 C-46 -32 -40 -52 -24 -56 C-30 -44 -30 -24 -26 -9Z" fill="#1d4fd0"/>
<path d="M-12 -10 C-4 -20 14 -20 26 -11Z" fill="#26233a"/>
<path d="M-29 -70 C-30 -83 -9 -86 -6 -72 C-5 -62 -11 -55 -18 -55 C-25 -56 -29 -62 -29 -70Z" fill="#e9b48c"/>
<path d="M-31 -68 C-35 -86 -16 -93 -7 -82 C-3 -78 -5 -74 -8 -75 C-16 -78 -20 -77 -22 -70 C-24 -64 -28 -60 -31 -68Z" fill="#1b1830"/>
<path d="M22 -14 L48 -14 L56 -34 L31 -34Z" fill="#dfe6f5" stroke="#1b1830" stroke-width="2.4" stroke-linejoin="round"/>
</g>'''%(WL-14)
for l,t in T.items():
    html=f'''<!doctype html><html lang="{l}" dir="{t['dir']}"><meta charset="utf-8"><style>
@font-face{{font-family:RB;src:url(file://{F}RB-Regular.woff2);font-weight:400}}@font-face{{font-family:RB;src:url(file://{F}RB-Bold.woff2);font-weight:700}}
@font-face{{font-family:Khalaya;src:url(file://{F}Khalaya.woff2);unicode-range:U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF}}@font-face{{font-family:Azer;src:url(file://{F}Azer-Bold.woff2);font-weight:700}}
@page{{size:419.528pt 595.276pt;margin:0}}*{{box-sizing:border-box;margin:0}}html,body{{width:419.528pt;height:595.276pt}}
.c{{position:relative;width:419.528pt;height:595.276pt;overflow:hidden;background:#F8F4EC;font-family:RB;color:#fff;-webkit-print-color-adjust:exact}}
.a{{position:absolute;inset:0;width:100%;height:100%}}
.kick{{position:absolute;top:24pt;left:30pt;right:30pt;display:flex;justify-content:space-between;color:#4A4659;font-size:8.6pt}}
.wm{{position:absolute;top:44pt;left:30pt;right:30pt;direction:ltr}}.wm svg{{width:84%;margin:0 auto;height:auto;display:block}}
.t{{position:absolute;left:30pt;right:30pt;bottom:26pt}}.t h1{{font:700 {'46pt/1.12 Khalaya' if l=='ar' else '38pt/1.05 Azer'};}}
.t p{{font-size:12pt;margin-top:7pt;color:#dce8ff}}.b{{display:flex;justify-content:space-between;margin-top:15pt;padding-top:9pt;border-top:.8pt solid #ffffff44;font-size:8.6pt;color:#c5d6f7}}.b b{{color:#FFC04D;font-weight:700}}
</style><div class="c"><svg class="a" viewBox="0 0 1000 1419" preserveAspectRatio="none"><defs>
<clipPath id="w"><path d="{swell(WL,3.2,.6)} L1020 1430 L-20 1430Z"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8F4EC"/><stop offset="1" stop-color="#F6E6CC"/></linearGradient>
<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb0ff" stop-opacity=".5"/><stop offset=".12" stop-color="#2E6BFF" stop-opacity="0"/><stop offset=".42" stop-color="#030918" stop-opacity="0"/><stop offset=".74" stop-color="#030918" stop-opacity=".84"/><stop offset="1" stop-color="#030918" stop-opacity=".95"/></linearGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#FFC04D" stop-opacity=".75"/><stop offset="1" stop-color="#FFC04D" stop-opacity="0"/></radialGradient></defs>
<rect width="1000" height="520" fill="url(#sky)"/>
<path d="{swell(WL-9,2.4,2.2)} L1020 540 L-20 540Z" fill="#9cc3f2"/>{BOAT}
<g clip-path="url(#w)"><image href="{IMG}" x="-10" y="262" width="1020" height="1448" preserveAspectRatio="xMidYMin slice"/><rect y="440" width="1000" height="980" fill="url(#v)"/></g>
<path d="{swell(WL,3.2,.6)}" fill="none" stroke="#fff" stroke-width="3.4" opacity=".9"/><path d="{swell(WL+9,2.6,1.4)}" fill="none" stroke="#bfe0ff" stroke-width="1.6" opacity=".6"/></svg>
<div class="kick"><span>{t['kick']}</span><bdi dir="ltr">orca.tabshark.cv</bdi></div><div class="wm">{wm}</div>
<div class="t"><h1>{t['title']}</h1><p>{t['sub']}</p><div class="b"><b>{t['tag']}</b><span>{t['ed']}</span></div></div></div></html>'''
    (out/f"cover-{l}.html").write_text(html,encoding="utf8")
