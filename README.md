# ATV Wrapped 2026

All the Vibes, in numbers. Every message in both meeting chats plus the call transcripts, Jan 1 to Dec 15, 2026.

| File | What it is |
| --- | --- |
| `index.html` | The Wrapped. 17 cards, no buttons. Open it and scroll. |
| `atv-wrapped-2026.pdf` | The same cards, one per 1600×900 page, for screen sharing. |
| `poster.png` | The summary card at 1200×1200, for posting in chat. |
| `call-companion.html` | The interactive part for the live call: awards, bingo and 2027 predictions. |

Everything is a single offline file. No network calls, no tracking.

## The headline numbers

| | |
| --- | --- |
| People in the two chats (Dec 15) | 1,184, with 1,088 in both |
| Posts | 28,897 from 333 people |
| Reactions | 22,312 from 544 people (👍 5,719, ❤️ 5,419, 😆 5,250) |
| Days with at least one post | 346 of 349 |
| Posts outside call times | 78% |
| Members who haven’t posted this year | 75% |
| Transcribed calls | 50 (57.9 hours). 32 were readable: 35.3 hours, 294,796 words, 93 voices |
| Times anyone said “next slide” | 0 |
| Longest call | 144 minutes, booked for 60 (Mar 24) |
| ATV World, Oct 16 | 47 commits in one call, 47/47 deploys green |

All of it lives in [`data/stats.json`](data/stats.json).

## How it was counted

- **Chats.** Every message in the Hack & Furious (Tuesday) and Community Call (Friday) meeting chats, Pacific time. Only messages from people count. Bots, system notices and deleted posts are left out.
- **People.** Teams rosters for both chats on Dec 15. “Haven’t posted” compares those members with everyone who posted this year.
- **Transcripts.** Teams listed 50 transcribed ATV calls from Feb 24 on. Call length comes from those records. Only the 32 calls from Aug 11 on were readable. The earlier ones returned “access denied,” so word counts cover Aug–Dec only. Teams strips some filler words, so “um” is undercounted.
- **Words.** Case-insensitive matches. Plurals count. “Claude” includes Opus, Sonnet and Haiku. “GPT” includes Codex and OpenAI.
- **During calls.** Tuesday 10 a.m. to noon and Friday 8 to 10 a.m. Pacific. The extra hour allows for overruns.

## Privacy

The repo has totals only. No names, user IDs or message text, apart from a few short anonymous quotes on the cards. Raw exports go in `data/raw/`, which is gitignored, and `config.json`, which holds the chat IDs, is too.

## Making next year’s

```sh
cp config.example.json config.json     # set the two chat thread IDs, the organizer ID and the date range
node scripts/pull.cjs                  # needs the Work IQ CLI, signed in, with access to both chats
node scripts/analyze.cjs               # raw data -> data/stats.json
node scripts/build.cjs                 # data/stats.json + assets/ -> index.html, call-companion.html
npm install --no-save playwright-core  # once, for the exports below
node scripts/render.cjs                # PDF, poster and review screenshots (needs Microsoft Edge)
node scripts/check-companion.cjs       # clicks through the companion page
```

The card copy lives in `src/wrapped.cjs`. The award winners and bingo squares are in `src/companion.cjs`. The pixel art in `assets/` was drawn for this project.
