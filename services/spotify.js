"use strict";
/* Spotify Web API adapter — HONEST STUB for static hosting.
   Spotify metadata search requires OAuth with a Client Secret. A secret can
   never ship in frontend code, and GitHub Pages has no backend, so Spotify
   cannot run from this static site alone. This adapter therefore:
   - reports "backend_required" by default (demo mode, no fake results),
   - if the user configures their own backend URL in Admin → API Settings,
     calls {backend}/spotify/search?q=… and maps whatever their backend
     returns (their backend holds the secret and does OAuth server-side).
   Playback note: Spotify's Web Playback SDK additionally requires a Premium
   account and user OAuth; preview_url is deprecated/unreliable for new apps. */
(function (g) {
  function config() {
    if (g.SonoraConfig) return g.SonoraConfig.get();
    if (typeof require !== "undefined") { try { return require("./config.js").get(); } catch (e) { /* fall through */ } }
    return { spotifyBackendUrl: "" };
  }
  function backendUrl(opts) {
    return String((opts && opts.backendUrl) || config().spotifyBackendUrl || "").trim().replace(/\/+$/, "");
  }
  function isConfigured(opts) { return backendUrl(opts).length > 0; }
  function backendRequiredError() {
    var e = new Error("Spotify needs a backend: OAuth + Client Secret must stay server-side, " +
      "and this static site has no server. See Admin → API Settings / docs/API_SETUP.md.");
    e.code = "backend_required"; e.provider = "spotify";
    return e;
  }
  function mapResult(r) {
    if (!r || !r.id || !r.title) return null;
    var preview = r.previewUrl || r.preview_url || null;
    return {
      id: "spotify-" + r.id,
      provider: "spotify",
      title: r.title,
      artist: r.artist || "Unknown artist",
      album: r.album || "",
      genre: r.genre || "Music",
      language: r.language || "",
      mood: preview ? "30s preview" : "Metadata only",
      hue: 145,
      artwork: r.artwork || r.image || null,
      audioUrl: preview,
      playable: !!preview,
      preview: !!preview,
      durationLabel: r.durationLabel || null,
      trackViewUrl: r.externalUrl || r.trackViewUrl || null,
      releaseDate: r.releaseDate || null,
      plays: 0,
      licence: preview ? "Spotify 30-second preview (via your backend)" : "Spotify metadata only — no playable audio",
      source: "Spotify Web API (via configured backend)",
      attribution: "Metadata from Spotify"
    };
  }
  async function search(query, opts) {
    opts = opts || {};
    var base = backendUrl(opts);
    if (!base) throw backendRequiredError();
    var q = String(query || "").trim();
    if (!q) return [];
    var fetchFn = opts.fetch || g.fetch;
    var res = await fetchFn(base + "/spotify/search?q=" + encodeURIComponent(q),
      opts.signal ? { signal: opts.signal } : undefined);
    if (!res.ok) throw new Error("Spotify backend HTTP " + res.status);
    var data = await res.json();
    var items = Array.isArray(data) ? data : (data.results || data.tracks || []);
    return items.map(mapResult).filter(Boolean);
  }
  async function test(opts) {
    if (!isConfigured(opts)) {
      return { ok: false, provider: "spotify", state: "backend_required",
        message: "Backend required — Spotify's Client Secret must stay on a server. " +
          "Deploy a small backend, then paste its URL below. No secret goes in this app." };
    }
    try {
      var results = await search("test", opts || {});
      return { ok: true, provider: "spotify", state: "connected",
        message: "Backend responded with " + results.length + " result(s)." };
    } catch (e) {
      return { ok: false, provider: "spotify", state: "error",
        message: "Spotify backend test failed: " + (e && e.message ? e.message : e) };
    }
  }
  var api = { provider: "spotify", label: "Spotify", search: search, test: test,
    mapResult: mapResult, isConfigured: isConfigured,
    status: function () {
      return isConfigured()
        ? { provider: "spotify", state: "configured", label: "Backend URL saved — run Test connection" }
        : { provider: "spotify", state: "backend_required", label: "Backend required — secret cannot live in frontend" };
    } };
  g.SonoraSpotify = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
