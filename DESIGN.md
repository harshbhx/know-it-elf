---
version: alpha
name: know-it-elf
description: >-
  Midnight wrapping paper. A party game set at night: deep plum and pine like
  wrapping paper under fairy lights, gold foil for the one thing to press, and
  warm paper for every gift. Original elf characters, envelopes and wax seals
  carry the personality; the UI around them stays quiet so the reveal can be loud.
  Two polarities: Play (plum night) for the game and Read (paper day) for docs
  and wish cards.

colors:
  primary: "#f2c14e"
  primary-strong: "#e2ab38"
  primary-soft: "#f8d983"
  on-primary: "#3a2208"
  canvas: "#170a1c"
  canvas-raised: "#22102a"
  surface: "#2b1435"
  surface-high: "#371a43"
  surface-accent: "#4c2359"
  plum: "#643074"
  pine-deep: "#0c241d"
  pine-dark: "#12382d"
  pine: "#1f5c49"
  pine-bright: "#3f9a7a"
  paper: "#fdf8ee"
  paper-warm: "#f7ecd6"
  paper-edge: "#ecdab7"
  ribbon: "#e2445c"
  ribbon-deep: "#c22f48"
  mint: "#7fd1b9"
  coal: "#3a3441"
  coal-deep: "#121016"
  coal-paper: "#c8c0cc"
  ink: "#fbf3e4"
  ink-dim: "#cfb9d6"
  ink-faint: "#9c86a6"
  ink-dark: "#2a1830"
  ink-dark-muted: "#6b5a70"
  rank-1: "#f2c14e"
  rank-2: "#7fd1b9"
  rank-3: "#f39ab6"
  seal: "#c22f48"
  seal-verified: "#2f7a5f"
  slot-practical: "#2f7a5f"
  slot-experience: "#ef5f74"
  slot-treat: "#f2c14e"
  slot-cozy: "#f39ab6"
  slot-voucher: "#8ec5f2"
  slot-wildcard: "#b79cf2"
  slot-safe: "#b89b6a"
  white: "#ffffff"

typography:
  display-hero:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 62px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: 0.3px
  display-lg:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: 0.2px
  heading-md:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0
  eyebrow:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 12.5px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 1.75px
  body:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  body-strong:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 800
    lineHeight: 1.5
    letterSpacing: 0
  caption:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0
  button:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.17px
  gift-name:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 16.5px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: 0
  gift-kind:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: 1.45px
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: -0.15px
  room-code:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 7.8px

rounded:
  none: 0px
  inner: 6px
  element: 10px
  input: 14px
  container: 16px
  page: 24px
  pill: 9999px

spacing:
  "0-5": 2px
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  "10": 40px
  "12": 48px
  "16": 64px
  "20": 80px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: 12px 22px
    height: 48px
  button-primary-pressed:
    backgroundColor: "{colors.primary-strong}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
  button-big:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: 16px 30px
    height: 60px
  button-ghost:
    backgroundColor: "{colors.surface-high}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: 12px 22px
    height: 48px
  button-ribbon:
    backgroundColor: "{colors.ribbon-deep}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: 12px 22px
    height: 48px
  button-small:
    backgroundColor: "{colors.surface-high}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: 8px 16px
    height: 44px
  icon-button:
    backgroundColor: "{colors.surface-high}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: 44px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: 12px 16px
    height: 50px
  room-code-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.room-code}"
    rounded: "{rounded.input}"
    height: 64px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.page}"
    padding: 28px
  panel-pine:
    backgroundColor: "{colors.pine-dark}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.page}"
    padding: 28px
  gift-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.gift-name}"
    rounded: "{rounded.container}"
    padding: 18px 12px 14px
    height: 150px
  gift-card-coal:
    backgroundColor: "{colors.coal-paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.gift-name}"
    rounded: "{rounded.container}"
  gift-kind-label:
    textColor: "{colors.ink-dark-muted}"
    typography: "{typography.gift-kind}"
  rank-badge-first:
    backgroundColor: "{colors.rank-1}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.heading-md}"
    size: 40px
  rank-badge-second:
    backgroundColor: "{colors.rank-2}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.pill}"
    size: 34px
  rank-badge-third:
    backgroundColor: "{colors.rank-3}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.pill}"
    size: 34px
  coal-badge:
    backgroundColor: "{colors.coal}"
    textColor: "{colors.ink-dim}"
    size: 34px
  seal-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.pill}"
    padding: 6px 14px 6px 6px
  seal-chip-verified:
    backgroundColor: "{colors.pine-dark}"
    textColor: "{colors.mint}"
    typography: "{typography.mono}"
    rounded: "{rounded.pill}"
    padding: 6px 14px 6px 6px
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-dim}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: 6px 12px
  notebook:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.caption}"
    rounded: "{rounded.container}"
    padding: 16px 18px 14px 34px
  scoreboard-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.element}"
    padding: 10px 14px
  scoreboard-row-you:
    backgroundColor: "{colors.surface-high}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.element}"
    padding: 10px 14px
  reveal-step:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.container}"
    padding: 14px 18px
  reveal-step-first:
    backgroundColor: "{colors.surface-accent}"
    textColor: "{colors.ink}"
    typography: "{typography.heading-md}"
    rounded: "{rounded.container}"
    padding: 14px 18px
  toast:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: 10px 18px
  wish-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.page}"
    padding: 32px
  doc-canvas:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
  doc-sidebar:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark-muted}"
    typography: "{typography.caption}"
    width: 248px
  doc-link:
    textColor: "{colors.plum}"
    typography: "{typography.body}"
  code-block:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.container}"
    padding: 18px 20px
  inline-code:
    backgroundColor: "{colors.paper-warm}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.mono}"
    rounded: "{rounded.inner}"
    padding: 2px 6px
  gift-disc-practical:
    backgroundColor: "{colors.slot-practical}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-experience:
    backgroundColor: "{colors.slot-experience}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-treat:
    backgroundColor: "{colors.slot-treat}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-cozy:
    backgroundColor: "{colors.slot-cozy}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-voucher:
    backgroundColor: "{colors.slot-voucher}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-wildcard:
    backgroundColor: "{colors.slot-wildcard}"
    rounded: "{rounded.pill}"
    size: 62px
  gift-disc-safe:
    backgroundColor: "{colors.slot-safe}"
    rounded: "{rounded.pill}"
    size: 62px
  wax-seal:
    backgroundColor: "{colors.seal}"
    rounded: "{rounded.pill}"
    size: 30px
  wax-seal-verified:
    backgroundColor: "{colors.seal-verified}"
    rounded: "{rounded.pill}"
    size: 30px
  eyebrow-label:
    textColor: "{colors.primary-soft}"
    typography: "{typography.eyebrow}"
  link-on-night:
    textColor: "{colors.primary-soft}"
    typography: "{typography.body}"
  caption-faint:
    textColor: "{colors.ink-faint}"
    typography: "{typography.caption}"
  timer-ring:
    textColor: "{colors.primary}"
    typography: "{typography.heading-md}"
    size: 64px
  timer-ring-urgent:
    textColor: "{colors.ribbon}"
    typography: "{typography.heading-md}"
    size: 64px
  coal-lump:
    backgroundColor: "{colors.coal-deep}"
    rounded: "{rounded.pill}"
    size: 34px
  doc-code-glow:
    backgroundColor: "{colors.canvas-raised}"
    rounded: "{rounded.container}"
  panel-pine-deep:
    backgroundColor: "{colors.pine-deep}"
    rounded: "{rounded.page}"
  verified-text:
    textColor: "{colors.pine}"
    typography: "{typography.mono}"
  doc-hairline:
    backgroundColor: "{colors.paper-edge}"
    size: 1px
  doc-callout-tip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.element}"
  callout-note:
    backgroundColor: "{colors.paper-warm}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.element}"
    padding: 14px 18px
---

# Know-It-Elf design system

**Midnight wrapping paper.** The game happens at night: deep plum and pine like wrapping paper under fairy lights, gold foil for the one thing you should press, and warm paper for every gift. Original characters (Tinsel, Sprig, Holly and Nani), envelopes and wax seals carry the personality, so the interface around them can stay quiet and the reveal can be loud. There is no Santa iconography, so it works for Christmas, Diwali and New Year alike.

This file is the single source of truth. The front matter above is machine-readable (the [design.md](https://getdesign.md) format): `src/styles/tokens.css` and `design/tokens.json` are generated from it, and both the game (`src/styles/app.css`) and the docs site (`docs-site/`) read those tokens.

## Where it comes from

We studied design systems close to what we make and kept what fits a party game:

| From | What we took | What we left |
|---|---|---|
| **Apple** (getdesign.md) | 17 px body text; 44 px touch targets; pill-shaped primary actions; one interactive accent; a single "product" shadow, which here belongs to gift cards; whitespace as a pedestal; press feedback by scale; a frosted sticky bar | SF Pro (licensed to Apple platforms; we use open fonts), the white museum canvas |
| **Sentry** (getdesign.md) | A deep violet night canvas with illustrated mascots at section junctions; one highlight device used rarely (our gold keyword); uppercase eyebrows with tracking; a single primary CTA per view | Lime and hot pink, the condensed display face |
| **PostHog** (getdesign.md) | Documentation on a warm cream canvas with mascots in the margins; a 240 px sticky sidebar and a ~720 px reading column; four callout types; dark code islands on light pages | Olive greys, IBM Plex |
| **Astryx** (Meta, MIT) | Semantic tokens over raw values; a 4 px spacing scale in rem; radius names (inner, element, container, page); elevation chosen by stacking order; motion in fast, medium and slow bands; icons addressed by meaning, not by library; illustration rules for empty states | Its React component library (our UI is small and bespoke) |

## Polarities

| Polarity | Canvas | Used for | Feel |
|---|---|---|---|
| **Play** | `canvas` #170a1c with plum and pine glows and a faint gold pattern | Landing, solo, TV, phone controller, `/how` | Night, fairy lights, a stage |
| **Read** | `paper` #fdf8ee | Wish cards, gift cards, the notebook, the docs site | Day, a letter, a book |

Never blend the two inside one band. Paper objects (gift cards, the notebook, the wish card) may sit on the night canvas, like real paper on a table; night objects (code blocks) may sit on paper, like a photo in a book.

## Color

### Brand

| Token | Hex | Role |
|---|---|---|
| `primary` | #f2c14e | Gold foil. **The only color for "press this"**: the main button on each screen, focus rings, selected gifts. Also rank 1. |
| `primary-strong` | #e2ab38 | Pressed primary, the bottom of the gold gradient |
| `primary-soft` | #f8d983 | Links and eyebrows on the night canvas |
| `on-primary` | #3a2208 | Text on gold (8.9:1) |
| `ribbon` / `ribbon-deep` | #e2445c / #c22f48 | Wax seals, the "Host a party" ribbon button, warnings. Never body text on dark. |
| `pine` family | #0c241d → #3f9a7a | The second wrapping paper: verified seals, Tinsel's success, pine panels |
| `plum` family | #170a1c → #643074 | The night: canvas, surfaces, the docs link color on paper |

### Text

| Token | On | Contrast | Use |
|---|---|---|---|
| `ink` #fbf3e4 | canvas | 17.4:1 | Headlines and body on the night canvas |
| `ink-dim` #cfb9d6 | canvas | 10.5:1 | Secondary text |
| `ink-faint` #9c86a6 | canvas | 5.8:1 | Captions and footers (never below 14 px) |
| `ink-dark` #2a1830 | paper | 15.6:1 | Text on gifts, wish cards, docs |
| `ink-dark-muted` #6b5a70 | paper | 6.0:1 | Gift kinds, metadata on paper |
| `plum` #643074 | paper | 9.0:1 | Links on paper (docs) |

### Game

| Token | Hex | Meaning |
|---|---|---|
| `rank-1` | #f2c14e | 1st choice (also a star shape) |
| `rank-2` | #7fd1b9 | 2nd choice (numbered disc) |
| `rank-3` | #f39ab6 | 3rd choice (numbered disc) |
| `coal` | #3a3441 | Coal: greyed card, strike-through, ringed lump |
| `seal` / `seal-verified` | #c22f48 / #2f7a5f | A sealed guess turns pine green when the browser verifies it |
| `slot-*` | seven hues | One per kind of gift (practical, experience, treat, cosy, voucher, wildcard, classic), used only as the disc behind the gift icon |

Rank colors never carry meaning alone: 1st is a star, 2nd and 3rd are numbered discs, coal is a lump with a ring.

## Typography

Three open families, self-hosted through Fontsource (no third-party requests):

- **Fredoka** (display): rounded and warm, like letters cut from paper. Headlines, buttons, gift names, eyebrows. Weights 500, 600, 700.
- **Nunito** (text): rounded terminals that match Fredoka, very legible at 17 px. Weights 400, 700, 800.
- **JetBrains Mono** (code and proof): seals, hashes, room codes, code blocks. Weights 500, 700.

| Token | Size | Weight | Line height | Use |
|---|---|---|---|---|
| `display-hero` | 62 px (fluid from 34 px) | 600 | 1.05 | One per page: the landing headline, a screen's title |
| `display-lg` | 34 px (fluid from 23 px) | 600 | 1.1 | Section titles, "Board 2 of 3" |
| `heading-md` | 20 px | 600 | 1.2 | Card titles, reveal steps |
| `eyebrow` | 12.5 px, uppercase, +0.14 em | 600 | 1.3 | Context above a title: "AROUND ₹1,500 · SOLO" |
| `body` | **17 px** | 400 | 1.5 | Everything you read |
| `body-strong` | 17 px | 800 | 1.5 | Names, scores, emphasis |
| `caption` | 14 px | 400 | 1.43 | Hints, footers, notebook lines |
| `button` | 17 px | 600 | 1 | Button labels (sentence case, never all caps) |
| `gift-name` | 16.5 px | 600 | 1.15 | The name on a gift card |
| `gift-kind` | 12 px, uppercase, +0.12 em | 800 | 1.2 | "PRACTICAL", "EXPERIENCE" under a gift |
| `mono` | 15 px | 500 | 1.5 | Hashes, ids, code |
| `room-code` | 26 px, +0.3 em | 700 | 1 | Typing or showing a room code |

Rules: body text is 17 px (the Apple reading pace, and comfortable on a phone at arm's length). Headlines use `clamp()` to scale with the screen. On a TV, the board and the reveal scale up (`gift.big`), not the body text.

## Layout and spacing

Spacing follows a 4 px scale (Astryx): `--spacing-1` = 4 px up to `--spacing-20` = 80 px. Small steps (4–12) inside components, 16–24 between components, 32–80 between sections. If a value isn't on the scale, reconsider the design.

| Container | Max width | Notes |
|---|---|---|
| Default page | 1180 px | Landing, solo, join, `/how` |
| TV | 1440 px | The host screen: board, envelopes, notebook and scores at a glance |
| Phone controller | 100% | One column, thumb-reachable actions at the bottom |
| Docs | 248 px sidebar + 720 px article + 200 px contents | The contents rail hides below 1200 px, the sidebar becomes a drawer below 900 px |

The board is a 4 × 2 grid on wide screens and 2 × 4 below 720 px, so every gift stays at least 150 px tall and tappable.

## Elevation

Chosen by stacking order (Astryx), with one signature shadow (Apple's rule, where the "product" is the gift):

```yaml tokens
shadow:
  card: 0 1px 0 rgba(255, 255, 255, 0.5) inset, 0 10px 24px -12px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.25)
  lift: 0 18px 40px -16px rgba(0, 0, 0, 0.7)
  glow-primary: 0 1px 0 rgba(255, 255, 255, 0.6) inset, 0 10px 24px -10px rgba(242, 193, 78, 0.8)
  focus: 0 0 0 3px rgba(242, 193, 78, 0.9)
font:
  display: Fredoka, Nunito, ui-rounded, system-ui, sans-serif
  text: Nunito, ui-rounded, system-ui, sans-serif
  code: "\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace"
```

| Level | Treatment | Use |
|---|---|---|
| none | Flat | Chips, seats, rows, text |
| low | A 1 px inner highlight and a soft drop (`--shadow-card`) | **Gift cards**, the notebook, the wish card: paper resting on the table |
| med | `--shadow-lift` | Panels, a gift card under the cursor, the toast |
| high | `--shadow-lift` plus a dimmed backdrop | Dialogs (rarely used) |

Glow is reserved for the primary button (a gold underglow) and the live dot.

## Shape

| Token | Value | Use |
|---|---|---|
| `inner` | 6 px | Inline code, small tags |
| `element` | 10 px | Scoreboard rows, docs callouts |
| `input` | 14 px | Text inputs |
| `container` | 16 px | Gift cards, reveal steps, code blocks |
| `page` | 24 px | Panels, the wish card |
| `pill` | 9999 px | Every button, chips, seat tags, the toast |

Nested corners stay concentric: inner radius = outer radius − padding.

## Motion

Motion and elevation aren't part of the design.md token schema, so their values live in `yaml tokens` blocks like this one; `npm run tokens` reads them along with the front matter.

```yaml tokens
motion:
  fast: 140ms
  medium: 410ms
  slow: 975ms
  ease-standard: cubic-bezier(0.24, 1, 0.4, 1)
  ease-bounce: cubic-bezier(0.2, 0.9, 0.3, 1.3)
  ease-exit: cubic-bezier(0.3, 0, 0.6, 0.6)
```

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 140 ms | Hover, press, toggles: anything done many times a minute |
| `--motion-medium` | 410 ms | Cards entering, envelopes sealing, panels |
| `--motion-slow` | 975 ms | Rare, celebratory moments |
| `--ease-standard` | cubic-bezier(0.24, 1, 0.4, 1) | State changes, entrances |
| `--ease-bounce` | cubic-bezier(0.2, 0.9, 0.3, 1.3) | Paper things: a gift unwrapping, a seal pressing (a small overshoot) |
| `--ease-exit` | cubic-bezier(0.3, 0, 0.6, 0.6) | Things leaving |

**The reveal is choreography, not decoration.** Steps arrive every 1.6 s (coal, misses, 3rd, 2nd, 1st), each with an unwrap animation and a sound, then a 2.8 s pause on 1st place. Motion never blocks input, and with `prefers-reduced-motion` every animation is replaced by an instant change (the reveal still steps, it just doesn't move).

## Sound

Every cue is synthesised with Web Audio (`src/lib/sound.ts`): no files, no licences. Sound starts only after the first tap, mute is one button in the top bar and is remembered.

| Cue | When | Character |
|---|---|---|
| Rustle | A pick or ranking is sealed; a gift unwraps | A short burst of filtered paper noise |
| Chime | 3rd, 2nd and 1st are revealed | A bell, brighter for better ranks; 1st adds a third note |
| Whoosh | The misses are revealed | Soft, airy noise |
| Thud | The coal is revealed | A low sine with a little rumble |
| Tick | Each of the last ten seconds | A tiny square-wave tick |

## Iconography

Icons are addressed **by meaning** (the Astryx rule), through one registry: `src/lib/icons.ts`, rendered by `<Icon name="copy" />` from `src/components/Icon.tsx`. Code asks for `close`, `copy`, `copied`, `restart`; the registry decides it's Phosphor's `X`, `Copy`, `Checks`, `ArrowsClockwise`. Swapping the icon set later changes one file.

- **Library**: [Phosphor Icons](https://phosphoricons.com) (MIT). Confetti is [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC), colored from the tokens at runtime. UI icons use the `bold` weight at 18–24 px; gift icons use `duotone` at 32–40 px inside a 62 px colored disc (the gift's kind).
- **Gift icons** are generated from the deck (`src/lib/icons.generated.tsx`), so the bundle carries only the icons the deck uses.
- **Always with a label** for actions (Apple's rule): an icon alone only for universally known controls (close, mute) and then with an `aria-label`.
- **Not SF Symbols.** Apple's licence limits SF Symbols to apps on Apple platforms, so the web uses Phosphor, which shares their rounded, friendly geometry.

| Meaning | Icon | Used for |
|---|---|---|
| `close` | X | Dismiss a toast or banner |
| `copy` / `copied` | Copy / Checks | Copy a room link or wish card link |
| `share` | ShareNetwork | Share a wish card |
| `delete` | Trash | Delete a wish card |
| `restart` | ArrowsClockwise | The restart drill, reconnect |
| `play` | Play | Start a game |
| `host` | Television | Host on a TV |
| `join` | DeviceMobile | Join from a phone |
| `sound` / `muted` | SpeakerHigh / SpeakerSlash | The sound toggle |
| `seal` | Seal | Sealed guesses |
| `verified` | SealCheck | A seal the browser checked |
| `trophy` | Trophy | Awards |
| `pause` | Pause | A paused clock |
| `miss` | X | A missed guess in the reveal |
| `info` / `warning` / `success` | Info / Warning / CheckCircle | Notices and docs callouts |
| `external` | ArrowSquareOut | Links that leave the site |
| `menu` / `search` | List / MagnifyingGlass | The docs site |

## Illustration

All illustrations are original inline SVG (`src/art/Art.tsx`): the logo (a gift box wearing an elf hat), the four characters, gift boxes in six papers, envelopes, wax seals and coal.

- **One style**: flat shapes, no outlines, two or three colors per object plus a highlight. Never mix in stock or AI-generated art.
- **The cast has jobs**: Tinsel (the AI, green hat with stars) appears wherever the elf thinks or speaks; Sprig (practical, green) and Holly (chaos, red) only as guessers; Nani only in solo board 3.
- **Mascots mark junctions** (Sentry's rule): they sit at the edge of a section or beside a title, never inside dense lists or tables.
- **Empty and error states** get a character at 84–120 px with a title and a next step (Astryx's rule): "Lost in the workshop. Holly is looking for it."

## Game graphics

| Element | Spec |
|---|---|
| **Gift card** | Paper gradient (`paper` → `paper-warm`), radius 16, min height 150 (190 on the TV), the gift icon in a 62 px kind-colored disc, name in `gift-name`, kind in `gift-kind`. Hover lifts 3 px and tilts −0.4°. Selected: a 4 px gold outline. Coal: grey paper, desaturated icon, struck-through name, ringed coal badge. Someone's pick: a plum "your pick" tab. |
| **Rank badges** | 1st: a 40 px gold star. 2nd and 3rd: 34 px mint and rose discs with numerals. Coal: an irregular grey lump with a paper ring. |
| **Envelope** | One per guesser; flips to a sealed envelope with a wax seal (−4°, 1.04×) when they lock in. |
| **Seal chip** | Ribbon tint with "Tinsel sealed a guess" and the first 8 hash characters; turns pine with "Seal checked" after verification. |
| **Timer ring** | A ring around the remaining seconds; gold, then ribbon under 10 s. Paused clocks show a pause glyph. |
| **Reveal theatre** | Steps stack upward from coal to 1st; each names the gift, the guessers (avatars) and the points. 1st place gets the gold row and the hit cue. |
| **Celebration** | A short burst of paper confetti (gold, ribbon, pine, mint, paper) when a human hits the giftee's 1st choice, and on the finale. One burst per reveal at most, small on phones, off with reduced motion. |
| **Notebook** | Lined paper with a ribbon margin rule and Tinsel's avatar; lines appear as Tinsel learns. |
| **TV distance** | Everything players must read from the sofa (gift names, timer, code) is at least 24 px on a 1080p screen. |

## Components

The front matter lists every component with its tokens. The main ones:

- **Buttons**: `button-primary` (gold pill, 48 px; one per view), `button-big` (60 px, for the landing and lobby), `button-ghost` (translucent), `button-ribbon` (the party action), `button-small` (44 px), `icon-button` (44 px circle). Press: `scale(0.97)` and 1 px down. Disabled: 45% opacity, no motion.
- **Inputs**: `text-input` (50 px, 14 px radius, gold border on focus) and `room-code-input` (mono, uppercase, wide tracking).
- **Surfaces**: `panel` (plum glass, 24 px radius), `panel-pine`, `wish-card` (paper), `notebook` (paper).
- **Game**: `gift-card`, rank badges, `seal-chip`, envelopes, `scoreboard-row` (your row outlined in gold), `reveal-step`, `toast` (a paper pill at the bottom).
- **Docs**: `doc-canvas`, `doc-sidebar`, `doc-link`, `code-block` (a night island on paper), `inline-code`, `callout-note` (and tip, important, warning, caution variants).

## Docs site

The docs site (`/docs`) is the **Read** polarity of the same system: paper canvas, `ink-dark` text at 17 px, plum links, night code blocks, Fredoka headings and a mascot at the top of each page. It's generated from the Markdown in `docs/`, so GitHub and the site always show the same words. Callouts use GitHub's alert syntax (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), so they render on both.

## Voice and tone

- Plain, warm English. Short sentences. Talk to the player as "you".
- Errors are written for players and say what to do: "That room code doesn't look right." not "Invalid code."
- The elf is cheeky, never mean. It explains its guesses in one line.
- No trademarks in the UI; credits live on `/how`.

## Accessibility

- Contrast: all text meets WCAG AA; body text exceeds AAA (see the color tables).
- Focus: a 3 px gold ring with a 3 px offset on every interactive element.
- Targets: at least 44 × 44 px; gift cards are much larger.
- Meaning never by color alone: shapes and numerals for ranks, text for every state.
- `prefers-reduced-motion` turns animations into instant changes.
- Every image has a role: decorative SVGs are `aria-hidden`; characters that carry meaning have labels.

## Do and don't

**Do**
- Use one `button-primary` per view; everything else is ghost or small.
- Change a color, size or font in the front matter of this file, then run `npm run tokens`. CI fails if `tokens.css` is out of date.
- Put paper objects on the night canvas, and night code blocks on paper.
- Use tokens (`var(--color-primary)`, `var(--spacing-4)`) for every solid color, font, radius and space. Gradient stops and tints are derived from tokens with `color-mix()`; neutral white and black overlays may stay `rgba()`.
- Let the gift cards carry the shadow; keep the UI chrome flat.

**Don't**
- Don't add a second "press this" color. Gold is the action.
- Don't use ribbon red for body text or large fills on the night canvas.
- Don't put mascots inside lists, tables or cards full of text.
- Don't use emoji as icons in the UI (they render differently on every phone).
- Don't use Santa, reindeer or trademarked characters.

## Responsive

| Width | Changes |
|---|---|
| ≤ 390 px | The phone controller layout: one column, actions at the bottom, board 2 × 4 |
| ≤ 720 px | Board switches to 2 × 4; panels stack |
| ≤ 900 px | Docs sidebar becomes a drawer |
| ≥ 1200 px | Docs contents rail appears |
| ≥ 1440 px | TV layout at full size (`main.wide`) |

## Files

| File | What |
|---|---|
| `DESIGN.md` | This file: the source of truth |
| `src/styles/tokens.css` | CSS custom properties generated from the front matter |
| `design/tokens.json` | The same tokens in W3C design-token (DTCG) format |
| `src/styles/app.css` | The game's styles, built on the tokens |
| `src/lib/icons.ts`, `src/components/Icon.tsx` | The icon registry (meaning → Phosphor icon) and its component |
| `src/lib/celebrate.ts` | The confetti rules |
| `src/art/Art.tsx` | Original SVG illustrations |
| `docs-site/` | The docs site's builder, styles and script |
| `scripts/design-tokens.ts` | Generates the token files (`npm run tokens`; `--check` in CI) |
