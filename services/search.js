"use strict";
/* Unified search across SONORA catalogue + Apple iTunes + Jamendo (+ Spotify
   via backend when configured). Each provider fails independently: one
   provider erroring or being unconfigured never breaks the others.
   Results are deduped by normalized title+artist, preferring authorized
   full audio over 30s previews over catalogue-demo metadata. */
(function (g) {
  function norm(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function rank(t) {
    if (!t) return -1;
    if (t.playable && !t.preview) return 3;      // full authorized audio
    if (t.playable && t.preview) return 2;       // 30s preview
    return 1;                                    // catalogue metadata only
  }
  function dedupe(tracks) {
    var byKey = {}, order = [];
    (tracks || []).forEach(function (t) {
      if (!t || !t.id) return;
      var key = norm(t.title) + "|" + norm(t.artist);
      if (!(key in byKey)) { byKey[key] = t; order.push(key); }
      else if (rank(t) > rank(byKey[key])) byKey[key] = t;
    });
    return order.map(function (k) { return byKey[k]; });
  }
  function matchesQuery(t, query) {
    var q = norm(query);
    if (!q) return true;
    var hay = norm([t.title, t.artist, t.album, t.genre, t.language, t.mood].join(" "));
    return q.split(" ").every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function catalogueSearch(tracks, query, opts) {
    opts = opts || {};
    return (tracks || []).filter(function (t) {
      return (!opts.genre || t.genre === opts.genre) &&
        (!opts.playableOnly || (t.playable && t.audioUrl)) &&
        matchesQuery(t, query);
    }).map(function (t) {
      return Object.assign({ provider: "sonora" }, t, { provider: t.provider || "sonora" });
    });
  }
  /* providers: { catalogue: [tracks], apple: bool, jamendo: bool, spotify: bool }
     services injectable for tests. Returns { results, status: {provider: {state, message, count}} } */
  async function unifiedSearch(query, providers, services, opts) {
    providers = providers || {}; services = services || {}; opts = opts || {};
    var q = String(query || "").trim();
    var status = {};
    var groups = { sonora: [], apple: [], jamendo: [], spotify: [] };

    if (providers.catalogue) {
      groups.sonora = catalogueSearch(providers.catalogue, q, opts);
      status.sonora = { state: "ok", count: groups.sonora.length };
    }
    var jobs = [];
    [["apple", services.apple || g.SonoraApple],
     ["jamendo", services.jamendo || g.SonoraJamendo],
     ["spotify", services.spotify || g.SonoraSpotify]].forEach(function (pair) {
      var name = pair[0], svc = pair[1];
      if (!providers[name] || !q) return;
      if (!svc) { status[name] = { state: "error", message: name + " service unavailable" }; return; }
      jobs.push(Promise.resolve()
        .then(function () { return svc.search(q, opts); })
        .then(function (tracks) {
          groups[name] = tracks || [];
          status[name] = { state: "ok", count: groups[name].length };
        })
        .catch(function (e) {
          if (e && e.name === "AbortError") { status[name] = { state: "aborted" }; return; }
          status[name] = { state: (e && e.code) || "error",
            message: e && e.message ? e.message : String(e) };
        }));
    });
    await Promise.all(jobs);
    /* Order: catalogue first (instant/local), then Jamendo full tracks,
       then Apple previews, then Spotify. Dedupe keeps best-audio copy. */
    var merged = dedupe([].concat(groups.sonora, groups.jamendo, groups.apple, groups.spotify));
    return { results: merged, status: status, groups: groups };
  }
  var api = { unifiedSearch: unifiedSearch, catalogueSearch: catalogueSearch,
    dedupe: dedupe, matchesQuery: matchesQuery, norm: norm, rank: rank };
  g.SonoraSearch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
