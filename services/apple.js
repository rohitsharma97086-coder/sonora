"use strict";
/* Apple iTunes Search API service — real song metadata + 30-second previews.
   No API key required. Previews are the only audio Apple authorizes here;
   full songs require Apple Music or another licensed service. */
(function (g) {
  function hueFrom(id) {
    return Math.abs(String(id).split("").reduce(function (a, c) { return a + c.charCodeAt(0); }, 0)) % 360;
  }
  function mapResult(r) {
    if (!r || !r.trackId || !r.previewUrl || !r.trackName) return null;
    return {
      id: "itunes-" + r.trackId,
      provider: "apple",
      title: r.trackName,
      artist: r.artistName || "Unknown artist",
      album: r.collectionName || "",
      genre: r.primaryGenreName || "Music",
      language: "",
      mood: "30s preview",
      hue: hueFrom(r.trackId),
      artwork: r.artworkUrl100 ? r.artworkUrl100.replace("100x100", "300x300") : null,
      audioUrl: r.previewUrl,
      playable: true,
      preview: true,
      durationLabel: "0:30 preview",
      trackViewUrl: r.trackViewUrl || null,
      releaseDate: r.releaseDate ? String(r.releaseDate).slice(0, 10) : null,
      plays: 0,
      licence: "Apple iTunes 30-second preview",
      source: "Apple iTunes Search API",
      attribution: "Song previews provided by Apple iTunes"
    };
  }
  function buildUrl(query, limit) {
    return "https://itunes.apple.com/search?term=" + encodeURIComponent(query) +
      "&media=music&entity=song&limit=" + (limit || 25) + "&country=IN";
  }
  async function search(query, opts) {
    opts = opts || {};
    var q = String(query || "").trim();
    if (!q) return [];
    var fetchFn = opts.fetch || g.fetch;
    var res = await fetchFn(buildUrl(q, opts.limit), opts.signal ? { signal: opts.signal } : undefined);
    if (!res.ok) throw new Error("Apple iTunes API HTTP " + res.status);
    var data = await res.json();
    return (data.results || []).map(mapResult).filter(Boolean);
  }
  async function test(opts) {
    var results = await search("bollywood", Object.assign({ limit: 1 }, opts || {}));
    return { ok: results.length > 0, provider: "apple",
      message: results.length ? "Connected — Apple iTunes returned real results (30s previews)."
                              : "Apple iTunes responded but returned no results." };
  }
  var api = { provider: "apple", label: "Apple", search: search, test: test,
    mapResult: mapResult, buildUrl: buildUrl,
    status: function () { return { provider: "apple", state: "connected", label: "Connected — no key needed (30s previews)" }; } };
  g.SonoraApple = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
