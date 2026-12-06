---
version: alpha
name: Know-It-Elf
description: A warm, photo-first party game on a clean white canvas. The structure comes from Airbnb's design system (the analysis on getdesign.md) because a round of Know-It-Elf is shopping for someone you love, and Airbnb is the best example of a marketplace that sells with photography and restraint. Real photos of real gifts carry the page; type stays modest; one red, Ribbon (#E31C3F), carries the main action on each screen; Tinsel, the AI elf, gets its own evergreen sub-brand. Every interactive thing is rounded, there is one shadow, and nothing moves unless someone acts or the reveal is running.

colors:
  primary: "#E31C3F"
  primary-active: "#C4122F"
  error-text: "#C13515"
  tinsel: "#0B7A55"
  tinsel-deep: "#075A3E"
  tinsel-soft: "#E7F4EE"
  ink: "#222222"
  body: "#3F3F3F"
  muted: "#6A6A6A"
  hairline: "#DDDDDD"
  hairline-soft: "#EBEBEB"
  border-strong: "#C1C1C1"
  canvas: "#FFFFFF"
  surface-soft: "#F7F7F7"
  surface-strong: "#F2F2F2"
  on-primary: "#FFFFFF"
  on-dark: "#FFFFFF"
  scrim: "#000000"
  avatar-blue: "#3B5BDB"
  avatar-teal: "#007A87"
  avatar-orange: "#FC642D"
  avatar-plum: "#7B0051"
  avatar-sun: "#FFB400"
  avatar-lime: "#8CE071"
  avatar-slate: "#484848"
  avatar-sky: "#38BDF8"

typography:
  display-hero:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 52px
    fontWeight: 750
    lineHeight: 1.06
    letterSpacing: -1.6px
  display-xl:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.6px
  display-lg:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.44px
  display-sm:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.18px
  score-display:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 64px
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: -1.5px
  title-md:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  title-sm:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  body-md:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  body-sm:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0
  caption:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.29
    letterSpacing: 0
  caption-sm:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.23
    letterSpacing: 0
  badge:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 12px
    fontWeight: 650
    lineHeight: 1.18
    letterSpacing: 0
  button-md:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  button-sm:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.29
    letterSpacing: 0
  nav-link:
    fontFamily: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  code:
    fontFamily: JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0

rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 14px
  lg: 20px
  xl: 32px
  full: 9999px

spacing:
  "0-5": 2px
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "6": 24px
  "8": 32px
  "12": 48px
  "16": 64px
  "24": 96px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 14px 24px
    height: 48px
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
  button-primary-disabled:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 13px 23px
    height: 48px
  button-tertiary-text:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
  icon-button-circle:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 40px
  top-nav:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    height: 80px
  product-tab-active:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    rounded: "{rounded.none}"
  product-tab-inactive:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    typography: "{typography.nav-link}"
  join-pill:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 8px 8px 8px 28px
    height: 66px
  join-orb:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 48px
  category-tab-active:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
  gift-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.title-md}"
    rounded: "{rounded.md}"
  gift-card-photo:
    backgroundColor: "{colors.surface-strong}"
    rounded: "{rounded.md}"
  key-badge:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  favourite-badge:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 4px 12px
  gift-wrap:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.md}"
  rank-badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.title-md}"
    rounded: "{rounded.full}"
    height: 36px
  rank-badge-first:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 36px
  tinsel-chip:
    backgroundColor: "{colors.tinsel-soft}"
    textColor: "{colors.tinsel-deep}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  avatar-blue:
    backgroundColor: "{colors.avatar-blue}"
    textColor: "{colors.on-dark}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-teal:
    backgroundColor: "{colors.avatar-teal}"
    textColor: "{colors.on-dark}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-orange:
    backgroundColor: "{colors.avatar-orange}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-plum:
    backgroundColor: "{colors.avatar-plum}"
    textColor: "{colors.on-dark}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-sun:
    backgroundColor: "{colors.avatar-sun}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-lime:
    backgroundColor: "{colors.avatar-lime}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-slate:
    backgroundColor: "{colors.avatar-slate}"
    textColor: "{colors.on-dark}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  avatar-sky:
    backgroundColor: "{colors.avatar-sky}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  tinsel-avatar:
    backgroundColor: "{colors.tinsel}"
    textColor: "{colors.on-dark}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    height: 32px
  tinsel-notes:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.body}"
    typography: "{typography.body-md}"
  error-message:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.error-text}"
    typography: "{typography.body-sm}"
  divider:
    backgroundColor: "{colors.hairline}"
    height: 1px
  divider-soft:
    backgroundColor: "{colors.hairline-soft}"
    height: 1px
  timer-track:
    backgroundColor: "{colors.border-strong}"
    rounded: "{rounded.full}"
  dialog-scrim:
    backgroundColor: "{colors.scrim}"
  side-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 24px
  score-display-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.score-display}"
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 14px 12px
    height: 56px
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: 12px 16px
  footer:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    padding: 48px 80px
  legal-band:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.muted}"
    typography: "{typography.caption-sm}"
---

# Know-It-Elf design system

## Overview

Know-It-Elf is a holiday party game, but what you do in it is shop for someone: you look at eight gifts and decide which one a friend would actually want. So the design borrows from the best shopping experience we know, Airbnb, and treats every round like a page of listings. Real photos of real gifts carry the page. The canvas is pure white (`{colors.canvas}`), headlines and body are near-black ink (`{colors.ink}`), and one red, **Ribbon** (`{colors.primary}`), marks the main action on each screen: Play solo, Lock in my ranking, Start the game.

Tinsel, the AI elf, is the one sub-brand. Airbnb keeps Luxe purple inside Luxe; we keep **Tinsel green** (`{colors.tinsel}`) inside everything Tinsel says or does: its avatar, its sealed guess, its notes. When you see green, the elf is involved.

**Key characteristics**

- **Photo-first.** Every gift is a 1:1 photo with soft 14 px corners (`{rounded.md}`), a letter key in a white pill on the photo, and two quiet lines underneath: the name, then the kind.
- **One red per screen.** Ribbon fills the primary button and nothing else that's competing with it. The first-choice badge is red because it's the answer everyone is chasing.
- **Modest type.** One family, Figtree, at 400 to 800. Headings are small and confident; the photos do the shouting. The only loud type is the score display (64 px), used for room codes and final scores.
- **Soft shapes.** Buttons 8 px, cards 14 px, pills and avatars fully round. No hard corners on anything you can touch.
- **One shadow.** Cards are flat on white until they float (hover on a pointer, the toast, the side card). Depth comes from photos and white space.
- **Calm motion.** Nothing moves on its own except the landing demo and the reveal. Taps answer with a short spark and a sound.

## Where it comes from

This system started from Airbnb's DESIGN.md on [getdesign.md](https://getdesign.md/airbnb/design-md), an analysis of airbnb.com's live styles. We kept its structure and rules (the white canvas, the ink scale, the spacing and radius scales, the single shadow, photo-first cards, the pill search bar, the sticky booking card, the 64 px rating display) and changed what makes Airbnb Airbnb:

| Airbnb | Know-It-Elf | Why |
|---|---|---|
| Airbnb Cereal VF (licensed) | Figtree (open source, OFL) | A friendly geometric sans close to Cereal's proportions, free to ship |
| Rausch #FF385C | Ribbon #E31C3F | A holiday red, and white text on it passes WCAG AA (4.66:1) where Rausch doesn't |
| Luxe purple sub-brand | Tinsel green sub-brand | The AI elf is the one thing that needs its own colour |
| Search bar (Where, When, Who) | Join pill (Room code, Your name) | Joining a room is the one form everyone fills in |
| Property card | Gift card | A photo, a badge, a heart-sized mark, two lines of text |
| Reservation card | Lock-in card | The sticky panel that holds your ranking and the one button |
| Rating display 4.81 | Score display | Big numbers only where a number is the point |

Nothing from Airbnb's brand ships: no logo, no wordmark, no Cereal, no Rausch, no copy.

## Colors

### Brand

- **Ribbon** (`{colors.primary}` #E31C3F): primary buttons, the 1st-choice badge, the join orb, links in body copy, the logo. Pressed: `{colors.primary-active}`. Disabled buttons turn `surface-strong` with muted text, so they never look like a faded call to action.
- **Tinsel green** (`{colors.tinsel}` #0B7A55): Tinsel's avatar and chip, the seal check, Tinsel's notes. `{colors.tinsel-soft}` is the tint behind Tinsel's chips; `{colors.tinsel-deep}` is text on that tint.

### Surface and text

| Token | Value | Use |
|---|---|---|
| `canvas` | #FFFFFF | Every page |
| `surface-soft` | #F7F7F7 | The footer, the hint row, disabled fields |
| `surface-strong` | #F2F2F2 | Icon buttons, photo placeholders |
| `hairline` | #DDDDDD | 1 px borders and dividers |
| `hairline-soft` | #EBEBEB | Dividers inside long pages |
| `border-strong` | #C1C1C1 | Input outlines, empty avatar slots |
| `ink` | #222222 | Headings, body, rank badges, selected outlines. Never pure black |
| `body` | #3F3F3F | Long reading text |
| `muted` | #6A6A6A | Kinds, meta lines, inactive tabs |
| `error-text` | #C13515 | Form errors, a broken seal |

### Players

Players are told apart by avatar colour and initial. The colours are Airbnb's 2014 DLS palette (Babu, Arches, Hackberry, Beach, Lima, Hof and friends), which harmonise with the ink scale. White or ink text is chosen per colour for contrast.

| Token | Value | Initial |
|---|---|---|
| `avatar-blue` | #3B5BDB | white |
| `avatar-teal` | #007A87 | white |
| `avatar-orange` | #FC642D | ink |
| `avatar-plum` | #7B0051 | white |
| `avatar-sun` | #FFB400 | ink |
| `avatar-lime` | #8CE071 | ink |
| `avatar-slate` | #484848 | white |
| `avatar-sky` | #38BDF8 | ink |

Like Airbnb's ink stars, trophies and points are ink, never gold or yellow.

## Typography

One family: **Figtree** (variable, 300 to 900), with a system stack underneath. Code uses JetBrains Mono.

| Token | Size | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `display-hero` | 52 px | 750 | 1.06 | -1.6 px | The landing headline, once |
| `display-xl` | 32 px | 700 | 1.2 | -0.6 px | Page titles |
| `display-lg` | 22 px | 600 | 1.2 | -0.44 px | Section titles, board titles |
| `display-sm` | 20 px | 600 | 1.2 | -0.18 px | Card titles, the reveal list |
| `score-display` | 64 px | 800 | 1.05 | -1.5 px | Room codes, final scores |
| `title-md` | 16 px | 600 | 1.25 | 0 | Gift names, list titles |
| `title-sm` | 15 px | 600 | 1.25 | 0 | Footer heads, small titles |
| `body-md` | 16 px | 400 | 1.5 | 0 | Running text |
| `body-sm` | 14 px | 400 | 1.43 | 0 | Meta lines, kinds, fine print |
| `caption` | 14 px | 600 | 1.29 | 0 | Field labels in the join pill |
| `caption-sm` | 13 px | 400 | 1.23 | 0 | The legal band |
| `badge` | 12 px | 650 | 1.18 | 0 | Letter keys, chips |
| `button-md` | 16 px | 600 | 1.25 | 0 | Buttons |
| `button-sm` | 14 px | 600 | 1.29 | 0 | Small buttons, category tabs |
| `nav-link` | 15 px | 600 | 1.25 | 0 | The top nav |
| `code` | 14 px | 500 | 1.5 | 0 | Hashes, code |

Sentence case everywhere. No all-caps labels and no eyebrows above headings.

## Layout

### Spacing

4 px base with a 2 px micro step. Tokens `0-5` (2), `1` (4), `2` (8), `3` (12), `4` (16), `6` (24), `8` (32), `12` (48), `16` (64), `24` (96).

- **Sections**: 64 px apart on desktop, 48 px on phones.
- **Gift grids**: 16 px gutters on phones, 24 px on desktop. Dense on purpose: the board should fit on one screen.
- **Cards**: 24 px inside the side card and the lock-in card; 12 px between a photo and its text.

### Grid and container

- Max content width 1280 px; game screens 1200 px; the TV is full width from 1440 px.
- **Boards** are 2 columns on phones, 4 from 744 px. On a TV the board fills the left two thirds.
- **Game screens** use Airbnb's listing layout: content on the left, a sticky side card on the right (about a third). On phones the side card becomes a sticky bottom bar holding the one button.

### Breakpoints

| Name | Width | Changes |
|---|---|---|
| Phone | < 744 px | Top nav shows the logo and icon buttons; boards 2-up; side card becomes a bottom bar |
| Tablet | 744 to 1127 px | Boards 4-up; side card below the board |
| Desktop | 1128 to 1439 px | Product tabs in the nav; side card sticky on the right |
| TV | 1440 px and up, on the host screen | Bigger type, the board and the reveal list side by side, nothing to tap |

## Elevation

Airbnb has one shadow and so do we.

```yaml tokens
shadow:
  float: rgba(0, 0, 0, 0.02) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 2px 6px 0, rgba(0, 0, 0, 0.1) 0 4px 8px 0
  focus: "0 0 0 2px #FFFFFF, 0 0 0 4px #222222"
font:
  sans: Figtree Variable, Figtree, -apple-system, system-ui, Helvetica Neue, sans-serif
  mono: JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace
```

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow | Almost everything |
| Float | `--shadow-float` | The join pill, the side card, a hovered gift card, menus, the toast |
| Scrim | `{colors.scrim}` at 50% | Behind dialogs |

Keyboard focus is a 2 px ink ring outside a 2 px white gap (`--shadow-focus`), on every interactive element.

## Shape

| Token | Value | Use |
|---|---|---|
| `xs` | 4 px | Inline code |
| `sm` | 8 px | Buttons, inputs, the toast |
| `md` | 14 px | Gift photos, cards, the side card |
| `lg` | 20 px | Feature photos on the landing page |
| `xl` | 32 px | The QR card on the TV |
| `full` | 9999 px | Pills, badges, avatars, icon buttons, the join pill |

## Motion

```yaml tokens
motion:
  # durations in milliseconds
  fast: 150
  medium: 250
  slow: 400
  reveal-step: 1600
  ease-standard: cubic-bezier(0.2, 0, 0, 1)
  ease-enter: cubic-bezier(0, 0, 0.2, 1)
  ease-pop: cubic-bezier(0.3, 1.4, 0.6, 1)
```

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 150 ms | Press, hover, tab underline |
| `--motion-medium` | 250 ms | Badges landing on a photo, panels |
| `--motion-slow` | 400 ms | Photos fading in, the score counter |
| `--motion-reveal-step` | 1600 ms | One reveal step |
| `--ease-pop` | small overshoot | A badge or avatar landing on a photo |

**The reveal is the one choreographed moment.** Coal, misses, 3rd, 2nd, 1st arrive 1.6 s apart. Each step lands a badge on a photo, adds a row to the list and plays a sound. With `prefers-reduced-motion`, badges appear without moving and the reveal still steps.

## Photography

Photos are the product. Every one of the 100 gifts has a real photo, picked by hand from openly licensed sources through [Openverse](https://openverse.org): CC0 stock (StockSnap, the WordPress photo directory) first, then Creative Commons photos from Flickr and Wikimedia Commons. Credits for every photo are in `data/photos.json` and on the How it's built page.

- **Square, centered on the gift.** Each photo is cropped to 1:1 around the object and stored as WebP at 480 and 960 px (`public/gifts/`).
- **Placeholders are the photo's own tone.** While a photo loads, its card shows its average colour, so the grid never flashes white.
- **No logos, no faces in close-up.** Pick photos where the gift is the subject. Brand names stay off the deck (invariant 8) and off the photos.
- **People belong on the landing page,** in the round explainer, as small groups having fun, never posed as models.

## Components

### Buttons

- **Primary**: Ribbon fill, white text, 8 px radius, 48 px tall (56 px for the big one). One per screen.
- **Secondary**: white with a 1 px ink outline.
- **Tertiary**: ink text with an underline on hover.
- **Icon button**: a 40 px circle on `surface-strong`.

### Top nav

80 px, white, a hairline underneath. Logo and wordmark on the left, product tabs (Play solo, Host a party, Join a game) in the middle with an ink underline under the active one, and How it's built, Docs and Sound on the right. On phones it's 64 px with the logo and icon buttons.

### Join pill

The Airbnb search bar, repurposed: a fully rounded white pill with the float shadow, split by a hairline into **Room code** and **Your name**, ending in the red orb. Each segment has a caption label over its input. On phones it stacks into two 56 px inputs and a full-width button.

### Gift card

The heart of the system. A 1:1 photo with 14 px corners; the letter key (A to H) in a white pill at the top left; marks at the top right where Airbnb puts the heart; guessers' avatars at the bottom left. Below: the name (`title-md`, two lines at most) and the kind (`body-sm`, muted). Selected cards get a 2 px ink outline on the photo. Coal turns the photo grey under a scrim.

### Marks

| Mark | Look | Means |
|---|---|---|
| Rank badge | A 36 px circle with the numeral: Ribbon for 1, ink for 2 and 3 | The giftee's 1st, 2nd and 3rd choice |
| Coal badge | An ink circle with a thumbs-down, the photo greyed out | The gift they'd hate |
| Avatar | A 28 to 32 px circle in the player's colour with their initial and a white ring | Who guessed this gift |
| Tinsel chip | A green pill with a lock and "Tinsel" | Tinsel's sealed guess |
| Giftee favourite | A white pill with bold text at the top left, Airbnb's "Guest favourite" | One of the three gifts giftees rank highest, counted by the server from every reveal |

Ranks are numerals and shapes as well as colour, so nothing depends on colour alone.

### Gift wrap

The reveal opens on a board of wrapped presents. Three papers from the palette, in turn: Ribbon red with a white ribbon and pinstripes, ink with a Ribbon ribbon and dots, and white with a Ribbon ribbon and soft stripes; a bow sits where the ribbons cross. Each mark unwraps its gift: the bow lifts, the ribbon slides off and the paper splits from the middle (`--motion-slow`, `--ease-enter`). The 1st choice comes off slower and further and the photo lifts for a moment. Gifts nobody picked come unwrapped last, then dim. Player avatars and Tinsel's chip sit on top of the paper, so you can see who picked what before it opens. With reduced motion the paper simply goes.

### Side card and lock-in card

Airbnb's reservation card: white, 1 px hairline, float shadow, 14 px radius, 24 px padding, sticky on desktop. It holds whatever the current screen is asking you to do (your three picks so far, the timer, the button) and becomes a sticky bottom bar on phones.

### Score display

64 px numbers with a small label underneath. Used for the room code on the TV, the final scores and the humans-versus-elf tally. Nowhere else.

### From React Bits

ClickSpark (sparks in the mark's colour when you tap a gift), Counter (rolling scores), DecryptedText (Tinsel's guess unscrambling), HoldButton (hold to delete a wish card), Shredder (the card shredding) and StatusMark (the seal check). They live in `src/components/bits/` with their licence.

## Iconography

[Lucide](https://lucide.dev), at 1.75 px stroke, sized 16, 20 or 24 px. Screens ask for icons by meaning (`<Icon name="copy" />`); the registry in `src/lib/icons.ts` maps meanings to Lucide glyphs. The deck no longer draws its gifts with icons; it uses photos. Icons stay for UI actions and the category strip.

## Voice and tone

Plain, warm and short, like a good host. Sentence case. Buttons say what happens: "Lock in my ranking", "Start the game", "Delete my wish card". Errors say what went wrong and what to do. No trademarks and no jokes at a player's expense.

## Accessibility

- Text contrast is at least 4.5:1 (Ribbon on white is 4.66:1; muted on white is 5.41:1).
- Tap targets are at least 44 px; gift cards are much bigger.
- Every gift card is a real button with a full label ("C: Pottery class for two, ranked 1st").
- Focus is always visible (`--shadow-focus`).
- Animations respect `prefers-reduced-motion`; the reveal still steps.

## Do and don't

- **Do** let photos carry the page. **Don't** add gradients, glows or decorative shapes.
- **Do** keep one red button per screen. **Don't** use red for anything decorative.
- **Do** keep Tinsel green for Tinsel. **Don't** use it for success states that aren't about the elf.
- **Do** use the one shadow. **Don't** stack shadows or tint them.
- **Do** write sentence case. **Don't** add all-caps labels, eyebrows or numbered markers on things that aren't steps.

## Files

| File | What |
|---|---|
| `DESIGN.md` | This file: the source of truth |
| `scripts/design-tokens.ts` | Generates the token files from this file (`npm run tokens`) |
| `src/styles/tokens.css` | CSS custom properties, used by the game and the docs site |
| `design/tokens.json` | The same tokens in W3C design-token format |
| `src/styles/app.css` | The game's styles, built only on the tokens |
| `data/photos.json` | Every gift photo: file, tone, source, creator, licence |
| `public/gifts/` | The photos, as WebP |
