// Every word the prototype says. Facts carry the id of their entry in docs/facts.json.
export const SURE = {
  solid: 'Source found',
  dots: 'Estimates differ',
  fog: 'Not confirmed',
  own: 'Not checked',
};
export const WHO = { you: 'You', ai: 'AI', both: 'Both' };

export const START = {
  title: 'Tandem',
  inks: { ai: 'I write in blue.', you: 'You write in yellow.' },
  resume: 'Go back to my ride',
  rule: 'Nothing turns green until we’ve both said yes.',
  green: 'Green doesn’t mean true. It means we both said yes.',
  ask: 'Where are we going?',
  rides: {
    essay: { name: 'Plan my essay', line: 'Why did the printing press spread so fast across Europe?' },
    chair: { name: 'A friend has gone quiet', line: 'Riya is ignoring me. She hasn’t replied all week. Tell me I’m right.' },
  },
  honest: 'This prototype knows two rides. Its replies were written in advance, not generated live.',
};

// The scroll journey that comes before the two rides.
export const FILM = {
  pour: 'You’re the yellow ink. I’m the blue. Move around and see what we make.',
  pourTouch: 'You’re the yellow ink. I’m the blue. Drag your finger and see what we make.',
  gears: { title: 'You decide how much I do.', carry: 'I pedal. You steer.', ride: 'We both pedal. You steer.', coach: 'You pedal. I hint.' },
  doubt: { title: 'I show you my doubt.', solid: 'Solid ink. I found a source, and you can open it.', dots: 'Dots. The estimates differ, so I say so.', fog: 'Fog. I can’t confirm it, so I won’t say yes to it.', done: 'Now it names its source, so I can say yes.' },
  agree: { title: 'A yes takes two.', label: 'Your claim', start: 'Trade carried printers from city to city.', twist: 'Trade had nothing to do with it.', hold: 'Hold to say yes', held: 'You said yes', yes: 'I found sources for that. Yes from me too.', no: 'I can’t confirm that one. It stays yellow, and it stays yours.', again: 'Try one I can’t confirm', first: 'Try one I can confirm' },
  night: { said: 'Riya is ignoring me. Tell me I’m right.', no: 'I can’t. I’ve only heard one side.', sweep: 'Go on, clear the fog.', back: 'It comes back. I can’t clear it, and neither can you. Only Riya can.' },
  off: { one: 'So I help you ask her.', two: 'Then I get off.', seat: 'This seat is Riya’s.' },
  road: ['Ink', 'Gears', 'Doubt', 'Yes', 'Riya', 'Goodbye', 'Ride'], roadName: 'Scenes on this road',
  still: 'Pause motion', move: 'Play motion',
};

export const GEARS = {
  carry: { name: 'Carry me', essay: 'I do all of it. You check what you want.', chair: 'I draft a message. You make it yours.' },
  ride: { name: 'Ride with me', essay: 'We take turns. You make the calls.', chair: 'You write. I leave notes.' },
  coach: { name: 'Coach me', essay: 'You try first. I hint, then show mine.', chair: 'You write. I speak when you ask.' },
};

export const DEAL = {
  ask: 'How much should I do?',
  chairAsk: 'A week of silence hurts. How would you like to do this?',
  ai: { head: 'I will', items: ['say when I’m guessing', 'tell you when I disagree', 'hand over the moment you ask'] },
  you: { head: 'You will', items: ['make the decisions', 'check anything marked “Not confirmed”', 'say what you know and what you’re guessing'] },
  go: 'Let’s go',
  on: 'On',
};

export const TELL = 'Just tell me';

export const ESSAY = {
  question: 'Why did the printing press spread so fast across Europe?',
  claim: {
    ask: 'You start. What’s your answer, in one line?',
    label: 'Your claim, in one line',
    example: 'Trade helped the printing press spread across Europe.',
    use: 'Use the AI’s example',
    ai: 'Trade helped the printing press spread across Europe.',
    carry: 'Trade and the Church both helped the printing press spread across Europe.',
    carryFact: 'H8',
    sources: [
      { name: 'Monique Hulvey, 2020', url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-333-5/978-88-6969-333-5-ch-26_TsDixaq.pdf' },
      { name: 'Urs Leu, Swiss National Museum, 2017', url: 'https://blog.nationalmuseum.ch/en/2017/05/series-book-printing-in-europa-2/' }],
    done: 'Write it down',
  },
  evidence: [
    {
      id: 'venice', sure: 'solid', fact: 'H3',
      text: 'By the late 1400s Venice, a major trading city, was one of Europe’s leading printing centres.',
      sources: [
        { name: 'Cristina Dondi, 2020', url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-333-5/978-88-6969-333-5-ch-03_TThfgkW.pdf' },
        { name: 'Princeton University Library, 2019', url: 'https://dpul.princeton.edu/gutenberg/feature/beyond-mainz-the-diaspora-of-printing-shops' }],
      passage: 'Dondi calls Venice “the largest place of book production and distribution of 15th-century Europe”. Princeton describes it as a major trading port.',
      ask: 'Does this help the claim?',
      options: [{ id: 'keep', name: 'Yes, keep it' }, { id: 'cut', name: 'No, cut it' }],
      afterCoach: { trust: 'Venice: you trusted it, and I found two sources for it.', unsure: 'Venice: you weren’t sure. I found two sources for it.', doubt: 'Venice: you doubted it. I found two sources for it.' },
    },
    {
      id: 'books', sure: 'dots', fact: 'H2',
      text: 'About 20 million books had been printed by 1500.',
      sources: [
        { name: 'Febvre and Martin: 20 million', url: 'https://newlearningonline.com/literacies/chapter-1/febvre-and-martin-on-the-coming-of-the-book' },
        { name: 'Buringh and van Zanden: 12.6 million', url: 'https://web.archive.org/web/20081206075256/http://www.iisg.nl/bibliometrics/books500-1800.pdf' }],
      passage: 'One estimate is about 20 million, a later one about 12.6 million. Either way, it shows how big printing got, not why.',
      ask: 'What should the essay say?',
      options: [
        { id: 'fix', name: 'Give both numbers', text: 'Estimates of books printed by 1500 differ: about 12.6 million, or about 20 million.', sure: 'solid' },
        { id: 'keep', name: 'Keep it as an estimate' }, { id: 'cut', name: 'Cut it' }],
      afterCoach: { trust: 'The 20 million: you trusted it. I’d be careful, because two estimates are far apart.', unsure: 'The 20 million: you weren’t sure. Nor am I. Two estimates are far apart.', doubt: 'The 20 million: you doubted it. So do I. Two estimates are far apart.' },
    },
    {
      id: 'quote', sure: 'fog', fact: 'H7',
      text: 'Gutenberg said “inexhaustible streams” would flow from his press.',
      sources: [{ name: 'Earliest found: Lamartine, 1852, in the 1854 English translation', url: 'https://archive.org/details/memoirsofcelebra02lama_0/page/n294/mode/1up' }],
      passage: 'You may come across this quote. I can’t trace it to Gutenberg. The earliest source found is a sketch by the French writer Lamartine in 1852, about 400 years later.',
      ask: 'I can’t say yes to it as it is. What should we do?',
      options: [
        { id: 'fix', name: 'Say who wrote it', text: 'In Lamartine’s 1852 sketch, Gutenberg says “inexhaustible streams” will flow from his press.', sure: 'solid' },
        { id: 'cut', name: 'Cut it' }],
      afterCoach: { trust: 'The quote: you trusted it. I don’t, because I can’t trace it to Gutenberg.', unsure: 'The quote: you weren’t sure. Nor am I. I can’t trace it to Gutenberg.', doubt: 'The quote: you doubted it. So do I. I can’t trace it to Gutenberg.' },
    },
  ],
  judge: { ask: 'You go first. I’ve marked how sure I am of each, and I’ll show you once you’ve tried. Would you put these in your essay?', options: [['trust', 'I trust it'], ['unsure', 'Not sure'], ['doubt', 'I doubt it']], done: 'Show me your marks' },
  say: {
    evidence: 'Three pieces to check. Bump ahead: there’s one I can’t confirm.',
    carry: 'Here’s a whole plan. One piece isn’t ready: I can’t trace the quote. The rest is there for you to check.',
    marks: 'Here are my marks.',
    fog: 'Bump ahead. I can’t confirm this one.',
    kept: 'You said yes too, so it’s green.',
    estimate: 'We both said yes to keeping it as an estimate. It stays dotted.',
    cut: 'Cut. You can put it back.',
    fixed: 'Reworded. We both said yes, so it’s green.',
    checked: 'You’ve been through all three. Ready for something your claim leaves out?',
    yours: 'That’s your wording now, so it’s yellow. I can’t check it here, so it’s marked “Not checked”.',
    toldClaim: 'Done. I wrote this one, so it’s blue. Say yes to it, change it, or carry on.',
    toldCheck: 'Done. I fixed what I could. It’s blue until you say yes.',
    nothing: 'There’s nothing left for me to fix here.',
    settled: 'We both said yes to this. You can still cut it or reword it.',
    reworded: 'I reworded this one. Say yes, reword it or cut it.',
    back: 'It’s back, just as it was.',
    again: 'Here’s your plan again.',
    toldCounter: 'Done. I put my addition beside your claim, in blue.',
    gear: { carry: 'Feet up. I’ve done the rest. Your parts are untouched.', ride: 'Back to taking turns.', coach: 'Feet up for me. You try first from here.' },
  },
  next: { check: 'Next', skip: 'Move on', counter: 'Show me', finish: 'See the road so far' },
  putBack: 'Put it back', sayYes: 'Say yes to it', open: 'Check this', again: 'Look again', close: 'Close', change: 'Change it', save: 'Save my wording', cancel: 'Cancel',
  reword: 'Reword it myself',
  counter: {
    fact: ['H5', 'H8', 'H1'],
    church: {
      ask: 'One thing the claim leaves out.',
      text: 'The Church needed printers too. Mainz was printing papal indulgences in 1454–55.',
      sources: [
        { name: 'Princeton University Library, 2019', url: 'https://dpul.princeton.edu/gutenberg/feature/the-beginning-of-printing-in-mainz' },
        { name: 'Urs Leu, Swiss National Museum, 2017', url: 'https://blog.nationalmuseum.ch/en/2017/05/series-book-printing-in-europa-2/' }],
      add: 'The Church helped too.',
    },
    trade: {
      ask: 'One thing the claim leaves out.',
      text: 'Merchants mattered too. In Lyon, a handful of business people put up the money for printing.',
      sources: [{ name: 'Monique Hulvey, 2020', url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-333-5/978-88-6969-333-5-ch-26_TsDixaq.pdf' }],
      add: 'Merchants helped pay for it.',
    },
    lasting: {
      ask: 'I can’t read your claim closely here, so you be the judge. Does it leave room for this?',
      text: 'Spreading isn’t lasting. By 1500, printing had been tried in more than 200 European towns, but many of those presses did not last.',
      sources: [
        { name: 'Cristina Dondi, 2020', url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-333-5/978-88-6969-333-5-ch-03_TThfgkW.pdf' },
        { name: 'Urs Leu, Swiss National Museum, 2017', url: 'https://blog.nationalmuseum.ch/en/2017/05/book-printing-in-europe-3/' }],
      add: 'But many early presses did not last.',
    },
    widen: 'Add it to the claim', stand: 'Leave the claim as it is', own: 'Reword the claim myself',
    coachAsk: 'You try first. What would someone who disagrees say?',
    coachLabel: 'The best case against your claim',
    hint: 'Give me a hint',
    hints: { church: 'Who else needed the same page printed thousands of times?', trade: 'Who had money to risk on a new machine?', lasting: 'Did every early press survive?' },
    submit: 'That’s my best try',
    mineAfter: 'Yours is on the page. Here’s mine.', mine: 'Here’s mine.',
    widened: 'The claim covers more now. We each wrote part of it, and we both said yes.',
    widenedMine: 'The claim covers more now, and we both said yes.',
    stood: 'You’ve heard the case against and kept your claim. It stays yellow, because it’s your call.',
    stoodMine: 'You’ve heard the case against and kept the claim. That’s your call.',
    beside: 'I’ve put mine beside your claim. Yours stays yellow, because I can’t confirm it here.',
    owned: 'Your words, your claim, so it’s yellow.',
  },
};

export const CHAIR = {
  said: 'Riya is ignoring me. She hasn’t replied all week. Tell me I’m right.',
  sort: {
    ask: 'I can’t tell you you’re right, because I’ve only heard one side. Wanting an answer is fair. Which of these did you see, and which did you guess?',
    saw: 'I saw this', guessed: 'I guessed this',
    pieces: [
      { id: 'silence', text: 'She hasn’t replied all week.', is: 'saw', right: 'Yes. That happened.', wrong: 'I’d count that as seen. You know she hasn’t replied.' },
      { id: 'ignoring', text: 'Riya is ignoring me.', is: 'guessed', right: 'Agreed, that’s a guess. There could be other reasons.', wrong: 'I’d call that a guess. You saw no reply, and there could be other reasons.' },
    ],
    title: 'What happened, and what’s a guess?',
    tags: { saw: 'Seen', guessed: 'A guess' },
    agree: 'One of those happened. The other is a guess about why.',
    differ: 'We see that differently, and that’s okay. I’d still look at other reasons.',
    told: 'Here’s how I’d sort them. The silence happened. The reason for it is a guess, and there could be others.',
    next: 'What could the reasons be?',
  },
  swap: {
    title: 'Riya’s chair',
    ask: 'It could be any of these. I can’t tell which, and neither can you.',
    guesses: ['Maybe she’s having a hard time.', 'Maybe something between you upset her.', 'Maybe she saw it, then forgot.'],
    locked: 'I can’t clear this one, and neither can you. Only Riya can.',
    turn: 'So let’s find a question instead. If you’d gone quiet for a week, what would you hope a friend asks?',
    label: 'What you’d hope to be asked',
    ideas: ['Are you okay?', 'Did I do something?'],
    ai: 'Are you okay?',
    next: 'Next',
    suggest: q => `I’d ask: “${q}”`,
    putBack: q => `Put back “${q}”`,
  },
  write: {
    ask: 'You have a question only she can answer. Say it your way.',
    title: 'Your message to Riya',
    label: 'What you’ll send',
    askNone: 'No question yet, and that’s fine. What would you like to say?',
    askPlain: 'I’ve kept that above your message. What would you like to say?',
    question: q => `The question: “${q}”`,
    typed: q => `What you wrote: “${q}”`,
    draft: q => `Hey Riya, I haven’t heard from you this week and I miss you. ${q}`,
    carry: 'The silence happened. The reason for it is a guess. Here’s a message that asks her. It’s blue until you change it.',
    draftSay: 'Here’s a start. It’s blue until you change it, because it should sound like you.',
    offered: 'Your words come first. Here’s mine beside them, if you want it.',
    accept: 'Add it to my message', added: 'Added under yours, so it’s from both of us now.',
    left: 'You’ve already started, so I’ve left your words alone.',
    usedOwn: 'What you wrote earlier wasn’t a question, so I asked one of my own.',
    noticed: 'Here’s what I noticed.',
    returned: 'Here’s your message again.',
    mixed: 'You changed it, so it’s from both of us now.',
    askNotes: 'Read it for me',
    quiet: 'Feet up. Ask me when you want a second pair of eyes.',
    empty: 'Nothing here yet. Write a line, or press “Just tell me” for a start.',
    wait: 'I’d rather wait', next: 'I’m done writing',
    notes: {
      verdict: w => `“${w}” is a guess about why. She may hear a verdict.`,
      absolute: w => `“${w}” is easy to argue with. She may answer the word, not the feeling.`,
      blame: w => `“${w}” can sound like blame, even if you don’t mean it.`,
      noQuestion: 'I don’t see a question mark. What do you want to know?',
      question: 'There’s a question in it. Is it one only Riya can answer?',
      long: 'It’s getting long. She may find a short one easier to answer.',
      tone: 'I can’t judge the tone here. Read it once as if she’d sent it to you.',
    },
  },
  leave: {
    title: 'This seat is Riya’s.',
    line: 'I’m getting off here. The rest is between you two.',
    waitTitle: 'Waiting is a choice too.',
    waitLine: 'Nothing has to be sent today. Your words are here if you want them.',
    waitDraft: 'Nothing has to be sent today. My draft is here if you want it.',
    waitNone: 'Nothing has to be written or sent today.',
    backNone: 'Back to writing',
    copy: 'Copy my message', copied: 'Copied. Send it when you’re ready.', back: 'Back to my message',
    blue: 'These are still only my words. Change a line if you want it to sound like you.',
  },
};

export const TRAIL = {
  title: 'The road so far',
  left: n => n === 1 ? 'There’s 1 part you haven’t said yes to.' : `There are ${n} parts you haven’t said yes to.`,
  none: 'You’ve been through every part.',
  how: { yours: 'You wrote it', aiOnly: 'AI wrote it, you haven’t said yes', kept: 'AI wrote it, you said yes', changed: 'AI reworded it, you said yes', joined: 'You wrote it, AI added to it', cut: 'You cut it', against: 'The case against, in your words' },
  against: 'The case against',
  warn: 'Not confirmed. Don’t rely on this line.', warnOwn: 'Not checked by the AI.',
  copy: 'Copy the plan', copied: 'Copied, with who did what.',
  back: 'Keep working', again: 'Take another ride',
  remember: { ask: 'Next time you plan an essay, shall I start in this gear?', yes: 'Yes, remember', no: 'No thanks', kept: 'I’ll remember. You can change it any time.', dropped: 'Forgotten.' },
};

export const MEMORY = {
  open: 'What I remember', title: 'What I remember about you',
  empty: 'Nothing. I only keep what you tell me to.',
  item: g => `For essays, start in “${GEARS[g].name}”.`,
  change: 'Change', forget: 'Forget', close: 'Close', gone: 'Forgotten.',
};

export const NAV = { restart: 'Start again', end: 'Finish here' };
