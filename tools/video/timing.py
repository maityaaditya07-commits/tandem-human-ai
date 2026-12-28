"""Split the narration at its long pauses, line the captions up with the short ones, and lay out the soundtrack."""
import json, re, subprocess, sys, wave, pathlib
import numpy as np
here = pathlib.Path(__file__).parent; out = pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True)
SR, LEAD = 44100, 0.25
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', here/'narration.mp3', '-ac', '1', '-ar', str(SR), out/'n.wav'], check=True)
with wave.open(str(out/'n.wav')) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', here/'narration.mp3', '-af', 'silencedetect=noise=-38dB:d=0.28', '-f', 'null', '-'], capture_output=True, text=True).stderr
sil = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', log)), map(float, re.findall(r'silence_end: ([\d.]+)', log))))
story = json.loads((here/'narration.json').read_text()); gaps = [s for s in sil if s[1]-s[0] > 1.4]
assert len(gaps) == len(story)-1, (len(gaps), len(story))
starts = [0]+[g[1]-0.04 for g in gaps]; ends = [g[0]+0.12 for g in gaps]+[len(a)/SR]
extra = {'write': 3.0, 'leave': 2.0, 'close': 4.0, 'check': 1.3, 'evidence': 1.0}
plan, track, t = [], [], 0.0
for (sid, text), s, e in zip(story, starts, ends):
    d = e-s; parts = re.findall(r'[^.]+\.', text); inner = [x for x in sil if x[0] > s+0.3 and x[1] < e-0.2]
    n = np.cumsum([len(p) for p in parts])/len(text); cuts = []
    for frac in n[:-1]:
        want = s+d*frac; free = [x for x in inner if not cuts or x[1] > cuts[-1]+0.4]
        best = min(free, key=lambda x: abs((x[0]+x[1])/2-want), default=None); cuts.append(best[1]-0.08 if best and abs(best[1]-want) < 1.6 else want)
    b = [s]+cuts+[e]; total = LEAD+d+extra.get(sid, 0.9)
    credit = [dict(text='Made with Claude (Anthropic). Voice: ElevenLabs.', **{'from': round(LEAD+d+0.5, 3), 'to': 99})] if sid == 'close' else []
    plan.append(dict(id=sid, speech=round(d+LEAD, 3), total=round(total*30)/30, captions=[dict(text=p.strip(), **{'from': round(LEAD+b[i]-s, 3), 'to': round(LEAD+b[i+1]-s, 3)}) for i, p in enumerate(parts)] + credit))
    total = plan[-1]['total']; seg = np.zeros(round(total*SR), np.int16); clip = a[int(s*SR):int(e*SR)]; o = int(LEAD*SR); seg[o:o+len(clip)] = clip[:len(seg)-o]; track.append(seg); plan[-1]['at'] = round(t, 3); t += total
with wave.open(str(out/'track.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.concatenate(track).tobytes())
(out/'timing.json').write_text(json.dumps(plan, ensure_ascii=False, indent=1)); print(round(t, 1), 'seconds')
for p in plan: print(p['id'], p['speech'], p['total'], [(c['from'], c['text'][:26]) for c in p['captions']])
