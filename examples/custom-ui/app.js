/* Example custom Home. It reads the FreeTitan API and draws its own layout. */
(function () {
  "use strict";

  var FT = window.FreeTitan;
  var state = { settings: null, apps: [], tv: null, caps: null };
  var focusables = [];
  var focusRow = 0;
  var focusCol = 0;
  var toastTimer = 0;

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function toast(message) {
    var node = $("toast");
    node.textContent = message;
    node.classList.add("on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { node.classList.remove("on"); }, 2600);
  }

  function rgba(hex, alpha) {
    var h = String(hex || "#4f8dff").replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h, 16);
    if (!isFinite(n)) return "rgba(79, 141, 255, " + alpha + ")";
    return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + alpha + ")";
  }

  function fmtTime(d) {
    var twelve = state.settings && state.settings.profile.time_format === "12h";
    return d.toLocaleTimeString([], twelve
      ? { hour: "numeric", minute: "2-digit", hour12: true }
      : { hour: "2-digit", minute: "2-digit", hour12: false });
  }

  function fmtDate(d) {
    var mode = state.settings && state.settings.profile.date_format || "long";
    if (mode === "iso") return d.toISOString().slice(0, 10);
    if (mode === "eu") return d.toLocaleDateString("en-GB");
    if (mode === "us") return d.toLocaleDateString("en-US");
    if (mode === "short") return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  }

  function tick() {
    var now = new Date();
    $("clock").textContent = fmtTime(now);
    $("date").textContent = fmtDate(now);
  }

  function orderedApps() {
    var apps = state.apps.filter(function (a) { return !a.hidden && a.kind !== "action" && a.id !== "tv"; });
    var chosen = (state.settings && state.settings.profile.apps) || [];
    if (!chosen.length) return apps;
    var byId = {};
    apps.forEach(function (a) { byId[a.id] = a; });
    var picked = chosen.map(function (id) { return byId[id]; }).filter(Boolean);
    return picked.length ? picked : apps;
  }

  function tileButton(app, source) {
    var btn = el("button", "tile" + (source ? " source" : ""));
    btn.type = "button";
    btn.dataset.focus = "1";
    btn.setAttribute("aria-label", app.name || app.label || "Tile");
    if (!source && app.icon) {
      var img = document.createElement("img");
      img.src = app.icon;
      img.alt = "";
      img.addEventListener("error", function () { img.replaceWith(el("span", "letter", (app.label || "?").slice(0, 1))); }, { once: true });
      btn.append(img);
    } else {
      btn.append(el("span", "letter", (source ? (app.name || "I") : (app.label || "?")).slice(0, 1).toUpperCase()));
    }
    btn.append(el("span", "label", source ? (app.name || app.label || "Input") : (app.label || app.id)));
    btn.addEventListener("click", function () {
      if (source) switchSource(app);
      else launch(app);
    });
    return btn;
  }

  function renderTiles() {
    var appsRow = $("apps-row");
    var inputsRow = $("inputs-row");
    appsRow.replaceChildren();
    inputsRow.replaceChildren();
    orderedApps().slice(0, 12).forEach(function (app) { appsRow.append(tileButton(app, false)); });
    var inputs = (state.tv && state.tv.inputs) || [];
    if (!inputs.length) {
      inputs = [{ type_id: 6, name: "TV" }, { type_id: 2, name: "HDMI 1" }, { type_id: 3, name: "HDMI 2" }];
    }
    inputs.slice(0, 8).forEach(function (input) { inputsRow.append(tileButton(input, true)); });
    buildGrid();
  }

  function buildGrid() {
    focusables = [];
    var rows = Array.prototype.slice.call(document.querySelectorAll(".row")).map(function (row) {
      return Array.prototype.slice.call(row.querySelectorAll("[data-focus]")).filter(function (n) { return n.offsetParent !== null; });
    }).filter(function (row) { return row.length; });
    focusables = rows;
    if (!rows.length) return;
    focusRow = Math.min(focusRow, rows.length - 1);
    focusCol = Math.min(focusCol, rows[focusRow].length - 1);
    paintFocus();
  }

  function paintFocus() {
    document.querySelectorAll(".tile.focus").forEach(function (n) { n.classList.remove("focus"); });
    var rows = focusables;
    var node = rows[focusRow] && rows[focusRow][focusCol];
    if (!node) return;
    node.classList.add("focus");
    try { node.focus({ preventScroll: true }); } catch (e) { /* old browser */ }
    node.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function moveFocus(dx, dy) {
    var rows = focusables;
    if (!rows.length) return;
    if (dy) {
      focusRow = (focusRow + dy + rows.length) % rows.length;
      focusCol = Math.min(focusCol, rows[focusRow].length - 1);
    }
    if (dx) {
      var row = rows[focusRow];
      focusCol = (focusCol + dx + row.length) % row.length;
    }
    paintFocus();
  }

  function renderInfo() {
    var settings = state.settings;
    var stateData = state.tv;
    if (!settings) return;
    var root = document.documentElement.style;
    if (settings.profile && settings.profile.accent) {
      root.setProperty("--accent", settings.profile.accent);
      root.setProperty("--accent-soft", rgba(settings.profile.accent, 0.22));
    }
    $("tv-name").textContent = settings.name || "FreeTitan";
    var bits = [];
    if (stateData && stateData.reachable) {
      if (stateData.source && stateData.source.label) bits.push(stateData.source.label);
      if (stateData.volume) bits.push("Volume " + stateData.volume.current);
    } else if (stateData) {
      bits.push("TV offline");
    }
    if (state.caps) bits.push("level " + state.caps.level);
    $("tv-line").textContent = bits.join(" · ") || "Custom Home";
  }

  function showGate() {
    $("gate").hidden = false;
    $("gate-input").focus();
  }

  function handleError(err) {
    if (err && err.unauthorized) {
      showGate();
      return;
    }
    toast(err && err.message ? err.message : String(err));
  }

  function launch(app) {
    FT.api("/api/launch", { method: "POST", body: { id: app.id } })
      .then(function () { toast("Opening " + (app.label || app.id)); })
      .catch(handleError);
  }

  function switchSource(input) {
    FT.api("/api/source", { method: "POST", body: { type_id: input.type_id } })
      .then(function () { toast("Switching to " + (input.name || input.label || "input")); refreshState(); })
      .catch(handleError);
  }

  function refreshState() {
    return FT.api("/api/state").then(function (data) {
      state.tv = data.tv;
      renderInfo();
      buildGrid();
    }).catch(handleError);
  }

  function loadWeather() {
    FT.api("/api/launcher/weather").then(function (res) {
      var box = $("weather");
      if (!res || !res.enabled || !res.weather) { box.hidden = true; return; }
      box.hidden = false;
      box.textContent = res.weather.temp + res.weather.unit + " · " + res.weather.label;
    }).catch(function () { /* weather is optional */ });
  }

  function load() {
    return Promise.all([
      FT.api("/api/settings"),
      FT.api("/api/catalog"),
      FT.api("/api/state"),
      FT.api("/api/caps")
    ]).then(function (all) {
      state.settings = all[0];
      state.apps = (all[1] && all[1].apps) || [];
      state.tv = all[2].tv;
      state.caps = all[3];
      $("gate").hidden = true;
      renderInfo();
      renderTiles();
      loadWeather();
      tick();
    }).catch(handleError);
  }

  function onKey(event) {
    if (FT.frame && typeof event.keyCode === "string") {
      FT.sendKey(event.type, event.keyCode, event.key, event.repeat);
      return;
    }
    var key = event.key;
    var code = event.keyCode;
    if (key === "ArrowLeft" || code === 37) { event.preventDefault(); moveFocus(-1, 0); }
    else if (key === "ArrowRight" || code === 39) { event.preventDefault(); moveFocus(1, 0); }
    else if (key === "ArrowUp" || code === 38) { event.preventDefault(); moveFocus(0, -1); }
    else if (key === "ArrowDown" || code === 40) { event.preventDefault(); moveFocus(0, 1); }
    else if (key === "Enter" || code === 13) {
      event.preventDefault();
      var rows = focusables;
      var node = rows[focusRow] && rows[focusRow][focusCol];
      if (node) node.click();
    } else if (key === "Escape" || key === "Backspace" || key === "BrowserBack" || key === "GoBack" || code === 27 || code === 8) {
      var gate = document.getElementById("gate");
      if (gate && !gate.hidden) { gate.hidden = true; buildGrid(); }
    }
  }

  $("gate-form").addEventListener("submit", function (event) {
    event.preventDefault();
    FT.setToken($("gate-input").value.trim());
    load();
  });
  window.addEventListener("keydown", onKey);
  if (FT) {
    FT.on("shown", function () { load(); });
    FT.on("home", function () { if (focusables.length) { focusRow = 0; focusCol = 0; paintFocus(); } });
    FT.on("key", function (msg) {
      if (msg && msg.ev === "keydown") onKey({ key: msg.key, keyCode: msg.keyCode, preventDefault: function () {} });
    });
  }

  tick();
  window.setInterval(tick, 1000);
  window.setInterval(function () { refreshState(); }, 5000);
  load();
})();
