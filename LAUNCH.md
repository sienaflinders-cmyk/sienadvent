# Sienadvent launch guide

- Friends' app: https://sienadvent.sienaflinders.workers.dev (only works through an invite link)
- Studio (iPad, password): https://sienadvent-studio.sienaflinders.workers.dev

Invite links are never written in this file. They live only in `invite-links.txt` on your Mac (git-ignored), and Studio's Friends tab shows them too.

---

## 1. Tonight: trial with Kako

Send Kako **only** Kako's own link. Kako does this on an iPhone, in Safari:

1. Open the link. The house appears with the doors at the front, and little Siena walks out.
2. Go through the 6 intro bubbles. The last one offers "Find window 3" and "Whole house".
3. Tap window 3. It should wiggle and say it opens on 3 December at 7am (it's still locked for Kako).
4. Pinch to zoom and drag around the house, then try the zoom, whole-house and front-door buttons.
5. Share button → **Add to Home Screen** → open Sienadvent from the new icon.
   It should open straight into the house, without asking for a code.
6. Close it and open it again. The intro should **not** repeat; instead, Siena says a greeting with a countdown.
7. **Thursday after 07:00:** open the icon. Window 3 glows gold. Tap it: the sashes open, sparkles appear, the camera zooms in, and the quote card shows. Then tap "Back to the house". Window 3 now stays open.

Meanwhile you check on your own phone with your own link. Your test clock is on, so window 3 already opens for you.

If anything looks wrong, tell me what screen and what you tapped. A screenshot helps.

## 2. Before bed (Wednesday night)

- [ ] **Window 4's quote is written** (Studio → Quotes → 4). Windows 4–25 are empty right now; an empty window still opens, but shows no quote.
- [ ] **Test clock OFF.** Studio → Test clock → *Turn off*. (Or on the Mac: `node scripts/test-clock.mjs --remote --off`.)
      Give it a minute: after that, window 3 is locked for you too until 07:00, just like everyone else.
- [ ] Kako's trial passed → ask Claude for the 12 friends' links (printed to you only). Send each friend **their own** link.

## 3. Thursday 3 December, 07:00

- [ ] Just after 07:00, open the app from your home-screen icon. Window 3 should glow and open.
- [ ] Ask Kako to check too.
- [ ] Nothing to deploy: the Worker unlocks each window by itself at 07:00 London time, every day until the 25th.

## 4. Every day: adding the next quote (iPad, ~1 minute)

1. Open Studio on the iPad (you stay logged in for 30 days; after that, just type the password again).
2. **Quotes** tab → pick tomorrow's window → type the quote or joke → **Save**. (Max 600 characters.)
3. **Preview** tab → pick a *Friend* and *Pretend it's* tomorrow's date → tap the window to see the card exactly as friends will.
4. Done. Friends cannot see it before 07:00; the Worker refuses to send a future quote even if someone tries.

You can edit any day, including past ones. A changed quote shows the next time a friend opens that window.

## 5. Friends

- **Add a friend:** Studio → Friends → *Add a friend* (name and greeting name) → Add → copy their link.
- **Lock someone out (e.g. lost phone):** Studio → Friends → Disable. Their phone stops working within about a minute.
- Never post links in group chats: each link is someone's key.

## 6. Automatic deploys with Workers Builds (dashboard clicks)

So that every `git push` to `main` updates the live site by itself. This is free on Cloudflare's free plan.
Do this once for **each** Worker.

**Friends' Worker (`sienadvent`):**

1. Go to https://dash.cloudflare.com → **Workers & Pages** (left menu, under *Compute*).
2. Click **sienadvent** → **Settings** tab → find **Build** → **Connect**.
3. Choose **GitHub**. If asked, install the *Cloudflare Workers and Pages* GitHub app and give it access to **only** the `sienadvent` repo.
4. Repository: `sienaflinders-cmyk/sienadvent` · Branch: `main`.
5. Build command: `npm run build`
6. Deploy command: `npx wrangler deploy`
7. Root directory: leave empty (`/`). Save / **Connect**.

**Studio Worker (`sienadvent-studio`):**

1. Same place → click **sienadvent-studio** → **Settings** → **Build** → **Connect** → GitHub → same repo, branch `main`.
2. Build command: `npm run build`
3. Deploy command: `npx wrangler deploy`
4. Open **Build variables** (sometimes under *Advanced*) → add `CLOUDFLARE_ENV` = `studio`.
   This variable is what makes the same code become Studio, not the friends' app.
5. Save / **Connect**.

**Check:** push any small commit, then open each Worker → **Deployments**. A new build should appear and turn green after a couple of minutes.
If one goes red, open it and copy the last lines of the log to Claude.

Secrets (the Studio password) are not touched by builds, so they stay as they are.

## 7. Later: plugging in the first puzzle

What's already ready:
- Each window's content comes from the Worker (`/api/day/:n`), and future days can't leak, so a puzzle gets the same protection for free.
- Studio can already preview any day as any friend.

What we'd add, as one small slice:
1. **Content type per day:** let a day hold either `{ quote }` or `{ puzzle: { kind, data } }` in KV (e.g. `day:7`), still edited in Studio.
2. **A puzzle screen:** a new component shown in place of the Reveal card (same arched frame, same fonts and colours, so it matches the design). Each puzzle kind (e.g. word scramble, spot-the-difference on the house) is its own small component.
3. **Design first:** the puzzle screen needs a design from you (like the `.dc.html` files) before building, since the rule is "don't redesign".
4. **Answers:** keep the answer on the Worker and check guesses with `POST /api/day/:n/answer`, so friends can't peek in the page code.
5. **Progress:** "solved" saved on the phone like "opened" (localStorage), unless you'd like a shared leaderboard, which would need KV and a bit more thought about privacy.
6. **Tests:** the answer check, and that a puzzle can't be fetched before its day.
