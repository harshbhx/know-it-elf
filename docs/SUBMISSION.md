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

The form has no video field. If a judge or a post wants one, use the film: [film.byharsh.cv](https://film.byharsh.cv), or the MP4 on the [v1.1.0 release](https://github.com/harshbhx/know-it-elf/releases/tag/v1.1.0). For a screenshot, use `docs/images/tv-picking.webp` or `/how`.

### Longer description (if asked)

> Unwanted gifts happen because givers shop for the unwrapping moment while recipients care about usefulness (Galak, Givi & Williams, 2016). Asking fixes it, but asking is awkward, so Know-It-Elf turns asking into a game. One player secretly ranks eight brand-free gifts; friends pick what they'd give; Tinsel, an AI elf, seals its own guess with a SHA-256 hash before the reveal, and your browser checks the seal. The reveal is an unwrapping: the board turns into presents, unwrapped worst first, coal, misses, 3rd, 2nd, 1st, and each phone unwraps its player's pick in step with the TV. Tinsel learns from every reveal (and is handicapped so humans usually win). Everyone leaves with a private wish card: confirmed wants, hard nopes and what friends got wrong, as a link, a picture for a story, or a page to print.
>
> Netlify Server makes it work: rooms, clocks and secrets live in one long-running process with WebSockets; `onShutdown` snapshots rooms to Netlify Blobs and clients reconnect to a new instance with the same seats, picks and time left. Seeing every room at once, it also tallies what giftees really rank first and shows the favourites on the front page. `/how` shows it live, and every solo game has a restart drill. Tinsel uses Gemini through Netlify AI Gateway with a 4-second timeout and a heuristic fallback. We red-teamed it before submitting (per-network limits, owner-only deletes, a strict CSP, a clean axe scan), and built it to sleep: one small instance, quiet rooms that pause, CDN-cached reads and skipped builds, so it costs next to nothing when nobody is playing. Solo mode takes 4 minutes, no sign-up.

## The film

**1 min 55 s, 1920 × 1080 at 30 fps, captions burned in and as a separate track, about -15 LUFS.** Recorded from the real game (a local build) with scripted players: a 1080p TV and four phones, filmed at once and paced to the narration. Three voices from Sarvam Bulbul: a narrator, Tinsel, and Netlify Server for the parts about the server. The opening and the end card are made from the game's own UI: its CSS, wrapping paper, gift photos and marks, so a present unwraps into a gift nobody wanted at the start and into the giftee's real first choice at the end. The server and proof scenes use two bought getdesign.md video templates (HyperFrames), restyled with this design system. The music and sounds are made in code and dip under every line.

| Time | Chapter | What's on screen |
|---|---|---|
| 0:00 | What it is | A present unwraps into a gift nobody wanted ("Oh, thanks. I love it.") and gets the coal; a board of eight unwraps while the giftee's top three, friends' guesses and Tinsel's sealed guess land; then the name and "Find out who really knows you" |
| 0:15 | One TV, every phone | The TV lobby with the room code, a phone joining |
| 0:22 | Rank in secret | The giftee's phone: a top three and the coal |
| 0:32 | Everyone guesses | A friend picks; the camera leans in on Tinsel's sealed guess |
| 0:39 | The reveal | The TV unwraps every pick; the scores; Tinsel's seal checked |
| 0:50 | The wish card | The finale on the TV and a wish card on a phone |
| 0:57 | Netlify Server, the referee | Seven jobs, one process: rooms, clocks, seals, WebSockets, AI Gateway, Blobs, the CDN |
| 1:17 | Restarts don't end the party | The real restart drill: snapshot to Blobs, close with 1012, same seats |
| 1:30 | Built like a real product | 61 tests, checks on every push, 2 red-team rounds, a server that sleeps |
| 1:42 | Play it | elf.byharsh.cv, solo or a party, then the end card: a present unwraps into the giftee's real first choice |

Where it lives: [film.byharsh.cv](https://film.byharsh.cv) (a Cloudflare Worker streaming from R2, so watching it costs nothing on Netlify), and the MP4, poster and captions on the [v1.1.0 release](https://github.com/harshbhx/know-it-elf/releases/tag/v1.1.0). The README's GIFs are cut from it.

**For YouTube, if you post it there:**

> **Title:** Know-It-Elf: find out who really knows you (Netlify Unwrapped 2026)
>
> **Description:** A holiday party game on Netlify Server. One friend secretly ranks the gifts they'd actually want; everyone else, and an AI elf called Tinsel, race to guess. Everyone leaves with a wish card their friends double-checked.
>
> Play: https://elf.byharsh.cv · Code: https://github.com/harshbhx/know-it-elf · Built for Netlify Unwrapped 2026 (Week 1, Gifting).
>
> 0:00 What it is · 0:15 One TV, every phone · 0:22 Rank in secret · 0:32 Everyone guesses · 0:39 The reveal · 0:50 The wish card · 0:57 Netlify Server, the referee · 1:17 Restarts don't end the party · 1:30 Built like a real product · 1:42 Play it
>
> Recorded from the real game with scripted players. Voices: Sarvam Bulbul. Opening and end card made from the game's own UI; two scenes use getdesign.md video templates.

## After submitting

- Lock production deploys (see [DEPLOY.md](DEPLOY.md#during-judging)).
- Post on X with the live link and the film (`@netlify`).
- Keep the site live and free to play through 31 December 2026 (a rule of the hackathon), with judging on 15 to 17 December.
