# SONORA

A premium, Spotify-inspired music streaming **web app (PWA)** — dark glass UI, green accents,
Home / Explore / Search / Library, a full music player, playlists, favourites and persistent
player state. Built as plain HTML/CSS/JS with **no build step** and **relative paths only**,
so it works from a GitHub Pages project subpath such as `/sonora/`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell and all views |
| `styles.css` | Dark premium design system, iPhone safe-area, responsive layout |
| `catalogue.js` | Scalable catalogue database: 121 entries across 13 categories, featured playlists |
| `csv.js` | CSV import/export + validation for licensed-track imports |
| `services/*.js` | API service layer: config, Apple, Jamendo, Spotify adapter, unified search |
| `docs/API_SETUP.md` | Provider setup guide (Apple / Jamendo / Spotify / Supabase) |
| `.env.example` | Future-backend credential names (never commit real secrets) |
| `supabase/schema.sql` | Optional future sync schema with RLS (not connected) |
| `app.js` | Player, search/filters, playlists, favourites, admin import UI, persistence, install prompt |
| `manifest.webmanifest` | PWA manifest (standalone, relative `start_url`/`scope`) |
| `sw.js` | Service worker — offline app shell (cache-first, versioned) |
| `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | App icons |

## Catalogue: playable vs demo entries

The catalogue holds **121 entries** across Hindi, Bollywood, Punjabi, English, International,
Pop, Hip-Hop, Romantic, Sad Songs, Lo-Fi, Classical, Instrumental and Devotional. Each entry has
title, artist, album, genre/category, language, artwork hue, mood, release date, plays score,
licence, source and attribution fields.

- **Playable (58 tracks):** only verified, legal royalty-free audio — SoundHelix example songs and
  Kevin MacLeod (incompetech.com) CC BY 4.0 tracks. Badged “▶ Playable”.
- **Catalogue demo (63 entries):** sample/demo metadata only (invented demo titles/artists),
  badged **“Catalogue demo — licence pending”**. They have **no audio URL** and cannot play.
  Bollywood/Punjabi/Hindi-vocal categories are discovery/catalogue sections until properly
  licensed audio is imported. No copyrighted commercial music is included or implied playable.

Search covers song, artist, album, language and genre, with category chips and a
“Playable only” toggle. Home shows Trending (plays), Recently released (release date) and
featured playlists per category; playlist Play queues playable tracks only.

## Admin import (licensed tracks only)

Library → **Open admin import** (or Admin in the desktop sidebar). Only import tracks you hold
a licence for.

- **CSV import:** file upload or paste, with preview + per-row errors before confirming.
  Columns: `title,artist,album,genre,language,audioUrl,licence,source,attribution,releaseDate,artworkHue`.
  Title/artist are required; genre must be one of the 13 categories; an `audioUrl` must be
  `https://` and then licence + source are required. Rows without `audioUrl` import as
  metadata-only catalogue entries.
- **Template / export:** download a CSV template, or export the current catalogue as CSV.
- **Manual form:** same fields, including licensing/source attribution.
- Imported tracks persist in `localStorage`, play immediately if licensed audio was supplied,
  and can be deleted from the Imported tracks list.

## Audio credit

Demo audio is the royalty-free example music from
[SoundHelix](https://www.soundhelix.com/audio-examples)
(`https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3` … `Song-16.mp3`).
Track titles and artist names for those are **fictional demo names** mapped onto the
example songs.

The **Hindi** section (Indore, Dhaka, Balzan Groove, Himalayan Atmosphere, Desert City,
East of Tunesia, Eastern Thought, Mystery Bazaar) and the additional Pop / Hip-Hop / Classical /
Romantic / Sad / Lo-Fi / Devotional / Instrumental / International playable tracks are by
[Kevin MacLeod](https://incompetech.com/music/royalty-free/) (incompetech.com), licensed
under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
These are Indian/world-flavoured instrumental pieces — no Bollywood or copyrighted songs.

Audio streams from SoundHelix/Incompetech, so playback needs an internet connection; the
app shell itself works offline after the first visit.

## Publish on GitHub Pages (no desktop terminal needed)

1. Create a GitHub repository named **`sonora`** (public).
2. Upload every file in this folder to the repository root
   (GitHub web UI: **Add file → Upload files**, or drag-and-drop).
3. In the repo go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, branch **`main`**,
   folder **`/ (root)`**, then **Save**.
5. Wait a minute, then open `https://<your-username>.github.io/sonora/`.

## Add to iPhone Home Screen

1. Open the published link in **Safari** on the iPhone.
2. Tap the **Share** button.
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**. SONORA now opens full-screen from its own icon, like an app.

On Android/desktop Chrome or Edge, use the in-app **Install** button (or the browser's
install icon in the address bar).

## Notes

- Favourites, playlists, volume, shuffle/repeat and the last track + position are stored in
  `localStorage` on the device — no account, no server.
- To ship an update, bump the cache name in `sw.js` (currently `sonora-shell-v5`) so installed
  copies pick up the new shell.

## Music APIs — Apple, Jamendo, Spotify

SONORA has a vanilla-JS service layer (`services/config.js`, `apple.js`, `jamendo.js`,
`spotify.js`, `search.js`). Search offers a provider selector — **All / Catalogue / Apple /
Jamendo** — and All mode merges results with provider badges
(`SONORA · ▶ Playable`, `Apple · 30s preview`, `Jamendo · Full track`), deduped by
title+artist preferring full authorized audio over previews. One provider failing never
breaks the others. Full setup guide: [`docs/API_SETUP.md`](docs/API_SETUP.md).

- **Apple iTunes:** works now, no key — real metadata/artwork + **30-second previews** only.
- **Jamendo:** full authorized independent tracks. Needs a free Client ID from
  [developer.jamendo.com](https://developer.jamendo.com/); paste it in
  **Admin → API Settings** (stored only in your browser). Until then Jamendo shows a setup
  card and no fake results. Licence/attribution is shown per track.
- **Spotify:** **backend required.** Spotify OAuth needs a Client Secret, which must never
  ship in frontend code, and GitHub Pages has no server. Deploy your own small backend
  (see `.env.example` + `docs/API_SETUP.md`), paste its https URL in Admin → API Settings,
  and Spotify joins unified search via `{backend}/spotify/search?q=…`. No secret is ever
  entered into this app, and no Spotify results are faked.
- **Supabase:** optional future sync schema in `supabase/schema.sql` (RLS included);
  not connected — the app keeps `localStorage`.
- Admin → API Settings shows live provider status with **Test connection** buttons that
  make real requests and report real outcomes.

### Apple iTunes details

Search's Apple mode (and the Home quick chips) is powered by the public
[Apple iTunes Search API](https://performance-partners.apple.com/search-api)
(`https://itunes.apple.com/search`, `country=IN`, no API key needed). Home and Search offer
quick chips (Bollywood, Punjabi, Hindi Romantic, Arijit Singh, Diljit Dosanjh, English Pop,
Hip-Hop, Lo-Fi).

- Results are real songs with real artwork, but playback is **Apple's 30-second preview only** —
  never the full song. Rows and the player are badged “30s preview”, and each preview links
  **Open in Apple Music** for the full track. Song previews provided by Apple iTunes.
- No audio is downloaded or copied into this repo; previews stream from Apple and need internet.
  API responses are network-only and are not cached by the service worker.
- Favourited/playlisted/played preview tracks persist their metadata (title, artist, artwork,
  preview URL, Apple Music link) in `localStorage`, so Library favourites still play the
  30-second preview after reload.
- Full-song playback would require a proper music licence or a licensed service integration.
