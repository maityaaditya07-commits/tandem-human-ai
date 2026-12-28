#set document(title: "Tandem: redesign the human–AI experience", author: ())
#let you = rgb("#FFE53D")
#let ai = rgb("#7FD4F7")
#let both = rgb("#7FBE3B")
#set page(width: 297mm, height: 210mm, margin: (x: 15mm, top: 13mm, bottom: 12mm))
#set text(font: "Tandem Half", size: 14.5pt, fill: black, hyphenate: false, lang: "en")
#set par(leading: 0.6em, spacing: 0.75em)
#let h(body, size: 27pt) = block(below: 0.62em, text(size: size, weight: "bold", tracking: -0.2pt, body))
#let sub(body) = block(below: 0.7em, text(size: 17pt, weight: "bold", body))
#let slab(fill, voice, body) = block(fill: fill, radius: 2.5mm, inset: (x: 4.5mm, y: 3.6mm), width: 100%, text(font: voice, body))
#let s(n) = super(typographic: false, size: 0.62em, n)

// ---------- 1. The rule ----------
#page(margin: 0mm)[
  #let H = 120mm
  
  #place(top + left, dy: 24mm, rect(width: 99mm, height: H, fill: ai))
  #place(top + left, dx: 99mm, dy: 24mm, rect(width: 99mm, height: H, fill: both))
  #place(top + left, dx: 198mm, dy: 24mm, rect(width: 99mm, height: H, fill: you))
  #place(top + left, dx: 13mm, dy: 7.5mm, text(size: 32pt, weight: "bold", tracking: -0.8pt)[Tandem])
  #place(top + left, dx: 93.5mm, dy: 7mm, image("../../sketches/0-bike.svg", width: 110mm))
  #place(top + left, dx: 13mm, dy: 114mm, box(width: 78mm, height: 24mm, align(bottom, par(leading: 0.5em, text(font: "Tandem Linear", size: 27pt, weight: "bold", tracking: -0.6pt)[AI writes\ in blue.]))))
  #place(top + left, dx: 104mm, dy: 82mm, box(width: 90mm, height: 56mm, align(bottom, par(leading: 0.5em, text(size: 32pt, weight: "bold", tracking: -0.8pt)[Nothing turns\ green until\ we’ve both\ said yes.]))))
  #place(top + left, dx: 211mm, dy: 114mm, box(width: 80mm, height: 24mm, align(bottom, par(leading: 0.5em, text(font: "Tandem Casual", size: 27pt, weight: "bold", tracking: -0.6pt)[You write\ in yellow.]))))
  #place(top + left, dx: 13mm, dy: 151mm, box(width: 273mm, text(size: 13.6pt, grid(columns: (1fr, 1fr, 1fr), gutter: 11mm,
    [#sub[Background]
      In experiments with 2,405 people, sycophantic AI left them surer they were right and less willing to repair conflicts, yet they preferred it.#s[1] So here, agreement is something both sides must give, in plain sight.],
    [#sub[Rationale]
      Writing or accepting a line is a yes. The AI can’t say yes to what it can’t confirm, so guesses stay in fog. When it disagrees, your line stays yellow. Green means agreed, not true.],
    [#sub[The deal]
      *AI:* say when guessing, say when disagreeing, hand over when asked. \
      *You:* decide, check the fog, say what you know and what you’re guessing.]))))
]

// ---------- 2. The redesign ----------
#h[The redesign]
#grid(columns: (1.5fr, 1fr), gutter: 10mm,
  image("../../sketches/3-page.svg", width: 100%),
  stack(spacing: 6mm,
    [#sub[Appearance] No chat log. One shared page in two inks, above a road showing who did what.],
    [#sub[Function] Choose who pedals. Change gear anytime. “Just tell me” is always welcome.],
    [#sub[Content] The AI marks its doubts, offers one thing you left out, then gets off.],
    [#sub[Why show doubt?] In a 404-person study, an AI that sometimes said “I’m not sure” left people more accurate than one voicing no doubt.#s[2]]))
#v(1fr)
#grid(columns: (1.75fr, 1fr), gutter: 14mm, align: horizon,
  image("../../sketches/2-gears.svg", width: 100%),
  image("../../sketches/1-rule.svg", width: 100%))

// ---------- 3. Two journeys ----------
#pagebreak()
#h[Two journeys]
#v(1mm)
#sub[Planning an essay]
#image("../../sketches/4-journey-essay.svg", width: 100%)
#v(-1mm)
#block(width: 94%)[A famous Gutenberg quote arrives in fog. The earliest source we found was written 400 years later. Credit that writer, or cut it.]
#v(1fr)
#sub[A friend goes quiet]
#image("../../sketches/5-journey-chair.svg", width: 100%)
#v(-1mm)
#block(width: 94%)[Across 25 experiments, imagining someone’s perspective didn’t reliably help; asking them, tested in the last, did.#s[3] So the AI won’t pick a side or invent hers. It helps you ask.]

// ---------- 4. The prototype ----------
#pagebreak()
#h[The prototype]
#let shot(f) = block(stroke: 1.4pt + black, radius: 2.5mm, clip: true, width: 100%, image(f, width: 100%))
#grid(columns: (1.72fr, 1fr), gutter: 5mm, shot("hero.jpg"), stack(spacing: 5mm, shot("fog.jpg"), shot("goodbye.jpg")))
#v(1fr)
#grid(columns: (1fr, 1.12fr, 1fr), gutter: 10mm,
  [#sub[It works] A ride you scroll through, then two working scenarios. Replies are prepared, not live AI, and its effect on people is untested.],
  [#sub[What’s new] Others have compared AI to tandems, and HaLLMark already colours AI writing.#s[4] We add a yes from both sides, and fog only another person can clear.],
  [#sub[AI tools used] Claude, with the ScrollCraft skill: research, design, code, sketches, writing. ElevenLabs: narration.])
#v(1fr)
#text(size: 11.5pt)[#s[1]Cheng, Science 2026 #sym.space.quad #s[2]Kim, FAccT 2024 #sym.space.quad #s[3]Eyal, JPSP 2018 #sym.space.quad #s[4]Hoque, CHI 2024]
