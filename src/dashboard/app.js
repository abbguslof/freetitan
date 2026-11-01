(function () {
  "use strict";

  const state = {
    config: null,
    tiles: [],
    index: 0,
    searchOpen: false,
    keyRow: 0,
    keyCol: 0,
  };

  const grid = document.getElementById("grid");
  const clock = document.getElementById("clock");
  const date = document.getElementById("date");
  const searchButton = document.getElementById("search-button");
  const searchPanel = document.getElementById("search-panel");
  const searchInput = document.getElementById("search-input");
  const keyboard = document.getElementById("keyboard");
  const keyboardRows = Array.from(keyboard.querySelectorAll(".keyboard-row"));
  const status = document.getElementById("status");

  const KEY_BY_CODE = {
    8: "Backspace",
    13: "Enter",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
  };

  function keyName(event) {
    return event.key || KEY_BY_CODE[event.keyCode];
  }

  function setStatus(text) {
    status.textContent = text;
  }

  function renderClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    date.textContent = now.toLocaleDateString([], {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });
  }

  function focusTile(nextIndex) {
    if (!state.tiles.length) return;
    state.index = (nextIndex + state.tiles.length) % state.tiles.length;
    state.tiles.forEach((tile, i) => {
      tile.dataset.focused = i === state.index ? "true" : "false";
    });
  }

  function move(dx, dy) {
    if (state.searchOpen) return;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    focusTile(state.index + dx + dy * columns);
  }

  function focusKey(row, col) {
    if (!keyboardRows.length) return;
    state.keyRow = Math.max(0, Math.min(row, keyboardRows.length - 1));
    const buttons = keyboardRows[state.keyRow].children;
    state.keyCol = Math.max(0, Math.min(col, buttons.length - 1));
    keyboard.querySelectorAll("button").forEach((button) => {
      button.dataset.focused = "false";
    });
    buttons[state.keyCol].dataset.focused = "true";
  }

  function moveKey(dx, dy) {
    let row = state.keyRow;
    let col = state.keyCol;
    if (dx) col += dx;
    if (dy) {
      row += dy;
      const buttons = keyboardRows[Math.max(0, Math.min(row, keyboardRows.length - 1))].children;
      col = Math.min(col, buttons.length - 1);
    }
    focusKey(row, col);
  }

  function typeKey(key) {
    if (key === "close") {
      closeSearch();
      return;
    }
    if (key === "backspace") {
      searchInput.value = searchInput.value.slice(0, -1);
    } else if (key === "space") {
      searchInput.value += " ";
    } else {
      searchInput.value += key;
    }
    setStatus("Keyboard");
  }

  function activateKey() {
    const button = keyboardRows[state.keyRow].children[state.keyCol];
    if (button) typeKey(button.dataset.key);
  }

  function openSearch() {
    state.searchOpen = true;
    searchPanel.hidden = false;
    keyboard.hidden = false;
    focusKey(0, 0);
    setStatus("Keyboard");
  }

  function closeSearch() {
    state.searchOpen = false;
    searchPanel.hidden = true;
    keyboard.hidden = true;
    searchInput.blur();
    setStatus("FreeTitan");
  }

  const LOCAL_UI = {
    "input.tv": { ui: "tv", close: true },
    "input.hdmi1": { ui: "sources", close: false },
    "input.hdmi2": { ui: "sources", close: false },
    "input.hdmi3": { ui: "sources", close: false },
    "input.hdmi4": { ui: "sources", close: false },
    "ui.epg": { ui: "epg", close: true },
    "ui.sources": { ui: "sources", close: false },
    "ui.settings": { ui: "setting", close: true },
    "ui.ambilight": { ui: "setting", close: true },
    "ui.system": { ui: "setting", close: true },
  };

  function launchApp(action) {
    const app = state.config.apps && state.config.apps[action];
    if (!app || !app.local) return false;

    if (app.local === "loadApp") {
      if (typeof window.loadApp !== "function") return false;
      const spec = JSON.stringify({ offApp: app.name, Name: app.name, Type: 0 });
      window.loadApp(spec, "0", "offlineApp", "1080p");
      window.close();
      return true;
    }

    const fn = window[app.local];
    if (typeof fn !== "function") return false;
    fn.apply(window, app.args || []);
    window.close();
    return true;
  }

  function dispatch(action) {
    if (action === "ui.search") {
      console.log("FreeTitan dispatch " + action + " search");
      openSearch();
      return;
    }
    const local = LOCAL_UI[action];
    console.log("FreeTitan dispatch " + action + (local ? " ui=" + local.ui : " app"));
    if (local) {
      if (typeof window.loadLocalUI !== "function") {
        setStatus("local UI unavailable");
        return;
      }
      window.loadLocalUI(local.ui);
      if (local.close) window.close();
      setStatus(action);
      return;
    }
    if (launchApp(action)) {
      setStatus(action);
      return;
    }
    if (typeof window.localUI === "object" && typeof window.localUI.dispatch === "function") {
      window.localUI.dispatch(action);
      setStatus(action);
      return;
    }
    setStatus(action);
    console.log("FreeTitan action:", action);
  }

  function activate() {
    if (state.searchOpen) return;
    const tile = state.tiles[state.index];
    if (tile) dispatch(tile.dataset.action);
  }

  function handleKey(event) {
    if (state.searchOpen) {
      const name = keyName(event);
      if (name === "Escape" || name === "Backspace") {
        event.preventDefault();
        closeSearch();
        return;
      }
      switch (name) {
        case "ArrowLeft": moveKey(-1, 0); break;
        case "ArrowRight": moveKey(1, 0); break;
        case "ArrowUp": moveKey(0, -1); break;
        case "ArrowDown": moveKey(0, 1); break;
        case "Enter":
        case " ":
        case "Select":
          activateKey();
          break;
        default:
          return;
      }
      event.preventDefault();
      return;
    }
    switch (keyName(event)) {
      case "ArrowLeft": move(-1, 0); break;
      case "ArrowRight": move(1, 0); break;
      case "ArrowUp": move(0, -1); break;
      case "ArrowDown": move(0, 1); break;
      case "Enter":
      case " ":
        activate();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  function buildTiles(config) {
    grid.innerHTML = "";
    state.tiles = config.tiles.map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tile";
      button.textContent = item.label;
      button.dataset.action = item.action;
      button.addEventListener("click", () => dispatch(item.action));
      grid.appendChild(button);
      return button;
    });
    focusTile(0);
  }

  function init() {
    renderClock();
    setInterval(renderClock, 15000);
    document.addEventListener("keydown", handleKey);
    searchButton.addEventListener("click", openSearch);
    keyboard.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button) typeKey(button.dataset.key);
    });
    searchInput.addEventListener("keydown", (event) => {
      if (keyName(event) === "Escape") closeSearch();
    });
    try {
      const config = window.FREETITAN_CONFIG;
      if (!config) throw new Error("config.js not loaded");
      state.config = config;
      document.getElementById("search-label").textContent = state.config.search.label;
      searchInput.placeholder = state.config.search.placeholder;
      buildTiles(state.config);
      setStatus("FreeTitan");
      console.log("FreeTitan dashboard loaded", state.config.version);
      console.log("FreeTitan bridge " + JSON.stringify({
        loadLocalUI: typeof window.loadLocalUI,
        openToU: typeof window.openToU,
        GotoOpenInternet: typeof window.GotoOpenInternet,
        GotoNetflix: typeof window.GotoNetflix,
        GotoYoutube: typeof window.GotoYoutube,
        GotoDisney: typeof window.GotoDisney,
        GotoAIV: typeof window.GotoAIV,
        loadApp: typeof window.loadApp,
        browser_ipc: typeof window.browser_ipc,
      }));
      try {
        const ipc = window.browser_ipc;
        if (ipc) {
          console.log("FreeTitan ipc own " + Object.getOwnPropertyNames(ipc).sort().join(","));
          console.log("FreeTitan ipc proto " + Object.getOwnPropertyNames(Object.getPrototypeOf(ipc)).sort().join(","));
        }
        if (window.omi_platform) {
          console.log("FreeTitan omi own " + Object.getOwnPropertyNames(window.omi_platform).sort().join(","));
        }
        const ipcNames = [
          "get_lang", "startIME", "start_ime", "ime_start", "showIME", "show_ime",
          "showKeyboard", "show_keyboard", "openIME", "open_ime", "setIME",
          "commitIME", "commit_ime", "cancelIME", "cancel_ime", "closeIME",
          "close_ime", "IMEStart", "IMEKeyInput", "setIMEComposition",
          "startVirtualKeyboard", "showVirtualKeyboard",
        ];
        const ipcFound = [];
        ipcNames.forEach((name) => {
          try {
            const value = ipc[name];
            if (typeof value !== "undefined") ipcFound.push(name + "=" + typeof value);
          } catch (error) {}
        });
        console.log("FreeTitan ipc candidates " + ipcFound.join(","));

        const keyNames = [
          "showIME", "hideIME", "showKeyboard", "hideKeyboard",
          "openKeyboard", "closeKeyboard", "startIME", "start_ime",
        ];
        const keyFound = [];
        keyNames.forEach((name) => {
          try {
            if (typeof window[name] !== "undefined") {
              keyFound.push("window." + name + "=" + typeof window[name]);
            }
            if (window.omi_platform && typeof window.omi_platform[name] !== "undefined") {
              keyFound.push("omi." + name + "=" + typeof window.omi_platform[name]);
            }
          } catch (error) {}
        });
        console.log("FreeTitan key candidates " + keyFound.join(","));
      } catch (error) {
        console.log("FreeTitan ipc probe failed " + error);
      }
    } catch (error) {
      setStatus("config error");
      console.error(error);
    }
  }

  init();
})();
