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
  const searchButton = document.getElementById("search-button");
  const searchPanel = document.getElementById("search-panel");
  const searchInput = document.getElementById("search-input");
  const status = document.getElementById("status");

  function setStatus(text) {
    status.textContent = text;
  }

  function renderClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
    const next = state.index + dx + dy * columns;
    focusTile(next);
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
    setStatus("local");
  }

  function dispatch(action) {
    if (typeof window.localUI === "object" && typeof window.localUI.dispatch === "function") {
      window.localUI.dispatch(action);
      return;
    }
    // Phase 0: no TV bridge yet. Show the action so the page is testable.
    setStatus(action);
    console.log("localUI action:", action);
  }

  function activate() {
    if (state.searchOpen) return;
    const tile = state.tiles[state.index];
    if (tile) dispatch(tile.dataset.action);
  }

  function handleKey(event) {
    switch (event.key) {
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
      button.addEventListener("click", () => {
        dispatch(item.action);
      });
      grid.appendChild(button);
      return button;
    });
    focusTile(0);
  }

  async function loadConfig() {
    const response = await fetch("config.json", { cache: "no-store" });
    if (!response.ok) throw new Error("config.json not found");
    return response.json();
  }

  async function init() {
    renderClock();
    setInterval(renderClock, 15000);
    document.addEventListener("keydown", handleKey);
    searchButton.addEventListener("click", openSearch);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeSearch();
    });
    try {
      state.config = await loadConfig();
      document.getElementById("search-label").textContent = state.config.search.label;
      searchInput.placeholder = state.config.search.placeholder;
      buildTiles(state.config);
      setStatus("local");
    } catch (error) {
      setStatus("config error");
      console.error(error);
    }
  }

  init();
})();
