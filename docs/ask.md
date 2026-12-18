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
- Behind a `VITE_ASK_ENABLED` setting; with it off, the home page stays as
  it is today.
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
