# What I learned building Sienadvent

One line per new idea, in plain English.

- **CLAUDE.md** is a briefing file Claude reads at the start of every session, so it never forgets the rules of the project.
- **Plan before code:** agreeing the file layout and the order of slices first means every slice ends with something working you can try on your phone.
- **Vite** is the build tool: it turns my TypeScript + React files into plain files a browser understands, and gives me a live-reloading local server.
- **A Cloudflare Worker** is a tiny server that runs in Cloudflare's data centres; mine answers `/api/...` and lets everything else be the app's static files.
- **wrangler.jsonc** is the Worker's settings file (its name, which code to run, which paths go to the Worker first).
- **.gitignore** lists files Git must never save, which is how friends' names stay off GitHub.
- **Install scripts** are bits of code a package runs when installed; npm now asks before running them, so I only approve well-known ones (esbuild, Cloudflare's workerd).
- **workers.dev** gives every Worker a free web address; a brand-new one can take a minute or two before it answers (error 1042 meant "not ready yet").
- **Personal access token:** GitHub no longer accepts your normal password from Git; a token is a password made for one job (here: write to one repo), and it must never be pasted into a chat.
- **Keychain:** after the first successful login, the Mac remembers the token, so a deleted token has to be erased from the keychain before a new one can be used.
- **"Rejected, fetch first":** GitHub had a commit my Mac didn't (the `trial` file), so I merged it in before pushing rather than overwriting it.
- **Porting, not redrawing:** a small script (`scripts/port_dc.py`) copied the house and Siena from the design files into React automatically, so not a single coordinate or colour was retyped by hand.
- **React component:** a reusable piece of screen (like `<House today={3} />`) that redraws itself when you give it different inputs ("props").
- **Scoped CSS:** prefixing every house style with `.house` stops it clashing with a different screen that happens to use the same class name.
- **Design scale:** the design is drawn for a 390-px-wide phone; the app multiplies everything by (your screen width ÷ 390) so it fits any iPhone.
- **Stuck dev server:** when the page went blank, the browser was waiting for one React file that Vite's cache never sent; deleting `node_modules/.vite` and restarting fixed it.
- **Time zones:** "today" is worked out from London's clock (`Intl.DateTimeFormat` with `Europe/London`), not the phone's, so a friend abroad still gets the window at 07:00 London time.
- **Timers for choreography:** the arrival is just three steps on a stopwatch: doors open at 0.9 s, bubble at 2.1 s, and the CSS transitions do the smooth motion in between.
- **Pointer events:** one finger moving = pan, two fingers = pinch (zoom by how much the gap between them changed); a move of more than 8 px means "drag", not "tap".
- **localStorage:** a small notebook each phone keeps for a website; we write "intro seen" there per friend, so the 6 bubbles only show once.
- **overflow: clip vs hidden:** "hidden" still lets the browser scroll a box by itself (it slid sideways when a button got focus); "clip" forbids any scrolling.
- **State machine:** opening a window is a fixed list of steps (opening → burst → reveal) with one variable saying which step we're on, so taps in the middle are simply ignored.
- **Camera maths:** to put a window at a spot on screen, set the house's offset to (spot − window position × zoom); zooming "into" the window is the same sum with a bigger zoom.
- **Empty is a state too:** a day without a quote yet showed empty quote marks, so the card now just leaves the quote out (Studio will warn Siena about empty days).
- **KV (key-value store):** Cloudflare's simple storage, like a big dictionary: `quote:3` → the day-3 quote. The Worker reads it; phones never see the whole thing.
- **API:** the app asks the Worker questions by URL (`/api/today`, `/api/day/3`) and gets small JSON answers back.
- **403 Forbidden:** the Worker's way of saying "not yet" — it checks London time *before* reading the quote, so a future quote can't leak even by accident.
- **Tests:** small programs that check the logic with a pretend clock (e.g. 06:59:59 vs 07:00:00 on 3 Dec), so I know 07:00 works without waiting for it. Run them with `npm test`.
- **Rate limit:** a cap of 60 API requests a minute per phone, so nobody can hammer the server.
- **Rolling deploys:** for a few seconds after a deploy, some requests still hit the old version, so a brand-new route can briefly say "Not found".
