# TwinRadar: find your real Wrapped audio twin

Spotify Wrapped describes your "listening twin" but never says who they are.
TwinRadar lets people type in their twin card, then searches everyone else's card to
find the real person. When the twin isn't here yet, you get a poster and a link to
share, and every new person who joins makes the search bigger for everyone.

Fan-made, not affiliated with Spotify.

## How matching works

Your twin card names **two artists you both love** and describes your twin.
Your twin's card names the **same two artists** and describes **you**.

So for two people A and B:

1. **Required:** same artist pair (order, case, accents, punctuation, a leading "The" and small typos are ignored).
2. **Shared stuff:** same song / genre adds points, and a different song costs points.
3. **Cross-check both ways:** what A's card says about the twin (city, age ±1, star sign,
   listening time, year joined) is compared with how B describes themself, and the other way round.

The result is a score from 0 to 100, labeled *very likely* / *possible* / *long shot*. See `matching.js`.

## Privacy model

| Data | Who sees it |
|---|---|
| Twin description + shared artists/song | Anyone (public poster `/t/:id`, and the wall if opted in) |
| "About you" | Only people whose card has the same artist pair |
| Contact + note | Only a twin, and only after **both** sides tapped "That's my twin" |
| Private link `/me/:token` | Only you. It's your login, so there's no account or password |

People can delete their poster (and every claim on it) from their private page.

## The growth loop

- No match → you get a public poster link `/t/:id` plus a 1080×1920 story image, and Share / WhatsApp / X buttons.
- Opening the link pre-fills the visitor's artists. If they are the twin, they match instantly.
- Each poster tracks how many people joined through its link (`ref_public_id`).

## Run it

Needs Node 22.5+ (uses the built-in `node:sqlite`, no native modules).

```bash
cd audio-twin
npm install
npm start          # http://localhost:3000
npm test
```

Environment variables: `PORT` (default 3000) and `DB_FILE` (default `./data/twins.db`).

Deploy anywhere that runs Node and has a **persistent disk** for the SQLite file
(Railway, Fly.io, Render with a disk, or a VPS).

## Pages & API

| Page | |
|---|---|
| `/` | Landing + live counters |
| `/new` | Fill in your card (`?ref=<publicId>` when coming from someone's poster) |
| `/me/:token` | Your private dashboard: matches, confirm, share, delete |
| `/t/:publicId` | Public "missing" poster |
| `/wall` | Public wall, searchable by artist |

API: `POST /api/posters`, `GET /api/me/:token`, `POST|DELETE /api/me/:token/claim/:publicId`,
`DELETE /api/me/:token`, `GET /api/posters/:publicId`, `GET /api/wall?q=`, `GET /api/stats`.

## Ideas for next steps

- Read the twin card from a screenshot, on-device (e.g. tesseract.js), like the original site does.
- Email or push notification when a new possible twin appears (right now people revisit their private link).
- Report/block button and moderation for notes.
- Generate an Open Graph image per poster so shared links show a preview.
