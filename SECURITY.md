# Security

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately on GitHub instead: **Security → Report a vulnerability** on this repository (private vulnerability reporting is on). Only the maintainer sees the report, and we can fix it before anything is public.

Useful things to include: what you did, what happened, and what you expected, with the page or message involved (`/ws`, `/api/...`). Please don't test against other people's games: run the game locally (`npm run dev`, see the README) and attack that.

We reply within a few days while the hackathon is on (December 2026).

## What's in scope

The game server (`netlify/server/`), the WebSocket protocol, the HTTP API, wish cards, and the site itself (https://elf.byharsh.cv). Things we especially care about:

- Seeing anyone's pick, ranking or Tinsel's guess before the reveal.
- Acting as another player or as the host.
- Reading or deleting a wish card that isn't yours.
- Taking the server down from one network.
- Anything that gets text past the name and line filters onto someone else's screen.

## What we already did

We attacked the game ourselves before submitting and fixed what got through. [docs/SECURITY-REVIEW.md](docs/SECURITY-REVIEW.md) lists what we tried, the findings, the fixes and their tests, and the risks we accepted. CodeQL scans every push, and CI plays the game under the Content Security Policy and runs an accessibility scan on every pull request.

## Supported versions

Only `main`, which is what's deployed.
