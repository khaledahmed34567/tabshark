"""python3 join.py <dir>: the new cover over page 1 of the printed book, and the mind maps after its last page.
   <dir> holds orca-, cover-, maps-{ar,en}.pdf and chapters-{ar,en}.txt; it writes out-{ar,en}.pdf"""
import pypdf,sys
from pypdf.generic import Fit
S=sys.argv[1]
T={"ar":("الخرايط الذهنية","الغلاف"),"en":("Mind maps","Cover")}
for l in ("ar","en"):
    w=pypdf.PdfWriter(clone_from=f"{S}/orca-{l}.pdf"); n=len(w.pages)
    cov=pypdf.PdfReader(f"{S}/cover-{l}.pdf").pages[0]; first=w.pages[0]
    # the cover is laid over the old one, so nothing that points at page 1 moves
    first.annotations  # keep
    first.merge_page(cov)
    m=pypdf.PdfReader(f"{S}/maps-{l}.pdf")
    for p in m.pages: w.add_page(p)
    par=w.add_outline_item(T[l][0],n)
    import re,subprocess
    names=open(f"{S}/chapters-{l}.txt",encoding="utf8").read().split("\n")
    for i,t in enumerate(names): w.add_outline_item(t,n+1+i,parent=par)
    w.compress_identical_objects(remove_identicals=True,remove_orphans=True)
    for p in w.pages[n:]: p.compress_content_streams()
    w.write(f"{S}/out-{l}.pdf"); print(l,n,len(w.pages))
