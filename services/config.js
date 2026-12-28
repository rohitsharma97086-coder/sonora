"use strict";
/* SONORA API configuration.
   Static GitHub Pages hosting has NO backend and NO secrets. This module only
   stores public identifiers the user pastes in Admin → API Settings:
   - Jamendo Client ID (a public client identifier, safe in a browser)
   - Optional Spotify backend URL (the backend holds the Spotify secret;
     the secret itself must NEVER be entered or stored in this frontend)
   Settings live in localStorage on this device only. */
(function (g) {
  var KEY = "sonora:api-settings";
  var defaults = { jamendoClientId: "", spotifyBackendUrl: "" };
  var memory = null; // fallback when localStorage is unavailable (Node tests)

  function read() {
    if (memory) return Object.assign({}, defaults, memory);
    try {
      var raw = g.localStorage && g.localStorage.getItem(KEY);
      if (!raw) return Object.assign({}, defaults);
      var p = JSON.parse(raw);
      return {
        jamendoClientId: typeof p.jamendoClientId === "string" ? p.jamendoClientId.trim() : "",
        spotifyBackendUrl: typeof p.spotifyBackendUrl === "string" ? p.spotifyBackendUrl.trim().replace(/\/+$/, "") : ""
      };
    } catch (e) { return Object.assign({}, defaults); }
  }
  function write(settings) {
    var clean = {
      jamendoClientId: String(settings.jamendoClientId || "").trim(),
      spotifyBackendUrl: String(settings.spotifyBackendUrl || "").trim().replace(/\/+$/, "")
    };
    memory = clean;
    try { if (g.localStorage) g.localStorage.setItem(KEY, JSON.stringify(clean)); } catch (e) { /* blocked */ }
    return clean;
  }

  var api = {
    get: read,
    set: function (patch) { return write(Object.assign(read(), patch || {})); },
    clear: function () { return write(defaults); },
    /* For tests / non-browser use. */
    _setMemory: function (settings) { memory = settings ? Object.assign({}, defaults, settings) : null; }
  };
  g.SonoraConfig = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
