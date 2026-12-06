# Privacy

Know-It-Elf is a party game, so it keeps as little as it can, for as short a time as it can. This page is the long version of the note on [elf.byharsh.cv/how](https://elf.byharsh.cv/how#privacy).

## In short

- **No accounts, no ads, no analytics, no tracking cookies.**
- We keep your display name, your picks and rankings, and your wish card.
- The AI elf never sees your name.
- Wish cards are private links you can delete any time, from the phone or laptop you played on.
- **Everything is deleted on 31 January 2027.**

## What we store, where and for how long

| Data | Where | Why | How long |
|---|---|---|---|
| Display name, "This month I'm…" line, picks, rankings, scores | Server memory during the game; room snapshots in Netlify Blobs | To run the game and survive server restarts | Snapshots stay until 31 January 2027 (a room can only be restored within 2 hours) |
| Wish card (name, wants, nopes, the elf's line) | Netlify Blobs, under a random 128-bit link | So you can keep and share it | Until you delete it, or 31 January 2027 |
| Seat and host tokens | Your browser's `localStorage` (the server keeps only a SHA-256 hash) | To get your seat back after a refresh or a dropped connection | 3 hours in your browser |
| Mute setting | Your browser's `localStorage` | So the game remembers it | Until you clear site data |
| Global counters (games played, restarts survived…) | Netlify Blobs | For the numbers on `/how` | Until 31 January 2027 |

Room snapshots and wish cards from Deploy Previews are stored separately from production and deleted on the same date.

## What we don't store

- **IP addresses.** The server uses your IP in memory to rate-limit new rooms, sockets and solo games from one network, and forgets it.
- **Your country.** Netlify tells the server which country a request comes from; we use it once to pick rupees or dollars and don't keep it.
- **Anything about you in caches.** Netlify's CDN keeps short-lived copies of two public things: the most wanted gifts and the live numbers on `/how`. Neither holds a name, a pick or anything about one player. The status page at [elf-status.byharsh.cv](https://elf-status.byharsh.cv), on Cloudflare, stores only whether each check of the site worked and how long it took, and keeps no log of who visits it.
- **Anything from your device** beyond the items above. No fingerprinting, no third-party scripts, no external fonts (they're bundled with the app).

## The AI

Tinsel's guesses come from Google Gemini, reached through Netlify AI Gateway. For each guess the model receives:

- the 8 gifts on the board (names, kinds, tags),
- Tinsel's notes on the giftee, built from past reveals in this game (for example "Leans towards experiences and vouchers"),
- the giftee's optional "This month I'm…" line.

It never receives a name, a seat id, a token or anything about other players. The giftee is described as "this player". For a wish card it receives the same notes plus the card's wants and nopes. If the AI is off or slow, a heuristic on our own server does the same job and nothing is sent anywhere.

## Your choices

- **Leave out the line.** It's optional, and it's the only thing about you the elf reads beyond the game itself.
- **Use any name.** Leave it blank and you get a generated holiday name.
- **Delete your wish card** from the card page on the device you played on (hold "Hold to delete"). It's gone from storage at once. People you shared the link with can see the card but can't delete it.
- **Share a picture instead of the link.** "Save as image" on the card page makes a picture of your wish card without the link, so you can post it anywhere.
- **Clear your seat** by clearing the site's data in your browser.

## Children

The game is made to be family-friendly (the gift deck and name filter are built for it), but it isn't aimed at children and doesn't knowingly collect anything from them.

## Contact

Questions or deletion requests: harshbhx@gmail.com.
