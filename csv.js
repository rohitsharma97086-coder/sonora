"use strict";
/* SONORA CSV import/export helpers. Works in browser (window.SonoraCSV) and Node (tests). */
(function (g) {
  var FIELDS = ["title", "artist", "album", "genre", "language", "audioUrl", "licence", "source", "attribution", "releaseDate", "artworkHue"];
  var CATEGORIES = ["Hindi", "Bollywood", "Punjabi", "English", "International", "Pop", "Hip-Hop", "Romantic", "Sad Songs", "Lo-Fi", "Classical", "Instrumental", "Devotional"];

  function parseCSV(text) {
    var rows = [], row = [], field = "", inQuotes = false, i, c;
    text = String(text || "").replace(/^\uFEFF/, "");
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0].trim() !== "") rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field);
    if (row.length > 1 || row[0].trim() !== "") rows.push(row);
    return rows;
  }

  function rowsToObjects(rows) {
    if (!rows.length) return { objects: [], headerError: "CSV is empty" };
    var header = rows[0].map(function (h) { return h.trim(); });
    var missing = ["title", "artist"].filter(function (f) { return header.indexOf(f) < 0; });
    if (missing.length) return { objects: [], headerError: "Missing required column(s): " + missing.join(", ") };
    var objects = rows.slice(1).map(function (r, idx) {
      var o = { _row: idx + 2 };
      header.forEach(function (h, i) { o[h] = (r[i] == null ? "" : String(r[i])).trim(); });
      return o;
    }).filter(function (o) { return FIELDS.some(function (f) { return o[f]; }); });
    return { objects: objects, headerError: null };
  }

  function validateRow(o) {
    var errors = [];
    if (!o.title) errors.push("title is required");
    if (!o.artist) errors.push("artist is required");
    if (o.genre && CATEGORIES.indexOf(o.genre) < 0) errors.push("genre must be one of: " + CATEGORIES.join(", "));
    if (o.audioUrl) {
      if (!/^https:\/\//i.test(o.audioUrl)) errors.push("audioUrl must start with https://");
      if (!o.licence) errors.push("licence is required when audioUrl is present");
      if (!o.source) errors.push("source is required when audioUrl is present");
    }
    if (o.releaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(o.releaseDate)) errors.push("releaseDate must be YYYY-MM-DD");
    if (o.artworkHue !== "" && o.artworkHue != null) {
      var h = Number(o.artworkHue);
      if (!isFinite(h) || h < 0 || h > 360) errors.push("artworkHue must be 0-360");
    }
    return errors;
  }

  function validateImport(text) {
    var parsed = rowsToObjects(parseCSV(text));
    if (parsed.headerError) return { valid: [], invalid: [], headerError: parsed.headerError };
    var valid = [], invalid = [];
    parsed.objects.forEach(function (o) {
      var errors = validateRow(o);
      if (errors.length) invalid.push({ row: o._row, data: o, errors: errors });
      else valid.push(o);
    });
    return { valid: valid, invalid: invalid, headerError: null };
  }

  function esc(v) {
    v = v == null ? "" : String(v);
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCSV(objects) {
    var lines = [FIELDS.join(",")];
    objects.forEach(function (o) {
      lines.push(FIELDS.map(function (f) { return esc(o[f]); }).join(","));
    });
    return lines.join("\n") + "\n";
  }
  function template() {
    return toCSV([{ title: "Example Licensed Track", artist: "Example Artist", album: "Example Album",
      genre: "Hindi", language: "Hindi", audioUrl: "https://example.com/track.mp3",
      licence: "Licence you hold (e.g. CC BY 4.0 / direct licence)", source: "Where the licence/audio came from",
      attribution: "Credit line required by the licence", releaseDate: "2026-01-15", artworkHue: "145" }]);
  }

  var api = { FIELDS: FIELDS, CATEGORIES: CATEGORIES, parseCSV: parseCSV, rowsToObjects: rowsToObjects,
    validateRow: validateRow, validateImport: validateImport, toCSV: toCSV, template: template };
  g.SonoraCSV = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
