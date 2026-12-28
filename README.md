# Tandem

**Nothing turns green until we've both said yes.**

![The Tandem prototype: a blue rider and a yellow rider share one bicycle](tools/pdf/hero.jpg)

Tandem is a redesign of how people and AI work together, made for the "Redesign the Human–AI Experience" competition. The AI writes in blue and you write in yellow. A line turns green only when both of you agree to it.

Green means agreed, not true. When the AI can't confirm something, it says so, and the line stays in fog.

## See it

- **[Try it online](https://tandem-human-ai.vercel.app)** (the eight rooms; the original prototype is at [/ride/](https://tandem-human-ai.vercel.app/ride/))
- **[Read the entry](submission/redesign_teamname.pdf)** (PDF, 4 pages)
- **[Watch the walkthrough](submission/tandem_walkthrough.mp4)** (video, 1 min 53 s)

| Doubt you can see | An AI that steps aside |
|---|---|
| ![Guesses about a friend shown as fog at night](tools/pdf/fog.jpg) | ![The AI gets off the bicycle and leaves the seat for a friend](tools/pdf/goodbye.jpg) |

## What's in this repo

There are two separate things to run:

1. **The prototype** is the competition entry shown in the PDF and video. You scroll through a ride, then try two working scenarios. Its AI replies were written in advance.
2. **The eight-room app** takes the idea further. It has a server, saves your work, and can connect to a live AI.

## Run the prototype

You need [Node.js](https://nodejs.org). There is nothing to install.

```bash
node prototype/server.mjs
```

Open http://localhost:4173.

## Run the eight-room app

You need Node.js 24 or newer. There is nothing to install.

```bash
node app/server.mjs
```

Open http://localhost:4180.

| Room | What it does |
|---|---|
| **Tandem** | Write with an AI and see who did what |
| **Fog Map** | See an answer as land, and walk into the fog to check it |
| **The Other Chair** | Fell out with someone? Find a question to ask them |
| **Way Back** | Plan a call or visit, then the room closes |
| **Council** | Three voices argue, and you decide in your own words |
| **Margin** | Your own page, with AI notes only when you ask |
| **Skill Garden** | See what you did yourself and what you left to the AI |
| **Round Table** | One plan for a group, showing who hasn't been heard |

"Source found" appears only when the server has fetched a real Wikipedia passage.

### Connect an AI (optional)

Without a key, Skill Garden works fully, and Round Table, Way Back, Margin and Tandem work in part. The other three rooms need an AI, and say so.

1. Copy `app/.env.example` to `app/.env`.
2. Add an [Nvidia](https://build.nvidia.com) or Gemini key.
3. Restart the app, choose the AI button at the top right, then **Test it now**.

Keep `app/.env` private. Git is set to ignore it.

### Your data

Your work is saved on your own computer, in `app/data/`. On the online version it is saved only in your own browser. Text you ask the AI about goes to the AI service you connect. Checking a source sends key words to Wikipedia.

## Put it online

The repo deploys to [Vercel](https://vercel.com) as it is. Leave the project's Root Directory empty. To connect an AI, add `NVIDIA_API_KEY` or `GEMINI_API_KEY` under Environment Variables, then redeploy. Every visitor then shares that key's limit.

## Run the tests

```bash
cd prototype && npm test
```

```bash
cd app && npm test
```

## Folders

| Folder | What it holds |
|---|---|
| `submission/` | The PDF and video that were handed in |
| `prototype/` | The competition prototype |
| `app/` | The eight-room app |
| `docs/` | Design notes, demo script, checked facts and test record |
| `sketches/` | The sketches used in the PDF |
| `gates/` | Checks the entry had to pass at each stage |
| `tools/` | Sources for the PDF and video |

## What we don't know yet

- Nobody has tested Tandem with users, so we make no claim about its effect.
- The eight-room app has not yet been tried with a real AI key.
- The app's safety check in The Other Chair, Way Back, Council, Margin and Round Table reads English only and can miss things. It is not a substitute for real help.

## Credits

- **AI tools:** Claude for research, design, code, sketches and writing. ElevenLabs for the video's narration.
- **Scrolling:** [ScrollCraft](https://github.com/nateherkai/scroll-craft), MIT licence ([included](prototype/vendor/SCROLLCRAFT-LICENSE)).
- **Typeface:** Recursive, SIL Open Font Licence ([included](prototype/fonts/OFL-recursive.txt)).
- **Sources in the app:** Wikipedia, CC BY-SA.
- **Earlier work:** others have compared AI to a tandem, and HaLLMark already coloured AI writing. The research behind the design is cited in the PDF.
