# Ask: surf questions in the home page hero

Status: **planned**. This page is the plan and, once each phase ships, the
record of what was built. Later phases get updated as earlier ones land.

## What it is

An "Ask" box in the home page hero. Visitors type a question in plain words,
such as "How's Steamer Lane this evening?" or "When's low tide at Capitola
tomorrow?", and get a short answer built from live data: NDBC buoy readings,
NWS forecasts and NOAA tide stations. Each answer names its sources and links
to the spot, buoy or cam pages it used.

Answers come from the API's `POST /api/v1/ask` endpoint
([surfe-diem-api](https://github.com/crubio/surfe-diem-api)). It runs Claude
over the same tools as the public MCP server, so every number comes from a
tool call, not from the model's memory. Questions are not stored: the API logs
only a question's length, the tools used and the token counts.

## Decisions

- **The answer appears in the hero (B1).** The hero becomes shorter (about
  440px instead of 640px) and holds the Ask box. When an answer arrives, the
  hero grows to show it, pushing the dashboard down; "New question" collapses
  it. Chosen over a dialog because the answer stays in place as the page's
  main feature.
- **The "Right Now" panel is removed.** Its rows (best, cleanest, closest
  spot) already appear in "Today's picks" below the hero.
- **Not now, kept for a later A/B test:** answering in a dialog, either from
  the hero box or from the header search. The answer components are shared,
  so these are mostly a new layout around the same parts.

## The endpoint, as the app uses it

`POST /api/v1/ask` with `{"question": "..."}`, up to 500 characters. It
streams server-sent events:

| Event | Data | What the UI does |
|---|---|---|
| `status` | `tool`, `label`, `input` | Adds a progress line, e.g. "Checking the tides…" |
| `text` | `text` | Appends to the answer |
| `reset` | none | Clears the answer text so far |
| `done` | `tools_used`, `truncated` | Shows sources and actions |
| `error` | `error`, `detail` | Shows the matching error message |

Because it is a POST, the browser's `EventSource` can't read it; the app reads
the stream with `fetch` and parses the events itself.

HTTP errors: `503` when the service is off, `429` with `Retry-After` when a
visitor asks too often (5 a minute, 60 a day) or the site reaches its daily
total.

## User flow

1. **Idle.** The hero shows "What's the surf like now?", the Ask box with an
   example question as placeholder, three example questions to click, and links
   to surf spots and the map.
2. **Thinking.** One line per data lookup, from the `status` labels, with a
   placeholder where the answer will go. The Ask button becomes Stop.
3. **Streaming.** The progress lines collapse to "Checked 3 sources" and the
   answer appears as it arrives.
4. **Done.** The answer with its source links, a Copy button and a note on
   where the data comes from. "New question" collapses the hero.
5. **Errors.** Each has its own message:
   - rate limited: a countdown from `Retry-After`, and a link to spot search
   - service off: "Ask is offline", with a link to spot search
   - refused, empty or cut off: a suggestion to rephrase, with examples
   - network failure: a Retry button

Stopping, or leaving the page, cancels the request so it stops costing money.

## Phases

| # | Scope | Repo | Effort | Status |
|---|---|---|---|---|
| P0 | API readiness | api | S | planned |
| P0.5 | Off switch and fallback hero | both | S | planned |
| P1 | `sources` event | api | S–M | planned |
| P2 | Shared answer components | app | M | planned |
| P3 | Ask box in the hero | app | M | planned |
| P4 | Polish | app | M | planned |
| P5 | Docs and launch | both | S | planned |

### P0: API readiness
- Confirm `/ask` is configured and answering in production.
- Per-visitor limits: `get_client_ip` takes the **first** `X-Forwarded-For`
  entry, which a client can set to anything, so the per-visitor limit can be
  sidestepped (the site-wide daily limit still caps cost). Use the address
  added by the hosting proxy instead, and test it.
- Allow only the site's origins (and localhost in development) for `/ask`;
  CORS currently allows any origin.
- Run the answer-quality eval (`tools/ask_eval.py`) against production once.

### P0.5: Off switch and fallback hero
Ask costs money per question, so it must be easy to turn off, and the home
page must fall back to a plain hero without errors or layout jumps. The API
decides whether Ask is on; the app checks before showing the box.

API:
- An `ASK_ENABLED` setting (default on), separate from the Anthropic key, so
  turning Ask off is one setting change rather than removing the key.
- `GET /api/v1/ask/status` returns `{"enabled": true|false}`. It is off when
  the key is missing, `ASK_ENABLED` is off, or the site-wide daily limit is
  used up. Free to call, cacheable for 60 seconds.
- `POST /api/v1/ask` still answers 503 when off, for visitors already on the
  page when it was switched off.

App:
- `VITE_ASK_ENABLED` is a hard off at build time: with it off, the app never
  calls the API about Ask.
- The home page reads `/ask/status`, and checks again every few minutes and
  when the tab regains focus.
- The last status is saved in the browser so the first render is right with
  no flicker; the check corrects it in the background. A first visit, or a
  failed check, shows the plain hero: a fault always falls back to no cost.
- Two forms of the hero, the same size and centred in the same frame, so the
  dashboard never moves:
  - Ask on: heading, short text, Ask box, example questions, and links to
    surf spots and the map.
  - Ask off: today's hero (heading, text and the two buttons) at the new
    height, without the Right Now panel.
- Switched off mid-visit: a 503 shows "Ask is offline right now" with a link
  to spot search, the status is checked again, and closing the panel returns
  the plain hero.
- Daily limit reached: the status reports off until the day resets, so the
  box disappears rather than every visitor hitting 429s. A per-visitor 429
  still shows its countdown.

Cost backstops, from first to last line of defence:
- The per-visitor and site-wide limits in the API.
- P0's client IP fix, so the per-visitor limit can't be sidestepped.
- A monthly spend limit on the Anthropic workspace that holds the key: the
  hard cap if all else fails, which reaches visitors as a 503 the app already
  handles.

Later, if a switch without a restart is wanted: keep the flag in the
database and toggle it from a page in surfe-diem-admin, behind admin login.

### P1: `sources` event
- A new event before `done` listing the spots, buoys and cams the tools
  returned, each with its name and id or slug, so the app builds links from
  data rather than parsing the answer text.
- Tests in the API, and an entry in the API's `docs/decisions.md`.

### P2: Shared answer components
- `useAsk`: sends the question, parses the stream, can be cancelled, and
  tracks state (idle, thinking, streaming, done, error).
- `AskInput`: the field, with the 500-character limit and Ask/Stop.
- `AskAnswer`: progress lines, the answer, sources and errors, in a dark look
  (hero) and a light look (for a future dialog).
- Markdown limited to paragraphs, bold, lists and links.
- Unit tests with a mocked stream.

### P3: Ask box in the hero
- Shorten `HeroSection`; remove `HeroWidget` and the Right Now panel.
- Add the Ask box, example questions and the answer panel; the hero grows and
  collapses smoothly.
- The on and off forms of the hero, switched by P0.5's status check.
- To settle while building: what the header search does with a question until
  a dialog exists (suggestion: on the home page, fill the hero box).

### P4: Polish
- Phone layout, mocked first; on phones the answer pushes the dashboard
  further down.
- Reduced motion, keyboard use, screen readers (`aria-live` on the answer).
- Analytics that record outcomes only (answered, error type, source link
  followed), never the question.
- A browser test of the whole flow against a mocked endpoint.

### P5: Docs and launch
- Turn this page from a plan into a description of the feature.
- Update both roadmaps, then switch the setting on.

## Later

- A/B test against answering in a dialog, using the existing home page
  variation setup (`src/utils/ab-testing.ts`).
- The header search answering questions in a dialog on every page.
