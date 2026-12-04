# DramaWave — your short-drama platform

A fast, dark, cinematic web app for bingeing short vertical dramas — built for
**content you supply yourself**: your own AI-generated dramas, your own uploads,
your own catalog. There is no third-party content, no scraping, no external
accounts, and nothing paid. Web first, PWA-ready, so it can be installed on a
phone home screen and wrapped as a mobile app later.

## Run it

```bash
npm install     # first time only
npm run dev     # development → http://localhost:3000
```

Production:

```bash
npm run build
npm start       # → http://localhost:3000
```

## Add your own dramas

Everything is managed from **`/admin`** in the browser — no code, no database
tools:

1. **Create a series** — title, synopsis, poster image URL (optional; a
   placeholder poster is used if you leave it empty), and comma-separated tags.
2. **Add episodes** — pick the series, optionally name the episode, and paste
   the video file URL. Episodes are auto-numbered (EP 1, 2, 3…).
3. The series appears on the home page, search, and rails immediately.

**Video format:** episodes must be **HLS streams (`.m3u8`)** — the standard
format every short-drama app uses. If your AI video tool gives you MP4s,
convert each episode to HLS with one ffmpeg command:

```bash
ffmpeg -i episode1.mp4 -codec: copy -start_number 0 \
  -hls_time 6 -hls_list_size 0 -f hls episode1.m3u8
```

Then host the `.m3u8` + segment files anywhere with a public URL (your own
server, a static host, object storage…) and paste the `.m3u8` URL into Admin.

### Where the catalog lives

All content is stored in one file: **`data/catalog.json`**. It's plain JSON —
back it up by copying it, edit it by hand if you ever want to. The API routes
in `src/app/api/` are the only write path the app itself uses.

### Demo content

The catalog is seeded with 5 placeholder series whose episodes point at
**public test HLS streams** (Mux / Apple / Bitmovin demo streams) with
generated gradient posters, purely so the app is demoable out of the box.
Delete them from `data/catalog.json` (or overwrite them) once your own
dramas are in.

## What's inside

| Route | What it does |
|---|---|
| `/` | Hero spotlight (auto-rotating top 3) + Trending, New Releases, All Dramas rails + Continue Watching |
| `/series/[id]` | Poster, synopsis, tags, episode grid, My List button |
| `/watch/[id]/[ep]` | Full-screen vertical 9:16 player |
| `/my-list` | Favorites + continue-watching (stored in the viewer's browser) |
| `/search` | Search titles, synopses and tags |
| `/admin` | Create series, add episodes, view the catalog |
| `/api/series` | `GET` catalog · `POST` create a series |
| `/api/series/[id]/episodes` | `POST` add an episode |

### Player features

- hls.js playback (native HLS on Safari)
- **Autoplay next episode** when one ends
- **Resume** — your position in every episode is remembered, and the home
  page gets a Continue Watching rail
- **Episode drawer** — jump to any episode without leaving the player
- **Prefetch** — the next episode's playlist loads while you watch
- **Keyboard** (desktop): `Space` play/pause · `←`/`→` seek 10s ·
  `↑`/`↓` previous/next episode · `F` fullscreen · `M` mute
- Tap the video to play/pause, seek bar, mute, next-episode button

### Tech

Next.js 14 (App Router) + TypeScript + Tailwind CSS + hls.js. No database
server, no auth, no external services in v1 — the catalog is a local JSON
file served through Next.js API routes. Favorites and watch progress live in
`localStorage`, per viewer.

## Notes / v1 limits

- Posters: use any image URL, or drop files in `public/posters/` and
  reference them as `/posters/your-file.svg` (or `.jpg`/`.png`).
- There is deliberately **no delete/edit UI** in v1 — edit
  `data/catalog.json` directly for corrections.
- No accounts: `/admin` is open on purpose for a personal/local deployment.
  Put the app behind a password (or don't expose `/admin`) before putting it
  on a public server.
