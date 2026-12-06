# Submission: Netlify Unwrapped 2026

**Week 1. Theme: Gifting. Primitive: Netlify Server.** The Week 1 deadline is **11:59 pm PT on Monday 7 December 2026** (1:29 pm IST on Tuesday 8 December). Submit once, after the go/no-go list in [TESTING.md](TESTING.md#gono-go-before-submitting) passes.

Judges: Matt Biilmann and Wade Wegner. Criteria: **creativity**, **use of the Netlify primitive**, and **polish**.

## Form answers

| Field | Answer |
|---|---|
| Name | Harsh Bhanushali |
| Email | harshbhx@gmail.com |
| App name | Know-It-Elf |
| One-line description | A holiday party game where your friends and an AI elf race to guess the gift you'd actually want, and everyone leaves with a wish list the group double-checked. |
| Live Netlify site URL | https://elf.byharsh.cv |
| Netlify team | harshbhx |
| Theme | Gifting |
| Netlify primitive | Netlify Server |
| How the app uses it | One Netlify Server process is the game's referee: it holds every room in memory, runs the clocks, keeps sealed picks secret and syncs the TV and phones over WebSockets, so each phone unwraps its pick at the same moment as the TV. Its `onShutdown` hook snapshots live rooms to Netlify Blobs and closes sockets with 1012, so a deploy or instance replacement mid-turn doesn't end anyone's game. And because it sees every room at once, it counts what giftees actually want across every game and shows it on the front page. |
| Code (optional) | https://github.com/harshbhx/know-it-elf |

If the form has a field for a video, use the Loom below; for a screenshot, use `docs/images/tv-picking.webp` or `/how`.

### Longer description (if asked)

> Unwanted gifts happen because givers shop for the unwrapping moment while recipients care about usefulness (Galak, Givi & Williams, 2016). Asking fixes it, but asking is awkward, so Know-It-Elf turns asking into a game. One player secretly ranks eight brand-free gifts; friends pick what they'd give; Tinsel, an AI elf, seals its own guess with a SHA-256 hash before the reveal, and your browser checks the seal. The reveal is an unwrapping: the board turns into presents, unwrapped worst first, coal, misses, 3rd, 2nd, 1st, and each phone unwraps its player's pick in step with the TV. Tinsel learns from every reveal (and is handicapped so humans usually win). Everyone leaves with a private wish card: confirmed wants, hard nopes and what friends got wrong, as a link, a picture for a story, or a page to print.
>
> Netlify Server makes it work: rooms, clocks and secrets live in one long-running process with WebSockets; `onShutdown` snapshots rooms to Netlify Blobs and clients reconnect to a new instance with the same seats, picks and time left. Seeing every room at once, it also tallies what giftees really rank first and shows the favourites on the front page. `/how` shows it live, and every solo game has a restart drill. Tinsel uses Gemini through Netlify AI Gateway with a 4-second timeout and a heuristic fallback. We red-teamed it before submitting (per-network limits, owner-only deletes, a strict CSP, a clean axe scan), and built it to sleep: one small instance, quiet rooms that pause, CDN-cached reads and skipped builds, so it costs next to nothing when nobody is playing. Solo mode takes 4 minutes, no sign-up.

## The 90-second Loom

Record at 1080p: the landing page and a solo game on a laptop, then a party with the laptop as the TV and a phone held up to the camera. Keep the cursor visible and the sound on (the reveal stings help).

| Time | Show | Say |
|---|---|---|
| 0:00 | Landing page | "Unwanted gifts happen because givers shop for the unwrapping, and recipients care whether it's useful. Asking fixes that, but asking is awkward. So I made asking a game." |
| 0:10 | Start solo, type "training for a marathon", rank board 1 with a coal | "One player ranks eight gifts in secret. Friends guess. And so does Tinsel, an AI elf." |
| 0:22 | Point at the "Tinsel sealed a guess" chip | "Tinsel commits first: this hash of its pick goes on screen before anything is revealed." |
| 0:30 | The reveal: the board wraps, then coal, misses, 3rd, 2nd, 1st come out of their paper; "Seal checked" | "The reveal is an unwrapping, worst to best, and my browser checks the hash, so the elf can't cheat. Board 1 it guessed cold." |
| 0:45 | Board 2 reveal with Tinsel's notebook | "By board 2 it's read the notebook from my reveal, and it gets closer." |
| 0:55 | Open "Under the hood", press "Restart this game's server" | "It all runs on Netlify Server: rooms, clocks and secrets in one process, synced over WebSockets. On shutdown it snapshots rooms to Netlify Blobs. Watch: same seat, same board." |
| 1:10 | Cut to TV + phone lobby, a phone joining via QR, one reveal on the TV with the phone unwrapping in step | "With friends, the TV is the board and phones are the controllers, and your phone opens your pick right when the TV does." |
| 1:20 | The wish card, then "Save as image" | "And everyone leaves with a wish card, as a link or a picture: what they really want, and what friends got wrong. Know-It-Elf, at elf.byharsh.cv." |

## After submitting

- Lock production deploys (see [DEPLOY.md](DEPLOY.md#during-judging)).
- Post on X with the live link and the 90-second video (`@netlify`).
- Keep the site live and free to play through 31 December 2026 (a rule of the hackathon), with judging on 15 to 17 December.
