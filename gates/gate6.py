"""Gate 6: the finished entry against every line of the brief (docs/1-requirements.md)."""
import json, pathlib, re, subprocess, sys, unicodedata
root = pathlib.Path(__file__).resolve().parent.parent; R = []
check = lambda n, ok, d='': R.append((n, bool(ok), str(d)))
run = lambda *c: subprocess.run(c, cwd=root, capture_output=True, text=True)
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as ex: g2, g3, g4, g5 = ex.map(lambda c: run(*c), [('node', 'gates/gate2.mjs'), ('node', 'gates/gate3.mjs'), (sys.executable, 'gates/gate4.py', '-v'), (sys.executable, 'gates/gate5.py', '-v')])
for n, g in (('2', g2), ('3', g3), ('4', g4), ('5', g5)): check(f'gate {n} still passes', g.returncode == 0, (g.stdout.strip().splitlines() or [''])[-1])
names = sorted(p.name for p in (root / 'submission').iterdir() if not p.name.startswith('.')); check('R1 R2 R7 submission/ holds one PDF and one video, nothing else', len(names) == 2 and re.fullmatch(r'redesign_[a-z0-9]+\.pdf', names[0]) and names[1].endswith('.mp4'), names)
out = g4.stdout; check('R3 500 words or fewer', 'pass 500 words' in out); check('R4 background and rationale, claims verified', 'pass has background' in out and 'pass has rationale' in out and out.count('matches the verified wording') == 5)
check('R5 sketches and journeys', len(list((root / 'sketches').glob('*.svg'))) >= 5 and 'pass has journeys' in out)
rec = (root / 'docs/gates.md').read_text(); m = re.search(r'Browser checks: (\d+) of (\d+)', rec); check('R6 the last browser run passed in full', m and m[1] == m[2], m and m[0])
check('R7 video under five minutes', 'pass shorter than five minutes' in g5.stdout)
pdf = ' '.join(__import__('pypdfium2').PdfDocument(str(root / 'submission' / names[0]))[i].get_textpage().get_text_range() for i in range(4)); check('R8 no localhost address offered to judges', 'localhost' not in pdf)
check('R9 AI tools disclosed in the PDF and the video', 'Claude' in pdf and 'ElevenLabs' in pdf and 'ElevenLabs' in (root / 'tools/video/timing.py').read_text())
shown = pdf + (root / 'prototype/js/film.js').read_text() + (root / 'prototype/index.html').read_text() + (root / 'prototype/js/content.js').read_text(); check('R10 R11 no watermark, logo or institution', not re.search(r'watermark|\blogo\b|IISc|Indian Institute', shown))
check('R12 duties for both sides', re.search(r'AI: say when guessing', pdf) and re.search(r'You: decide', pdf)); check('R13 appearance, function and content', all(w in pdf for w in ('Appearance', 'Function', 'Content')))
check('R14 shows the new, does not complain about today', not re.search(r"today['’]s AI|chatbots|problem with", pdf)); demo = (root / 'docs/3-demo-and-questions.md').read_text(); check('R15 demo script and a way to restart', 'Two-minute demo' in demo and 'Start again' in demo)
content = (root / 'prototype/js/content.js').read_text(); labels = re.findall(r'\*\*?([^*|]+)\*\*', demo)
for b in ('Plan my essay', 'Ride with me', 'Let’s go', 'Check this', 'Say who wrote it', 'Move on', 'Add it to the claim', 'Start again', 'A friend has gone quiet', 'I saw this', 'I guessed this', 'What could the reasons be?', 'I’m done writing', 'Pause motion', 'Next'): check(f'demo script button exists: {b}', b in content and b.replace('’', "'") in demo)
own = [p for p in root.rglob('*') if p.is_file() and p.suffix in ('.md', '.js', '.mjs', '.py', '.html', '.css', '.json', '.typ', '.svg', '.sh') and '.claude' not in p.parts and 'axe' not in p.name and 'vendor' not in p.parts]
leak = [f'{p.relative_to(root)}' for p in own if re.search(r'@gmail|lakshmi|adityamaity|/private/tmp', p.read_text(errors='ignore')) and p.name != 'gate6.py' and p.name != 'gate4.py']; check('no personal details or temporary paths in any file', not leak, leak)
bad = [r for r in R if not r[1]]
for n, ok, x in R:
    if not ok or '-v' in sys.argv: print('pass' if ok else 'FAIL', n, f'({x})' if x else '')
print(f'Gate 6: {len(R) - len(bad)}/{len(R)} checks passed'); sys.exit(bool(bad))
