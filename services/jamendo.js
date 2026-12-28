"use strict";
/* Jamendo API service — full authorized tracks from independent artists.
   Requires a free Client ID from developer.jamendo.com. The Client ID is a
   public identifier (safe in a browser); it is pasted by the user in
   Admin → API Settings and stored only in localStorage on this device.
   Without it, this service reports "not_configured" and never fakes results. */
(function (g) {
  function config() {
    if (g.SonoraConfig) return g.SonoraConfig.get();
    if (typeof require !== "undefined") { try { return require("./config.js").get(); } catch (e) { /* fall through */ } }
    return { jamendoClientId: "" };
  }
  function clientId(opts) {
    return String((opts && opts.clientId) || config().jamendoClientId || "").trim();
  }
  function isConfigured(opts) { return clientId(opts).length > 0; }
  function hueFrom(id) {
    return Math.abs(String(id).split("").reduce(function (a, c) { return a + c.charCodeAt(0); }, 0)) % 360;
  }
  function fmtDuration(sec) {
    sec = Number(sec) || 0;
    if (!sec) return null;
    return Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
  }
  function mapResult(r) {
    if (!r || !r.id || !r.audio || !r.name) return null;
    var info = r.musicinfo || {};
    var tags = info.tags || {};
    var genres = Array.isArray(tags.genres) ? tags.genres : [];
    var licence = r.license_ccurl
      ? "Creative Commons — " + r.license_ccurl
      : "Jamendo licence (see track page)";
    return {
      id: "jamendo-" + r.id,
      provider: "jamendo",
      title: r.name,
      artist: r.artist_name || "Unknown artist",
      album: r.album_name || "",
      genre: genres[0] ? genres[0].replace(/^\w/, function (c) { return c.toUpperCase(); }) : "Independent",
      language: info.lang || "",
      mood: Array.isArray(tags.vartags) && tags.vartags[0] ? tags.vartags[0] : "Full track",
      hue: hueFrom(r.id),
      artwork: r.album_image || r.image || null,
      audioUrl: r.audio,
      playable: true,
      preview: false,
      durationLabel: fmtDuration(r.duration),
      trackViewUrl: r.shareurl || null,
      releaseDate: r.releasedate ? String(r.releasedate).slice(0, 10) : null,
      plays: 0,
      licence: licence,
      source: "Jamendo API — https://www.jamendo.com/track/" + r.id,
      attribution: '"' + r.name + '" by ' + (r.artist_name || "Unknown artist") +
        " via Jamendo" + (r.license_ccurl ? " (" + r.license_ccurl + ")" : "")
    };
  }
  function buildUrl(query, opts) {
    opts = opts || {};
    return "https://api.jamendo.com/v3.0/tracks/?client_id=" + encodeURIComponent(clientId(opts)) +
      "&format=json&limit=" + (opts.limit || 25) +
      "&search=" + encodeURIComponent(String(query || "").trim()) +
      "&audioformat=mp32&include=musicinfo+licenses";
  }
  function notConfiguredError() {
    var e = new Error("Jamendo is not configured. Add your free Jamendo Client ID in Admin → API Settings.");
    e.code = "not_configured"; e.provider = "jamendo";
    return e;
  }
  async function search(query, opts) {
    opts = opts || {};
    if (!isConfigured(opts)) throw notConfiguredError();
    var q = String(query || "").trim();
    if (!q) return [];
    var fetchFn = opts.fetch || g.fetch;
    var res = await fetchFn(buildUrl(q, opts), opts.signal ? { signal: opts.signal } : undefined);
    if (!res.ok) throw new Error("Jamendo API HTTP " + res.status);
    var data = await res.json();
    var headers = data.headers || {};
    if (headers.status && headers.status !== "success") {
      var e = new Error("Jamendo API error: " + (headers.error_message || headers.status));
      e.code = "api_error"; e.provider = "jamendo";
      throw e;
    }
    return (data.results || []).map(mapResult).filter(Boolean);
  }
  async function test(opts) {
    if (!isConfigured(opts)) {
      return { ok: false, provider: "jamendo", state: "not_configured",
        message: "Not configured — add your Jamendo Client ID below, then test again." };
    }
    try {
      var results = await search("lofi", Object.assign({ limit: 1 }, opts || {}));
      return { ok: true, provider: "jamendo", state: "connected",
        message: "Connected — Jamendo returned " + results.length + " track(s) for a test search." };
    } catch (e) {
      return { ok: false, provider: "jamendo", state: "error",
        message: "Jamendo test failed: " + (e && e.message ? e.message : e) };
    }
  }
  var api = { provider: "jamendo", label: "Jamendo", search: search, test: test,
    mapResult: mapResult, buildUrl: buildUrl, isConfigured: isConfigured,
    status: function () {
      return isConfigured()
        ? { provider: "jamendo", state: "configured", label: "Client ID saved — run Test connection" }
        : { provider: "jamendo", state: "not_configured", label: "Not configured — free Client ID needed" };
    } };
  g.SonoraJamendo = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
