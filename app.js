"use strict";
/* SONORA — static PWA music player. Demo audio: SoundHelix example songs
   (fictional demo titles) + Hindi section by Kevin MacLeod (incompetech.com),
   licensed under Creative Commons Attribution 4.0:
   https://creativecommons.org/licenses/by/4.0/ */
const AUDIO_BASE = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-";
const TRACKS = [
  { id: "t1",  n: 1,  title: "Neon Skyline",     artist: "Vector Hearts",  genre: "Electronic", mood: "Night Drive", hue: 145 },
  { id: "t2",  n: 2,  title: "Monsoon Morning",  artist: "Aria Vale",      genre: "Chill",      mood: "Calm",        hue: 190 },
  { id: "t3",  n: 3,  title: "Golden Hour Run",  artist: "The Northline",  genre: "Pop",        mood: "Energy",      hue: 38 },
  { id: "t4",  n: 4,  title: "Deep Focus Flow",  artist: "Kite & Co.",     genre: "Focus",      mood: "Study",       hue: 220 },
  { id: "t5",  n: 5,  title: "Midnight Circuit", artist: "Pulse Theory",   genre: "Electronic", mood: "Workout",     hue: 265 },
  { id: "t6",  n: 6,  title: "Paper Planes",     artist: "June Harbor",    genre: "Pop",        mood: "Happy",       hue: 330 },
  { id: "t7",  n: 7,  title: "Slow Tide",        artist: "Marina Sol",     genre: "Chill",      mood: "Calm",        hue: 175 },
  { id: "t8",  n: 8,  title: "Iron & Oxygen",    artist: "Forge Club",     genre: "Workout",    mood: "Energy",      hue: 12 },
  { id: "t9",  n: 9,  title: "City Rain",        artist: "Noir Avenue",    genre: "Night",      mood: "Night Drive", hue: 245 },
  { id: "t10", n: 10, title: "Library Light",    artist: "The Quiet Desk", genre: "Focus",      mood: "Study",       hue: 95 },
  { id: "t11", n: 11, title: "Solar Bloom",      artist: "Aria Vale",      genre: "Pop",        mood: "Happy",       hue: 52 },
  { id: "t12", n: 12, title: "Afterglow Drive",  artist: "Vector Hearts",  genre: "Night",      mood: "Night Drive", hue: 290 },
  { id: "t13", n: 13, title: "Heartbeat City",   artist: "Pulse Theory",   genre: "Workout",    mood: "Energy",      hue: 355 },
  { id: "t14", n: 14, title: "Fern & Fog",       artist: "Marina Sol",     genre: "Chill",      mood: "Calm",        hue: 130 },
  { id: "t15", n: 15, title: "Blueprint Mind",   artist: "Kite & Co.",     genre: "Focus",      mood: "Study",       hue: 205 },
  { id: "t16", n: 16, title: "Encore Lights",    artist: "The Northline",  genre: "Electronic", mood: "Energy",      hue: 160 },
  /* Hindi / Indian section — real titles, Kevin MacLeod (incompetech.com), CC BY 4.0 */
  { id: "h1", title: "Indore",                artist: "Kevin MacLeod", genre: "Hindi", mood: "Desi Groove",    hue: 28,  url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Indore.mp3" },
  { id: "h2", title: "Dhaka",                 artist: "Kevin MacLeod", genre: "Hindi", mood: "Sufi Evening",   hue: 160, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Dhaka.mp3" },
  { id: "h3", title: "Balzan Groove",         artist: "Kevin MacLeod", genre: "Hindi", mood: "Desi Groove",    hue: 340, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Balzan%20Groove.mp3" },
  { id: "h4", title: "Himalayan Atmosphere",  artist: "Kevin MacLeod", genre: "Hindi", mood: "Calm",           hue: 200, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Himalayan%20Atmosphere.mp3" },
  { id: "h5", title: "Desert City",           artist: "Kevin MacLeod", genre: "Hindi", mood: "Night Drive",    hue: 42,  url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Desert%20City.mp3" },
  { id: "h6", title: "East of Tunesia",       artist: "Kevin MacLeod", genre: "Hindi", mood: "Sufi Evening",   hue: 275, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/East%20of%20Tunesia.mp3" },
  { id: "h7", title: "Eastern Thought",       artist: "Kevin MacLeod", genre: "Hindi", mood: "Study",          hue: 120, url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Eastern%20Thought.mp3" },
  { id: "h8", title: "Mystery Bazaar",        artist: "Kevin MacLeod", genre: "Hindi", mood: "Happy",          hue: 18,  url: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mystery%20Bazaar.mp3" }
];
const CURATED = [
  { id: "c-hindi", name: "Hindi Vibes",    desc: "Indian-flavoured instrumental picks",  hue: 28,  tracks: ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8"] },
  { id: "c-neon",  name: "Neon Nights",    desc: "Night-drive electronic & moody picks", hue: 265, tracks: ["t1", "t9", "t12", "t5", "t16"] },
  { id: "c-focus", name: "Morning Focus",  desc: "Calm tracks to study and work to",     hue: 200, tracks: ["t4", "t10", "t15", "t2", "t7"] },
  { id: "c-energy",name: "Energy Boost",   desc: "High-tempo workout fuel",              hue: 18,  tracks: ["t8", "t13", "t3", "t5", "t11"] },
  { id: "c-chill", name: "Chill Evenings", desc: "Slow down, breathe out",               hue: 160, tracks: ["t7", "t14", "t2", "t6", "t9"] }
];
const byId = (id) => TRACKS.find((t) => t.id === id);
const audioUrl = (t) => t.url || (AUDIO_BASE + t.n + ".mp3");
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- persistent state ---------- */
const KEY = "sonora:v1";
const defaults = { favs: [], playlists: [], recent: [], volume: 0.8, shuffle: false, repeat: "off", last: null };
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    const p = JSON.parse(raw);
    return {
      favs: Array.isArray(p.favs) ? p.favs.filter(byId) : [],
      playlists: Array.isArray(p.playlists) ? p.playlists.filter((x) => x && x.id && x.name)
        .map((x) => ({ id: String(x.id), name: String(x.name), tracks: (x.tracks || []).filter(byId) })) : [],
      recent: Array.isArray(p.recent) ? p.recent.filter(byId) : [],
      volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : 0.8,
      shuffle: !!p.shuffle,
      repeat: ["off", "all", "one"].includes(p.repeat) ? p.repeat : "off",
      last: p.last && byId(p.last.trackId) ? p.last : null
    };
  } catch (e) { return { ...defaults }; }
}
let saveTimer = 0;
function save(now) {
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ } };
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
  queue = (queueIds && queueIds.length ? queueIds : TRACKS.map((x) => x.id)).filter(byId);
  queueIndex = queue.indexOf(id);
  if (queueIndex < 0) { queue = [id]; queueIndex = 0; }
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
  if (!currentId) { playTrack(TRACKS[0].id); return; }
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
  $("miniTitle").textContent = t.title; $("miniArtist").textContent = t.artist;
  $("fullTitle").textContent = t.title; $("fullArtist").textContent = t.artist + " · " + t.genre;
  for (const el of [$("miniCover"), $("fullCover")]) {
    el.setAttribute("style", coverStyle(t.hue));
    el.innerHTML = '<span class="cover-letter">' + esc(t.title.charAt(0)) + "</span>";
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
      title: t.title, artist: t.artist, album: "SONORA Demo",
      artwork: [{ src: new URL("icon-512.png", location.href).href, sizes: "512x512", type: "image/png" }]
    });
    navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1, false));
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1, false));
    navigator.mediaSession.setActionHandler("seekto", (e) => { if (e.seekTime != null) audio.currentTime = e.seekTime; });
  } catch (e) { /* unsupported */ }
}

/* ---------- rendering ---------- */
function trackRow(t, listIds, opts) {
  opts = opts || {};
  const row = document.createElement("div");
  row.className = "track" + (t.id === currentId ? " is-playing" : "");
  row.dataset.trackId = t.id;
  row.innerHTML =
    '<button class="track-main" type="button" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;min-height:48px" aria-label="Play ' + esc(t.title) + ' by ' + esc(t.artist) + '">' +
      coverHTML(t) +
      '<span class="track-meta"><span class="track-title">' + esc(t.title) + '</span>' +
      '<span class="track-sub" style="display:block">' + esc(t.artist) + " · " + esc(t.genre) + " · " + esc(t.mood) + "</span></span>" +
      '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
    '<button class="icon-btn fav-btn' + (isFav(t.id) ? " is-fav" : "") + '" type="button" aria-label="Favourite ' + esc(t.title) + '" aria-pressed="' + isFav(t.id) + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9C.4 8.9 2.2 5 5.8 5c2 0 3.4 1.1 4.2 2.4h4C14.8 6.1 16.2 5 18.2 5c3.6 0 5.4 3.9 3.8 7-2.5 4.4-10 9-10 9z" transform="scale(.92) translate(1 .5)"/></svg></button>' +
    '<button class="icon-btn menu-btn" type="button" aria-label="More options for ' + esc(t.title) + '">⋯</button>';
  row.querySelector(".track-main").addEventListener("click", () => {
    if (t.id === currentId) togglePlay(); else playTrack(t.id, listIds);
  });
  row.querySelector(".fav-btn").addEventListener("click", () => toggleFav(t.id));
  row.querySelector(".menu-btn").addEventListener("click", () => openTrackMenu(t, opts));
  return row;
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
  else { state.favs = [id, ...state.favs]; toast("Added to favourites"); }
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
    card.innerHTML = '<span class="cover" style="' + coverStyle(t.hue) + ';display:block" aria-hidden="true">' +
      '<span class="cover-letter">' + esc(t.title.charAt(0)) + '</span></span>' +
      '<span class="card-title" style="display:block">' + esc(t.title) + '</span>' +
      '<span class="card-sub" style="display:block">' + esc(t.artist) + "</span>";
    card.addEventListener("click", () => playTrack(id, ids));
    row.appendChild(card);
  });
}
let exploreFilter = null;
function renderExplore() {
  const grid = $("genreGrid"); grid.innerHTML = "";
  const genres = [...new Set(TRACKS.map((t) => t.genre))];
  genres.forEach((g, i) => {
    const count = TRACKS.filter((t) => t.genre === g).length;
    const hue = [145, 190, 38, 220, 265, 330][i % 6];
    const b = document.createElement("button");
    b.className = "genre-card"; b.type = "button";
    b.style.background = "linear-gradient(135deg,hsl(" + hue + ",70%,38%),hsl(" + ((hue + 50) % 360) + ",75%,22%))";
    b.innerHTML = esc(g) + "<small>" + count + " tracks</small>";
    b.setAttribute("aria-label", "Show " + g + " tracks");
    b.addEventListener("click", () => { exploreFilter = g; renderExploreList(); $("exploreList").scrollIntoView({ behavior: "smooth" }); });
    grid.appendChild(b);
  });
  renderExploreList();
}
function renderExploreList() {
  const ids = TRACKS.filter((t) => !exploreFilter || t.genre === exploreFilter).map((t) => t.id);
  $("exploreLabel").textContent = exploreFilter ? exploreFilter : "All tracks";
  $("exploreClear").hidden = !exploreFilter;
  renderList($("exploreList"), ids);
}
function renderSearch(q) {
  const query = (q || "").trim().toLowerCase();
  const ids = TRACKS.filter((t) => !query ||
    (t.title + " " + t.artist + " " + t.genre + " " + t.mood).toLowerCase().includes(query)).map((t) => t.id);
  renderList($("searchResults"), ids);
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
    esc(curated ? p.desc : "Your playlist") + " · " + p.tracks.length + " tracks</p></div>";
  $("plRename").hidden = !!curated;
  $("plDelete").hidden = !!curated;
  renderList($("plList"), p.tracks.slice(), curated ? {} : { playlistId: p.id });
  $("plEmpty").hidden = p.tracks.length > 0;
  showView("playlist");
}
function renderHome() {
  const h = new Date().getHours();
  $("greeting").textContent = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const hero = CURATED[0];
  $("hero").innerHTML = '<div class="kicker">Featured playlist</div><h2>' + esc(hero.name) + "</h2><p>" +
    esc(hero.desc) + " · " + hero.tracks.length + ' demo tracks</p>' +
    '<button class="play-all" id="heroPlay" type="button" aria-label="Play ' + esc(hero.name) + '">▶ Play</button> ' +
    '<button class="chip-btn" id="heroOpen" type="button">Open</button>';
  $("heroPlay").addEventListener("click", () => playTrack(hero.tracks[0], hero.tracks));
  $("heroOpen").addEventListener("click", () => openPlaylist(hero, true));
  const made = $("madeRow"); made.innerHTML = "";
  CURATED.forEach((p) => made.appendChild(playlistCard(p, true)));
  renderList($("homeList"), TRACKS.slice(0, 8).map((t) => t.id));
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
    body.appendChild(sheetItem("▶  Play", () => { closeSheet(); playTrack(t.id); }));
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
        else { p.tracks.push(t.id); save(true); renderLibrary(); toast("Added to " + p.name); }
        closeSheet();
      });
      item.innerHTML = '<span class="cover" style="' + coverStyle(150) + '" aria-hidden="true"><span class="cover-letter">' +
        esc(p.name.charAt(0)) + "</span></span><span>" + esc(p.name) + " · " + p.tracks.length + " tracks</span>";
      body.appendChild(item);
    });
    body.appendChild(sheetItem("＋  New playlist…", () => openPlaylistNameSheet(null, (p) => {
      p.tracks.push(t.id); save(true); renderLibrary(); toast("Added to " + p.name);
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
  if (openPl && openPl.p.tracks.length) playTrack(openPl.p.tracks[0], openPl.p.tracks);
  else toast("Add some tracks first");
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

/* ---------- navigation ---------- */
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("is-active", v.id === "view-" + name));
  document.querySelectorAll("[data-view]").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.view === name));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("[data-view]").forEach((b) =>
  b.addEventListener("click", () => showView(b.dataset.view)));
$("exploreClear").addEventListener("click", () => { exploreFilter = null; renderExploreList(); });
$("searchInput").addEventListener("input", (e) => renderSearch(e.target.value));
$("searchClear").addEventListener("click", () => { $("searchInput").value = ""; renderSearch(""); $("searchInput").focus(); });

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

/* ---------- init ---------- */
function init() {
  renderHome(); renderExplore(); renderSearch(""); renderLibrary();
  syncToggles(); syncInstallButtons();
  $("volBar").value = Math.round(state.volume * 100);
  $("fullVol").value = Math.round(state.volume * 100);
  audio.volume = state.volume;
  if (state.last && byId(state.last.trackId)) {
    queue = (state.last.queue || []).filter(byId);
    if (!queue.includes(state.last.trackId)) queue = [state.last.trackId];
    queueIndex = queue.indexOf(state.last.trackId);
    loadTrack(state.last.trackId, state.last.position || 0, false); // restored paused
  } else {
    queue = TRACKS.map((t) => t.id); queueIndex = 0;
    currentId = TRACKS[0].id;
    updateNowPlaying();
  }
  updatePlayUI();
}
init();
