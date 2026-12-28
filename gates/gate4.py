"""Gate 4: the submission PDF against the brief. Needs pypdfium2 and pillow."""
import json, pathlib, re, sys
import pypdfium2 as pdfium
root = pathlib.Path(__file__).resolve().parent.parent
R = []; check = lambda n, ok, d='': R.append((n, bool(ok), str(d)))
pdfs = sorted((root / 'submission').rglob('*.pdf')); check('exactly one PDF in submission/', len(pdfs) == 1, [p.name for p in pdfs])
f = pdfs[0]; check('named redesign_<team>', re.fullmatch(r'redesign_[a-z0-9]+\.pdf', f.name), f.name)
check('small enough to email (under 10 MB)', f.stat().st_size < 10e6, f'{f.stat().st_size // 1024} KB')
d = pdfium.PdfDocument(str(f)); pages = [p.get_textpage().get_text_range() for p in d]; text = re.sub(r'\s+', ' ', ' '.join(pages))
W = lambda t: [w for w in t.split() if re.search(r'\w', w)]
s = json.loads((root / 'tools/pdf/screenshot_words.json').read_text())
shots = sum(len(W(s[k])) for k in ('hero', 'fog', 'goodbye'))
total = len(W(text)) + shots
check('500 words or fewer, counting sketch labels and words inside pictures', total <= 500, f'{len(W(text))} in text and sketches + {shots} in pictures = {total}')
for n, t in {'background': 'Background', 'rationale': 'Rationale', 'appearance': 'Appearance', 'function': 'Function', 'content': 'Content', 'journeys': 'Two journeys', 'prototype': 'The prototype', 'duties for both sides': 'The deal', 'AI tools': 'AI tools used'}.items(): check(f'has {n}', t in text)
for tool in ('Claude', 'ScrollCraft', 'ElevenLabs'): check(f'{tool} is disclosed', tool in text)
check('says replies are prepared and the effect is untested', 'not live AI' in text and 'untested' in text)
check('admits earlier tandem comparisons and HaLLMark', 'Others have compared AI to tandems' in text and 'HaLLMark' in text)
facts = {x['id']: x for x in json.loads((root / 'docs/facts.json').read_text())['facts']}
claims = {'R4': (r'2,405 people.*surer they were right and less willing to repair conflicts, yet they preferred', '2,405'), 'R6': (r'404-person study.*sometimes said “I’m not sure” left people more accurate than one voicing no doubt', '404-person'), 'R3': (r'25 experiments, imagining someone’s perspective didn’t reliably help; asking them, tested in the last, did', '25 experiments'), 'R7': (r'HaLLMark already colours AI writing', 'HaLLMark'), 'H7': (r'earliest source we found was written 400 years later', 'about 400 years')}
for i, (rx, key) in claims.items(): check(f'claim {i} matches the verified wording', re.search(rx, text) and key in facts[i]['wording'], facts[i]['wording'][:60])
nums = set(re.findall(r'\b\d[\d,]{1,}\b', text)) - {'2,405', '404', '25', '400', '2026', '2024', '2018'}; check('no other numbers have slipped in', not nums, nums)
check('no localhost, file path, email or placeholder', not re.search(r'localhost|127\.0|/Users/|@|lorem|TODO|teamname', text, re.I))
check('no watermark or institution named', not re.search(r'watermark|confidential|draft|IISc|university|institute', text, re.I))
check('every page is landscape A4', all(abs(p.get_width() - 841.9) < 1 and abs(p.get_height() - 595.3) < 1 for p in d), len(d))
# nothing may touch the paper's edge except the ink on page 1
for i, p in enumerate(d):
    im = p.render(scale=1).to_pil().convert('L'); w, h = im.size; e = [im.getpixel((x, y)) for x in range(w) for y in (3, h - 4)] + ([] if i == 0 else [im.getpixel((x, y)) for y in range(h) for x in (3, w - 4)])
    check(f'page {i+1}: nothing runs off the paper', min(e) > 250)
m = d.get_metadata_dict(); check('no personal details in the file’s properties', not m.get('Author'), {k: v for k, v in m.items() if v})
bad = [r for r in R if not r[1]]
for n, ok, x in R:
    if not ok or '-v' in sys.argv: print('pass' if ok else 'FAIL', n, f'({x})' if x else '')
print(f'Gate 4: {len(R) - len(bad)}/{len(R)} checks passed; {total} words'); sys.exit(bool(bad))
