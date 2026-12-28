"use strict";
/* SONORA — music discovery platform. Playable audio is verified royalty-free only
   (SoundHelix examples; Kevin MacLeod CC BY 4.0). Catalogue demo entries are
   sample metadata only, licence pending, and never enter the playback queue. */
const CATALOGUE = window.SONORA_CATALOGUE || { categories: [], tracks: [], playlists: [] };
const CATEGORIES = CATALOGUE.categories;
const BASE_TRACKS = CATALOGUE.tracks;
const CURATED = CATALOGUE.playlists;
let importedTracks = [];
let previewTracks = [];   // persisted external tracks: Apple previews + Jamendo full tracks (favourited/playlisted/played)
let sessionPreviews = []; // current external search results (not persisted until saved)
const allTracks = () => {
  const seen = new Set(), out = [];
  for (const t of BASE_TRACKS.concat(importedTracks, previewTracks, sessionPreviews)) {
    if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t); }
  }
  return out;
};
const isPreview = (t) => !!(t && t.preview);
const catalogueTracks = () => BASE_TRACKS.concat(importedTracks); // excludes Apple preview tracks
function isExternal(t) { return !!(t && (t.provider === "apple" || t.provider === "jamendo" || t.provider === "spotify")); }
function slimPreview(t) {
  const provider = t.provider || "apple";
  return { id: t.id, provider, title: t.title, artist: t.artist, album: t.album || "", genre: t.genre || "Music",
    language: t.language || "", mood: t.mood || (t.preview ? "30s preview" : "Full track"),
    hue: t.hue != null ? t.hue : 145,
    artwork: t.artwork || null, audioUrl: t.audioUrl, playable: !!(t.playable && t.audioUrl),
    preview: !!t.preview, durationLabel: t.durationLabel || null,
    trackViewUrl: t.trackViewUrl || null, releaseDate: t.releaseDate || null, plays: 0,
    licence: t.licence || (provider === "apple" ? "Apple iTunes 30-second preview" : "See source"),
    source: t.source || (provider === "apple" ? "Apple iTunes Search API" : provider),
    attribution: t.attribution || (provider === "apple" ? "Song previews provided by Apple iTunes" : "") };
}
function rememberPreview(t) {
  if (!isExternal(t) && !isPreview(t)) return;
  if (!previewTracks.some((x) => x.id === t.id)) previewTracks.push(slimPreview(t));
}
const byId = (id) => allTracks().find((t) => t.id === id);
const isPlayable = (t) => !!(t && t.playable && t.audioUrl);
const audioUrl = (t) => t.audioUrl;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- persistent state ---------- */
const KEY = "sonora:v1";
const defaults = { favs: [], playlists: [], recent: [], imported: [], previewTracks: [], volume: 0.8, shuffle: false, repeat: "off", last: null };
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    const p = JSON.parse(raw);
    importedTracks = Array.isArray(p.imported) ? p.imported.filter((t) => t && t.id && t.title && t.artist)
      .map((t) => ({ ...t, hue: t.hue != null ? t.hue : (t.artworkHue || 145),
        playable: !!(t.playable && t.audioUrl) })) : [];
    previewTracks = Array.isArray(p.previewTracks) ? p.previewTracks
      .filter((t) => t && typeof t.id === "string" && /^(itunes|jamendo|spotify)-/.test(t.id) && t.title && t.artist &&
        typeof t.audioUrl === "string" && t.audioUrl.indexOf("https://") === 0)
      .map(slimPreview) : [];
    return {
      favs: Array.isArray(p.favs) ? p.favs.filter(byId) : [],
      playlists: Array.isArray(p.playlists) ? p.playlists.filter((x) => x && x.id && x.name)
        .map((x) => ({ id: String(x.id), name: String(x.name), tracks: (x.tracks || []).filter(byId) })) : [],
      recent: Array.isArray(p.recent) ? p.recent.filter(byId) : [],
      imported: importedTracks,
      previewTracks,
      volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : 0.8,
      shuffle: !!p.shuffle,
      repeat: ["off", "all", "one"].includes(p.repeat) ? p.repeat : "off",
      last: p.last && isPlayable(byId(p.last.trackId)) ? p.last : null
    };
  } catch (e) { return { ...defaults }; }
}
let saveTimer = 0;
function save(now) {
  const write = () => { state.imported = importedTracks; state.previewTracks = previewTracks; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ } };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer); saveTimer = setTimeout(write, 400);
}

/* ---------- player ---------- */
const audio = $("audio");
let queue = [];        // array of track ids
let queueIndex = -1;
let currentId = null;
let errorStreak = 0;
let seeking = false;
let intendedPlay = false;

const isFav = (id) => state.favs.includes(id);
function coverStyle(hue) {
  return "background:linear-gradient(135deg,hsl(" + hue + ",72%,42%),hsl(" + ((hue + 55) % 360) + ",78%,24%))";
}
function coverHTML(t) {
  if (t.artwork) return '<span class="cover" aria-hidden="true"><img class="cover-img" src="' + esc(t.artwork) +
    '" alt="" loading="lazy"></span>';
  return '<span class="cover" style="' + coverStyle(t.hue) + '" aria-hidden="true"><span class="cover-letter">' +
    esc(t.title.charAt(0)) + "</span></span>";
}
function fmt(s) {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m + ":" + String(r).padStart(2, "0");
}
let toastTimer = 0;
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function playTrack(id, queueIds) {
  const t = byId(id); if (!t) return;
  if (!isPlayable(t)) { toast("Catalogue demo — licence pending. This entry cannot play yet."); openTrackInfo(t); return; }
  queue = (queueIds && queueIds.length ? queueIds : catalogueTracks().map((x) => x.id))
    .filter((x) => isPlayable(byId(x)));
  queueIndex = queue.indexOf(id);
  if (queueIndex < 0) { queue = [id]; queueIndex = 0; }
  rememberPreview(t); // persist metadata so favourites/last-track survive reload
  loadTrack(id, 0, true);
}
function loadTrack(id, position, autoplay) {
  const t = byId(id); if (!t) return;
  currentId = id;
  audio.src = audioUrl(t);
  audio.volume = state.volume;
  const seekTo = () => { if (position > 0) { try { audio.currentTime = position; } catch (e) {} } };
  if (audio.readyState >= 1) seekTo();
  else audio.addEventListener("loadedmetadata", seekTo, { once: true });
  updateNowPlaying();
  markPlayingRows();
  intendedPlay = !!autoplay;
  if (autoplay) {
    audio.play().then(() => { errorStreak = 0; }).catch(() => { /* user gesture needed */ });
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 10);
    renderRecent();
  }
  persistLast(position || 0);
  updateMediaSession(t);
}
function persistLast(position) {
  if (!currentId) return;
  state.last = { trackId: currentId, position: Math.floor(position || audio.currentTime || 0), queue: queue.slice(), queueIndex };
  save();
}
function togglePlay() {
  if (!currentId) { const f = allTracks().find(isPlayable); if (f) playTrack(f.id); return; }
  if (audio.paused) { intendedPlay = true; audio.play().catch(() => toast("Tap play again to start audio")); }
  else { intendedPlay = false; audio.pause(); }
}
function step(dir, auto) {
  if (!queue.length) return;
  if (auto && state.repeat === "one") { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  let next;
  if (state.shuffle && queue.length > 1) {
    do { next = Math.floor(Math.random() * queue.length); } while (next === queueIndex);
  } else {
    next = queueIndex + dir;
    if (next >= queue.length) {
      if (auto && state.repeat === "off") { audio.pause(); audio.currentTime = 0; updatePlayUI(); return; }
      next = 0;
    }
    if (next < 0) next = queue.length - 1;
  }
  queueIndex = next;
  loadTrack(queue[queueIndex], 0, true);
}
audio.addEventListener("ended", () => step(1, true));
audio.addEventListener("error", () => {
  if (!currentId || !audio.src) return;
  if (!intendedPlay) return; // restored/paused track failed (e.g. offline) — stay put
  errorStreak += 1;
  if (errorStreak >= Math.max(2, queue.length)) { toast("Audio could not load. Check your connection."); return; }
  toast("Track failed to load — skipping");
  step(1, false);
});
audio.addEventListener("play", updatePlayUI);
audio.addEventListener("pause", () => { updatePlayUI(); persistLast(); save(true); });
let lastPersist = 0;
audio.addEventListener("timeupdate", () => {
  if (!seeking) syncSeek();
  const now = Date.now();
  if (now - lastPersist > 5000) { lastPersist = now; persistLast(); }
});
audio.addEventListener("loadedmetadata", syncSeek);
document.addEventListener("visibilitychange", () => { if (document.hidden) { persistLast(); save(true); } });
window.addEventListener("pagehide", () => { persistLast(); save(true); });

const PLAY_D = "M8 5v14l11-7z", PAUSE_D = "M7 5h4v14H7zM13 5h4v14h-4z";
function updatePlayUI() {
  const playing = !audio.paused && !!currentId;
  $("btnPlayIcon").setAttribute("d", playing ? PAUSE_D : PLAY_D);
  $("fPlayIcon").setAttribute("d", playing ? PAUSE_D : PLAY_D);
  $("btnPlay").setAttribute("aria-label", playing ? "Pause" : "Play");
  $("fPlay").setAttribute("aria-label", playing ? "Pause" : "Play");
  markPlayingRows();
}
function syncSeek() {
  const d = audio.duration || 0, c = audio.currentTime || 0;
  const v = d ? Math.round((c / d) * 1000) : 0;
  $("seekBar").value = v; $("fullSeek").value = v;
  $("miniProgress").style.width = (d ? (c / d) * 100 : 0) + "%";
  $("timeCur").textContent = fmt(c); $("timeDur").textContent = fmt(d);
  $("fullCur").textContent = fmt(c); $("fullDur").textContent = fmt(d);
}
function updateNowPlaying() {
  const t = byId(currentId);
  if (!t) return;
  $("miniTitle").textContent = t.title;
  $("miniArtist").textContent = t.artist + (isPreview(t) ? " · 30s preview"
    : t.provider === "jamendo" ? " · Jamendo full track" : "");
  $("fullTitle").textContent = t.title;
  $("fullArtist").textContent = t.artist + " · " + t.genre + (isPreview(t) ? " · 30-second preview"
    : t.provider === "jamendo" ? " · Full track via Jamendo" : "");
  const note = $("fullPreviewNote");
  note.hidden = !(isPreview(t) || t.provider === "jamendo");
  if (!note.hidden) {
    $("fullPreviewText").textContent = t.provider === "jamendo"
      ? "Full authorized track via Jamendo. " + (t.attribution || "")
      : "30-second preview via " + providerLabel(t) + " — not the full song.";
    const link = $("fullAppleLink");
    link.hidden = !t.trackViewUrl;
    if (t.trackViewUrl) {
      link.href = t.trackViewUrl;
      link.textContent = t.provider === "jamendo" ? "Open on Jamendo"
        : t.provider === "spotify" ? "Open in Spotify" : "Open in Apple Music";
    }
  }
  for (const el of [$("miniCover"), $("fullCover")]) {
    if (t.artwork) { el.removeAttribute("style"); el.innerHTML = '<img class="cover-img" src="' + esc(t.artwork) + '" alt="">'; }
    else {
      el.setAttribute("style", coverStyle(t.hue));
      el.innerHTML = '<span class="cover-letter">' + esc(t.title.charAt(0)) + "</span>";
    }
  }
  syncFavButtons(); updatePlayUI(); syncSeek();
}
function syncFavButtons() {
  const fav = currentId && isFav(currentId);
  for (const id of ["btnFavMini", "fFav"]) {
    $(id).classList.toggle("is-fav", !!fav);
    $(id).setAttribute("aria-pressed", fav ? "true" : "false");
  }
}
function syncToggles() {
  for (const id of ["btnShuffle", "fShuffle"]) {
    $(id).classList.toggle("is-on", state.shuffle);
    $(id).setAttribute("aria-pressed", state.shuffle ? "true" : "false");
  }
  const on = state.repeat !== "off";
  for (const id of ["btnRepeat", "fRepeat"]) {
    $(id).classList.toggle("is-on", on);
    $(id).setAttribute("aria-pressed", on ? "true" : "false");
    $(id).setAttribute("aria-label", "Repeat: " + state.repeat);
  }
  $("repeatOne").hidden = state.repeat !== "one";
  $("fRepeatOne").hidden = state.repeat !== "one";
}
function updateMediaSession(t) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title, artist: t.artist, album: t.album || "SONORA",
      artwork: [{ src: t.artwork || new URL("icon-512.png", location.href).href, sizes: t.artwork ? "300x300" : "512x512", type: t.artwork ? "image/jpeg" : "image/png" }]
    });
    navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1, false));
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1, false));
    navigator.mediaSession.setActionHandler("seekto", (e) => { if (e.seekTime != null) audio.currentTime = e.seekTime; });
  } catch (e) { /* unsupported */ }
}

/* ---------- rendering ---------- */
function badgeHTML(t) {
  if (t.provider === "jamendo") return '<span class="badge jamendo">Jamendo · Full track</span>';
  if (t.provider === "spotify") return isPreview(t)
    ? '<span class="badge spotify">Spotify · 30s preview</span>'
    : '<span class="badge spotify">Spotify · Metadata</span>';
  if (isPreview(t)) return '<span class="badge preview">Apple · 30s preview</span>';
  return isPlayable(t)
    ? '<span class="badge playable">SONORA · ▶ Playable</span>'
    : '<span class="badge demo">Catalogue demo — licence pending</span>';
}
function providerLabel(t) {
  return t.provider === "jamendo" ? "Jamendo" : t.provider === "spotify" ? "Spotify"
    : t.provider === "apple" || isPreview(t) ? "Apple iTunes" : "SONORA Catalogue";
}
function trackRow(t, listIds, opts) {
  opts = opts || {};
  const row = document.createElement("div");
  row.className = "track" + (t.id === currentId ? " is-playing" : "") + (isPlayable(t) ? "" : " is-demo");
  row.dataset.trackId = t.id;
  row.innerHTML =
    '<button class="track-main" type="button" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;min-height:48px" aria-label="' +
      (isPlayable(t) ? "Play " : "View catalogue demo ") + esc(t.title) + ' by ' + esc(t.artist) + '">' +
      coverHTML(t) +
      '<span class="track-meta"><span class="track-title">' + esc(t.title) + badgeHTML(t) + '</span>' +
      '<span class="track-sub" style="display:block">' +
      esc([t.artist, t.album, t.genre, t.language, t.durationLabel].filter(Boolean).join(" · ")) + "</span></span>" +
      '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
    '<button class="icon-btn fav-btn' + (isFav(t.id) ? " is-fav" : "") + '" type="button" aria-label="Favourite ' + esc(t.title) + '" aria-pressed="' + isFav(t.id) + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9C.4 8.9 2.2 5 5.8 5c2 0 3.4 1.1 4.2 2.4h4C14.8 6.1 16.2 5 18.2 5c3.6 0 5.4 3.9 3.8 7-2.5 4.4-10 9-10 9z" transform="scale(.92) translate(1 .5)"/></svg></button>' +
    '<button class="icon-btn menu-btn" type="button" aria-label="More options for ' + esc(t.title) + '">⋯</button>';
  row.querySelector(".track-main").addEventListener("click", () => {
    if (!isPlayable(t)) { openTrackInfo(t); return; }
    if (t.id === currentId) togglePlay(); else playTrack(t.id, listIds);
  });
  row.querySelector(".fav-btn").addEventListener("click", () => toggleFav(t.id));
  row.querySelector(".menu-btn").addEventListener("click", () => openTrackMenu(t, opts));
  return row;
}
function openTrackInfo(t) {
  openSheet(t.title, (body) => {
    const div = document.createElement("div");
    div.className = "info-lines";
    div.innerHTML =
      "<b>" + esc(t.artist) + "</b> · " + esc(t.album || "—") + "<br>" +
      esc(t.genre) + " · " + esc(t.language || "—") + " · " + esc(t.mood || "") + "<br>" +
      "Released: " + esc(t.releaseDate || "—") + " · Plays: " + Number(t.plays || 0).toLocaleString("en-IN") + "<br>" +
      (isPreview(t)
        ? "<b>30-second preview via " + esc(providerLabel(t)) + " — not the full song.</b><br>Licence: " + esc(t.licence || "—") +
          "<br>Source: " + esc(t.source || "—") + "<br>Attribution: " + esc(t.attribution || "—")
        : isPlayable(t)
        ? "<b>Playable — licensed royalty-free audio.</b><br>Licence: " + esc(t.licence || "—") +
          "<br>Source: " + esc(t.source || "—") + "<br>Attribution: " + esc(t.attribution || "—")
        : "<b>Catalogue demo — licence pending.</b><br>This is sample metadata only. No audio is licensed for this entry, so it cannot play. " +
          "Licence: " + esc(t.licence || "—") + "<br>Source: " + esc(t.source || "—"));
    body.appendChild(div);
    if (isPlayable(t)) body.appendChild(sheetItem(isPreview(t) ? "▶  Play 30s preview" : "▶  Play",
      () => { closeSheet(); playTrack(t.id); }));
    if (isExternal(t) && t.trackViewUrl) {
      const a = document.createElement("a");
      a.className = "sheet-item sheet-link"; a.href = t.trackViewUrl; a.target = "_blank"; a.rel = "noopener";
      a.textContent = t.provider === "jamendo" ? "↗  Open on Jamendo"
        : t.provider === "spotify" ? "↗  Open in Spotify" : "↗  Open in Apple Music (full song)";
      body.appendChild(a);
    }
    body.appendChild(sheetItem(isFav(t.id) ? "♥  Remove from favourites" : "♡  Add to favourites",
      () => { closeSheet(); toggleFav(t.id); }));
  });
}
function renderList(el, ids, opts) {
  el.innerHTML = "";
  ids.map(byId).filter(Boolean).forEach((t) => el.appendChild(trackRow(t, ids, opts)));
}
function markPlayingRows() {
  document.querySelectorAll(".track").forEach((r) => {
    r.classList.toggle("is-playing", r.dataset.trackId === currentId && !audio.paused);
  });
}
function toggleFav(id) {
  if (isFav(id)) { state.favs = state.favs.filter((x) => x !== id); toast("Removed from favourites"); }
  else { rememberPreview(byId(id)); state.favs = [id, ...state.favs]; toast("Added to favourites"); }
  save(true); renderLibrary(); refreshFavIcons(); syncFavButtons();
}
function refreshFavIcons() {
  document.querySelectorAll(".track").forEach((r) => {
    const b = r.querySelector(".fav-btn"); if (!b) return;
    const fav = isFav(r.dataset.trackId);
    b.classList.toggle("is-fav", fav); b.setAttribute("aria-pressed", fav ? "true" : "false");
  });
}
function playlistCard(p, curated) {
  const card = document.createElement("button");
  card.className = "card"; card.type = "button";
  card.setAttribute("aria-label", "Open playlist " + p.name);
  card.innerHTML = '<span class="cover" style="' + coverStyle(p.hue != null ? p.hue : 150) + ';display:block" aria-hidden="true">' +
    '<span class="cover-letter">' + esc(p.name.charAt(0)) + '</span></span>' +
    '<span class="card-title" style="display:block">' + esc(p.name) + '</span>' +
    '<span class="card-sub" style="display:block">' + esc(curated ? p.desc : p.tracks.length + " tracks") + "</span>";
  card.addEventListener("click", () => openPlaylist(p, curated));
  return card;
}
function renderRecent() {
  const wrap = $("recentWrap"), row = $("recentRow");
  const ids = state.recent.filter(byId);
  wrap.hidden = !ids.length; row.innerHTML = "";
  ids.forEach((id) => {
    const t = byId(id);
    const card = document.createElement("button");
    card.className = "card"; card.type = "button";
    card.setAttribute("aria-label", "Play " + t.title);
    card.innerHTML = (t.artwork
      ? '<span class="cover" style="display:block" aria-hidden="true"><img class="cover-img" src="' + esc(t.artwork) + '" alt="" loading="lazy"></span>'
      : '<span class="cover" style="' + coverStyle(t.hue) + ';display:block" aria-hidden="true">' +
        '<span class="cover-letter">' + esc(t.title.charAt(0)) + '</span></span>') +
      '<span class="card-title" style="display:block">' + esc(t.title) + '</span>' +
      '<span class="card-sub" style="display:block">' + esc(t.artist) + "</span>";
    card.addEventListener("click", () => playTrack(id, ids));
    row.appendChild(card);
  });
}
let exploreFilter = null, explorePlayableOnly = false;
let searchFilter = null, searchPlayableOnly = false;
function renderChips(el, active, playableOnly, onPick, onToggle) {
  el.innerHTML = "";
  const mk = (label, val) => {
    const b = document.createElement("button");
    b.className = "filter-chip" + (active === val ? " is-active" : ""); b.type = "button";
    b.textContent = label; b.setAttribute("aria-pressed", active === val ? "true" : "false");
    b.addEventListener("click", () => onPick(val));
    el.appendChild(b);
  };
  mk("All", null);
  CATEGORIES.forEach((c) => mk(c, c));
  const t = document.createElement("button");
  t.className = "filter-chip" + (playableOnly ? " is-active" : ""); t.type = "button";
  t.textContent = "▶ Playable only"; t.setAttribute("aria-pressed", playableOnly ? "true" : "false");
  t.addEventListener("click", onToggle);
  el.appendChild(t);
}
function renderExplore() {
  renderChips($("exploreChips"), exploreFilter, explorePlayableOnly,
    (v) => { exploreFilter = v; renderExplore(); },
    () => { explorePlayableOnly = !explorePlayableOnly; renderExplore(); });
  const grid = $("genreGrid"); grid.innerHTML = "";
  CATEGORIES.forEach((g, i) => {
    const inCat = catalogueTracks().filter((t) => t.genre === g);
    const playable = inCat.filter(isPlayable).length;
    const hue = [145, 350, 38, 220, 265, 330, 280, 355, 245, 185, 200, 95, 140][i % 13];
    const b = document.createElement("button");
    b.className = "genre-card"; b.type = "button";
    b.style.background = "linear-gradient(135deg,hsl(" + hue + ",70%,38%),hsl(" + ((hue + 50) % 360) + ",75%,22%))";
    b.innerHTML = esc(g) + "<small>" + inCat.length + " entries · " + playable + " playable</small>";
    b.setAttribute("aria-label", "Show " + g + " tracks");
    b.addEventListener("click", () => { exploreFilter = g; renderExplore(); $("exploreList").scrollIntoView({ behavior: "smooth" }); });
    grid.appendChild(b);
  });
  renderExploreList();
}
function renderExploreList() {
  const ids = catalogueTracks().filter((t) =>
    (!exploreFilter || t.genre === exploreFilter) && (!explorePlayableOnly || isPlayable(t))).map((t) => t.id);
  $("exploreLabel").textContent = (exploreFilter || "All categories") + " · " + ids.length + " entries";
  $("exploreClear").hidden = !exploreFilter && !explorePlayableOnly;
  renderList($("exploreList"), ids);
}
function renderSearch(q) {
  renderChips($("searchChips"), searchFilter, searchPlayableOnly,
    (v) => { searchFilter = v; if (searchProvider === "all") runSearch($("searchInput").value); else renderSearch($("searchInput").value); },
    () => { searchPlayableOnly = !searchPlayableOnly; if (searchProvider === "all") runSearch($("searchInput").value); else renderSearch($("searchInput").value); });
  const query = (q || "").trim().toLowerCase();
  const ids = catalogueTracks().filter((t) =>
    (!searchFilter || t.genre === searchFilter) && (!searchPlayableOnly || isPlayable(t)) &&
    (!query || (t.title + " " + t.artist + " " + (t.album || "") + " " + t.genre + " " +
      (t.language || "") + " " + (t.mood || "")).toLowerCase().includes(query))).map((t) => t.id);
  renderList($("searchResults"), ids.slice(0, 60));
  $("searchEmpty").hidden = ids.length > 0;
  $("searchClear").hidden = !query;
}
function renderLibrary() {
  renderList($("favList"), state.favs.slice());
  $("favEmpty").hidden = state.favs.length > 0;
  const grid = $("playlistGrid"); grid.innerHTML = "";
  state.playlists.forEach((p) => grid.appendChild(playlistCard(p, false)));
  $("playlistEmpty").hidden = state.playlists.length > 0;
}
let openPl = null; // {p, curated}
function openPlaylist(p, curated) {
  openPl = { p, curated: !!curated };
  $("plHead").innerHTML = '<span class="cover" style="' + coverStyle(p.hue != null ? p.hue : 150) + '" aria-hidden="true">' +
    '<span class="cover-letter">' + esc(p.name.charAt(0)) + '</span></span><div><h2>' + esc(p.name) + "</h2><p>" +
    esc(curated ? p.desc : "Your playlist") + " · " + p.tracks.length + " entries · " +
    p.tracks.filter((id) => isPlayable(byId(id))).length + " playable</p></div>";
  $("plRename").hidden = !!curated;
  $("plDelete").hidden = !!curated;
  renderList($("plList"), p.tracks.slice(), curated ? {} : { playlistId: p.id });
  $("plEmpty").hidden = p.tracks.length > 0;
  showView("playlist");
}
function renderHome() {
  const h = new Date().getHours();
  $("greeting").textContent = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const total = catalogueTracks().length, playable = catalogueTracks().filter(isPlayable).length;
  $("catalogueStats").textContent = total + " catalogue entries · " + playable +
    " playable royalty-free tracks · " + (total - playable) + " demo entries (licence pending)";
  const hero = CURATED[0];
  $("hero").innerHTML = '<div class="kicker">Featured playlist</div><h2>' + esc(hero.name) + "</h2><p>" +
    esc(hero.desc) + " · " + hero.tracks.length + ' playable tracks</p>' +
    '<button class="play-all" id="heroPlay" type="button" aria-label="Play ' + esc(hero.name) + '">▶ Play</button> ' +
    '<button class="chip-btn" id="heroOpen" type="button">Open</button>';
  $("heroPlay").addEventListener("click", () => playTrack(hero.tracks[0], hero.tracks));
  $("heroOpen").addEventListener("click", () => openPlaylist(hero, true));
  const trending = catalogueTracks().slice().sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 10);
  renderList($("trendingList"), trending.map((t) => t.id));
  const fresh = catalogueTracks().slice().sort((a, b) => String(b.releaseDate || "").localeCompare(String(a.releaseDate || ""))).slice(0, 10);
  renderList($("newList"), fresh.map((t) => t.id));
  const featured = $("featuredRow"); featured.innerHTML = "";
  CURATED.filter((p) => p.category).forEach((p) => featured.appendChild(playlistCard(p, true)));
  const made = $("madeRow"); made.innerHTML = "";
  CURATED.filter((p) => !p.category).forEach((p) => made.appendChild(playlistCard(p, true)));
  renderList($("homeList"), catalogueTracks().filter(isPlayable).slice(0, 8).map((t) => t.id));
  renderRecent();
}

/* ---------- sheet ---------- */
function openSheet(title, build) {
  $("sheetTitle").textContent = title;
  const body = $("sheetBody"); body.innerHTML = "";
  build(body);
  $("sheetBackdrop").hidden = false;
  const first = body.querySelector("input,button");
  if (first) setTimeout(() => first.focus(), 60);
}
function closeSheet() { $("sheetBackdrop").hidden = true; }
$("sheetClose").addEventListener("click", closeSheet);
$("sheetBackdrop").addEventListener("click", (e) => { if (e.target === $("sheetBackdrop")) closeSheet(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeSheet(); $("fullPlayer").hidden = true; }
});
function sheetItem(label, onClick, cls) {
  const b = document.createElement("button");
  b.className = "sheet-item" + (cls ? " " + cls : ""); b.type = "button"; b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}
function openTrackMenu(t, opts) {
  openSheet(t.title + " — " + t.artist, (body) => {
    if (isPlayable(t)) body.appendChild(sheetItem(isPreview(t) ? "▶  Play 30s preview" : "▶  Play",
      () => { closeSheet(); playTrack(t.id); }));
    if (isExternal(t) && t.trackViewUrl) {
      const a = document.createElement("a");
      a.className = "sheet-item sheet-link"; a.href = t.trackViewUrl; a.target = "_blank"; a.rel = "noopener";
      a.textContent = t.provider === "jamendo" ? "↗  Open on Jamendo"
        : t.provider === "spotify" ? "↗  Open in Spotify" : "↗  Open in Apple Music (full song)";
      body.appendChild(a);
    }
    if (!isPlayable(t)) {
      const note = document.createElement("p"); note.className = "sheet-note";
      note.textContent = "Catalogue demo — licence pending. This entry is sample metadata only and cannot play.";
      body.appendChild(note);
    }
    body.appendChild(sheetItem("ℹ  Track & licence info", () => openTrackInfo(t)));
    body.appendChild(sheetItem(isFav(t.id) ? "♥  Remove from favourites" : "♡  Add to favourites",
      () => { closeSheet(); toggleFav(t.id); }));
    body.appendChild(sheetItem("＋  Add to playlist…", () => openAddToPlaylist(t)));
    if (opts && opts.playlistId) {
      body.appendChild(sheetItem("✕  Remove from this playlist", () => {
        const p = state.playlists.find((x) => x.id === opts.playlistId);
        if (p) { p.tracks = p.tracks.filter((x) => x !== t.id); save(true); renderLibrary(); openPlaylist(p, false); }
        closeSheet(); toast("Removed from playlist");
      }, "danger"));
    }
  });
}
function openAddToPlaylist(t) {
  openSheet("Add to playlist", (body) => {
    if (!state.playlists.length) {
      const p = document.createElement("p"); p.className = "sheet-note";
      p.textContent = "No playlists yet — create your first one:";
      body.appendChild(p);
    }
    state.playlists.forEach((p) => {
      const item = sheetItem("", () => {
        if (p.tracks.includes(t.id)) toast("Already in " + p.name);
        else { rememberPreview(t); p.tracks.push(t.id); save(true); renderLibrary(); toast("Added to " + p.name); }
        closeSheet();
      });
      item.innerHTML = '<span class="cover" style="' + coverStyle(150) + '" aria-hidden="true"><span class="cover-letter">' +
        esc(p.name.charAt(0)) + "</span></span><span>" + esc(p.name) + " · " + p.tracks.length + " tracks</span>";
      body.appendChild(item);
    });
    body.appendChild(sheetItem("＋  New playlist…", () => openPlaylistNameSheet(null, (p) => {
      rememberPreview(t); p.tracks.push(t.id); save(true); renderLibrary(); toast("Added to " + p.name);
    })));
  });
}
function openPlaylistNameSheet(existing, onDone) {
  openSheet(existing ? "Rename playlist" : "New playlist", (body) => {
    const input = document.createElement("input");
    input.className = "sheet-input"; input.type = "text"; input.maxLength = 60;
    input.placeholder = "Playlist name"; input.setAttribute("aria-label", "Playlist name");
    input.value = existing ? existing.name : "";
    const confirm = document.createElement("button");
    confirm.className = "sheet-confirm"; confirm.type = "button";
    confirm.textContent = existing ? "Save name" : "Create playlist";
    const submit = () => {
      const name = input.value.trim();
      if (!name) { toast("Give your playlist a name"); input.focus(); return; }
      if (existing) { existing.name = name; save(true); renderLibrary(); openPlaylist(existing, false); toast("Playlist renamed"); }
      else {
        const p = { id: "p" + Date.now().toString(36), name, tracks: [] };
        state.playlists.push(p); save(true); renderLibrary();
        if (onDone) onDone(p); else toast("Playlist created");
      }
      closeSheet();
    };
    confirm.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
    body.appendChild(input); body.appendChild(confirm);
  });
}
$("createPlaylistBtn").addEventListener("click", () => openPlaylistNameSheet(null));
$("plBack").addEventListener("click", () => showView(openPl && openPl.curated ? "home" : "library"));
$("plPlayAll").addEventListener("click", () => {
  const playableIds = openPl ? openPl.p.tracks.filter((id) => isPlayable(byId(id))) : [];
  if (playableIds.length) playTrack(playableIds[0], playableIds);
  else toast(openPl && openPl.p.tracks.length
    ? "No playable tracks here — entries are catalogue demos (licence pending)"
    : "Add some tracks first");
});
$("plRename").addEventListener("click", () => { if (openPl && !openPl.curated) openPlaylistNameSheet(openPl.p); });
$("plDelete").addEventListener("click", () => {
  if (!openPl || openPl.curated) return;
  const p = openPl.p;
  openSheet("Delete playlist?", (body) => {
    const note = document.createElement("p"); note.className = "sheet-note";
    note.innerHTML = "Delete <b>" + esc(p.name) + "</b>? This cannot be undone.";
    body.appendChild(note);
    body.appendChild(sheetItem("Delete playlist", () => {
      state.playlists = state.playlists.filter((x) => x.id !== p.id);
      save(true); renderLibrary(); closeSheet(); showView("library"); toast("Playlist deleted");
    }, "danger"));
  });
});


/* ---------- Unified search: SONORA catalogue + Apple + Jamendo (+Spotify backend) ---------- */
const REAL_CHIPS = ["Bollywood", "Punjabi", "Hindi Romantic", "Arijit Singh",
  "Diljit Dosanjh", "English Pop", "Hip-Hop", "Lo-Fi"];
let searchProvider = "all"; // "all" | "catalogue" | "apple" | "jamendo"
let searchAbort = null, searchDebounce = 0, lastSearchQuery = "";
const PROVIDER_BTNS = { all: "providerAll", catalogue: "providerCatalogue", apple: "providerApple", jamendo: "providerJamendo" };

function setSearchProvider(provider) {
  searchProvider = provider;
  for (const [key, id] of Object.entries(PROVIDER_BTNS)) {
    const b = $(id); if (!b) continue;
    b.classList.toggle("is-active", key === provider);
    b.setAttribute("aria-pressed", key === provider ? "true" : "false");
  }
  $("catalogueSearchTools").hidden = !(provider === "all" || provider === "catalogue");
  $("realChips").hidden = provider === "catalogue";
  $("searchInput").placeholder = provider === "catalogue"
    ? "Search song, artist, album, language or genre"
    : provider === "jamendo" ? "Search Jamendo full tracks…"
    : provider === "apple" ? "Search real songs — Bollywood, Punjabi, artist…"
    : "Search everywhere — song, artist, album, genre, language";
  $("searchClear").hidden = !$("searchInput").value;
  runSearch($("searchInput").value);
}
function providerStatusHTML(status) {
  const bits = [];
  const names = { sonora: "SONORA", apple: "Apple", jamendo: "Jamendo", spotify: "Spotify" };
  for (const [name, st] of Object.entries(status || {})) {
    if (st.state === "ok") bits.push(names[name] + ": " + st.count + " result(s)");
    else if (st.state === "not_configured") bits.push(names[name] + ": not configured — add Client ID in Admin → API Settings");
    else if (st.state === "backend_required") bits.push(names[name] + ": backend required");
    else if (st.state !== "aborted") bits.push(names[name] + ": unavailable (" + (st.message || st.state) + ")");
  }
  return bits.join(" · ");
}
async function runSearch(q) {
  const query = (q || "").trim();
  lastSearchQuery = query;
  const providers = {
    catalogue: searchProvider === "all" || searchProvider === "catalogue" ? catalogueTracks() : null,
    apple: searchProvider === "all" || searchProvider === "apple",
    jamendo: searchProvider === "all" || searchProvider === "jamendo",
    spotify: false // Spotify joins unified search only via a configured backend (Admin → API Settings)
  };
  if (window.SonoraSpotify && window.SonoraSpotify.isConfigured() && searchProvider === "all") providers.spotify = true;
  // Instant local catalogue results first.
  if (providers.catalogue) renderSearch(query);
  const externalWanted = (providers.apple || providers.jamendo || providers.spotify) && query;
  $("realError").hidden = true;
  $("jamendoSetupCard").hidden = !(searchProvider === "jamendo" &&
    window.SonoraJamendo && !window.SonoraJamendo.isConfigured());
  if (!externalWanted) {
    $("realLoading").hidden = true;
    if (searchProvider !== "catalogue" && !query) {
      $("realResults").innerHTML = ""; $("realEmpty").hidden = false;
      $("providerStatus").textContent = "";
    } else if (searchProvider === "catalogue") {
      $("realResults").innerHTML = ""; $("realEmpty").hidden = true;
      $("providerStatus").textContent = "";
    }
    return;
  }
  $("realEmpty").hidden = true;
  $("realLoading").hidden = false;
  if (searchAbort) searchAbort.abort();
  searchAbort = ("AbortController" in window) ? new AbortController() : null;
  try {
    const { results, status, groups } = await window.SonoraSearch.unifiedSearch(query, providers, null, {
      signal: searchAbort ? searchAbort.signal : undefined,
      genre: searchProvider === "all" || searchProvider === "catalogue" ? searchFilter : null,
      playableOnly: searchPlayableOnly
    });
    if (query !== lastSearchQuery) return;
    sessionPreviews = [].concat(groups.apple || [], groups.jamendo || [], groups.spotify || []);
    $("realLoading").hidden = true;
    $("providerStatus").textContent = providerStatusHTML(status);
    // In All mode the unified merged list replaces the catalogue-only list.
    if (searchProvider === "all") {
      $("catalogueSearchTools").hidden = false;
      renderList($("searchResults"), results.slice(0, 80).map((t) => t.id));
      $("searchEmpty").hidden = results.length > 0;
      $("realResults").innerHTML = ""; $("realEmpty").hidden = true;
    } else {
      const ext = results.filter((t) => t.provider !== "sonora");
      renderList($("realResults"), ext.map((t) => t.id));
      $("realEmpty").hidden = ext.length > 0;
      if (!ext.length) $("realEmpty").querySelector("p").textContent =
        "No " + (searchProvider === "jamendo" ? "Jamendo" : "real") + " songs found for \u201C" + query + "\u201D.";
      const anyError = Object.values(status).some((st) => st.state === "error");
      $("realError").hidden = !(anyError && !ext.length);
    }
    markPlayingRows(); refreshFavIcons();
  } catch (e) {
    if (e && e.name === "AbortError") return;
    if (query !== lastSearchQuery) return;
    $("realLoading").hidden = true;
    $("realError").hidden = false;
  }
}
function openRealSearch(query) { openProviderSearch("apple", query); }
function openProviderSearch(provider, query) {
  showView("search");
  $("searchInput").value = query;
  $("searchClear").hidden = false;
  setSearchProvider(provider);
}
function wireRealSearch() {
  for (const id of ["homeRealChips", "realChips"]) {
    const el = $(id); if (!el) continue;
    REAL_CHIPS.forEach((q) => {
      const b = document.createElement("button");
      b.className = "filter-chip"; b.type = "button"; b.textContent = q;
      b.setAttribute("aria-label", "Search real songs: " + q);
      b.addEventListener("click", () => openRealSearch(q));
      el.appendChild(b);
    });
  }
  for (const [key, id] of Object.entries(PROVIDER_BTNS)) {
    const b = $(id); if (b) b.addEventListener("click", () => setSearchProvider(key));
  }
  $("realRetry").addEventListener("click", () => runSearch(lastSearchQuery || $("searchInput").value));
  $("jamendoSetupBtn").addEventListener("click", () => showView("admin"));
}

/* ---------- navigation ---------- */
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("is-active", v.id === "view-" + name));
  document.querySelectorAll("[data-view]").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.view === name));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("[data-view]").forEach((b) =>
  b.addEventListener("click", () => showView(b.dataset.view)));
$("exploreClear").addEventListener("click", () => { exploreFilter = null; explorePlayableOnly = false; renderExplore(); });
$("searchInput").addEventListener("input", (e) => {
  $("searchClear").hidden = !e.target.value;
  if (searchProvider === "catalogue") { renderSearch(e.target.value); return; }
  // Instant local results, debounced external providers.
  if (searchProvider === "all") renderSearch(e.target.value);
  clearTimeout(searchDebounce);
  const q = e.target.value;
  searchDebounce = setTimeout(() => runSearch(q), 450);
});
$("searchClear").addEventListener("click", () => {
  $("searchInput").value = "";
  $("searchClear").hidden = true;
  runSearch("");
  $("searchInput").focus();
});

/* ---------- player controls ---------- */
$("btnPlay").addEventListener("click", togglePlay);
$("fPlay").addEventListener("click", togglePlay);
$("btnNext").addEventListener("click", () => step(1, false));
$("fNext").addEventListener("click", () => step(1, false));
$("btnPrev").addEventListener("click", () => {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  step(-1, false);
});
$("fPrev").addEventListener("click", () => {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  step(-1, false);
});
function toggleShuffle() {
  state.shuffle = !state.shuffle; save(true); syncToggles();
  toast(state.shuffle ? "Shuffle on" : "Shuffle off");
}
function cycleRepeat() {
  state.repeat = state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off";
  save(true); syncToggles(); toast("Repeat: " + state.repeat);
}
$("btnShuffle").addEventListener("click", toggleShuffle);
$("fShuffle").addEventListener("click", toggleShuffle);
$("btnRepeat").addEventListener("click", cycleRepeat);
$("fRepeat").addEventListener("click", cycleRepeat);
$("btnFavMini").addEventListener("click", () => { if (currentId) toggleFav(currentId); });
$("fFav").addEventListener("click", () => { if (currentId) toggleFav(currentId); });
$("miniMain").addEventListener("click", () => { $("fullPlayer").hidden = false; });
$("fullClose").addEventListener("click", () => { $("fullPlayer").hidden = true; });
for (const id of ["seekBar", "fullSeek"]) {
  const el = $(id);
  el.addEventListener("input", () => {
    seeking = true;
    const d = audio.duration || 0;
    const c = (Number(el.value) / 1000) * d;
    $("timeCur").textContent = fmt(c); $("fullCur").textContent = fmt(c);
    $("seekBar").value = el.value; $("fullSeek").value = el.value;
  });
  el.addEventListener("change", () => {
    const d = audio.duration || 0;
    if (d) audio.currentTime = (Number(el.value) / 1000) * d;
    seeking = false; persistLast();
  });
}
for (const id of ["volBar", "fullVol"]) {
  $(id).addEventListener("input", (e) => {
    state.volume = Number(e.target.value) / 100;
    audio.volume = state.volume;
    $("volBar").value = e.target.value; $("fullVol").value = e.target.value;
    save();
  });
}

/* ---------- install ---------- */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });
window.addEventListener("appinstalled", () => { deferredInstall = null; toast("SONORA installed"); syncInstallButtons(); });
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function syncInstallButtons() {
  const hide = isStandalone;
  $("installBtn").hidden = hide; $("installBtnSide").hidden = hide;
}
function installClicked() {
  if (deferredInstall) {
    deferredInstall.prompt();
    deferredInstall.userChoice.then(() => { deferredInstall = null; });
    return;
  }
  openSheet("Add SONORA to your Home Screen", (body) => {
    const note = document.createElement("p"); note.className = "sheet-note";
    note.innerHTML = isIOS
      ? "In Safari: tap the <b>Share</b> button, scroll down and tap <b>Add to Home Screen</b>, then tap <b>Add</b>. SONORA will open full-screen like an app."
      : "Open your browser menu and choose <b>Install app</b> or <b>Add to Home Screen</b>. SONORA will open full-screen like an app.";
    body.appendChild(note);
  });
}
$("installBtn").addEventListener("click", installClicked);
$("installBtnSide").addEventListener("click", installClicked);

/* ---------- service worker (https / localhost only) ---------- */
if ("serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* offline shell unavailable */ });
  });
}


/* ---------- admin: licensed-track import ---------- */
let pendingImport = [];
function downloadText(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function importedTrackFrom(o) {
  const hue = o.artworkHue === "" || o.artworkHue == null ? 145 : Number(o.artworkHue);
  return {
    id: "imp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title: o.title, artist: o.artist, album: o.album || "Imported catalogue",
    genre: o.genre || "Instrumental", language: o.language || "Unknown",
    mood: "Imported", hue, artworkHue: hue,
    releaseDate: o.releaseDate || new Date().toISOString().slice(0, 10),
    plays: 0, durationLabel: null,
    audioUrl: o.audioUrl || null, playable: !!o.audioUrl,
    licence: o.licence || "Licence pending — catalogue demo only",
    source: o.source || "Admin import", attribution: o.attribution || ""
  };
}
function renderAll() {
  renderHome(); renderExplore(); renderSearch($("searchInput").value); renderLibrary(); renderAdmin();
}
function renderAdmin() {
  const list = $("importedList"); if (!list) return;
  list.innerHTML = "";
  importedTracks.forEach((t) => {
    const row = trackRow(t, importedTracks.filter(isPlayable).map((x) => x.id), {});
    const del = document.createElement("button");
    del.className = "icon-btn"; del.type = "button"; del.textContent = "✕";
    del.setAttribute("aria-label", "Delete imported track " + t.title);
    del.addEventListener("click", () => {
      openSheet("Delete imported track?", (body) => {
        const note = document.createElement("p"); note.className = "sheet-note";
        note.innerHTML = "Delete <b>" + esc(t.title) + "</b> from your catalogue?";
        body.appendChild(note);
        body.appendChild(sheetItem("Delete track", () => {
          importedTracks = importedTracks.filter((x) => x.id !== t.id);
          state.favs = state.favs.filter((x) => x !== t.id);
          state.playlists.forEach((p) => { p.tracks = p.tracks.filter((x) => x !== t.id); });
          save(true); closeSheet(); renderAll(); toast("Imported track deleted");
        }, "danger"));
      });
    });
    row.appendChild(del);
    list.appendChild(row);
  });
  $("importedEmpty").hidden = importedTracks.length > 0;
}
function previewCSV(text) {
  const result = window.SonoraCSV.validateImport(text);
  const box = $("csvPreview");
  pendingImport = result.valid;
  $("csvImportBtn").hidden = !result.valid.length;
  if (result.headerError) {
    box.innerHTML = '<p class="err">' + esc(result.headerError) + "</p>";
    return;
  }
  let html = "<p><span class='ok'>" + result.valid.length + " valid</span> · " +
    "<span class='err'>" + result.invalid.length + " invalid</span> row(s). " +
    "Only valid rows will be imported.</p>";
  html += "<table><thead><tr><th>Row</th><th>Title</th><th>Artist</th><th>Genre</th><th>Audio</th><th>Status</th></tr></thead><tbody>";
  result.valid.forEach((o) => {
    html += "<tr><td>" + o._row + "</td><td>" + esc(o.title) + "</td><td>" + esc(o.artist) +
      "</td><td>" + esc(o.genre || "Instrumental") + "</td><td>" + (o.audioUrl ? "Playable" : "Metadata only") +
      "</td><td class='ok'>OK</td></tr>";
  });
  result.invalid.forEach((x) => {
    html += "<tr><td>" + x.row + "</td><td>" + esc(x.data.title || "—") + "</td><td>" + esc(x.data.artist || "—") +
      "</td><td>" + esc(x.data.genre || "—") + "</td><td>" + (x.data.audioUrl ? "Yes" : "No") +
      "</td><td class='err'>" + esc(x.errors.join("; ")) + "</td></tr>";
  });
  box.innerHTML = html + "</tbody></table>";
}
function wireAdmin() {
  const sel = $("adminGenre");
  CATEGORIES.forEach((c) => {
    const o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o);
  });
  $("openAdminBtn").addEventListener("click", () => showView("admin"));
  $("csvTemplateBtn").addEventListener("click", () => downloadText("sonora-import-template.csv", window.SonoraCSV.template()));
  $("csvExportBtn").addEventListener("click", () => {
    const rows = catalogueTracks().map((t) => ({ title: t.title, artist: t.artist, album: t.album,
      genre: t.genre, language: t.language, audioUrl: t.audioUrl || "", licence: t.licence,
      source: t.source, attribution: t.attribution, releaseDate: t.releaseDate, artworkHue: t.artworkHue }));
    downloadText("sonora-catalogue.csv", window.SonoraCSV.toCSV(rows));
    toast("Catalogue CSV exported");
  });
  $("csvFile").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    file.text().then((text) => { $("csvText").value = text; previewCSV(text); })
      .catch(() => toast("Could not read that file"));
  });
  $("csvPreviewBtn").addEventListener("click", () => previewCSV($("csvText").value));
  $("csvImportBtn").addEventListener("click", () => {
    if (!pendingImport.length) return;
    const added = pendingImport.map(importedTrackFrom);
    importedTracks = importedTracks.concat(added);
    pendingImport = []; $("csvImportBtn").hidden = true;
    $("csvPreview").innerHTML = ""; $("csvText").value = "";
    save(true); renderAll();
    toast(added.length + " track(s) imported");
  });
  $("adminForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const o = {};
    new FormData(e.target).forEach((v, k) => { o[k] = String(v).trim(); });
    const errors = window.SonoraCSV.validateRow(o);
    if (errors.length) { toast(errors[0]); return; }
    importedTracks = importedTracks.concat([importedTrackFrom(o)]);
    save(true); e.target.reset(); renderAll();
    toast("Track added to catalogue");
  });
}


/* ---------- admin: API settings (Apple / Jamendo / Spotify) ---------- */
function renderApiStatus() {
  const rows = [
    ["apiStatusApple", window.SonoraApple && window.SonoraApple.status()],
    ["apiStatusJamendo", window.SonoraJamendo && window.SonoraJamendo.status()],
    ["apiStatusSpotify", window.SonoraSpotify && window.SonoraSpotify.status()]
  ];
  for (const [id, st] of rows) {
    const el = $(id); if (!el || !st) continue;
    el.textContent = st.label;
    el.className = "api-state state-" + st.state;
  }
  const cfg = window.SonoraConfig ? window.SonoraConfig.get() : {};
  if ($("jamendoClientId") && document.activeElement !== $("jamendoClientId"))
    $("jamendoClientId").value = cfg.jamendoClientId || "";
  if ($("spotifyBackendUrl") && document.activeElement !== $("spotifyBackendUrl"))
    $("spotifyBackendUrl").value = cfg.spotifyBackendUrl || "";
}
async function apiTest(provider, btnId, outId) {
  const btn = $(btnId), out = $(outId);
  btn.disabled = true; out.textContent = "Testing…";
  try {
    const svc = provider === "apple" ? window.SonoraApple
      : provider === "jamendo" ? window.SonoraJamendo : window.SonoraSpotify;
    const r = await svc.test();
    out.textContent = (r.ok ? "✓ " : "✕ ") + r.message;
    out.className = "api-test-result " + (r.ok ? "ok" : "err");
  } catch (e) {
    out.textContent = "✕ Test failed: " + (e && e.message ? e.message : e);
    out.className = "api-test-result err";
  }
  btn.disabled = false; renderApiStatus();
}
function wireApiSettings() {
  renderApiStatus();
  $("apiTestApple").addEventListener("click", () => apiTest("apple", "apiTestApple", "apiTestAppleResult"));
  $("apiTestJamendo").addEventListener("click", () => apiTest("jamendo", "apiTestJamendo", "apiTestJamendoResult"));
  $("apiTestSpotify").addEventListener("click", () => apiTest("spotify", "apiTestSpotify", "apiTestSpotifyResult"));
  $("jamendoSaveBtn").addEventListener("click", () => {
    const id = $("jamendoClientId").value.trim();
    window.SonoraConfig.set({ jamendoClientId: id });
    renderApiStatus();
    toast(id ? "Jamendo Client ID saved on this device" : "Jamendo Client ID cleared");
    if (id) apiTest("jamendo", "apiTestJamendo", "apiTestJamendoResult");
  });
  $("spotifySaveBtn").addEventListener("click", () => {
    const url = $("spotifyBackendUrl").value.trim();
    if (url && !/^https:\/\//.test(url)) { toast("Backend URL must start with https://"); return; }
    window.SonoraConfig.set({ spotifyBackendUrl: url });
    renderApiStatus();
    toast(url ? "Spotify backend URL saved" : "Spotify backend URL cleared");
    if (url) apiTest("spotify", "apiTestSpotify", "apiTestSpotifyResult");
  });
}

/* ---------- init ---------- */
function init() {
  wireAdmin(); wireRealSearch(); wireApiSettings();
  renderHome(); renderExplore(); renderSearch(""); renderLibrary(); renderAdmin();
  syncToggles(); syncInstallButtons();
  $("volBar").value = Math.round(state.volume * 100);
  $("fullVol").value = Math.round(state.volume * 100);
  audio.volume = state.volume;
  if (state.last && byId(state.last.trackId)) {
    queue = (state.last.queue || []).filter((id) => isPlayable(byId(id)));
    if (!queue.includes(state.last.trackId)) queue = [state.last.trackId];
    queueIndex = queue.indexOf(state.last.trackId);
    loadTrack(state.last.trackId, state.last.position || 0, false); // restored paused
  } else {
    queue = catalogueTracks().filter(isPlayable).map((t) => t.id); queueIndex = 0;
    currentId = queue[0];
    updateNowPlaying();
  }
  updatePlayUI();
}
init();
