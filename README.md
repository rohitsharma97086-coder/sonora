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
| `app.js` | Catalogue, player, playlists, favourites, persistence, install prompt |
| `manifest.webmanifest` | PWA manifest (standalone, relative `start_url`/`scope`) |
| `sw.js` | Service worker — offline app shell (cache-first, versioned) |
| `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | App icons |

## Audio credit

Demo audio is the royalty-free example music from
[SoundHelix](https://www.soundhelix.com/audio-examples)
(`https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3` … `Song-16.mp3`).
Track titles and artist names for those are **fictional demo names** mapped onto the
example songs.

The **Hindi** section (Indore, Dhaka, Balzan Groove, Himalayan Atmosphere, Desert City,
East of Tunesia, Eastern Thought, Mystery Bazaar) is by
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
- To ship an update, bump the cache name in `sw.js` (e.g. `sonora-shell-v3`) so installed
  copies pick up the new shell.
