"""python3 recover.py <book.pdf> <cover.pdf> <out.pdf>: a new cover in place of page 1. The page itself stays, so no link to it moves."""
import pypdf,sys
from pypdf.generic import NameObject,DictionaryObject
b,c,o=sys.argv[1:]
w=pypdf.PdfWriter(clone_from=b); p=w.pages[0]; n=len(w.pages)
if "/Contents" in p: del p["/Contents"]
p[NameObject("/Resources")]=DictionaryObject(); p.merge_page(pypdf.PdfReader(c).pages[0]); p.compress_content_streams()
w.compress_identical_objects(remove_identicals=True,remove_orphans=True); w.write(o)
assert len(pypdf.PdfReader(o).pages)==n; print(o,n)
