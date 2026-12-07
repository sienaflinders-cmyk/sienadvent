# Sienadvent — project brief for Claude

Private PWA advent calendar for Siena's 12 friends, 3–25 December 2026. Friends see Siena's hand-drawn house; a new window unlocks every day at **07:00 Europe/London** and reveals a quote or joke. Little Siena greets each friend at the front door in speech bubbles. Puzzles come later.

Siena is learning by vibe-coding: **plan first, build in small working slices, explain each slice in plain English, add one line per new idea to LEARNING.md.**

## Ground rules
- **Design is finished.** Source of truth: `design-handoff/DESIGN.md` + `design-handoff/reference/*.dc.html` (canvas format, not React — port geometry, CSS animations and behaviour exactly). Don't redesign, restyle or rewrite copy. All friend-facing copy lives in `design-handoff/content/*.json`.
- **Never commit `design-handoff/content/friends.json`** (in .gitignore). It holds `friends[]` ({name, greetingName}, 12 friends) and `tester` ("Siena"). Invite links are printed to Siena only — never committed, never logged elsewhere.
- Ask before: changing the stack, anything that costs money, deleting data, or anything needing a dashboard click (give step-by-step dashboard instructions).
- After each slice: run it, tell Siena how to check on her iPhone, then commit (small commits, plain-English messages).

## Stack (ask before changing)
Vite + React + TypeScript · plain CSS, tokens as CSS variables in `src/tokens.css` · Cloudflare Workers with static assets + `@cloudflare/vite-plugin` + Wrangler · one KV namespace `SIENADVENT` (quotes, invites, settings) · no R2, no uploaded images (all art is SVG in code) · `vite-plugin-pwa` · Vitest · screenshots at 390×844 compared against the reference · private GitHub repo `sienadvent`, Cloudflare Workers Builds deploys `main`.

## Tokens (DESIGN.md)
cream #FAF5ED · snow #FFFDF8 · sage #EAEDE5 · snow-blue #E9EFF2 · rose #D9A5A0 · pistachio #B9C9B4 · cranberry #B96F69 · frost #C5D7DD · gold #D9BE91 · caramel #B98555 · forest #53665A · cocoa #765B50 · skin #C58F76 · denim #8EA3B1 · ink #2E2724.
Fonts: Patrick Hand (wordmark, bubbles, numbers, quotes); Nunito 400/700/800 (UI). Buttons ≥44px (primary 48), radius 14, forest bg + snow text.

## Behaviour summary (details in DESIGN.md + Main.dc.html)
- **Stage:** 390×844 design frame; house world is 600×860. Camera presets: DOOR {s 2.4, tx 195−300·2.4, ty 470−660·2.4}; FIT {s .62, tx (390−600·.62)/2, ty 150}; window focus = centre slot at (195,300); zoom clamp 0.45–3.5; animated moves 1.2s cubic-bezier(.45,0,.2,1).
- **Arrival:** camera at door → 0.9s doors open (1.2s) → Siena steps out (scale 1.2) waving → bubble at 2.1s (top 92px, tail down).
- **Bubbles:** first visit (localStorage per friend) = 6 intro bubbles (intro.json, poses per bubble, "n of 6", Next; salutation title on bubble 1; last bubble shows "Find window N" + "Whole house"). Other days = salutation title + greeting line + countdown + the two buttons.
- **Greeting picker:** h = fold chars h=(h*31+code)%997; line = lines[(h+day)%24] → never repeats across days 3–25.
- **Salutation by London hour:** <11 morning, <15 day, <17 dusk, else night.
- **Window states:** locked (frost, white tag), today (gold glow pulse 2.4s), ready/catch-up (gold tag), opened (sashes fold, plant/cat/robin inside, tag slides up 40px). Locked tap → wiggle 0.6s + toast "Not yet! Window N opens on N December at 7am."
- **Opening (DoorOpening.dc.html):** sashes open → 0.45s rays + 10 sparkles → 0.65s zoom to 4.6 (1.3s) → 1.5s fade to cream (.5s) → 2.0s Reveal. Close → whole house.
- **Reveal (Reveal.dc.html):** label "Window N · N December", arched wooden frame card, open-quote mark, quote Patrick Hand 25px, mini cheering Siena + "Day N, from Siena", "Back to the house".
- **Scene:** sky by London hour (cream / snow-blue / gold / forest + 18 twinkling stars); weather by day%4 → Snow, Clear, Snow, Fog (36 flakes / 3 fog bands).
- **Numbering:** sketch order (`sketchDay` in slots.json); round gable window is always 25.

## Server (Worker)
- `GET /api/today` → `{ day, secondsUntilNextUnlock }`. `GET /api/day/:n` → 403 `{ secondsUntilOpen }` before n Dec 07:00 London, else `{ quote }`. Future quotes never reach the browser; past windows stay open. Opened state lives on the phone (localStorage).
- Invites: code = name + 6 random chars, stored in KV. `/join/:code` validates and sets long-lived HttpOnly cookie; all `/api` routes need it; disabling a code in KV locks the phone out. Per-invite web manifest with `start_url=/join/<code>` (iOS home-screen apps have their own cookie jar). Fallback screen asks for the 6-char code once.
- Studio `/studio` (Siena's iPad, Safari): edit quotes 3–25, preview any day as any friend, add/disable friends. Protected by a password (Wrangler secret) + signed 30-day cookie; Access was dropped because it needed a card.
- Security: `X-Robots-Tag: noindex` + robots.txt, secrets via `wrangler secret`, rate limit `/api`, no personal data beyond a first name.

## Tests (Vitest)
Unlock logic around 07:00 London (mocked clock, incl. GMT) · picker never repeats per friend for days 3–25 · slots.json covers 3–25 exactly once.

## Decisions (2 Dec)
- **Cloudflare Access dropped** (Zero Trust wanted a card; Siena declined). Studio is protected by a password + signed cookie instead.
- No domain → Studio will be a **second Worker** (same code + same KV, `ROLE=studio`) on its own workers.dev address, locked by its own password. The friends' Worker returns 404 for /studio.
- Test clock ("pretend it's 3 Dec") applies to **Siena's own code only**, never Kako's. Remove before Thu 07:00.
- `design-handoff/reference/` is git-ignored (contains friend names).
- Live: https://sienadvent.sienaflinders.workers.dev · Repo: github.com/sienaflinders-cmyk/sienadvent (private).
- Screenshots via the built-in browser pane at 390×844 (no Playwright MCP).

## Code map
- `scripts/port_dc.py` converts reference .dc.html → JSX. `src/house/HouseArt.tsx` and `src/siena/SienaArt.tsx` are GENERATED: never hand-edit the drawing.
- `src/house/House.tsx` window-state logic; `src/siena/Siena.tsx` poses; `src/stage/*` camera presets, ground, controls, design scale (k = width/390).
- `shared/london.ts` (unlock times, current day) and `shared/picker.ts` (salutation, greeting, countdown) are shared by app + Worker.
- `src/screens/Calendar.tsx` is the friend screen (props: name, today, tod, weather, intro) — reuse it for Studio preview. `src/stage/useCamera.ts` pan/pinch/zoom/glide.
- KV `SIENADVENT` id 066d1dda583c4b0fb1b1719407d84cbe; keys `quote:<n>`, later `invite:<code>`, `settings`. Seeded day 3 via `node scripts/seed-quotes.mjs --remote` (don't re-run after Studio edits).
- Worker: `worker/index.ts` (`handle(request, env, now)` is testable), `worker/api.ts`, rate limit binding `API_LIMIT` 60/min (keyed by IP until invites). Security headers on Worker responses + `public/_headers` for static files.
- App: `src/useToday.ts` fetches /api/today and re-checks after 07:00 and on return to the app; `openDay` may be 2 (pre-launch) — the house shows day 3 but window 3 stays locked.
- Invites: KV `invite:<six>` → {name, greetingName, tester?, disabled?, created} with metadata {name}. Link `/join/<slug>-<six>`. Make/keep with `node scripts/make-invites.mjs --remote --show Siena,Kako` (writes git-ignored invite-links.txt). Disable = set `disabled: true` in the invite JSON.
- Cookie `sienadvent=<six>` HttpOnly Secure Lax 400 days. `/join/<code>` serves the app *at that URL* with Set-Cookie (so A2HS keeps the link); bad code → `/?invite=invalid` → CodeEntry. `POST /api/login {code}` → `{join}`. `/api/me` → {name}. Rate limits: API_LIMIT 60/min per invite, LOGIN_LIMIT 10/min per IP.
- `/manifest.webmanifest` is made per invite by the Worker (start_url = own /join link). vite-plugin-pwa only builds the service worker (manifest: false); its navigateFallbackDenylist must keep /join, /api, /studio, /manifest.
- **Test clock** (tester invites only = Siena): KV `settings.testOffsetSeconds`; `node scripts/test-clock.mjs --remote --to <ISO>` / `--off`. ON since 2 Dec night → MUST be `--off` before Thu 3 Dec 07:00.
- Dev quirk: if the hidden browser pane shows a blank dev page, test with curl or the live site; `rm -rf node_modules/.vite` if Vite's deps really are stuck.
- Studio = second Worker `sienadvent-studio` (https://sienadvent-studio.sienaflinders.workers.dev), `CLOUDFLARE_ENV=studio`, `npm run deploy:studio`, local `npm run dev:studio` (port 5174; `.dev.vars` holds throwaway local secrets). Studio lock (worker/studioAuth.ts): Wrangler secrets STUDIO_PASSWORD (Siena sets it herself, ≥12 chars) + STUDIO_SESSION_KEY (random); POST /api/studio/login → signed 30-day cookie `sienadvent_studio` (HttpOnly, Strict); STUDIO_LOGIN_LIMIT 5/min/IP; fails closed if secrets missing. Local `.dev.vars` has throwaway dev values. Friends' Worker 404s /studio and /api/studio. `preview_urls: false` on both.
- Studio API worker/studio.ts: state, quote GET/PUT, friends POST/PATCH (disable), test-clock PUT. UI src/studio/* (lazy-loaded). Preview = iframe /studio/preview using Calendar props loadQuote/memoryKey/preview.
- Only one Vite dev server per project at a time (stop one before starting the other).
- Opened windows: localStorage `sienadvent:opened:<name>`; intro: `sienadvent:introSeen:<name>`. Opening sequence lives in Calendar.tsx (`openWindow`), Burst/Reveal/Toast in src/screens.
- Stage uses `overflow: clip` (hidden let focus scroll it sideways).
- `shared/content.ts` imports content JSON (never friends.json).
- If the dev page is blank: `rm -rf node_modules/.vite` and restart the dev server.

## Game windows (7 Dec)
- D1 `sienadvent` (binding `DB`, id 02ee93d0-c2f5-4715-a796-374b4eeff1fb), tables in `migrations/` (apply: `npx wrangler d1 migrations apply sienadvent --remote`). `games` (day, kind, answer, 3 tier quotes) edited in Studio → Games; `plays` (day, six, guesses JSON, status, finished_at; tester plays kept off the leaderboard).
- Worker: `worker/games/` (kinds.ts = game kinds + word list words5.ts from SCOWL, licence alongside; store.ts = D1 + memory store for tests; api.ts = /api/game/:n, /guess, /leaderboard, and the /api/day gate). `/api/day/n` for a game day: 403 {game} until the friend finishes, then the tier quote (1–3 best, 4–5 mid, 6/lost consolation; empty tier → KV quote). `/api/today` lists `games`.
- App: `src/games/` (GameScreen shell, WordGame grid + own keyboard, games.css). Calendar `gameDays` prop: tapping a game window opens GameScreen; its "Open window" runs the unchanged `openWindow`. `src/apiFetch.ts` forwards `?date=` as header `X-Sienadvent-Date`, honoured for tester invites only.
- New puzzle kind later: add to `KINDS` (worker) + a component in src/games, pick it in Studio.

## Status
- [x] a scaffold · [x] b house + Siena · [x] c arrival, bubbles, camera, sky/weather (look-only URL params ?tod ?weather ?intro=always|never) · [x] d windows/opening/reveal · [x] e Worker API + KV + tests · [x] f invites + PWA · [x] g Studio (password lock) · [x] h final deploy + LAUNCH.md (Kako checklist, Thu 07:00 list, Workers Builds steps, puzzle notes) · [x] game slot + day-8 word game (D1, Studio Games tab)
