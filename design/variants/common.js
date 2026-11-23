(function () {
  "use strict";

  const ASSET = "../../assets/firmware/apext0/root/com.tpv.opera/browser_dir/pages/offlinelauncher/img/";
  const IDLE_MS = 60000;
  const WALLPAPER_MS = 120000;
  const WALLPAPERS = Array.isArray(window.FREETITAN_WALLPAPERS) ? window.FREETITAN_WALLPAPERS.slice() : [];

  const SVG = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.2 4.2"/></svg>',
    appsgrid: '<svg viewBox="0 0 24 24" width="24" height="24" fill="#ffffff" aria-hidden="true"><rect x="3" y="3" width="5" height="5" rx="1.4"/><rect x="9.5" y="3" width="5" height="5" rx="1.4"/><rect x="16" y="3" width="5" height="5" rx="1.4"/><rect x="3" y="9.5" width="5" height="5" rx="1.4"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.4"/><rect x="16" y="9.5" width="5" height="5" rx="1.4"/><rect x="3" y="16" width="5" height="5" rx="1.4"/><rect x="9.5" y="16" width="5" height="5" rx="1.4"/><rect x="16" y="16" width="5" height="5" rx="1.4"/></svg>',
    ambilight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="11" rx="2"/><path d="M9 20h6"/><path d="M2.6 8.6 4.4 9.5M2.6 12h1.8M2.6 15.4 4.4 14.5M21.4 8.6 19.6 9.5M21.4 12h-1.8M21.4 15.4 19.6 14.5"/></svg>',
    spotify: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1ed760"/><path d="M7.1 9.6c3.3-1 7-.6 9.8.9M7.6 12.5c2.8-.8 5.7-.4 8.1.9M8.1 15.2c2.2-.6 4.5-.3 6.3.7" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/></svg>',
    stremio: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.4" stroke="rgba(255,255,255,.5)" stroke-width="1.2"/><path d="M10.2 7.7 16.8 12l-6.6 4.3z" fill="#fff"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m6 18 12-12"/></svg>',
    follow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="12" rx="2"/><path d="M10 8.5 15 11l-5 2.5z" fill="currentColor" stroke="none"/><path d="M9 20h6"/></svg>',
    lounge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M4 11.5a2 2 0 0 1 4 0V14h8v-2.5a2 2 0 0 1 4 0V18H4z"/></svg>',
    cycle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4l10 10h4"/><path d="M3 17h4L17 7h4"/><path d="m17 3 4 4-4 4"/><path d="m17 13 4 4-4 4"/></svg>',
    moonlight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.8A8.4 8.4 0 1 0 20.8 16 7 7 0 0 1 17 3.8z" fill="#fff"/><path d="M7.6 9.4 12 12l-4.4 2.6z" fill="#fff" opacity=".9"/></svg>',
    airplay: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M12 20l3.5-4.5h-7z" fill="#fff" stroke="none"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l9-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="15.5" cy="16" r="2.5"/></svg>'
  };

  const APPS = [
    { id: "netflix", label: "Netflix", icon: "netflix.png", blurb: "Streaming", kind: "app" },
    { id: "youtube", label: "YouTube", icon: "youtube.png", blurb: "Streaming", kind: "app" },
    { id: "prime", label: "Prime Video", icon: "prime.png", blurb: "Streaming", kind: "app" },
    { id: "disney", label: "Disney+", icon: "offlineDefaultIcons/disneyplus_500x500.png", blurb: "Streaming", kind: "app" },
    { id: "stremio", label: "Stremio", custom: "stremio", blurb: "Local streaming", kind: "app" },
    { id: "spotify", label: "Spotify", custom: "spotify", blurb: "Music", kind: "app" },
    { id: "moonlight", label: "Moonlight", custom: "moonlight", blurb: "Game streaming", kind: "app" },
    { id: "airplay", label: "AirPlay", custom: "airplay", blurb: "Screen mirroring", kind: "app" },
    { id: "media", label: "Media", icon: "icon_100_Media_Folder.svg", line: true, blurb: "USB media", kind: "app" }
  ];

  const EXTRA = [
    { id: "browser", label: "Browser", icon: "icon_70_Internet_Browser.svg", line: true, blurb: "Web", kind: "app" },
    { id: "inputs", label: "Inputs", icon: "icon_192_Sources_new.svg", line: true, blurb: "Choose a source", kind: "destination" },
    { id: "tvguide", label: "TV Guide", icon: "icon_149_TV_Guide_new.svg", line: true, blurb: "Programme guide", kind: "destination" },
    { id: "ambilight", label: "Ambilight", custom: "ambilight", blurb: "Lighting", kind: "destination" },
    { id: "settings", label: "Settings", icon: "icon_7_Settings_Setup.svg", line: true, blurb: "TV settings", kind: "destination" },
    { id: "system", label: "System", icon: "icon_429_Aurora.svg", line: true, blurb: "System", kind: "destination" }
  ];

  const ALLAPPS_ITEM = { id: "allapps", label: "All Apps", custom: "appsgrid", blurb: "Every destination", kind: "action" };
  const SEARCH_ITEM = { id: "search", label: "Search", blurb: "Apps, inputs and web", kind: "action" };
  const CYCLE_ITEM = { id: "cycle", label: "Wallpaper", blurb: "Next photo", kind: "action" };
  const DOCK = [byId("stremio"), byId("youtube"), byId("spotify"), byId("inputs"), ALLAPPS_ITEM];
  const ALL = [...APPS, ...EXTRA];
  const BY_ID = new Map([...ALL, ALLAPPS_ITEM, SEARCH_ITEM, CYCLE_ITEM].map((item) => [item.id, item]));

  const PRESETS = [
    { id: "off", label: "Off", icon: "off" },
    { id: "follow", label: "Follow video", icon: "follow" },
    { id: "lounge", label: "Lounge", icon: "lounge" },
    { id: "music", label: "Music", icon: "music" }
  ];
  const PRESET_BODY = {
    off: { power: "Off" },
    follow: { power: "On", style: "FOLLOW_VIDEO" },
    lounge: { power: "On", mode: "lounge" },
    music: { power: "On", style: "FOLLOW_AUDIO", algorithm: "PARTY" }
  };

  // The server is same-origin when served from :8088, and loopback when the
  // page is loaded from the offline-launcher file:// slot.
  const API_BASE = window.FREETITAN_API ||
    (window.location.protocol === "file:" ? "http://127.0.0.1:8088" : "");
  const TOKEN_KEY = "cactarium.token";
  const IN_HOOK = window.parent !== window;

  // Server-backed actions. Native calls are tried first so the offline-launcher
  // page keeps its proven bridge; the PHI bridge is the path inside the Home
  // hook and from a phone or computer on the LAN.
  const APP_ACTIONS = {
    netflix: { launch: { name: "Netflix" }, native: "GotoNetflix", nativeArgs: ["localfunction:gotonetflix", "favorite_apps"] },
    youtube: { launch: { name: "YouTube" }, native: "GotoYoutube", nativeArgs: ["https://www.youtube.com/tv?launch=menu?launch=menu", "favorite_apps"] },
    prime: { launch: { name: "Prime Video" }, native: "GotoAIV", nativeArgs: ["localfunction:gotoaiv"] },
    disney: { launch: { name: "Disney+" }, native: "GotoDisney", nativeArgs: ["localfunction:gotodisney", "favorite_apps"] },
    stremio: { launch: { name: "OpenInternet" }, native: "GotoOpenInternet", nativeArgs: [] },
    spotify: { launch: { name: "Spotify" }, nativeLoadApp: "Spotify" },
    browser: { launch: { name: "OpenInternet" }, native: "GotoOpenInternet", nativeArgs: [] },
    media: { launch: { code: "media", name: "Media", url: "localfunction:media" }, native: "loadLocalUI", nativeArgs: ["media"] },
    inputs: { panel: "inputs" },
    tvguide: { key: "Guide", native: "loadLocalUI", nativeArgs: ["epg"] },
    settings: { key: "Settings", native: "loadLocalUI", nativeArgs: ["setting"] },
    system: { panel: "system" },
    ambilight: { panel: "ambilight" },
    moonlight: { unavailable: "Moonlight is not installed on this TV." },
    airplay: { unavailable: "AirPlay is not installed on this TV." }
  };

  const KEY_NAME = {
    8: "Backspace", 13: "Enter", 27: "Escape",
    37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown",
    461: "Escape"
  };

  const home = document.getElementById("home");
  const overlays = document.getElementById("overlays");
  const dock = document.getElementById("dock");
  const eyebrow = document.getElementById("eyebrow");
  const title = document.getElementById("title");
  const subtitle = document.getElementById("subtitle");
  const idleEyebrow = document.getElementById("idle-eyebrow");
  const idleSubtitle = document.getElementById("idle-subtitle");

  let allApps;
  let allAppsGrid;
  let searchOverlay;
  let searchInput;
  let searchResults;
  let ambilightSheet;
  let ambilightPresets;
  let inputsPanel;
  let inputsGrid;
  let inputsTopbar;
  let systemPanel;
  let systemRows;
  let systemTopbar;
  let systemTimer = null;
  let currentStageId = "stremio";
  let lastFocus = null;
  let idleTimer = null;
  let wpA = null;
  let wpB = null;
  let wpCurrent = null;
  let wpBag = [];
  let wpLast = null;
  let wpTimer = null;
  let wpInterval = WALLPAPER_MS;

  function byId(id) {
    return [...APPS, ...EXTRA].find((item) => item.id === id);
  }

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (error) { return ""; }
  }

  (function captureToken() {
    try {
      const url = new URL(window.location.href);
      const value = url.searchParams.get("token");
      if (!value) return;
      localStorage.setItem(TOKEN_KEY, value);
      url.searchParams.delete("token");
      window.history.replaceState(null, "", url.toString());
    } catch (error) { /* file:// and old browsers */ }
  })();

  async function api(path, options) {
    const opts = options || {};
    const headers = Object.assign({}, opts.headers || {});
    if (opts.body) headers["Content-Type"] = "application/json";
    const value = token();
    if (value) headers["X-Cactarium-Token"] = value;
    const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers }));
    if (!res.ok) {
      let message = res.statusText || ("HTTP " + res.status);
      try {
        const body = await res.json();
        if (body && body.error) message = body.error;
      } catch (error) { /* not JSON */ }
      throw new Error(message);
    }
    const type = res.headers.get("content-type") || "";
    return type.indexOf("application/json") >= 0 ? res.json() : res.text();
  }

  function hookPost(message) {
    if (!IN_HOOK) return;
    try {
      message.src = "cactarium-launcher";
      window.parent.postMessage(message, "*");
    } catch (error) { /* parent gone */ }
  }

  function pauseWallpaper() {
    clearInterval(wpTimer);
    wpTimer = null;
  }

  function resumeWallpaper() {
    if (!WALLPAPERS.length) return;
    clearInterval(wpTimer);
    wpTimer = setInterval(advanceWallpaper, wpInterval);
  }

  function keyName(event) {
    return KEY_NAME[event.keyCode] || event.key || "";
  }

  function dispatchRemoteKey(message) {
    if (!message || message.ev !== "keydown") return;
    const key = KEY_NAME[message.keyCode] || message.key;
    if (!key) return;
    document.dispatchEvent(new KeyboardEvent("keydown", {
      key: key,
      bubbles: true,
      cancelable: true
    }));
  }

  function setStageNote(text) {
    const item = BY_ID.get(currentStageId);
    subtitle.textContent = text || (item && item.blurb) || "";
  }

  function setSheetNote(text) {
    const note = ambilightSheet && ambilightSheet.querySelector(".sheet-sub");
    if (note) note.textContent = text || "Choose how the light follows the room.";
  }

  function pct(value) {
    return Number.isFinite(value) ? Math.round(value) + "%" : "—";
  }

  function bytes(value) {
    if (!Number.isFinite(value) || value <= 0) return "—";
    const units = ["B", "KB", "MB", "GB"];
    let n = value;
    let i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i += 1; }
    return (n >= 10 ? Math.round(n) : n.toFixed(1)) + " " + units[i];
  }

  function duration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "—";
    const total = Math.round(seconds);
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    if (d) return d + "d " + h + "h";
    if (h) return h + "h " + m + "m";
    return m + "m";
  }

  function iconMarkup(item) {
    if (item.custom) {
      return '<span class="custom ' + item.custom + '">' + (SVG[item.custom] || "") + "</span>";
    }
    if (item.line) {
      return '<span class="glyph-tile"><img src="' + ASSET + item.icon + '" alt=""></span>';
    }
    return '<img src="' + ASSET + item.icon + '" alt="">';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function brandMarkup() {
    return '<div class="brand">' +
      '<span class="brand-text"><span class="brand-name">FreeTitan</span></span>' +
      "</div>";
  }

  function clockMarkup() {
    return '<div class="clock"><div class="time js-time">--:--</div><div class="date js-date">---</div></div>';
  }

  function renderTopbar(el, opts) {
    const options = opts || {};
    let actions = "";
    if (options.actions) {
      actions = '<button class="icon-btn" data-id="cycle" aria-label="Cycle wallpaper">' + SVG.cycle + "</button>" +
        '<button class="icon-btn" id="search-btn" data-id="search" aria-label="Search">' + SVG.search + "</button>" +
        '<button class="icon-btn" id="settings-btn" data-id="settings" aria-label="Settings"><img src="' + ASSET + 'icon_7_Settings_Setup.svg" alt=""></button>';
    }
    el.innerHTML = brandMarkup() + '<div class="top-right">' + actions + clockMarkup() + "</div>";
  }

  function renderDock() {
    dock.innerHTML = DOCK.map(function (item) {
      return '<button class="dock-item" data-id="' + item.id + '" aria-label="' + item.label + '">' +
        '<span class="dock-icon">' + iconMarkup(item) + "</span>" +
        "</button>";
    }).join("");
  }

  function buildOverlays() {
    overlays.innerHTML = '' +
      '<section class="allapps" id="allapps" aria-label="All Apps" inert>' +
        '<header class="topbar allapps-topbar" id="allapps-topbar"></header>' +
        '<div class="allapps-head">' +
          '<div class="eyebrow">FREETITAN</div>' +
          '<h1 class="allapps-title">All Apps</h1>' +
          '<p class="allapps-sub">Everything on your TV</p>' +
        "</div>" +
        '<div class="allapps-grid" id="allapps-grid"></div>' +
        '<div class="allapps-back"><span class="key">BACK</span> Home</div>' +
      "</section>" +
      '<section class="search-overlay" id="search-overlay" aria-label="Search" inert>' +
        '<div class="search-inner">' +
          '<div class="search-top">' +
            '<div class="search-field">' + SVG.search +
              '<input id="search-input" type="text" autocomplete="off" spellcheck="false" placeholder="Search apps, inputs and web">' +
            "</div>" +
            '<div class="search-hint">BACK to close</div>' +
          "</div>" +
          '<div class="search-results" id="search-results"></div>' +
        "</div>" +
      "</section>" +
      '<section class="sheet" id="ambilight-sheet" aria-label="Ambilight" inert>' +
        '<div class="sheet-head">' +
          "<div>" +
            '<h2 class="sheet-title">Ambilight</h2>' +
            '<p class="sheet-sub">Choose how the light follows the room.</p>' +
          "</div>" +
          '<div class="search-hint">BACK to close</div>' +
        "</div>" +
        '<div class="sheet-presets" id="ambilight-presets"></div>' +
        '<button class="sheet-settings" data-action="ambilight-settings"><span>Open Ambilight settings</span><span class="chev">›</span></button>' +
      "</section>" +
      '<section class="panel" id="inputs-panel" aria-label="Inputs" inert>' +
        '<header class="topbar panel-topbar" id="inputs-topbar"></header>' +
        '<div class="panel-head">' +
          '<div class="eyebrow">SOURCE</div>' +
          '<h1 class="panel-title">Inputs</h1>' +
          '<p class="panel-sub">Choose what the TV shows.</p>' +
        "</div>" +
        '<div class="panel-body"><div class="source-grid" id="inputs-grid"></div></div>' +
        '<div class="panel-back"><span class="key">BACK</span> Home</div>' +
      "</section>" +
      '<section class="panel" id="system-panel" aria-label="System" inert>' +
        '<header class="topbar panel-topbar" id="system-topbar"></header>' +
        '<div class="panel-head">' +
          '<div class="eyebrow">SYSTEM</div>' +
          '<h1 class="panel-title">System</h1>' +
          '<p class="panel-sub">Live readings from the TV and the local server.</p>' +
        "</div>" +
        '<div class="panel-body"><div class="system-rows" id="system-rows"></div></div>' +
        '<div class="panel-back"><span class="key">BACK</span> Home</div>' +
      "</section>";

    allApps = document.getElementById("allapps");
    allAppsGrid = document.getElementById("allapps-grid");
    searchOverlay = document.getElementById("search-overlay");
    searchInput = document.getElementById("search-input");
    searchResults = document.getElementById("search-results");
    ambilightSheet = document.getElementById("ambilight-sheet");
    ambilightPresets = document.getElementById("ambilight-presets");
    inputsPanel = document.getElementById("inputs-panel");
    inputsGrid = document.getElementById("inputs-grid");
    inputsTopbar = document.getElementById("inputs-topbar");
    systemPanel = document.getElementById("system-panel");
    systemRows = document.getElementById("system-rows");
    systemTopbar = document.getElementById("system-topbar");
    renderTopbar(document.getElementById("allapps-topbar"), {});
    renderTopbar(inputsTopbar, {});
    renderTopbar(systemTopbar, {});
    allAppsGrid.innerHTML = ALL.map(function (item) {
      return '<button class="app-tile" data-id="' + item.id + '">' +
        '<span class="icon">' + iconMarkup(item) + "</span>" +
        '<span class="label">' + item.label + "</span>" +
        "</button>";
    }).join("");

    ambilightPresets.innerHTML = PRESETS.map(function (preset) {
      return '<button class="preset' + (preset.id === "follow" ? " active" : "") + '" data-preset="' + preset.id + '">' +
        '<span class="p-icon">' + SVG[preset.icon] + "</span>" +
        '<span class="p-label">' + preset.label + "</span>" +
        '<span class="p-check">' + SVG.check + "</span>" +
        "</button>";
    }).join("");
  }

  function renderClock() {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    const date = now.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" }).replace(",", "");
    document.querySelectorAll(".js-time").forEach(function (el) { el.textContent = time; });
    document.querySelectorAll(".js-date").forEach(function (el) { el.textContent = date; });
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return { eyebrow: "GOOD MORNING", sub: "Good to see you." };
    }
    if (hour >= 12 && hour < 18) {
      return { eyebrow: "GOOD AFTERNOON", sub: "What are we watching?" };
    }
    if (hour >= 18 && hour < 23) {
      return { eyebrow: "GOOD EVENING", sub: "What are we watching?" };
    }
    return { eyebrow: "GOOD NIGHT", sub: "Still up?" };
  }

  function isOverlayOpen() {
    return [allApps, searchOverlay, ambilightSheet, inputsPanel, systemPanel].some(function (el) {
      return el && el.classList.contains("open");
    });
  }

  const IDLE_DRIFT_MS = 4 * 60 * 1000;
  const IDLE_DRIFT_STEPS = [
    [0, 0], [14, -8], [-12, 10], [8, 12], [-16, -6], [18, -2], [-8, -12], [12, 6]
  ];
  let idleDriftTimer = null;
  let idleDriftStep = 0;

  function setIdleClockShift(x, y) {
    const clock = document.querySelector(".idle-clock");
    if (!clock) return;
    clock.style.setProperty("--idle-shift-x", x + "px");
    clock.style.setProperty("--idle-shift-y", y + "px");
  }

  function stepIdleClock() {
    const step = IDLE_DRIFT_STEPS[idleDriftStep % IDLE_DRIFT_STEPS.length];
    setIdleClockShift(step[0], step[1]);
    idleDriftStep += 1;
  }

  function startIdleDrift() {
    stopIdleDrift();
    stepIdleClock();
    idleDriftTimer = setInterval(stepIdleClock, IDLE_DRIFT_MS);
  }

  function stopIdleDrift() {
    clearInterval(idleDriftTimer);
    idleDriftTimer = null;
    idleDriftStep = 0;
    setIdleClockShift(0, 0);
  }

  function dismissIdle() {
    home.classList.remove("is-idle");
    stopIdleDrift();
  }

  function resetIdle() {
    clearTimeout(idleTimer);
    if (isOverlayOpen()) return;
    idleTimer = setTimeout(function () { showIdle(false); }, IDLE_MS);
  }

  function showIdle(force) {
    if (!force && isOverlayOpen()) return;
    const text = greeting();
    idleEyebrow.textContent = text.eyebrow;
    idleSubtitle.textContent = text.sub;
    if (!home.classList.contains("is-idle")) startIdleDrift();
    home.classList.add("is-idle");
  }

  function shuffleWallpaperIndexes() {
    const bag = WALLPAPERS.map(function (_, index) { return index; });
    for (let i = bag.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = bag[i];
      bag[i] = bag[j];
      bag[j] = temp;
    }
    if (bag.length > 1 && bag[0] === wpLast) {
      const temp = bag[0];
      bag[0] = bag[bag.length - 1];
      bag[bag.length - 1] = temp;
    }
    return bag;
  }

  function nextWallpaperIndex() {
    if (!WALLPAPERS.length) return null;
    if (!wpBag.length) wpBag = shuffleWallpaperIndexes();
    wpLast = wpBag.shift();
    return wpLast;
  }

  function applyWallpaper(src, immediate) {
    if (!src) return;
    const incoming = wpCurrent === wpA ? wpB : wpA;
    const outgoing = incoming === wpA ? wpB : wpA;
    let swapped = false;
    const swap = function () {
      if (swapped) return;
      swapped = true;
      incoming.classList.add("is-visible");
      outgoing.classList.remove("is-visible");
      wpCurrent = incoming;
    };
    incoming.onload = swap;
    incoming.onerror = function () { incoming.onerror = null; };
    incoming.src = src;
    if (incoming.complete && incoming.naturalWidth) swap();
    if (immediate) swap();
  }

  function advanceWallpaper() {
    const index = nextWallpaperIndex();
    if (index === null) return;
    applyWallpaper(WALLPAPERS[index], false);
  }

  function startWallpapers() {
    wpA = document.getElementById("wp-a");
    wpB = document.getElementById("wp-b");
    if (!wpA || !wpB || !WALLPAPERS.length) return;
    const params = new URLSearchParams(window.location.search);
    const rawIndex = params.get("wallpaper");
    const forced = rawIndex === null ? NaN : Number(rawIndex);
    const rawMs = params.get("wpms");
    const requestedMs = rawMs === null ? NaN : Number(rawMs);
    wpInterval = Number.isInteger(requestedMs) && requestedMs >= 500 ? requestedMs : WALLPAPER_MS;
    const start = Number.isInteger(forced) && forced >= 0 && forced < WALLPAPERS.length
      ? forced
      : Math.floor(Math.random() * WALLPAPERS.length);
    wpLast = start;
    applyWallpaper(WALLPAPERS[start], true);
    clearInterval(wpTimer);
    wpTimer = setInterval(advanceWallpaper, wpInterval);
    document.addEventListener("visibilitychange", function () {
      clearInterval(wpTimer);
      if (!document.hidden) wpTimer = setInterval(advanceWallpaper, wpInterval);
    });
  }

  function cycleWallpaper() {
    advanceWallpaper();
    clearInterval(wpTimer);
    wpTimer = setInterval(advanceWallpaper, wpInterval);
  }

  function updateStage(id) {
    const item = BY_ID.get(id);
    if (!item) return;
    currentStageId = id;
    eyebrow.textContent = item.id === "allapps" ? "ALL" : item.kind === "app" ? "APP" : item.kind === "action" ? "ACTION" : "DESTINATION";
    title.textContent = item.label;
    subtitle.textContent = item.blurb || "";
  }

  function openAllApps() {
    lastFocus = document.activeElement;
    home.setAttribute("inert", "");
    home.classList.add("is-overlay");
    allApps.removeAttribute("inert");
    allApps.classList.add("open");
    const first = allApps.querySelector(".app-tile");
    if (first) first.focus();
    resetIdle();
  }

  function closeAllApps() {
    allApps.classList.remove("open");
    allApps.setAttribute("inert", "");
    home.classList.remove("is-overlay");
    home.removeAttribute("inert");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    resetIdle();
  }

  function openSearch(query) {
    lastFocus = document.activeElement;
    home.setAttribute("inert", "");
    home.classList.add("is-overlay");
    searchOverlay.removeAttribute("inert");
    searchOverlay.classList.add("open");
    searchInput.value = query || "";
    renderSearch(searchInput.value);
    searchInput.focus();
    searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
    resetIdle();
  }

  function closeSearch() {
    searchOverlay.classList.remove("open");
    searchOverlay.setAttribute("inert", "");
    home.classList.remove("is-overlay");
    home.removeAttribute("inert");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    resetIdle();
  }

  function openAmbilight() {
    lastFocus = document.activeElement;
    home.setAttribute("inert", "");
    home.classList.add("is-sheet");
    ambilightSheet.removeAttribute("inert");
    ambilightSheet.classList.add("open");
    const first = ambilightSheet.querySelector(".preset.active") || ambilightSheet.querySelector(".preset");
    if (first) first.focus();
    setSheetNote("");
    loadAmbilightState();
    resetIdle();
  }

  function closeAmbilight() {
    ambilightSheet.classList.remove("open");
    ambilightSheet.setAttribute("inert", "");
    home.classList.remove("is-sheet");
    home.removeAttribute("inert");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    resetIdle();
  }

  function openPanel(panel, firstSelector) {
    lastFocus = document.activeElement;
    home.setAttribute("inert", "");
    home.classList.add("is-overlay");
    panel.removeAttribute("inert");
    panel.classList.add("open");
    const first = panel.querySelector(firstSelector || "button");
    if (first) first.focus();
    resetIdle();
  }

  function closePanel(panel) {
    panel.classList.remove("open");
    panel.setAttribute("inert", "");
    home.classList.remove("is-overlay");
    home.removeAttribute("inert");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    resetIdle();
  }

  function openInputs() {
    openPanel(inputsPanel, ".source-card");
    inputsGrid.innerHTML = '<div class="source-empty">Loading inputs…</div>';
    loadInputs();
  }

  function closeInputs() {
    closePanel(inputsPanel);
  }

  function openSystem() {
    openPanel(systemPanel, ".system-row");
    renderSystem();
    clearInterval(systemTimer);
    systemTimer = setInterval(renderSystem, 3000);
  }

  function closeSystem() {
    clearInterval(systemTimer);
    systemTimer = null;
    closePanel(systemPanel);
  }

  function closeTopOverlay() {
    if (systemPanel.classList.contains("open")) {
      closeSystem();
      return true;
    }
    if (inputsPanel.classList.contains("open")) {
      closeInputs();
      return true;
    }
    if (ambilightSheet.classList.contains("open")) {
      closeAmbilight();
      return true;
    }
    if (searchOverlay.classList.contains("open")) {
      closeSearch();
      return true;
    }
    if (allApps.classList.contains("open")) {
      closeAllApps();
      return true;
    }
    return false;
  }

  function sourceCard(source) {
    const current = source.current ? " is-current" : "";
    const connected = source.connected === false ? " · not connected" : "";
    return '<button class="source-card' + current + '" type="button" data-source-id="' + escapeHtml(source.typeId) + '">' +
      '<span class="source-name">' + escapeHtml(source.name || "Input") + "</span>" +
      '<span class="source-sub">' + escapeHtml((source.sub || source.kind || "") + connected) + "</span>" +
      (source.current ? '<span class="source-now">Now</span>' : "") +
      "</button>";
  }

  async function loadInputs() {
    let sources = [];
    try {
      const state = await api("/api/state");
      if (state && state.tv && Array.isArray(state.tv.inputs)) sources = state.tv.inputs;
    } catch (error) { /* the hook bridge below may still answer */ }
    if (!inputsPanel.classList.contains("open")) return;
    if (!sources.length) {
      try {
        const answer = await api("/api/tv/phi", {
          method: "POST",
          body: JSON.stringify({ method: "sources" })
        });
        const result = answer && answer.result;
        if (result && Array.isArray(result.sources)) sources = result.sources;
      } catch (error) { /* fall back to the native list */ }
    }
    if (!inputsPanel.classList.contains("open")) return;
    if (!sources.length) {
      inputsGrid.innerHTML = '<button class="source-card" type="button" data-source-native="1">' +
        '<span class="source-name">Source list</span>' +
        '<span class="source-sub">Open the TV’s own source picker</span></button>';
      const first = inputsGrid.querySelector(".source-card");
      if (first) first.focus();
      return;
    }
    inputsGrid.innerHTML = sources.map(sourceCard).join("");
    const current = inputsGrid.querySelector(".source-card.is-current") || inputsGrid.querySelector(".source-card");
    if (current) current.focus();
  }

  async function switchSource(typeId) {
    try {
      await api("/api/tv/phi", {
        method: "POST",
        body: JSON.stringify({ method: "source", params: { typeId: Number(typeId) } })
      });
      closeInputs();
      return;
    } catch (error) {
      try {
        await api("/api/key", { method: "POST", body: JSON.stringify({ key: "Sources" }) });
      } catch (err) {
        setStageNote("Could not switch the input.");
      }
      closeInputs();
    }
  }

  function setPreset(id) {
    ambilightPresets.querySelectorAll(".preset").forEach(function (el) {
      el.classList.toggle("active", el.dataset.preset === id);
    });
  }

  async function loadAmbilightState() {
    try {
      const data = await api("/api/ambilight");
      const style = String((data.config && (data.config.styleName || data.config.style)) || "").toUpperCase();
      let id = "follow";
      if (data.power === "Off" || style.indexOf("OFF") >= 0) id = "off";
      else if (data.mode === "lounge") id = "lounge";
      else if (style.indexOf("AUDIO") >= 0) id = "music";
      setPreset(id);
    } catch (error) { /* keep the last known check */ }
  }

  async function applyPreset(id) {
    const body = PRESET_BODY[id];
    if (!body) return;
    setPreset(id);
    setSheetNote("");
    try {
      await api("/api/ambilight", { method: "POST", body: JSON.stringify(body) });
    } catch (error) {
      setSheetNote("The TV did not accept that mode.");
      loadAmbilightState();
    }
  }

  function systemRow(label, value) {
    return '<button class="system-row" type="button">' +
      '<span class="system-label">' + escapeHtml(label) + "</span>" +
      '<span class="system-value">' + escapeHtml(value) + "</span></button>";
  }

  async function renderSystem() {
    if (!systemPanel.classList.contains("open")) return;
    let state;
    try {
      state = await api("/api/state");
    } catch (error) {
      if (systemPanel.classList.contains("open")) {
        systemRows.innerHTML = systemRow("Server", "Unavailable");
      }
      return;
    }
    if (!systemPanel.classList.contains("open")) return;
    const stats = state.stats || {};
    const tv = state.tv || {};
    const temp = (stats.temps || []).reduce(function (best, item) {
      return !best || item.c > best.c ? item : best;
    }, null);
    const memory = stats.mem_total_kb
      ? (1 - stats.mem_avail_kb / stats.mem_total_kb) * 100
      : NaN;
    const storage = (stats.storage || []).find(function (disk) {
      return disk.path === "/mtd_rwarea";
    }) || (stats.storage || [])[0];
    const net = (stats.net || [])[0];
    const wifi = stats.wifi;
    let admin = (window.location.origin || "") + "/admin/";
    try {
      const info = await api("/api/tvapp");
      if (info && info.dashboard && info.dashboard.url) {
        admin = info.dashboard.url.replace(/\/$/, "") + "/admin/";
      }
    } catch (error) { /* shown from the current origin */ }
    if (!systemPanel.classList.contains("open")) return;
    systemRows.innerHTML = [
      systemRow("Model", tv.model || "FreeTitan"),
      systemRow("Power", tv.power || "—"),
      systemRow("On screen", (tv.source && tv.source.label) || "—"),
      systemRow("Processor", pct(stats.cpu_percent) + (stats.load ? " · load " + stats.load.map(function (n) { return n.toFixed(2); }).join(" ") : "")),
      systemRow("Memory", pct(memory) + (stats.mem_total_kb ? " · " + bytes(stats.mem_total_kb * 1024) : "")),
      systemRow("Temperature", temp ? Math.round(temp.c) + "°C · " + temp.name : "—"),
      systemRow("Uptime", duration(stats.uptime_sec)),
      systemRow("Storage", storage ? bytes(storage.free_b) + " free of " + bytes(storage.total_b) : "—"),
      systemRow("Network", net ? net.name + " · down " + bytes(net.rx_rate) + "/s, up " + bytes(net.tx_rate) + "/s" : "—"),
      systemRow("Wi-Fi", wifi ? Math.round(wifi.level_dbm) + " dBm · quality " + Math.round(wifi.quality) + "%" : "—"),
      systemRow("Server", (state.version || "—") + " · " + (tv.reachable ? "TV reachable" : "TV unreachable") + (tv.paired ? "" : " · not paired")),
      systemRow("Home Assistant", state.mqtt && state.mqtt.enabled ? (state.mqtt.connected ? "Connected" : "Enabled, not connected") : "Off"),
      systemRow("Admin", admin)
    ].join("");
    if (!systemPanel.contains(document.activeElement)) {
      const first = systemPanel.querySelector(".system-row");
      if (first) first.focus();
    }
  }

  function nativeAction(spec) {
    if (spec.nativeLoadApp) {
      if (typeof window.loadApp !== "function") return false;
      window.loadApp(JSON.stringify({ offApp: spec.nativeLoadApp, Name: spec.nativeLoadApp, Type: 0 }), "0", "offlineApp", "1080p");
      return true;
    }
    if (spec.native && typeof window[spec.native] === "function") {
      try {
        window[spec.native].apply(window, spec.nativeArgs || []);
        return true;
      } catch (error) {
        return false;
      }
    }
    return false;
  }

  async function activateApp(id) {
    const spec = APP_ACTIONS[id];
    if (!spec) return false;
    if (spec.unavailable) {
      setStageNote(spec.unavailable);
      return true;
    }
    if (spec.panel === "ambilight") { openAmbilight(); return true; }
    if (spec.panel === "inputs") { openInputs(); return true; }
    if (spec.panel === "system") { openSystem(); return true; }
    if (nativeAction(spec)) {
      setStageNote("");
      return true;
    }
    if (spec.key) {
      try {
        await api("/api/key", { method: "POST", body: JSON.stringify({ key: spec.key }) });
      } catch (error) {
        setStageNote("The TV did not accept that key.");
      }
      return true;
    }
    if (spec.launch) {
      try {
        await api("/api/tv/phi", {
          method: "POST",
          body: JSON.stringify({ method: "launch", params: spec.launch })
        });
      } catch (error) {
        setStageNote("Could not start it. Install the Home hook or use the TV remote.");
      }
      return true;
    }
    return true;
  }

  function activate(id) {
    if (id === "cycle") {
      cycleWallpaper();
      return;
    }
    if (id === "allapps") {
      openAllApps();
      return;
    }
    if (id === "search") {
      openSearch("");
      return;
    }
    if (APP_ACTIONS[id]) {
      if (allApps.classList.contains("open")) {
        closeAllApps();
      } else if (searchOverlay.classList.contains("open")) {
        closeSearch();
      }
      activateApp(id);
      return;
    }
  }

  function activateElement(el) {
    if (!el) return;
    if (el.dataset.web !== undefined) {
      closeSearch();
      activateApp("browser");
      return;
    }
    if (el.dataset.preset) {
      applyPreset(el.dataset.preset);
      return;
    }
    if (el.dataset.action === "ambilight-settings") {
      closeAmbilight();
      activateApp("settings");
      return;
    }
    if (el.dataset.sourceId !== undefined) {
      switchSource(el.dataset.sourceId);
      return;
    }
    if (el.dataset.sourceNative !== undefined) {
      api("/api/key", { method: "POST", body: JSON.stringify({ key: "Sources" }) }).catch(function () {
        setStageNote("The TV did not open its source list.");
      });
      closeInputs();
      return;
    }
    if (el.dataset.id) {
      activate(el.dataset.id);
    }
  }

  function resultRow(item) {
    return '<button class="search-result" data-id="' + item.id + '">' +
      '<span class="result-icon">' + iconMarkup(item) + "</span>" +
      '<span class="result-label">' + item.label + "</span>" +
      '<span class="result-type">' + (item.kind === "app" ? "APP" : "DESTINATION") + "</span>" +
      "</button>";
  }

  function renderSearch(query) {
    const q = String(query || "").trim().toLowerCase();
    const apps = APPS.filter(function (item) { return !q || item.label.toLowerCase().includes(q); });
    const destinations = EXTRA.filter(function (item) { return !q || item.label.toLowerCase().includes(q); });
    const web = q
      ? '<button class="search-result search-web" data-web="' + escapeHtml(query) + '">' +
          '<span class="result-icon"><span class="glyph-tile"><img src="' + ASSET + 'icon_70_Internet_Browser.svg" alt=""></span></span>' +
          '<span class="result-label">Search the web for “' + escapeHtml(query) + '”</span>' +
          '<span class="result-type">WEB</span>' +
        "</button>"
      : "";
    searchResults.innerHTML =
      '<div class="search-group">' +
        '<div class="search-group-title">Apps</div>' +
        (apps.length ? apps.map(resultRow).join("") : '<div class="search-empty">No apps</div>') +
      "</div>" +
      '<div class="search-group">' +
        '<div class="search-group-title">Destinations</div>' +
        (destinations.length ? destinations.map(resultRow).join("") : '<div class="search-empty">No destinations</div>') +
      "</div>" +
      web;
  }

  function focusables() {
    return Array.prototype.slice.call(document.querySelectorAll("button, input")).filter(function (el) {
      return !el.closest("[inert]") && el.offsetWidth > 0 && el.offsetHeight > 0;
    });
  }

  function moveFocus(direction) {
    const items = focusables();
    if (!items.length) return;
    const current = document.activeElement;
    if (!current || items.indexOf(current) === -1) {
      items[0].focus();
      return;
    }
    const currentRect = current.getBoundingClientRect();
    const currentX = currentRect.left + currentRect.width / 2;
    const currentY = currentRect.top + currentRect.height / 2;
    let best = null;
    let bestScore = Infinity;
    items.forEach(function (el) {
      if (el === current) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const dx = x - currentX;
      const dy = y - currentY;
      let primary;
      let secondary;
      if (direction === "left") {
        if (dx >= -1) return;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (direction === "right") {
        if (dx <= 1) return;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (direction === "up") {
        if (dy >= -1) return;
        primary = -dy;
        secondary = Math.abs(dx);
      } else {
        if (dy <= 1) return;
        primary = dy;
        secondary = Math.abs(dx);
      }
      const score = primary + secondary * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    });
    if (best) best.focus();
  }

  function initHook() {
    if (!IN_HOOK) return;
    hookPost({ type: "ready", info: { page: "cinema" } });
    setInterval(function () { hookPost({ type: "alive" }); }, 2000);
    window.addEventListener("message", function (event) {
      const data = event.data;
      if (!data || data.src !== "cactarium-hook") return;
      if (data.type === "hello") {
        if (data.visible === false) pauseWallpaper();
        return;
      }
      if (data.type === "shown") {
        resumeWallpaper();
        return;
      }
      if (data.type === "hidden") {
        pauseWallpaper();
        return;
      }
      if (data.type === "home") {
        closeTopOverlay();
        const first = dock.querySelector(".dock-item");
        if (first) first.focus();
        resumeWallpaper();
        return;
      }
      if (data.type === "key") {
        dispatchRemoteKey(data);
      }
    });
    const first = dock.querySelector(".dock-item");
    if (first) first.focus();
  }

  function forwardSpecialKey(event) {
    if (!IN_HOOK) return false;
    const code = event.keyCode;
    if (typeof code !== "string" || code.indexOf("VK_") !== 0) return false;
    if (code === "VK_BACK") {
      if (event.type === "keydown" && !closeTopOverlay()) hookPost({ type: "close" });
      event.preventDefault();
      return true;
    }
    hookPost({
      type: "key",
      ev: event.type,
      keyCode: code,
      key: event.key || null,
      repeat: !!event.repeat
    });
    event.preventDefault();
    return true;
  }

  function init() {
    renderTopbar(document.getElementById("home-topbar"), { actions: true });
    renderDock();
    buildOverlays();
    startWallpapers();
    renderClock();
    setInterval(renderClock, 10000);
    initHook();

    document.addEventListener("focusin", function (event) {
      const inDock = !!event.target.closest(".dock");
      home.classList.toggle("is-dock-out", !inDock);
      const el = event.target.closest("[data-id]");
      if (!el) return;
      updateStage(el.dataset.id);
      dismissIdle();
      resetIdle();
    });

    document.addEventListener("keydown", function (event) {
      if (forwardSpecialKey(event)) return;
      const key = keyName(event);
      const inSearchInput = event.target === searchInput;

      if (key === "Escape" || (key === "Backspace" && !inSearchInput)) {
        if (closeTopOverlay()) {
          event.preventDefault();
          dismissIdle();
          resetIdle();
          return;
        }
        if (IN_HOOK) {
          event.preventDefault();
          hookPost({ type: "close" });
          return;
        }
      }

      if (key === "Backspace" && !inSearchInput) {
        event.preventDefault();
        dismissIdle();
        resetIdle();
        return;
      }

      dismissIdle();
      resetIdle();

      if (inSearchInput) {
        if (key === "ArrowDown" || key === "Enter") {
          event.preventDefault();
          moveFocus("down");
        }
        return;
      }

      const directions = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      if (directions[key]) {
        event.preventDefault();
        moveFocus(directions[key]);
        return;
      }

      if (key === "Enter" || key === " ") {
        const el = document.activeElement;
        if (el && el.tagName === "BUTTON") {
          event.preventDefault();
          activateElement(el);
        }
      }
    });

    document.addEventListener("keyup", forwardSpecialKey, true);

    searchInput.addEventListener("input", function (event) {
      renderSearch(event.target.value);
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get("snap") === "1") document.body.classList.add("is-snap");
    const state = params.get("state");

    const first = dock.querySelector(".dock-item");
    if (first) first.focus();

    if (state === "all") {
      openAllApps();
    } else if (state === "search") {
      openSearch(params.get("q") || "");
    } else if (state === "ambilight") {
      openAmbilight();
    } else if (state === "system") {
      openSystem();
    } else if (state === "inputs") {
      openInputs();
    } else if (state === "idle") {
      clearTimeout(idleTimer);
      showIdle(true);
    }
  }

  init();
})();
