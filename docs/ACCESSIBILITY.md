# Accessibility

Know-It-Elf is played on a TV across a room, on phones in people's hands and on a laptop alone. Everyone at a party should be able to play, so accessibility is part of the design system ([DESIGN.md](../DESIGN.md#accessibility)) and a rule for every change ([AGENTS.md](../AGENTS.md)), and it is checked on every push.

## What is checked, and how

| Check | How | When |
|---|---|---|
| WCAG 2.1 A and AA, plus best practices | [axe](https://github.com/dequelabs/axe-core) through `scripts/browser/a11y_scan.py`, on the front page, `/how`, `/join`, `/solo`, the docs, the 404 page, a board and a reveal | Every push and pull request, in CI's `browser` job. It must find nothing |
| Contrast of every colour pair in the design system | `npm run lint:design` reads `DESIGN.md` and fails on low-contrast pairs | Every push |
| A full game in a real browser | `solo_tour.py` and `party_tour.py` play a whole solo game and a six-turn party with a TV and three phones | Every push |

## Seeing

- Text contrast is at least 4.5:1. Ribbon red on white is 4.66:1, and white text on Ribbon passes AA; muted text on white is 5.41:1.
- Nothing is told by colour alone. Ranks are numerals in badges (1, 2, 3), the coal is a thumbs-down mark and turns its photo grey, a miss has an X, and every player is an initial as well as a colour. Avatar initials are drawn in white or ink, whichever contrasts with that colour.
- The TV is built to be read from a sofa: big type for the turn, a large countdown ring and a spotlight that names each gift as it's unwrapped.
- The room code is shown as text next to the QR code, so nobody needs a camera to join.

## Keyboard

- A skip link jumps past the header to the page.
- Every gift card is a real button with its full name ("C: Pottery class for two") and its state as a note ("ranked 1st").
- On a keyboard, the letter on each gift (A to H) selects it, unless focus is in a text field.
- Focus is always visible (`--shadow-focus`).
- When **Lock in** is pressed, the button goes away; focus moves to the "Locked in" heading instead of falling back to the page.

## Screen readers

- Pages set `lang="en"`, and the header, its two navigations and the main region are landmarks.
- Changes that matter while you wait are announced politely: who the game is waiting for, "Locked in", your result and the connection banner. Toasts, like the restart notice, and errors use `role="alert"`.
- Rank badges are labelled ("1st choice", "Coal"), so the board reads the same as it looks.
- Decorative art (the wrapping paper and the reveal's spotlight) is hidden from assistive technology; the reveal list beside it carries the same information as text.
- Numbers that refresh on their own, like the counters on `/how`, are not live regions, so they don't interrupt every few seconds.
- The sound button says what it does ("Mute sound", "Turn sound on") and reports its state with `aria-pressed`.

## Motion and sound

- With `prefers-reduced-motion`, badges appear without moving, wrapping paper simply goes, the countdown ring and typing dots stop pulsing, and there is no confetti. The reveal still steps, one gift at a time.
- Every sound is synthesised in the browser and goes with something on screen; nothing is told by sound alone. One button mutes all sound and the phone's vibration.
- Tap targets are at least 44 px; gift cards are much bigger.

## Time

- In a party, picking has a 30-second clock, because the game is played live with a room waiting (WCAG's real-time exception). The clock runs on the server, shows on the TV and as a bar on each phone, and a giftee who hasn't ranked gets one 15-second grace period before the turn is skipped.
- Solo has no clocks at all: take as long as you like on every board.

## Known gaps

- The 30-second party clock can't be lengthened from the lobby yet.
- The wish card's "Save as image" picture is a download, so it has no alt text; the wish card page itself is ordinary, readable text.
- The automated checks can't judge how a screen reader *feels* to use mid-party. Checking the phone controller with VoiceOver and TalkBack on real phones is on the manual list in [TESTING.md](TESTING.md#devices).

Found a barrier? Please [open an issue](https://github.com/harshbhx/know-it-elf/issues/new) and say what you were trying to do and with which device or assistive technology.
