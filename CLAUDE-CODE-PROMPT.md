You are my pair-programmer and teacher. I'm learning to build apps by vibe-coding, so plan first, build in small working slices, and after each slice explain in plain English what you changed and why. Add one line per new idea to LEARNING.md.

PROJECT
Sienadvent: a private web app (PWA) advent calendar for 12 friends, 3–25 December 2026. Friends see my hand-drawn house; a new window unlocks every day at 07:00 Europe/London and reveals a quote or joke. Little Siena (my character) greets each friend at the front door in speech bubbles. Puzzles will be added later. The design is FINISHED and lives in ./design-handoff. Read design-handoff/DESIGN.md first, then the files under reference/. Build it faithfully: don't redesign, restyle or rewrite any copy.

DEADLINE
Today (Wed 2 Dec): build, deploy and do a trial run on my own invite link ("Siena") first. Thursday 3 Dec at 07:00 London time, window 3 opens for everyone.

STACK (tell me before changing any of these)
- Vite + React + TypeScript, plain CSS with the tokens in DESIGN.md as CSS variables in src/tokens.css
- Cloudflare Workers with static assets + @cloudflare/vite-plugin, Wrangler
- One Cloudflare KV namespace (SIENADVENT) for quotes, invites and settings. No R2, no images uploaded (all art is SVG in code)
- vite-plugin-pwa (manifest + service worker), icons from design-handoff/assets
- Vitest for logic tests; Playwright MCP to screenshot the app at 390×844 and compare against the reference
- Private GitHub repo "sienadvent", small commits with plain-English messages; Cloudflare Workers Builds deploys main automatically (give me exact dashboard steps)
- design-handoff/content/friends.json must never be committed (add it to .gitignore)

WHAT TO BUILD (details and timings are in DESIGN.md)
1. Port the SVG house (reference/House.dc.html), Little Siena with her 4 poses (reference/Siena.dc.html) and all CSS animations to React components. Keep the geometry and colours exact.
2. Arrival: camera on the front door → doors open → Siena steps out waving → speech bubbles. First visit = the 6 intro bubbles from content/intro.json (remember per friend in localStorage). Other days = one greeting bubble using content/greetings.json (salutation by London hour + the picker rule) and the countdown. Buttons: "Find window N" and "Whole house".
3. House view: drag to pan, pinch/scroll to zoom, animated camera moves, and the 4 controls. Window states locked/today/ready/opened as described, with plants/cats/robins inside opened windows. Locked tap → wiggle + toast.
4. Opening sequence and Reveal card exactly as in reference/DoorOpening.dc.html and reference/Reveal.dc.html.
5. Sky by London hour, weather cycle by day, snow/fog/stars.
6. Server (Worker):
   - GET /api/today → today's day number + seconds until the next 07:00 unlock
   - GET /api/day/:n → 403 + secondsUntilOpen if London time is before n December 07:00; otherwise { quote }
   - Future quotes never reach the browser. Past windows stay open for catch-up. Opened state lives on the phone.
7. Invites: generate one code per person in content/friends.json (name + 6 random characters) and store them in KV. For the trial, create and print ONLY my own link (Siena) first. Print the 12 friends' links only when I say the trial passed.
   - /join/:code checks KV and sets a long-lived HttpOnly cookie with the friend's greeting name. All /api routes need a valid cookie.
   - Serve a per-invite web manifest whose start_url is /join/<code>, so the home-screen app logs in on first launch. Fallback: a screen that asks for the 6-character code once.
   - Disabling a code in KV locks that phone out.
8. Studio at /studio, for me only, used on my iPad in Safari:
   - Edit the quote/joke for each day 3–25 (seeded from content/quotes.json)
   - Preview any day as any friend ("time travel")
   - Add or disable friends
   - Protect /studio and /api/studio/* with Cloudflare Access (one-time PIN to my email). Give me the dashboard steps, and verify the Access JWT in the Worker too.
9. Installable PWA named "Sienadvent" with the icons provided, standalone display, and an iOS "Share › Add to Home Screen" guide shown only in Safari when the app isn't installed.
10. Security basics: noindex header + robots.txt, secrets via `wrangler secret`, simple rate limiting on /api, no personal data beyond a first name.
11. Tests:
    - unlock logic around 07:00 London (mocked clock)
    - the greeting picker never repeats for any friend across days 3–25
    - slots.json covers days 3–25 exactly once

HOW TO WORK
- Start in plan mode: show me the file structure and the slice order, then wait for my OK.
- First create CLAUDE.md summarising this brief and DESIGN.md, and keep it updated.
- Slices:
  a) scaffold + deploy "hello" to workers.dev
  b) static house + Siena at phone size, compared with the reference screenshots
  c) arrival + bubbles
  d) window states, opening and reveal with local content
  e) Worker API + KV + unlock tests
  f) invites + PWA + icons
  g) Studio + Access
  h) final deploy + a trial checklist for me on my own Siena link
- After each slice: run it, tell me exactly how to check it on my iPhone, then commit.
- Ask before anything that costs money, deletes data or needs a dashboard click, and give me step-by-step dashboard instructions.

When it's deployed, finish with:
- my Siena trial link (friends' links only after I confirm the trial)
- a launch checklist for Thursday 07:00
- how to add tomorrow's quote in Studio
- what we'll need later to plug in the first puzzle game
