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
