---
version: alpha
name: know-it-elf
description: >-
  The Wish Book. The game is a holiday gift catalog that the table marks up:
  the giftee circles what they want in red marker and crosses out the coal,
  friends stick coloured dots on their guesses, and the elf stamps a gold
  foil seal on its own. Pages are white and printed in two inks, fir green
  and marker red, and they rest on a fir-green table. Every bit of
  personality comes from those marks; the page around them stays plain.

colors:
  primary: "#E3262E"
  fir: "#0F4433"
  fir-deep: "#0A3326"
  fir-soft: "#4A6B5E"
  fir-line: "#2E6150"
  on-fir: "#FFFFFF"
  on-fir-soft: "#B9D3C7"
  page: "#FFFFFF"
  page-shade: "#F2F4F0"
  rule: "#D8DED8"
  marker: "#E3262E"
  marker-deep: "#B5161D"
  on-marker: "#FFFFFF"
  charcoal: "#33312E"
  highlighter: "#FFE14D"
  foil: "#C9993A"
  foil-light: "#F0D78C"
  foil-deep: "#8F6A1E"
  ok: "#0B7A50"
  sticker-blue: "#2B45D6"
  sticker-green: "#0A8455"
  sticker-orange: "#FF8A00"
  sticker-purple: "#A44BDE"
  sticker-pink: "#FF5FA2"
  sticker-teal: "#00A3B4"
  sticker-kraft: "#8C6A3F"
  sticker-yellow: "#FFD23F"
  slot-practical: "#DCEBE3"
  slot-experience: "#FFE0DA"
  slot-treat: "#FFF0B8"
  slot-cozy: "#F3E3F7"
  slot-voucher: "#DCE6FF"
  slot-wildcard: "#FFE6CC"
  slot-safe: "#EDE6DA"

typography:
  display-hero:
    fontFamily: "Fraunces Variable, Fraunces, Georgia, serif"
    fontSize: 72px
    fontWeight: 850
    lineHeight: 0.98
    letterSpacing: -1.4px
  display-lg:
    fontFamily: "Fraunces Variable, Fraunces, Georgia, serif"
    fontSize: 44px
    fontWeight: 850
    lineHeight: 1.02
    letterSpacing: -0.8px
  display-md:
    fontFamily: "Fraunces Variable, Fraunces, Georgia, serif"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: -0.3px
  heading-sm:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0
  body:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  body-strong:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 650
    lineHeight: 1.5
    letterSpacing: 0
  caption:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 450
    lineHeight: 1.45
    letterSpacing: 0.1px
  fine-print:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.2px
  button:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.1px
  item-name:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: 0
  item-key:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 850
    lineHeight: 1
    letterSpacing: 0.4px
  hand:
    fontFamily: "Caveat Variable, Caveat, cursive"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: 0
  hand-lg:
    fontFamily: "Caveat Variable, Caveat, cursive"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0
  room-code:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: 30px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 6px

rounded:
  none: 0px
  paper: 3px
  tag: 6px
  label: 12px
  dot: 9999px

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
  "24": 96px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-marker}"
    typography: "{typography.button}"
    rounded: "{rounded.label}"
    padding: 14px 24px
    height: 52px
  button-primary-pressed:
    backgroundColor: "{colors.marker-deep}"
    textColor: "{colors.on-marker}"
    typography: "{typography.button}"
    rounded: "{rounded.label}"
  button-paper:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.button}"
    rounded: "{rounded.label}"
    padding: 14px 22px
    height: 52px
  button-on-fir:
    backgroundColor: "{colors.fir-deep}"
    textColor: "{colors.on-fir}"
    typography: "{typography.button}"
    rounded: "{rounded.label}"
    padding: 14px 22px
    height: 52px
  button-small:
    backgroundColor: "{colors.page-shade}"
    textColor: "{colors.fir}"
    typography: "{typography.caption}"
    rounded: "{rounded.label}"
    padding: 8px 14px
    height: 44px
  icon-button:
    backgroundColor: "{colors.fir-deep}"
    textColor: "{colors.on-fir}"
    rounded: "{rounded.dot}"
    size: 44px
  text-input:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body}"
    rounded: "{rounded.paper}"
    padding: 12px 14px
    height: 52px
  room-code-input:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.room-code}"
    rounded: "{rounded.paper}"
    padding: 10px 14px
  hero-title:
    backgroundColor: "{colors.fir}"
    textColor: "{colors.on-fir}"
    typography: "{typography.display-hero}"
  section-title:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.display-lg}"
  page-title:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.display-md}"
  heading:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.heading-sm}"
  fine-print:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir-soft}"
    typography: "{typography.fine-print}"
  fir-band:
    backgroundColor: "{colors.fir}"
    textColor: "{colors.on-fir}"
    typography: "{typography.body}"
  fir-band-muted:
    backgroundColor: "{colors.fir}"
    textColor: "{colors.on-fir-soft}"
    typography: "{typography.caption}"
  footer:
    backgroundColor: "{colors.fir-deep}"
    textColor: "{colors.on-fir-soft}"
    typography: "{typography.caption}"
  divider:
    backgroundColor: "{colors.rule}"
    height: 1px
  divider-on-fir:
    backgroundColor: "{colors.fir-line}"
    height: 1px
  inset:
    backgroundColor: "{colors.page-shade}"
    textColor: "{colors.fir-soft}"
    typography: "{typography.caption}"
    rounded: "{rounded.paper}"
    padding: 12px 14px
  catalog-page:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body}"
    rounded: "{rounded.paper}"
    padding: 20px
  gift-tile:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.item-name}"
    rounded: "{rounded.none}"
    padding: 12px
  gift-key:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir-soft}"
    typography: "{typography.item-key}"
  gift-photo-practical:
    backgroundColor: "{colors.slot-practical}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-experience:
    backgroundColor: "{colors.slot-experience}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-treat:
    backgroundColor: "{colors.slot-treat}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-cozy:
    backgroundColor: "{colors.slot-cozy}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-voucher:
    backgroundColor: "{colors.slot-voucher}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-wildcard:
    backgroundColor: "{colors.slot-wildcard}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  gift-photo-safe:
    backgroundColor: "{colors.slot-safe}"
    textColor: "{colors.fir}"
    rounded: "{rounded.paper}"
    size: 64px
  rank-mark:
    backgroundColor: "{colors.page}"
    textColor: "{colors.marker}"
    typography: "{typography.hand-lg}"
  rank-mark-small:
    backgroundColor: "{colors.page}"
    textColor: "{colors.marker}"
    typography: "{typography.hand}"
  coal-mark:
    backgroundColor: "{colors.page}"
    textColor: "{colors.charcoal}"
    typography: "{typography.hand}"
  sticker-blue:
    backgroundColor: "{colors.sticker-blue}"
    textColor: "{colors.page}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-green:
    backgroundColor: "{colors.sticker-green}"
    textColor: "{colors.page}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-orange:
    backgroundColor: "{colors.sticker-orange}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-purple:
    backgroundColor: "{colors.sticker-purple}"
    textColor: "{colors.page}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-pink:
    backgroundColor: "{colors.sticker-pink}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-teal:
    backgroundColor: "{colors.sticker-teal}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-kraft:
    backgroundColor: "{colors.sticker-kraft}"
    textColor: "{colors.page}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  sticker-yellow:
    backgroundColor: "{colors.sticker-yellow}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.dot}"
    size: 36px
  foil-seal:
    backgroundColor: "{colors.foil}"
    textColor: "{colors.fir-deep}"
    rounded: "{rounded.dot}"
    size: 56px
  foil-seal-rim:
    backgroundColor: "{colors.foil-deep}"
    textColor: "{colors.page}"
    rounded: "{rounded.dot}"
  seal-chip:
    backgroundColor: "{colors.foil-light}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.caption}"
    rounded: "{rounded.dot}"
    padding: 6px 14px 6px 6px
  seal-chip-verified:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ok}"
    typography: "{typography.caption}"
    rounded: "{rounded.dot}"
    padding: 6px 14px 6px 6px
  timer:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.display-md}"
    rounded: "{rounded.dot}"
    size: 72px
  room-code:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.room-code}"
    rounded: "{rounded.paper}"
    padding: 16px 24px
  reveal-step:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body}"
    rounded: "{rounded.paper}"
    padding: 14px 16px
  points-plus:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ok}"
    typography: "{typography.display-md}"
  points-minus:
    backgroundColor: "{colors.page}"
    textColor: "{colors.marker-deep}"
    typography: "{typography.display-md}"
  scoreboard-row:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.none}"
    padding: 10px 14px
  scoreboard-row-you:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.fir}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.none}"
    padding: 10px 14px
  notebook:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.hand}"
    rounded: "{rounded.paper}"
    padding: 18px 20px
  wish-card:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body}"
    rounded: "{rounded.paper}"
    padding: 28px
  toast:
    backgroundColor: "{colors.fir-deep}"
    textColor: "{colors.on-fir}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.label}"
    padding: 12px 18px
  banner:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.caption}"
    rounded: "{rounded.paper}"
    padding: 10px 14px
  doc-canvas:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body}"
  doc-sidebar:
    backgroundColor: "{colors.page-shade}"
    textColor: "{colors.fir}"
    typography: "{typography.caption}"
  doc-link:
    backgroundColor: "{colors.page}"
    textColor: "{colors.fir}"
    typography: "{typography.body-strong}"
  code-block:
    backgroundColor: "{colors.fir-deep}"
    textColor: "{colors.on-fir}"
    typography: "{typography.mono}"
    rounded: "{rounded.paper}"
    padding: 16px 18px
  inline-code:
    backgroundColor: "{colors.page-shade}"
    textColor: "{colors.fir}"
    typography: "{typography.mono}"
    rounded: "{rounded.tag}"
    padding: 1px 5px
  callout-note:
    backgroundColor: "{colors.page}"
    textColor: "{colors.sticker-blue}"
    typography: "{typography.body-strong}"
  callout-tip:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ok}"
    typography: "{typography.body-strong}"
  callout-important:
    backgroundColor: "{colors.page}"
    textColor: "{colors.sticker-purple}"
    typography: "{typography.body-strong}"
  callout-warning:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.fir-deep}"
    typography: "{typography.body-strong}"
  callout-caution:
    backgroundColor: "{colors.page}"
    textColor: "{colors.marker-deep}"
    typography: "{typography.body-strong}"
---

# Know-It-Elf design system

**The Wish Book.** Every holiday, families used to get a fat gift catalog in the mail, and everyone went through it with a pen: circle this, cross that out, write a name in the margin. Know-It-Elf is that catalog, played as a game. Each board is a catalog page of eight gifts. The giftee circles their top three in red marker and crosses out the one they'd hate. Friends stick a coloured dot on the gift they'd give. Tinsel, the elf, stamps a gold foil seal on its guess before anyone sees anything. The reveal is the marks appearing, worst to best.

So the design system is really two things: **a printed page** that stays plain and legible, and **a set of marks** that people make on it. All the colour, motion and personality live in the marks.

This file is the single source of truth. The front matter is machine-readable ([design.md](https://getdesign.md) format): `npm run tokens` turns it into `src/styles/tokens.css` and `design/tokens.json`, which both the game (`src/styles/app.css`) and the docs site (`docs-site/`) use. CI fails if the generated files are out of date.

## Who marks what

| Who | Mark | Colour | Where it shows |
|---|---|---|---|
| The giftee | A marker circle with a handwritten 1, 2 or 3 | `marker` red | Their phone while ranking; everyone's screen during the reveal |
| The giftee | A scribbled X: the coal, the gift they'd hate | `charcoal` | Same |
| Each friend | A round sticker with their initial | One of eight `sticker-*` colours, theirs for the whole game | On the gift they picked, once the reveal starts |
| Tinsel | A gold foil seal with the elf's hat | `foil` | On its guess at the reveal; a small foil chip before that, carrying the hash |
| You | A highlighter swipe | `highlighter` | Your own row in a scoreboard, your name in a list, keyboard focus |

The rules that keep this readable:

1. **One mark, one meaning.** Red marker is only ever the giftee's ranking (and the one "press this" button per view, because pressing it is the giftee's job: commit). Stickers are only guesses. Foil is only Tinsel. Highlighter is only "you" and focus.
2. **Marks are drawn, not designed.** Circles wobble and overshoot where they close, the X is two uneven strokes, stickers sit a few degrees off true. Each mark is generated from a seed, so it looks hand-made but is the same on every screen.
3. **Never colour alone.** Ranks carry a numeral, coal carries an X, stickers carry an initial, the seal carries the word "sealed" next to it.

## Where it comes from

| From | What we took | What we left |
|---|---|---|
| **Holiday mail-order catalogs** (the "wish book" era of the 1960s to 80s) | Two-ink printing on white stock; product grids keyed with letters so people can say "I'd get C"; chunky soft serif headlines in the Cooper and Windsor tradition; condensed product names; fine print for the facts | Prices on every item (our budget is one line for the whole page), dense order forms |
| **Apple** (getdesign.md) | 17 px body text; 44 px touch targets; one interactive accent; press feedback you can feel; whitespace around the thing that matters | SF Pro and SF Symbols (licensed to Apple platforms; we use open fonts and Lucide) |
| **PostHog** (getdesign.md) | Docs with a sticky sidebar and a reading column of about 70 characters; four callout types; dark code islands on light pages | Its cream canvas and illustration style |
| **Astryx** (Meta, MIT) | Semantic tokens over raw values; a 4 px spacing scale; motion in named bands; icons addressed by meaning, not by library | Its component library |

## Color

The page is printed in two inks. Everything else on it is a mark someone made.

### Inks and paper

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `fir` | #0F4433 | The table every page rests on, and the ink everything is printed in | 11.1:1 on `page` |
| `fir-deep` | #0A3326 | The footer, code blocks, toasts, text on light stickers | 13.9:1 on `page` |
| `fir-soft` | #4A6B5E | Secondary ink: item keys, fine print, captions | 5.9:1 on `page` |
| `fir-line` | #2E6150 | Rules drawn on the table | decorative |
| `on-fir` / `on-fir-soft` | #FFFFFF / #B9D3C7 | Text on the table | 11.1:1 / 7.0:1 on `fir` |
| `page` | #FFFFFF | Catalog pages, gift tiles, the wish card | |
| `page-shade` | #F2F4F0 | Insets, alternate rows, the docs sidebar | |
| `rule` | #D8DED8 | The grid lines between gifts, dividers on paper | decorative |
| `marker` | #E3262E | The giftee's marker | 4.6:1 for white text |
| `primary` | #E3262E | The same red in its other job: the one "press this" button per view | 4.6:1 for white text |
| `marker-deep` | #B5161D | Pressed primary, the button's printed edge, negative points | 6.8:1 on `page` |

Red never sits directly on the table without a white keyline: red on fir is only 2.4:1, so a primary button on `fir` gets a 2 px white edge, like a die-cut label.

### Marks

| Token | Hex | Role |
|---|---|---|
| `charcoal` | #33312E | The coal X (it's charcoal; it's coal) |
| `highlighter` | #FFE14D | You: your row, your name, keyboard focus (8.5:1 with `fir` text) |
| `foil`, `foil-light`, `foil-deep` | #C9993A, #F0D78C, #8F6A1E | Tinsel's seal: a two-stop foil fill with a darker rim. Never used for text on white |
| `ok` | #0B7A50 | A checked seal, positive points (5.4:1 on `page`) |

### Stickers

Each player gets one colour for the whole game, assigned in join order. Text on the sticker is white or `fir-deep`, whichever passes 4.5:1.

| Token | Hex | Initial in |
|---|---|---|
| `sticker-blue` | #2B45D6 | white (7.2:1) |
| `sticker-green` | #0A8455 | white (4.7:1) |
| `sticker-orange` | #FF8A00 | `fir-deep` (5.9:1) |
| `sticker-purple` | #A44BDE | white (4.5:1) |
| `sticker-pink` | #FF5FA2 | `fir-deep` (4.9:1) |
| `sticker-teal` | #00A3B4 | `fir-deep` (4.6:1) |
| `sticker-kraft` | #8C6A3F | white (5.0:1) |
| `sticker-yellow` | #FFD23F | `fir-deep` (9.6:1) |

Red is not a sticker colour: it belongs to the giftee.

### Kinds

Each gift's "photo" is a square of pale tint behind a Lucide icon printed in `fir`, like product shots on coloured backdrops. The tint says what kind of gift it is; the name below says it again in words.

| Kind | Token | Hex |
|---|---|---|
| Practical | `slot-practical` | #DCEBE3 |
| Experience | `slot-experience` | #FFE0DA |
| Treat | `slot-treat` | #FFF0B8 |
| Cosy | `slot-cozy` | #F3E3F7 |
| Voucher | `slot-voucher` | #DCE6FF |
| Wildcard | `slot-wildcard` | #FFE6CC |
| Classic | `slot-safe` | #EDE6DA |

## Typography

Four faces, each with one job. All are open-source and self-hosted with Fontsource; a face only downloads on a screen that uses it.

| Face | Role | Settings |
|---|---|---|
| **Fraunces** (variable, OFL) | Headlines, the wordmark, big numerals in the round sequence, the timer | Weight 800 to 850 and `SOFT` 100: the soft, heavy end of the family, closer to a 1970s catalog headline than to a book serif |
| **Archivo** (variable, OFL) | Everything you read and press | Normal width for body; `font-stretch: 78%` for gift names (catalog listings run condensed); `112%` and weight 850 for item keys and the room code |
| **Caveat** (variable, OFL) | Handwriting: the numerals in the marker circles, Tinsel's notes, the giftee's margin notes | Weight 700 |
| **JetBrains Mono** (OFL) | Only hashes and code | Weight 500 |

| Token | Size / line | Use |
|---|---|---|
| `display-hero` | 72 / 0.98 (clamped down to 44 on phones) | The landing headline |
| `display-lg` | 44 / 1.02 | Section titles, the finale |
| `display-md` | 28 / 1.1 | Page titles ("Gifts for Maya"), points, the timer |
| `heading-sm` | 19 / 1.25 | Headings inside panels |
| `body` / `body-strong` | 17 / 1.5 | Text and emphasis |
| `caption` | 14 / 1.45 | Hints, helper text |
| `fine-print` | 13 / 1.4 | Budget lines, credits, legal |
| `button` | 17 / 1 | Buttons |
| `item-name` | 17 / 1.15 condensed (24 on the TV) | Gift names |
| `item-key` | 15 / 1 expanded | The letter keys A to H |
| `hand` / `hand-lg` | 26 / 44 | Handwriting |
| `mono` | 14 / 1.5 | Hashes, code |
| `room-code` | 30, tracked 6 px (96 on the TV) | Room codes |

Rules:

- **Sentence case everywhere.** No all-caps labels, no tracked-out eyebrows above headings. If something needs a label, it gets a real heading.
- **Lines stay under about 70 characters** (`max-width: 62ch` on body text).
- **Numbers that change use tabular figures** (`font-variant-numeric: tabular-nums`) so scores and timers don't jitter.
- **No arrows glued to links or buttons**, no "A · B · C" strings joined with middle dots. Use a sentence or a list.

## Layout

- **A page on a table.** The `fir` ground is the table; content that people read or play on sits on white pages with a small paper shadow. Text on the table is short: a headline, a sentence, buttons.
- **Left-aligned, ragged right**, like catalog copy. Centred text only for single short lines on the TV (the room code, a countdown).
- **The board is a catalog page**: a header (whose gifts, the budget, which board), then eight tiles in a grid separated by 1 px `rule` lines, 4 × 2 on wide screens and 2 × 4 below 720 px. Each tile has its **letter key** (A to H, top left), the kind (fine print, top right), the photo square and the name. Letters are the same on the TV and every phone, so the table can talk about "C".
- **Content width** 1200 px; reading column 62ch; TV layout at 1440 px and up uses the whole screen.
- **Spacing** is a 4 px scale (`--spacing-1` to `--spacing-24`).

```text
 Landing, wide                                    Landing, phone
 ┌───────────────────────────────────────────┐    ┌──────────────┐
 │ wordmark                   how  docs  ♪  │    │ wordmark   ♪ │
 │ ┌─────────────────┐  ┌──────────────────┐ │    │ headline     │
 │ │ headline        │  │ catalog page     │ │    │ sentence     │
 │ │ sentence        │  │ A  B  C  D       │ │    │ [Play solo]  │
 │ │ [Play solo]     │  │ E  F  G  H       │ │    │ [Host]       │
 │ │ [Host a party]  │  │ caption          │ │    │ page 2 × 4   │
 │ └─────────────────┘  └──────────────────┘ │    │ caption      │
 │ How a round goes: 1 2 3 4  (white page)   │    │ 1 / 2 / 3 / 4│
 │ The elf can't peek (table)                │    │ seal         │
 └───────────────────────────────────────────┘    └──────────────┘
```

## Marks

The signature. Drawn as inline SVG by `src/components/Marks.tsx`.

| Mark | Drawing | Motion |
|---|---|---|
| **Rank circle** | An ellipse around the photo and name, 3.5 px stroke, slightly rotated, with a 10 to 20° overshoot where the stroke closes; the numeral in `hand-lg` at the top right | Drawn with `stroke-dashoffset` over `--motion-draw`, numeral 120 ms after |
| **Coal X** | Two strokes in `charcoal`, 5 px, each slightly curved, crossing above the photo; the tile behind it greys out to 55% | First stroke, then the second, `--motion-fast` each |
| **Sticker** | A 36 px dot (52 on the TV) in the player's colour with a 2.5 px white keyline, their initial, a tiny sticker shadow, rotated −8 to 8° | Pressed on: from 125% to 100% with `--ease-stick` |
| **Foil seal** | A scalloped circle with a two-stop foil fill, a `foil-deep` rim, an elf hat in `foil-deep` and "sealed" beside it | Stamped: from 115% to 100% while its shadow tightens |
| **Highlighter** | A flat `highlighter` band behind text, slightly skewed, with ragged ends (an SVG mask) | Wipes left to right once, on your own row only |

All marks are deterministic: the wobble comes from a seed (the gift's id plus the mark), so the same circle looks the same on the TV and on every phone.

## Elevation

Things are either printed on the page (flat) or resting on the table (a paper shadow). Nothing glows, blurs or floats.

```yaml tokens
shadow:
  page: 0 1px 0 rgba(0, 0, 0, 0.06), 0 22px 30px -24px rgba(0, 18, 10, 0.85)
  sticker: 0 1px 1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.18)
  press: "0 3px 0 #B5161D"
  press-paper: "0 3px 0 #0A3326"
  focus: "0 0 0 3px #FFE14D, 0 0 0 5px #0A3326"
font:
  display: Fraunces Variable, Fraunces, Georgia, serif
  text: Archivo Variable, Archivo, system-ui, sans-serif
  hand: Caveat Variable, Caveat, cursive
  code: "\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace"
```

| Level | Treatment | Use |
|---|---|---|
| Printed | No shadow | Tiles, rows, text, rules |
| Sticker | `--shadow-sticker` | Sticker dots, the foil seal |
| Resting | `--shadow-page` | Catalog pages, the wish card, the notebook, the toast |
| Pressable | A 3 px printed edge under the button (`--shadow-press`) that disappears when pressed | Buttons |

## Shape

Radius follows the material, not one number for everything.

| Token | Value | Material |
|---|---|---|
| `none` | 0 | Tiles inside a page (they're cells of a grid) |
| `paper` | 3 px | Cut paper: pages, inputs, the wish card, code blocks |
| `tag` | 6 px | Inline code, small tags |
| `label` | 12 px | Die-cut labels: every button, the toast |
| `dot` | 9999 px | Stickers, the seal, icon buttons, the timer |

## Motion

Motion happens when someone makes a mark, and during the reveal. Nothing else moves on its own: no entrance animations on sections, no hover tilts, no background loops. The landing page has one orchestrated sequence (the catalog demo) and a button to replay it.

```yaml tokens
motion:
  # durations in milliseconds
  fast: 120
  medium: 320
  draw: 520
  slow: 900
  ease-standard: cubic-bezier(0.2, 0.7, 0.2, 1)
  ease-marker: cubic-bezier(0.65, 0, 0.35, 1)
  ease-stick: cubic-bezier(0.3, 1.5, 0.5, 1)
  ease-exit: cubic-bezier(0.4, 0, 1, 1)
```

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 120 ms | Press, hover, the coal strokes |
| `--motion-medium` | 320 ms | Stickers, seals, panels opening |
| `--motion-draw` | 520 ms | A marker circle being drawn |
| `--motion-slow` | 900 ms | The highlighter wipe on your row at the finale |
| `--ease-marker` | cubic-bezier(0.65, 0, 0.35, 1) | A hand speeding up and slowing down |
| `--ease-stick` | cubic-bezier(0.3, 1.5, 0.5, 1) | A small overshoot as a sticker is pressed down |

**The reveal is choreography.** Steps arrive every 1.6 s: coal, misses, 3rd, 2nd, 1st. Each step draws its mark on the page and adds a row to the reveal list, with a sound. With `prefers-reduced-motion`, marks appear finished and the reveal still steps, it just doesn't move.

## Sound

Every cue is synthesised with Web Audio (`src/lib/sound.ts`): no files, no licences. Sound starts only after the first tap; mute is one button in the top bar and is remembered.

| Cue | When | Character |
|---|---|---|
| Rustle | A pick or ranking is sealed | A short burst of filtered paper noise |
| Chime | 3rd, 2nd and 1st are revealed | A bell, brighter for better ranks; 1st adds a third note |
| Whoosh | The misses are revealed | Soft, airy noise |
| Thud | The coal is revealed, or marked | A low sine with a little rumble |
| Tick | Each of the last ten seconds | A tiny square-wave tick |

## Iconography

Icons are addressed **by meaning** through one registry, `src/lib/icons.ts`, rendered by `<Icon name="copy" />` (`src/components/Icon.tsx`). Screens never import the icon library directly.

- **Library**: [Lucide](https://lucide.dev) (ISC), tree-shaken, so the bundle only carries icons in use.
- **Stroke**: `regular` (2 px) next to text at 18 to 24 px; `fine` (1.5 px) for big decorative icons; `bold` (2.5 px) only on small icons that must read from across a room. Play and pause may be `filled`.
- **Gift icons** come from the deck: every gift in `data/deck.json` names a Lucide icon, and `npx tsx scripts/gen-icons.ts` writes `src/lib/icons.generated.tsx`. They're drawn in `fir` at 1.5 px inside the kind-tinted photo square.
- **Always with a label** for actions; an icon alone only for universal controls (mute, close), and then with an `aria-label`.

| Meaning | Lucide icon | Used for |
|---|---|---|
| `close`, `miss` | X | Dismiss; a missed guess |
| `copy` / `copied` | Copy / Check | Copy a link or a wish card |
| `share` | Share2 | Share a wish card |
| `delete` | Trash2 | Delete a wish card |
| `hold` | Hand | Hold-to-confirm buttons |
| `restart` | RotateCcw | The restart drill |
| `play` / `pause` | Play / Pause | Start; a paused clock |
| `host` / `join` | Tv / Smartphone | Host on a TV; join from a phone |
| `sound` / `muted` | Volume2 / VolumeX | The sound toggle |
| `seal` / `verified` | Stamp / BadgeCheck | Sealed guesses; a checked seal |
| `trophy` | Trophy | Awards |
| `info`, `warning`, `success` | Info, TriangleAlert, CircleCheck | Notices and docs callouts |
| `external` | SquareArrowOutUpRight | Links that leave the site |
| `menu`, `search` | Menu, Search | The docs site |
| `server` | Server | The under-the-hood link |

## Components

### Ours

| Component | Where | Notes |
|---|---|---|
| `CatalogPage` | Every board | Header (whose gifts, budget, board number) plus the 8-tile grid |
| `GiftTile` | Boards, reveal | Key, kind, photo, name; a `button` when it can be picked; marks drawn over it |
| `RankCircle`, `CoalX`, `Sticker`, `FoilSeal`, `Highlight` | `src/components/Marks.tsx` | The marks |
| `SealChip` | TV, solo, phone | Foil chip with the first 8 hash characters, then a checked mark |
| `RevealList` | Reveal | One row per step: the mark, the gift, the guessers' stickers, the points |
| `Scoreboard` | Between turns, finale | Rows with sticker avatars; your row highlighted |
| `WishCard` | `/card/…` | A tear-off slip: circled wants, the crossed-out coal, Tinsel's note in handwriting |
| Buttons | Everywhere | `btn-primary` (marker red, one per view), `btn-paper` (white), `btn-on-fir` (on the table), `btn-small`; all with a printed edge that disappears when pressed |

### From React Bits

[React Bits](https://reactbits.dev) components live in `src/components/bits/`, adapted to these tokens, with their licence (MIT + Commons Clause: use in an app is fine; the components can't be resold or redistributed on their own). Each one is here because it says something the game needs to say:

| Component | Used for | Why this one |
|---|---|---|
| `DecryptedText` | Tinsel's sealed guess turning from its hash into the gift's name at the reveal | A seal opening is literally ciphertext becoming text |
| `StatusMark` | "Checking the seal" becoming a check (or a cross) | It animates pending, running, done and failed: exactly the seal check's states |
| `Counter` | Scores rolling on the scoreboard | Digits that roll read as a tally, not a jump |
| `ClickSpark` | The burst when you tap a gift on a board | Feedback that answers a tap, in the colour of the mark you just made |
| `HoldButton` | "Hold to delete" on the wish card | Deleting is final, so it takes a deliberate hold, not a tap |
| `Shredder` | The wish card being shredded once it's deleted | Shows that the card is gone, not hidden |

## Docs site

The docs (`/docs`) are the same catalog's back pages: white pages, `fir` ink at 17 px in a 70-character column, a `page-shade` sidebar, `fir-deep` code blocks with a custom Shiki theme, highlighter for search hits and the current page, and callouts that use the sticker colours (note blue, tip green, important purple, warning highlighter, caution red). Diagrams are pre-rendered Mermaid SVGs in the same inks. It's built from the Markdown in the repo, so GitHub and the site always say the same thing.

## Voice and tone

- Plain, warm English. Short sentences. Talk to the player as "you".
- Name things by what players do: "Circle your top three", "Seal my pick", "Hold to delete".
- An action keeps its name: the button says "Seal my ranking", the status says "Sealed".
- Errors say what happened and what to do: "That room code doesn't exist. Check the TV and try again."
- Tinsel is cheeky, never mean, and explains a guess in one line.
- No trademarks in the UI; credits live on `/how`.

## Accessibility

- Contrast: every text pair in the front matter meets WCAG AA (`npm run lint:design` checks the components); body text is AAA.
- Focus: a highlighter ring with a `fir-deep` outer ring (`--shadow-focus`), visible on both paper and the table.
- Targets: at least 44 × 44 px; gift tiles are much larger.
- Meaning never by colour alone: numerals, X, initials and words carry every mark.
- `prefers-reduced-motion`: marks appear finished; React Bits components get their reduced-motion paths; confetti is off.
- Decorative SVG is `aria-hidden`; marks that carry meaning have labels ("ranked 1st", "coal", "Arjun's pick").

## Do and don't

**Do**
- Put readable things on white pages and keep text on the table short.
- Use one `btn-primary` per view; on the table, give it its white edge.
- Change colours, sizes and fonts in this file's front matter, then run `npm run tokens`.
- Use tokens (`var(--color-fir)`, `var(--spacing-4)`) for every colour, font, radius and space. Tints may be mixed from tokens with `color-mix()`.

**Don't**
- Don't use red for anything but the giftee's marks and the primary button.
- Don't give a friend a red sticker, and don't put foil on anything but Tinsel.
- Don't add glow, blur, gradients as decoration, or a second shadow style.
- Don't add uppercase labels, middle-dot strings or arrows on buttons.
- Don't animate things nobody touched.
- Don't use emoji as icons, or Santa, reindeer or any trademarked character.

## Responsive

| Width | Changes |
|---|---|
| ≤ 420 px | The phone controller: one column, the primary action pinned to the bottom, board 2 × 4 |
| ≤ 720 px | Board 2 × 4; landing hero stacks |
| ≤ 900 px | Docs sidebar becomes a drawer |
| ≥ 1200 px | Docs contents rail appears |
| ≥ 1440 px | TV layout: gift names at 24 px, stickers at 52 px, the room code at 96 px |

## Files

| File | What |
|---|---|
| `DESIGN.md` | This file: the source of truth |
| `src/styles/tokens.css` | CSS custom properties generated from the front matter |
| `design/tokens.json` | The same tokens in W3C design-token (DTCG) format |
| `src/styles/app.css` | The game's styles, built on the tokens |
| `src/components/Marks.tsx` | The marks: circles, X, stickers, seal, highlighter |
| `src/components/ui.tsx`, `src/components/game.tsx` | Shared pieces: the light ones every screen uses, and the game's heavier ones |
| `src/components/bits/` | React Bits components and their licence |
| `src/lib/icons.ts`, `src/components/Icon.tsx` | The icon registry (meaning to Lucide icon) and its component |
| `src/lib/celebrate.ts` | Sticker confetti for a human hitting the 1st choice, and the finale |
| `src/art/Art.tsx` | The wordmark, the foil seal and other original SVG |
| `docs-site/` | The docs site's builder, styles and script |
| `scripts/design-tokens.ts` | Generates the token files (`npm run tokens`; `--check` in CI) |
