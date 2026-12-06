# Game design

Know-It-Elf is a guessing game about one question: **what would this person actually like?** Everyone plays the same board of gifts. One player ranks it in secret, the others guess, and an AI elf guesses too. The game ends with a wish card for each player.

This page is the rulebook and the reasons behind it. For how the code does it, see [ARCHITECTURE.md](ARCHITECTURE.md).

> [!TIP]
> The fastest way to understand the game is to play one solo round at [elf.byharsh.cv/solo](https://elf.byharsh.cv/solo). It takes about 4 minutes.

## Why this game

Unwanted gifts follow a pattern: givers pick for the moment of unwrapping (the surprise, the wow), while recipients judge a gift by how useful it is once they own it ([Galak, Givi & Williams, 2016](https://doi.org/10.1177/0963721416656937)). The fix is to ask, but asking feels awkward and spoils the surprise. A game makes asking normal: you rank gifts for fun, your friends find out where they were wrong, and the answers are saved.

## Design pillars

1. **Every turn ends in a reveal.** The reveal runs from the worst result to the best: coal, misses, 3rd, 2nd, then 1st.
2. **Ask without asking.** Nobody fills in a survey. The wish list is a by-product of playing.
3. **An elf that can't cheat.** Tinsel's guess is sealed with a hash before anyone's pick is revealed, and the browser checks it.
4. **A fair fight.** Tinsel is good but handicapped in party games, so the humans usually win (about 55 to 65% of turns). The handicap is published on the [under-the-hood page](https://elf.byharsh.cv/how).
5. **Leave with something.** Everyone who was a giftee gets a private wish card to keep or share.

## Who plays

| Seat | Who | What they do |
|---|---|---|
| **Giftee** | One human per turn, in order | Ranks a top three in secret and can mark one gift as coal (a hard no). Scores nothing that turn. |
| **Givers** | Every other human | Each picks the one gift they would give. |
| **Tinsel** | The AI elf, always playing | Seals one guess before anyone's pick is revealed. Learns after every reveal. |
| **Sprig** | Helper elf, small parties only | Plays it safe: always the most practical-looking gift. |
| **Holly** | Helper elf, small parties only | The chaos elf: a wildcard or experience 70% of the time, otherwise anything. |
| **Nani** | Solo mode only | A grandmother you guess for on the last solo board (see [Solo](#solo-teach-the-elf)). |

A party holds up to **8 humans**. Sprig joins when there are fewer than 3 humans and Holly when there are fewer than 2, so every turn has at least three guessers.

## The board

Each turn shows **8 gifts**, always in the same mix of kinds:

| Kind | Cards | Examples |
|---|---|---|
| Practical | 2 | Electric kettle, padded laptop sleeve |
| Experience | 1 | Pottery class for two, live music tickets |
| Treat | 1 | Artisan chocolate box, fresh fruit basket |
| Cosy | 1 | Weighted throw blanket, premium cotton bedsheets |
| Voucher | 1 | Bookstore voucher, online course voucher |
| Wildcard | 1 | Portrait by a local artist, board game for game nights |
| Classic | 1 | Photo frame with a group photo, coffee-table book |

Gifts come from a curated deck of **100 brand-free items** in `data/deck.json`. Every item belongs to one or more budget tiers and regions:

| Tier | India | Elsewhere |
|---|---|---|
| 1 | around ₹500 | around $20 |
| 2 (used today) | around ₹1,500 | around $50 |
| 3 | around ₹5,000 | around $100 |

The currency follows the visitor's country (India gets rupees, everyone else gets dollars). A game never repeats a gift from the last 24 cards shown. The deck has no brands, alcohol, tobacco, weapons, diet or medical products, meat, adult or religious items. `npm run check:deck` shows how well each kind, tier and region is covered.

## A turn

| Phase | Party | Solo | What happens |
|---|---|---|---|
| **Board** | a moment | a moment | The board appears while Tinsel decides (instant from the heuristic, at most 4 s when it asks the AI). Its sealed hash goes on screen and Sprig and Holly pick. |
| **Picking** | 30 s clock | no clock | The giftee ranks; givers pick. As soon as everyone connected has locked in, the reveal starts. |
| **Reveal** | 0.7 s, then 1.6 s per step + 2.8 s | press Next | The board turns into wrapped presents for a beat, with everyone's avatars and Tinsel's chip on the paper. Then each step unwraps its gifts: coal → misses → 3rd → 2nd → 1st, the 1st slowest. Gifts nobody picked come unwrapped last. Tinsel's pick and salt are published; the browser checks the seal. |
| **Scores** | 6 s | (skipped) | Totals and the Humans vs Elf tally. The host can press Next to move on early. |

After the last turn comes the **finale**: awards and wish cards.

**Phones stay in step with the TV.** During the reveal a guesser's phone shows their pick still wrapped ("Watch the TV") and unwraps it at the moment the TV does, with a buzz on phones that support it. The giftee's 1st choice and the Beat-the-Elf bonus appear on the phone only once the TV has shown them, so nobody's phone spoils the room.

**If the giftee doesn't rank in time**, they get one 15-second grace period. If they still haven't ranked, the turn is skipped (no points for anyone) and the game moves on. Givers who don't pick in time simply score nothing that turn.

## Scoring

| A giver picked… | Points |
|---|---|
| The giftee's 1st choice | **+3** |
| 2nd choice | **+2** |
| 3rd choice | **+1** |
| Anything else | 0 |
| The coal | **−1** |

**Beat the Elf:** a human giver who scores strictly more than Tinsel on a turn gets **+1**.

**Humans vs Elf:** each turn, if the best human giver scored at least as much as Tinsel, the turn goes to the humans (ties go to the humans); otherwise it goes to the elf. Turns where no human guessed don't count.

## Party structure

- The host opens a room on a TV or laptop. Players join on their phones by scanning the QR code or typing the 4-letter room code at `/join`.
- Each player can add an optional **"This month I'm…"** line (up to 40 characters), such as "training for a marathon". It's the only thing about a player Tinsel gets beyond the board and past reveals.
- Every human is the giftee once. **Groups of 3 or fewer play two laps**, so each person is the giftee twice and Tinsel gets to learn them.
- **Late joiners** can join mid-game. They guess from the current turn and get a giftee turn at the end of the order.
- The host can **remove** a player. Their future giftee turns are dropped, and if they were the giftee mid-turn, that turn is skipped.

## Tinsel

Tinsel guesses from three things only: the board, its **notebook** for the giftee, and the giftee's optional line.

- **The notebook** fills in after each reveal: +3 for the kind of gift ranked 1st, +2 for 2nd, +1 for 3rd and −3 for coal, plus the gift's tags (such as `music`, `outdoors`, `cooking`). A group notebook learns what the whole table likes. On the TV and in solo, the notebook is visible as "Tinsel's notes", so players can see what it learned.
- **The first turn of every game is cold**: Tinsel ranks from a practical-leaning prior alone. That's the research above, and it makes the learning visible.
- **After that**, Tinsel asks Gemini (through Netlify AI Gateway) to rank the board from the notes, and to explain its pick in one line. If the AI is off, slow or wrong, a heuristic does the same job from the same inputs. Either way the result is a ranked top three.
- **The handicap (party games only).** Tinsel plays its own #1 with probability 60% and its #2 otherwise. After Tinsel wins two turns in a row the chance drops to 30%; after the humans win two in a row it rises to 85%. In solo, Tinsel always plays its #1.

### The seal

Before anyone's pick is revealed, the server shows `SHA-256(pick + ":" + salt)` with a random 128-bit salt. At the reveal it publishes the pick and the salt, and the browser recomputes the hash with Web Crypto and shows **Seal checked**. Tinsel can't change its guess after seeing the ranking, and players don't have to trust the server's word for it.

## Solo: "Teach the elf"

Solo is built so a first-time visitor sees the whole idea in about 4 minutes, with no friends needed.

| Board | You | The elves |
|---|---|---|
| 1 | Rank a top three (and coal) | Tinsel guesses **cold**, Sprig and Holly guess too |
| 2 | Rank again | Tinsel now has notes on you and usually gets closer |
| 3 | Guess what **Nani** wants: "72, walks every morning, hates clutter, misses the grandkids" | Only Tinsel guesses with you. Can you beat it? |

The boards are fixed so the experience is the same for everyone. Nani's answer is fixed too (a guided nature walk first, the group photo frame second, a fresh fruit basket third, and the laptop sleeve as coal). Solo has no clocks and no handicap, and offers a **restart drill** button that runs the real restart path on your own game.

## The finale

### Awards

| Award | Goes to |
|---|---|
| **Head Elf** | Most points |
| **Mind Reader** | Most exact 1st-choice hits (at least one) |
| **Elf Slayer** | Most Beat-the-Elf bonuses (at least one) |
| **Open Book** | The player friends read best (needs at least two players with data) |
| **Mystery Box** | The player friends read worst |

Awards are spread around: each goes to the best candidate who doesn't already have one, so one strong player can't sweep the board.

### Wish cards

Every human who was a giftee at least once gets a **wish card**: a private link (`/card/<token>`) that only they receive. It holds:

- **Confirmed wants**: their top three across all their giftee turns, with how many friends guessed each one.
- **Hard nopes**: anything they marked as coal.
- **What friends got wrong**: the gift friends picked most that wasn't on their list.
- **The elf's read**: one line from Tinsel about their taste.
- **An archetype**: *Open Book* (friends hit their list at least half the time), *Mystery Box* (15% or less), otherwise *Experience Seeker*, *Cosy Soul* or *Practical Elf* depending on what they ranked highest.

The owner can share the link, copy the card as text, save it as a picture (a 1080×1920 image for a story or a chat, drawn in the browser, with no link in it), print it, or delete it for good. Deleting needs a key only the owner's device has, so people the link is shared with can look but not delete.

### What giftees actually want

Every revealed board is counted on the server: which gifts were on it, which the giftee ranked 1st or in their top three, and which was the coal. Nani's scripted ranking never counts. Once there are enough boards, the front page shows the gifts giftees rank highest when they come up (a smoothed rate, so one lucky board can't top the list), the top three with a "Giftee favourite" badge, and the gifts most often marked as coal.

## Names, words and safety

- Names are up to 14 characters, lines up to 40, counted as people see them (an emoji is one, and is never split). Control characters, `<` `>`, invisible characters (zero-width spaces, right-to-left overrides) and stacks of more than three accents are stripped. Links, phone numbers and blocked words are refused, and so are the elves' names (Tinsel, Sprig, Holly, Nani), so nobody can pass for the AI: a refused name is replaced with a generated holiday name (such as "Rosy Ribbon"), and a refused line is dropped.
- Generated names are also used when a name is blank or already taken in the room.
- Room codes use consonants only (`BCDFGHJKLMNPQRSTVWXZ`), so they can't spell words.
- Nobody can type a free-text gift idea, so there is nothing to moderate on the board.

## Feel and accessibility

- Ranks are shown as numerals and shapes (a star for 1st, numbered badges), never colour alone. Coal is greyed, struck through and marked with a ringed coal badge.
- Animations are turned off for anyone with `prefers-reduced-motion`.
- Tap targets are at least 44 px. The phone controller works one-handed.
- On a keyboard, the letter on each gift (A to H) selects it. Phones that support it buzz on taps, lock-ins and results; muting the game mutes the buzzes too.
- Every gift tile is named by what it shows (its letter, name and kind), then its state ("ranked 1st, picked by Riya"). An axe scan of every screen comes back clean.
- The TV asks for a screen wake lock so it doesn't sleep mid-game.
- Every sound is synthesised in the browser with Web Audio. Sound only starts after the first tap, and the mute setting is remembered.

## What we left out, and why

- **Accounts.** Nobody wants to sign up to play a party game. Seats are held by a random token in the browser.
- **Chat and free-text gift ideas.** Both need moderation and both slow the game down.
- **Real products, prices and shop links.** The game is about kinds of gifts, not shopping. Bands keep budgets fair across a group.
- **A perfect elf.** A rival that always wins stops being fun after two turns, hence the handicap.
