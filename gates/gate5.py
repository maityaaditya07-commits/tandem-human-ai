"""Gate 5: the walkthrough video. Needs ffmpeg and ffprobe."""
import json, pathlib, re, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent; f = root / 'submission/tandem_walkthrough.mp4'
R = []; check = lambda n, ok, d='': R.append((n, bool(ok), str(d)))
info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', f], capture_output=True, text=True).stdout)
v = next(s for s in info['streams'] if s['codec_type'] == 'video'); a = next(s for s in info['streams'] if s['codec_type'] == 'audio'); dur = float(info['format']['duration'])
check('shorter than five minutes', dur < 300, f'{dur:.1f} s'); check('plays everywhere: H.264, 8-bit, AAC', v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p' and a['codec_name'] == 'aac')
check('full HD', (v['width'], v['height']) == (1920, 1080)); check('sound lasts as long as the picture', abs(float(v['duration']) - float(a['duration'])) < 0.3, f"{v['duration']} / {a['duration']}")
check('small enough to upload (under 100 MB)', f.stat().st_size < 100e6, f'{f.stat().st_size / 1e6:.1f} MB')
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-vf', 'blackdetect=d=0.1:pic_th=0.9,freezedetect=n=0.0005:d=6', '-af', 'silencedetect=noise=-45dB:d=5,ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
check('every frame decodes', 'Error' not in log and 'corrupt' not in log); check('no black frames', 'black_start' not in log); check('the picture never sits still for more than 6 seconds', 'freeze_start' not in log, re.findall(r'freeze_start: ([\d.]+)', log)); check('no long silence', not [x for x in re.findall(r'silence_start: ([\d.]+)', log) if float(x) < dur - 6])
tail = log[log.rfind('Summary:'):]; lufs = float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail)[1]); peak = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail)[1])
check('comfortable loudness', -18 <= lufs <= -14 and peak <= -0.9, f'{lufs} LUFS, peak {peak}')
story = ' '.join(t for _, t in json.loads((root / 'tools/video/narration.json').read_text()))
check('the narration says replies are prepared', 'written in advance' in story); check('the narration does not promise what we have not measured', not re.search(r'proven|improves?|better than|smarter|first ever|nobody has|revolution', story, re.I)); check('no address on this computer is mentioned', 'localhost' not in story)
bad = [r for r in R if not r[1]]
for n, ok, x in R:
    if not ok or '-v' in sys.argv: print('pass' if ok else 'FAIL', n, f'({x})' if x else '')
print(f'Gate 5: {len(R) - len(bad)}/{len(R)} checks passed; {dur:.0f} seconds'); sys.exit(bool(bad))
