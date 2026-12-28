# The full app: eight ideas, one rule, small stages
**One rule joins them all: nothing turns green until everyone involved has said yes.**
Each stage ends with something you can open and use, and passes its own checks before the next begins.

| Stage | What you get | Idea | Built |
|---|---|---|---|
| 1 | Server, saved data, live AI connection, a street with all eight rooms | Foundation | Yes |
| 2 | Tandem on any topic. "Source found" only when a real source was fetched | A. Tandem | Yes |
| 3 | An answer drawn as terrain; walk into the fog to check it | B. Fog Map | Yes |
| 4 | The friend conversation, live, for any situation; then the AI steps aside and helps you plan the call | C. The Other Chair, G. Way Back | Yes |
| 5 | Three voices with different values; you chair and decide | E. Council | Yes |
| 6 | Your own page, with quiet notes only when you invite them | F. Margin | Yes |
| 7 | Plants that show what you did yourself and what you handed over, from real history | D. Skill Garden | Yes |
| 8 | One plan for a group; shows whose wishes shaped it and who has not been heard | H. Round Table | Yes |
| 9 | Motion pass over every room, full audit, new PDF pictures and video | Finish | Not yet |

## Rules every room keeps
- "Source found" means the server fetched a source. The AI's own confidence never counts.
- AI replies are checked by the server. A broken reply is shown as a failure, not dressed up.
- Your key stays on the server. Your work is saved on this computer, and each item can be deleted.
- If the AI is unavailable, the room says so. It never quietly swaps in prepared text.

## Decisions made while building stages 2 to 6
- **Sources are Wikipedia only.** Each check is usually one request that brings back four whole pages; the server picks the closest sentences. The AI may point at one of them. It can't supply its own.
- **A number in a claim must appear in the passage**, or the claim isn't backed, whatever the AI says.
- **The person can overrule the AI's reading of a source, either way**, and the page then says it was their call.
- **"Nothing found" never means false.** The room says so.
- **Wikipedia allows about 10 requests a minute** to an app that gives no contact details. The app waits when asked to. `WIKIPEDIA_CONTACT` in `.env` is optional and is sent to Wikipedia.
- **The Other Chair steps aside for danger.** Plain code looks for signs of violence or self-harm before any AI is asked, shows helplines, and doesn't save what was just written. It reads English only and can miss things.
- **The other person's chair is filled only by their real answer**, never by a guess.
- **Way Back gives the AI one turn**, then shuts the room until the time you chose.
- **Council's voices are never told your gut feeling**, so they can't just agree with it. A decision copied from a voice isn't accepted.
- **Margin sends one paragraph, only when asked.** The AI can't write on the page, and its notes can't suggest wording or praise.

## Decisions made while building stage 7
- **The garden counts, it doesn't judge.** No AI looks at it, and it needs no key.
- **Each flower says only what the saved record proves.** Where a record doesn't show who did something, there is no flower.
- **A plant droops only if you said you want to keep that skill** and most of the last five times went to the AI. Handing a skill over is shown as a fair choice.
- **Dates belong to the act.** Reopening or fixing old work doesn't make it look new.
- **Two buttons were added elsewhere so the garden needn't guess:** "Stand by it" in Tandem when the AI disagrees, and "I read it" beside a source in Tandem and Margin.
- **Deleting work removes its flowers.** The newest 500 pieces of work are counted.

## Decisions made while building stage 8
- **One laptop, passed round.** There are no accounts. Wishes are hidden on screen until everyone here has spoken or passed, but they aren't locked away.
- **The order of speaking is drawn by lot.** Each person has at most three wishes.
- **A plan line can only claim to meet a wish. Its owner confirms it,** or says "that isn't it".
- **The table turns green only when every person has said yes themselves.** Someone absent can be spoken for, marked second-hand, but nobody can say yes for them.
- **The headline speaks for whoever has been heard least.** If people agree by giving something up, it says so, and so does the copied plan.
- **Any change to the plan or a wish takes back every yes.**
- **The AI isn't told whose wish is whose,** and the names round the table are taken out before anything is sent. Other names go through. It must account for every wish: in a line, or left out with a reason.
- **Private words get a private safety check** before the group can see them. It reads English only and can miss things.
- **The Skill Garden doesn't count the Round Table,** because the app can't tell who was typing.
