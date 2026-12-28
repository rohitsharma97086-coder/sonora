# SONORA API Setup

SONORA is a **static PWA on GitHub Pages**. There is no backend and no place
to hide secrets. The API layer is a small vanilla-JS service layer:

```
services/config.js   public settings (localStorage, this device only)
services/apple.js    Apple iTunes Search API — 30s previews, no key
services/jamendo.js  Jamendo API — full authorized tracks, free Client ID
services/spotify.js  Spotify adapter — backend required (see below)
services/search.js   unified search + dedupe across providers
```

Search has a provider selector: **All / Catalogue / Apple / Jamendo**.
In All mode results merge with provider badges
(`SONORA · ▶ Playable`, `Apple · 30s preview`, `Jamendo · Full track`),
deduped by title+artist preferring full authorized audio over previews.
One provider failing never breaks the others; per-provider status is shown
under the selector.

## Apple iTunes — works now, no key

- Endpoint: `https://itunes.apple.com/search?term=…&media=music&entity=song&country=IN`
- Returns real metadata, artwork and a **30-second preview** (`previewUrl`).
- Previews are the only audio Apple authorizes here. Full songs require
  Apple Music or another licensed service; every Apple result links out.
- Test: Admin → API Settings → Apple → **Test connection** (real request).

## Jamendo — free Client ID, full tracks

Jamendo hosts independent artists who license full tracks for streaming.

1. Go to <https://developer.jamendo.com/> and sign in / register.
2. Create an application.
3. Copy its **Client ID** (a public identifier, safe in a browser).
4. In SONORA: **Admin → API Settings**, paste the Client ID, **Save**.
   It is stored only in your browser's localStorage, never sent anywhere
   except to `api.jamendo.com` as the `client_id` parameter.
5. Tap **Test connection** — a real request reports real success/failure.

When configured, Jamendo tracks appear in unified search and the Jamendo
provider tab, play in full in the SONORA player, and show licence +
attribution in track info. Without a Client ID, SONORA shows a setup card
and **no fake results**.

API used: `https://api.jamendo.com/v3.0/tracks/?client_id=…&format=json&search=…&audioformat=mp32&include=musicinfo+licenses`

## Spotify — backend required (by design)

Spotify metadata search uses OAuth (Client Credentials) with a
**Client Secret**. A secret placed in frontend code is public to anyone who
views source, so it must stay on a server. GitHub Pages is static hosting
with no server, therefore Spotify cannot run from this site alone, and
SONORA will not fake Spotify results.

To enable Spotify later:

1. Create an app at <https://developer.spotify.com/dashboard>.
2. Deploy a small backend (serverless function / tiny server) that holds
   `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` (see `.env.example`),
   performs OAuth server-side, and exposes:

   ```
   GET {backend}/spotify/search?q=<query>
   → JSON: { "results": [ { "id", "title", "artist", "album", "genre",
       "artwork", "previewUrl", "externalUrl", "releaseDate" } ] }
   ```

3. In SONORA: **Admin → API Settings**, paste the backend URL (https),
   Save, Test connection. Spotify then joins unified (All) search.
4. **Never paste the Client Secret into SONORA** — only the backend URL.

Playback limits to know: Spotify's Web Playback SDK requires a Premium
account and per-user OAuth; `preview_url` is deprecated and often null for
new apps, so treat Spotify as metadata + link-out unless your backend and
licence say otherwise.

## Supabase — optional, not connected

`supabase/schema.sql` contains an optional schema (profiles, saved_songs,
playlists, playlist_items, favourite_artists, recently_played,
user_preferences) with row-level security (`auth.uid() = user_id`) for a
future account/sync version. The current app does **not** connect to
Supabase and keeps all user data in localStorage (`sonora:v1`). No Supabase
keys belong in this repo; a future integration would use the public anon
key plus RLS, never the service-role key in a browser.

## Honesty rules built into the app

- No fabricated credentials, results, or success messages.
- Test buttons make real requests and report real outcomes.
- Catalogue demo entries remain metadata-only ("licence pending").
- Every playable track shows licence/source/attribution in track info.
