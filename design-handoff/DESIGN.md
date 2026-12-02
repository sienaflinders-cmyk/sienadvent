# Sienadvent design handoff (final, 2 Dec 2026)

The design is finished and approved. Build it faithfully: same colours, shapes, copy and motion. The working prototype lives in `reference/*.dc.html`. Those files are a canvas format, not React, so use them as the source of truth for SVG geometry, CSS animations and behaviour, and port them to React components.

## Files

| Path | What it is |
| --- | --- |
| `reference/House.dc.html` | The house: SVG geometry, 23 windows, wooden door, window states and all CSS animations |
| `reference/Siena.dc.html` | Little Siena: SVG character, 4 poses (stand, wave, welcome, cheer) and animations |
| `reference/Main.dc.html` | Full app flow: arrival, speech bubbles, pan/zoom, sky, weather, toasts |
| `reference/DoorOpening.dc.html` | Window-opening sequence: rays, sparkles, zoom, fade |
| `reference/Reveal.dc.html` | Quote reveal card |
| `assets/house.svg`, `assets/house.png` | Static house (all windows closed) |
| `assets/little-siena-poses.png` | Pose sheet |
| `assets/icon-*.png`, `assets/apple-touch-icon-180.png` | App icons (PWA manifest + iOS) |
| `content/slots.json` | Window slot positions and day numbers (sketch order is the default) |
| `content/greetings.json` | Salutations, 24 greeting lines, picker rule, countdown copy |
| `content/intro.json` | First-visit speech bubbles + pose per bubble |
| `content/quotes.json` | Daily quote/joke; day 3 filled, the rest come from Studio |
| `content/friends.json` | Invite list (keep OUT of Git; seed KV from it) |

## Tokens

| Token | Hex | Used for |
| --- | --- | --- |
| cream | #FAF5ED | roof, app background (morning sky), reveal background |
| snow | #FFFDF8 | cards, bubbles, snow, sill caps, tags |
| sage | #EAEDE5 | ground shading |
| snow-blue | #E9EFF2 | day sky |
| rose | #D9A5A0 | house walls, robin breast |
| pistachio | #B9C9B4 | trees, leaves, mistletoe, icon background |
| cranberry | #B96F69 | Siena's top, pots, bows, stars, sign-off text |
| frost | #C5D7DD | window glass |
| gold | #D9BE91 | window interiors, glow, sun, stars, dusk sky |
| caramel | #B98555 | door + all window frames (wood), Siena's hair, cat |
| forest | #53665A | buttons, night sky, primary text accents |
| cocoa | #765B50 | door surround, wood grain, secondary text |
| skin | #C58F76 | Siena |
| denim | #8EA3B1 | Siena's skirt |
| ink | #2E2724 | all outlines (3–3.2 px at house scale), boots, chimneys |

Fonts (Google Fonts): **Patrick Hand** for the wordmark, bubbles, numbers and quotes; **Nunito** 400/700/800 for UI text. Buttons are at least 44 px tall (48 for primary), radius 14, forest background with snow text.

## Screens and behaviour

1. **Arrival:** open the app → camera at the front door (scale 2.4, door centre placed at y≈470 on a 390×844 screen) → after 0.9 s the doors swing open (1.2 s, hinge scaleX + skew) → Little Siena steps out (scale 1.2, springy) and waves → speech bubble (top 92 px, tail pointing down at her).
2. **Speech bubbles:**
   - **First visit:** the 6 bubbles in `content/intro.json`, each with a Next button and an "n of 6" counter. Poses follow the list. The last bubble shows "Find window N" plus "Whole house".
   - **Other days:** one bubble with the salutation by time of day, a greeting line chosen by the picker, a countdown, and the same two buttons.
3. **House:** drag to pan, pinch or scroll to zoom (0.45–3.5), animated camera moves (1.2 s). Controls at the top right: zoom in, zoom out, whole house, front door (replays the arrival). Tapping the door also replays it.
4. **Window states:**
   - **Locked:** frosted glass, white tag.
   - **Today:** gold glow pulsing every 2.4 s.
   - **Ready (catch-up):** gold tag.
   - **Opened:** sashes fold to the hinges; a plant, cat or robin sits inside (rotating by slot); the number tag slides up 40 px.

   Tapping a locked window: wiggle (0.6 s) plus the toast "Not yet! Window N opens on N December at 7am."
5. **Opening:** tap an available window → sashes open → gold rays + 10 sparkles burst from the window → camera zooms to 4.6 → fade to cream (0.5 s) → **Reveal**: arched wooden frame card with an open-quote mark, the quote in Patrick Hand 25 px, a mini cheering Siena and "Day N, from Siena", then a "Back to the house" button. Closing zooms out to the whole house.
6. **Scene:** sky colour by London hour (morning before 11:00 cream, day before 15:00 snow-blue, dusk before 17:00 gold, night forest with twinkling gold stars). Weather cycles by day (day % 4 → Snow, Clear, Snow, Fog): falling snow (36 flakes) or drifting fog bands.
7. **Numbering:** windows use Siena's sketch order (`sketchDay` in `slots.json`); the round gable window is always 25.

## Copy

Everything friends read is in `content/*.json`. Don't rewrite it. The wordmark is "Sienadvent".
