# What each stage had to pass
No stage began until the one before it passed completely.

| Gate | What was checked | Result |
|---|---|---|
| 1. Facts | 17 facts found at their source, then attacked by a second checker. 12 held as first written; 5 were reworded and checked again | 86 of 86 |
| 2. Design | Coverage of the brief, wording, colour contrast, sketches. Then three outside critics, whose findings became permanent checks | 65 of 65 |
| 3. Prototype | 101 unit tests, including 4,000 random rides. 20 faults planted on purpose, all caught. Two reviewers and a verifier; every confirmed defect fixed | 38 of 38 |
| | Browser checks: 958 of 958 (four screen sizes, every scroll scene, accessibility rules, random pressing) | |
| 4. PDF | Word count, claims against verified facts, layout, disclosure | 32 of 32 |
| 5. Video | Length, format, sound, no stalls or black frames, wording | 13 of 13 |
| 6. The brief | All 15 requirements, against the finished files | 33 of 33 |

## Run them again
Gate 1 needs the internet. Gates 4 to 6 need Python with `pypdfium2` and `pillow`; gate 5 also needs ffmpeg.
```bash
node gates/gate1.mjs
```
```bash
node gates/gate2.mjs
```
```bash
node gates/gate3.mjs
```
```bash
python3 gates/gate6.py -v
```
Browser checks: run the prototype, then open http://localhost:4173/tests/browser/

## What these checks cannot tell you
- Whether people think or behave differently with Tandem. Nobody has been tested with it.
- How the judges weigh things: the brief gives no criteria.
- Whether words inside sketches count towards the 500. All of them are counted here, to be safe.
- One link in Gate 1 (Princeton) was opened in a browser, because the site's certificate stops command-line tools.
