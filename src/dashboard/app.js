(function () {
  "use strict";

  const state = {
    config: null,
    tiles: [],
    index: 0,
    searchOpen: false,
  };

  const grid = document.getElementById("grid");
  const clock = document.getElementById("clock");
  const date = document.getElementById("date");
  const searchButton = document.getElementById("search-button");
  const searchPanel = document.getElementById("search-panel");
  const searchInput = document.getElementById("search-input");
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

  function openSearch() {
    state.searchOpen = true;
    searchPanel.hidden = false;
    searchInput.focus();
    setStatus("keyboard");
  }

  function closeSearch() {
    state.searchOpen = false;
    searchPanel.hidden = true;
    searchInput.blur();
    setStatus("FreeTitan");
  }

  let rpcSequence = 0;

  function rpc(method, params) {
    return new Promise((resolve, reject) => {
      let socket;
      try {
        socket = new WebSocket("ws://127.0.0.1:28001/jsonrpc");
      } catch (error) {
        reject(error);
        return;
      }
      const id = String(++rpcSequence);
      const timer = setTimeout(() => {
        try { socket.close(); } catch (error) {}
        reject(new Error("rpc timeout"));
      }, 2500);
      socket.onopen = () => socket.send(JSON.stringify({ id, method, params }));
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (String(message.id) !== id) return;
          clearTimeout(timer);
          try { socket.close(); } catch (error) {}
          if (message.error) reject(new Error(message.error.message || "rpc error"));
          else resolve(message.result);
        } catch (error) {}
      };
      socket.onerror = () => {
        clearTimeout(timer);
        try { socket.close(); } catch (error) {}
        reject(new Error("rpc error"));
      };
    });
  }

  function launchApp(action) {
    const app = state.config.apps && state.config.apps[action];
    if (!app || !app.method) return false;
    rpc(app.method, app.params || {})
      .then(() => setStatus(action))
      .catch(() => setStatus("launch failed"));
    return true;
  }

  function dispatch(action) {
    if (launchApp(action)) return;
    if (typeof window.localUI === "object" && typeof window.localUI.dispatch === "function") {
      window.localUI.dispatch(action);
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
    switch (keyName(event)) {
      case "ArrowLeft": move(-1, 0); break;
      case "ArrowRight": move(1, 0); break;
      case "ArrowUp": move(0, -1); break;
      case "ArrowDown": move(0, 1); break;
      case "Enter":
      case " ":
        if (state.searchOpen) {
          event.preventDefault();
          return;
        }
        activate();
        break;
      case "Escape":
      case "Backspace":
        if (state.searchOpen) {
          event.preventDefault();
          closeSearch();
        }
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
    } catch (error) {
      setStatus("config error");
      console.error(error);
    }
  }

  init();
})();
