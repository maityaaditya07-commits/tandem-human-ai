"""Build the submission PDF.   python3 tools/pdf/make_pdf.py "your team name" """
import re, sys, pathlib, typst
here = pathlib.Path(__file__).resolve().parent
team = re.sub(r'[^a-z0-9]+', '', (sys.argv[1] if len(sys.argv) > 1 else 'teamname').lower()) or 'teamname'
root = here.parent.parent
for old in (root / 'submission').glob('redesign_*.pdf'): old.unlink()
out = root / 'submission' / f'redesign_{team}.pdf'
typst.compile(str(here / 'redesign.typ'), output=str(out), root=str(root), font_paths=[str(here / 'fonts')], ignore_system_fonts=True)
print(out.name, out.stat().st_size // 1024, 'KB')
