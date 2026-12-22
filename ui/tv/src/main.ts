import "./style.css";
import {
  getAmbilight,
  getBackgrounds,
  getCaps,
  getCatalog,
  getHomeHook,
  getSettings,
  getState,
  getWeather,
  homeHook,
  launch,
  reboot,
  setBackground,
  setClock,
  setCloudBlocked,
  setAccent,
  setAmbilight,
  setSource,
  Unauthorized,
  type Ambilight,
  type AppEntry,
  type BackgroundPicture,
  type Caps,
  type HomeHook,
  type InputState,
  type Settings,
  type State,
  type WeatherInfo,
} from "./api";

type Data = { settings: Settings; apps: AppEntry[]; backgrounds: BackgroundPicture[]; caps: Caps; state: State; homeHook: HomeHook | null };
type Grid = { rows: HTMLElement[][]; row: number; col: number };

const MOCK = new URLSearchParams(location.search).has("mock");
const IN_FRAME = window.parent !== window;
let launcherAnnounced = false;

function postHook(message: Record<string, unknown>): void {
  if (!IN_FRAME) return;
  try {
    window.parent.postMessage({ src: "cactarium-launcher", ...message }, "*");
  } catch {
    /* the hook frame may be gone */
  }
}

function announceLauncher(): void {
  if (launcherAnnounced) return;
  launcherAnnounced = true;
  window.addEventListener("message", onHookMessage);
  window.focus();
  postHook({ type: "ready", info: { w: window.innerWidth, h: window.innerHeight } });
  window.setInterval(() => postHook({ type: "alive" }), 2000);
}

function onHookMessage(event: MessageEvent): void {
  const message = event.data as { src?: string; type?: string; [key: string]: unknown } | null;
  if (!message || typeof message !== "object" || message.src !== "cactarium-hook") return;
  if (IN_FRAME && event.source !== window.parent) return;
  if (message.type === "shown") {
    void refreshState();
    void refreshConfig();
  } else if (message.type === "home") {
    if (overlayGrid) closeOverlay();
    homeGrid.row = 0;
    homeGrid.col = 0;
    paintFocus();
    window.scrollTo(0, 0);
  } else if (message.type === "key") {
    onKey({
      type: message.ev,
      keyCode: message.keyCode,
      key: message.key,
      repeat: false,
      preventDefault() {},
      stopPropagation() {},
    } as unknown as KeyboardEvent);
  }
}
const ACCENTS = ["#4f8dff", "#ff6b6b", "#ffb020", "#2dd4bf", "#a78bfa", "#f472b6", "#84cc16", "#e5e7eb"];
const STATIC_INPUTS: InputState[] = [
  { type_id: 6, name: "TV" },
  { type_id: 2, name: "HDMI 1" },
  { type_id: 3, name: "HDMI 2" },
  { type_id: 4, name: "HDMI 3" },
  { type_id: 5, name: "HDMI 4" },
];

function emptyData(): Data {
  return {
    settings: {
      name: "Philips TV",
      profile: {
        onboarded: false, hostname: "", accent: ACCENTS[0], theme: "cinema", audio: "auto", apps: [],
        time_format: "24h", date_format: "long", background: { mode: "builtin", pictures: [], interval: 300 },
      },
      options: {
        themes: ["cinema"], audio: ["auto"],
        time_formats: ["24h", "12h"], date_formats: ["long", "short", "iso", "eu", "us"],
        background_modes: ["builtin", "static", "random", "order"],
        background_intervals: [15, 30, 60, 180, 300, 1800, 86400],
      },
      launcher: { block_titanos: true, weather: { latitude: null, longitude: null } },
      homekit: { enabled: false, pin: "", port: 0, running: false, paired: false },
    },
    apps: [],
    backgrounds: [],
    caps: { level: 0, safe: false, flags: {} },
    state: { version: "", name: "Philips TV", tv: { reachable: false, paired: false } },
    homeHook: null,
  };
}

function mockData(): Data {
  const integration = (url: string) => ({ enabled: true, url, active: true });
  return {
    settings: {
      name: "Living Room",
      profile: {
        onboarded: true, hostname: "living-room", accent: ACCENTS[0], theme: "cinema", audio: "auto", apps: [],
        time_format: "24h", date_format: "long", background: { mode: "builtin", pictures: [], interval: 300 },
      },
      options: {
        themes: ["cinema"], audio: ["auto", "tv", "hdmi", "optical", "bluetooth"],
        time_formats: ["24h", "12h"], date_formats: ["long", "short", "iso", "eu", "us"],
        background_modes: ["builtin", "static", "random", "order"],
        background_intervals: [15, 30, 60, 180, 300, 1800, 86400],
      },
      access_code: "482915",
      launcher: { block_titanos: true, weather: { latitude: 52.37, longitude: 4.9 } },
      homekit: { enabled: true, pin: "48291573", port: 51826, running: true, paired: false },
      integrations: {
        jellyfin: integration("http://jellyfin.lan:8096/"),
        plex: integration("https://app.plex.tv/"),
        stremio: integration("https://web.stremio.com/"),
        homeassistant: integration("http://homeassistant.local:8123/"),
      },
    },
    apps: [
      { id: "netflix", label: "Netflix", kind: "native" },
      { id: "youtube", label: "YouTube", kind: "native" },
      { id: "prime", label: "Prime Video", kind: "native" },
      { id: "disney", label: "Disney+", kind: "native" },
      { id: "jellyfin", label: "Jellyfin", kind: "web" },
      { id: "plex", label: "Plex", kind: "web" },
      { id: "stremio", label: "Stremio", kind: "web" },
      { id: "homeassistant", label: "Home Assistant", kind: "web" },
    ],
    backgrounds: [],
    caps: { level: 3.5, safe: true, flags: { custom_nfsb_mount: true } },
    homeHook: { installed: true, status: { page_copy: true, loader: true, hook_line: true } },
    state: {
      version: "0.4.0",
      name: "Living Room",
      tv: {
        reachable: true,
        paired: true,
        power: "On",
        screen: "On",
        model: "55PUS8000/12",
        volume: { muted: false, current: 18, max: 60 },
        source: { type_id: 2, label: "HDMI 1" },
        inputs: [
          { type_id: 6, name: "TV" },
          { type_id: 2, name: "HDMI 1", current: true },
          { type_id: 3, name: "HDMI 2" },
          { type_id: 4, name: "HDMI 3" },
          { type_id: 5, name: "HDMI 4" },
        ],
      },
    },
  };
}

let data: Data = emptyData();
let homeGrid: Grid = { rows: [], row: 0, col: 0 };
let overlayGrid: Grid | null = null;
let overlayEl: HTMLElement | null = null;
let idleEl: HTMLElement | null = null;
let toastEl: HTMLElement | null = null;
let toastTimer: number | undefined;
let idleOn = false;
let lastInput = Date.now();
let timers = false;
let weather: WeatherInfo | null = null;
let bgTimer: number | undefined;
let bgIndex = 0;

function el(tag: string, cls = "", text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  b.dataset.focus = "1";
  b.addEventListener("click", onClick);
  return b;
}

function rgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function accentVars(hex: string): void {
  const root = document.documentElement.style;
  root.setProperty("--accent", hex);
  root.setProperty("--accent-soft", rgba(hex, 0.2));
  root.setProperty("--accent-glow", rgba(hex, 0.4));
}

function formatPin(pin: string): string {
  return pin.length === 8 ? `${pin.slice(0, 3)}-${pin.slice(3, 5)}-${pin.slice(5)}` : pin;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function errText(err: unknown): string {
  if (err instanceof Unauthorized) return "Access token required. Open the phone remote to enter it.";
  return err instanceof Error ? err.message : String(err);
}

function toast(message: string, bad = false): void {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.className = "toast on" + (bad ? " bad" : "");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    if (toastEl) toastEl.className = "toast";
  }, 3200);
}

function monogram(label: string): HTMLElement {
  return el("span", "mono", (label.trim()[0] || "?").toUpperCase());
}

function appIcon(app: AppEntry): HTMLElement {
  if (!app.icon) return monogram(app.label);
  const img = document.createElement("img");
  img.className = "icon";
  img.alt = "";
  img.loading = "lazy";
  img.src = app.icon;
  img.addEventListener("error", () => img.replaceWith(monogram(app.label)), { once: true });
  return img;
}

function tile(app: AppEntry): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tile";
  b.dataset.focus = "1";
  b.setAttribute("aria-label", app.label + (app.kind === "web" ? ", web app" : ", app"));
  b.append(appIcon(app));
  b.append(el("span", "tile-label", app.label));
  b.addEventListener("click", () => void launchApp(app));
  return b;
}

function inputTile(input: InputState): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tile input-tile" + (input.current ? " current" : "");
  b.dataset.focus = "1";
  b.setAttribute("aria-label", (input.name || input.label || "Input") + (input.current ? ", current" : ""));
  b.append(monogram(input.name || "Input"));
  b.append(el("span", "tile-label", input.name || input.label || "Input"));
  b.addEventListener("click", () => void switchSource(input));
  return b;
}

function homeRow(label: string, content: HTMLElement): HTMLElement {
  const sec = el("section", "row");
  sec.append(el("h2", "row-label", label));
  sec.append(content);
  return sec;
}

function orderedApps(includeTV: boolean): AppEntry[] {
  const all = data.apps.filter((a) => !a.hidden && a.kind !== "action" && (includeTV || a.id !== "tv"));
  const chosen = data.settings.profile.apps ?? [];
  if (!chosen.length) return all;
  const byId = new Map(all.map((a) => [a.id, a]));
  const picked = chosen.map((id) => byId.get(id)).filter((a): a is AppEntry => a !== undefined);
  return picked.length ? picked : all;
}

function appsStrip(): HTMLElement {
  const strip = el("div", "strip");
  strip.id = "apps-row";
  const apps = orderedApps(false).slice(0, 8);
  if (apps.length === 0) {
    strip.append(el("p", "empty", "No apps yet. Add connections from the phone remote."));
  } else {
    for (const app of apps) strip.append(tile(app));
  }
  return strip;
}

function inputsStrip(): HTMLElement {
  const strip = el("div", "strip");
  strip.id = "inputs-row";
  const inputs = data.state.tv.inputs?.length ? data.state.tv.inputs : STATIC_INPUTS;
  for (const input of inputs.slice(0, 5)) {
    const current = Boolean(input.current) || data.state.tv.source?.type_id === input.type_id;
    strip.append(inputTile({ ...input, current }));
  }
  return strip;
}

function dock(): HTMLElement {
  const nav = el("nav", "dock");
  nav.id = "dock";
  const items: Array<[string, string]> = [
    ["Home", "home"],
    ["Apps", "apps"],
    ["Inputs", "inputs"],
    ["Ambilight", "ambilight"],
    ["Settings", "settings"],
  ];
  for (const [label, action] of items) nav.append(button(label, "dock-item", () => onDock(action)));
  return nav;
}

function home(): HTMLElement {
  const wrap = el("div", "home");
  const bg = el("div", "bg");
  bg.append(el("div", "bg-image"));
  wrap.append(bg);

  const top = el("header", "topbar");
  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark"), el("span", "wordmark", "FreeTitan"));
  const weatherChip = el("div", "weather");
  weatherChip.id = "weather";
  weatherChip.hidden = true;
  const clock = el("div", "clockbox");
  const time = el("div", "time");
  time.id = "time";
  const date = el("div", "date");
  date.id = "date";
  clock.append(time, date);
  const right = el("div", "top-right");
  right.append(weatherChip, clock);
  top.append(brand, right);
  wrap.append(top);

  const hero = el("section", "hero");
  hero.append(el("h1", "tv-name", data.settings.name || "FreeTitan"));
  const sub = el("p", "sub");
  sub.id = "sub";
  hero.append(sub);
  wrap.append(hero);

  const rows = el("div", "rows");
  rows.append(homeRow("Apps", appsStrip()), homeRow("Inputs", inputsStrip()));
  wrap.append(rows);
  wrap.append(dock());
  return wrap;
}

function activeGrid(): Grid {
  return overlayGrid ?? homeGrid;
}

function paintFocus(): void {
  for (const node of document.querySelectorAll<HTMLElement>(".focus")) node.classList.remove("focus");
  const grid = activeGrid();
  const node = grid.rows[grid.row]?.[grid.col];
  if (!node) return;
  node.classList.add("focus");
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function firstNonEmptyRow(rows: HTMLElement[][]): number {
  for (let i = 0; i < rows.length; i++) if (rows[i].length) return i;
  return 0;
}

function buildHomeGrid(): void {
  const rows: HTMLElement[][] = [];
  for (const id of ["apps-row", "inputs-row", "dock"]) {
    rows.push(Array.from(document.querySelectorAll<HTMLElement>(`#${id} [data-focus]`)));
  }
  homeGrid = { rows, row: rows[0].length ? 0 : firstNonEmptyRow(rows), col: 0 };
}

function moveFocus(dx: number, dy: number): void {
  const grid = activeGrid();
  if (dy !== 0 && grid.rows.length) {
    let row = grid.row;
    for (let i = 0; i < grid.rows.length; i++) {
      row = (row + dy + grid.rows.length) % grid.rows.length;
      if (grid.rows[row].length) {
        grid.row = row;
        grid.col = Math.min(grid.col, grid.rows[row].length - 1);
        break;
      }
    }
  }
  if (dx !== 0) {
    const items = grid.rows[grid.row];
    if (items && items.length) grid.col = (grid.col + dx + items.length) % items.length;
  }
  paintFocus();
}

function gridFrom(nodes: HTMLElement[], perRow: number): Grid {
  const rows: HTMLElement[][] = [];
  for (let i = 0; i < nodes.length; i += perRow) rows.push(nodes.slice(i, i + perRow));
  return { rows, row: 0, col: 0 };
}

function closeOverlay(): void {
  if (overlayEl) overlayEl.remove();
  overlayEl = null;
  overlayGrid = null;
  paintFocus();
}

function openOverlay(title: string, body: HTMLElement, perRow: number, subtitle?: string): void {
  closeOverlay();
  const back = el("div", "overlay");
  const sheet = el("div", "sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", title);
  const head = el("div", "sheet-head");
  const text = el("div", "");
  text.append(el("h2", "sheet-title", title));
  if (subtitle) text.append(el("p", "sheet-sub", subtitle));
  head.append(text, button("Close", "close", () => closeOverlay()));
  sheet.append(head, body);
  back.append(sheet);
  back.addEventListener("click", (event) => {
    if (event.target === back) closeOverlay();
  });
  document.getElementById("app")!.append(back);
  overlayEl = back;
  overlayGrid = gridFrom(Array.from(sheet.querySelectorAll<HTMLElement>("[data-focus]")), perRow);
  paintFocus();
}

function openApps(): void {
  const grid = el("div", "app-grid");
  for (const app of orderedApps(true)) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "app-card";
    card.dataset.focus = "1";
    card.append(appIcon(app));
    card.append(el("span", "app-name", app.label));
    card.addEventListener("click", () => {
      closeOverlay();
      void launchApp(app);
    });
    grid.append(card);
  }
  if (!grid.childElementCount) grid.append(el("p", "empty", "No apps yet."));
  openOverlay("All apps", grid, 5);
}

function openInputs(): void {
  const grid = el("div", "app-grid");
  const inputs = data.state.tv.inputs?.length ? data.state.tv.inputs : STATIC_INPUTS;
  for (const input of inputs) {
    const current = Boolean(input.current) || data.state.tv.source?.type_id === input.type_id;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "app-card" + (current ? " current" : "");
    card.dataset.focus = "1";
    card.append(monogram(input.name || "Input"));
    card.append(el("span", "app-name", input.name || input.label || "Input"));
    if (current) card.append(el("span", "badge", "Current"));
    card.addEventListener("click", () => {
      closeOverlay();
      void switchSource(input);
    });
    grid.append(card);
  }
  openOverlay("Inputs", grid, 4, "The TV's own inputs.");
}

function chip(label: string, onClick: () => void): HTMLButtonElement {
  return button(label, "chip", onClick);
}

function markChip(container: HTMLElement, value: string): void {
  for (const node of container.querySelectorAll<HTMLElement>(".chip")) {
    node.classList.toggle("on", (node.textContent || "").toLowerCase() === value.toLowerCase());
  }
}

function openAmbilight(): void {
  const body = el("div", "stack");
  const power = el("div", "segmented");
  power.append(
    chip("On", () => void ambilight({ power: "On" })),
    chip("Off", () => void ambilight({ power: "Off" })),
  );
  const modes = el("div", "segmented");
  for (const mode of ["internal", "expert", "lounge"]) modes.append(chip(mode, () => void ambilight({ mode })));
  body.append(el("h3", "sheet-sub", "Power"), power, el("h3", "sheet-sub", "Mode"), modes);
  body.append(el("p", "hint", "Expert lets the server address each LED. Internal is the TV's own safe mode."));
  openOverlay("Ambilight", body, 3);
  void getAmbilight()
    .then((state: Ambilight) => {
      if (state.power) markChip(power, state.power);
      if (state.mode) markChip(modes, state.mode);
    })
    .catch(() => {});
}

function integrationLabel(id: string): string {
  return { jellyfin: "Jellyfin", plex: "Plex", stremio: "Stremio", homeassistant: "Home Assistant" }[id] ?? id;
}

function settingRow(title: string, lines: string[], actions: HTMLElement[] = []): HTMLElement {
  const row = el("div", "setting-row");
  const body = el("div", "setting-body");
  body.append(el("h3", "setting-title", title));
  for (const line of lines) body.append(el("p", "setting-desc", line));
  row.append(body);
  if (actions.length) {
    const box = el("div", "setting-actions");
    for (const action of actions) box.append(action);
    row.append(box);
  }
  return row;
}

function openSettings(): void {
  const body = el("div", "settings");
  const left = el("div", "settings-col");
  const right = el("div", "settings-col");

  const colourGroup = el("section", "setting-group");
  colourGroup.append(el("h3", "group-title", "Colour"));
  const swatches = el("div", "swatches");
  for (const colour of ACCENTS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (colour.toLowerCase() === data.settings.profile.accent.toLowerCase() ? " on" : "");
    b.style.setProperty("--sw", colour);
    b.dataset.focus = "1";
    b.setAttribute("aria-label", "Use accent colour " + colour);
    b.title = colour;
    b.addEventListener("click", () => void chooseAccent(colour));
    swatches.append(b);
  }
  colourGroup.append(swatches);
  left.append(colourGroup);

  const clockGroup = el("section", "setting-group");
  clockGroup.append(el("h3", "group-title", "Clock"));
  clockGroup.append(el("p", "group-label", "Time"));
  const timeChips = el("div", "segmented");
  for (const [value, label] of [["24h", "24-hour"], ["12h", "12-hour"]]) {
    const c = chip(label, () => void chooseClock(value, data.settings.profile.date_format));
    c.classList.toggle("on", data.settings.profile.time_format === value);
    timeChips.append(c);
  }
  const dateChips = el("div", "segmented");
  for (const [value, label] of [["long", "Long"], ["short", "Short"], ["iso", "ISO"], ["eu", "Day/Month"], ["us", "Month/Day"]]) {
    const c = chip(label, () => void chooseClock(data.settings.profile.time_format, value));
    c.classList.toggle("on", data.settings.profile.date_format === value);
    dateChips.append(c);
  }
  clockGroup.append(timeChips, el("p", "group-label", "Date"), dateChips);
  left.append(clockGroup);

  const bgGroup = el("section", "setting-group");
  bgGroup.append(el("h3", "group-title", "Background"));
  const bg = data.settings.profile.background;
  const modes = el("div", "segmented");
  for (const [value, label] of [["builtin", "Built-in"], ["static", "One picture"], ["random", "Shuffle"], ["order", "Rotate"]]) {
    const c = chip(label, () => void chooseBackground(value, bg.interval));
    c.classList.toggle("on", bg.mode === value);
    modes.append(c);
  }
  const intervals = el("div", "segmented");
  for (const seconds of [15, 30, 60, 180, 300, 1800, 86400]) {
    const c = chip(intervalLabel(seconds), () => void chooseBackground(bg.mode, seconds));
    c.classList.toggle("on", bg.interval === seconds);
    intervals.append(c);
  }
  bgGroup.append(el("p", "group-label", "Mode"), modes, el("p", "group-label", "Rotate every"), intervals);
  bgGroup.append(el("p", "hint", "Upload and arrange pictures in the phone remote at /remote/."));
  left.append(bgGroup);

  const panel = el("div", "settings-panel");
  if (data.settings.access_code) {
    const row = el("div", "setting-row");
    const text = el("div", "setting-body");
    text.append(el("h3", "setting-title", "Access code"));
    text.append(el("p", "code", data.settings.access_code));
    text.append(el("p", "setting-desc", "Enter this once on the phone. The TV stays signed in."));
    row.append(text);
    panel.append(row);
  }

  const blocked = data.settings.launcher?.block_titanos ?? false;
  panel.append(
    settingRow(
      "Privacy",
      [blocked ? "TitanOS telemetry and ads are blocked." : "TitanOS telemetry and ads are allowed."],
      [button(blocked ? "Allow" : "Block", "chip", () => void togglePrivacy(!blocked))],
    ),
  );

  const installed = data.homeHook?.installed ?? false;
  const homeActions = [button(installed ? "Restore stock Home" : "Make FreeTitan Home", "chip", () => void toggleHome(!installed))];
  if (installed) homeActions.push(button("Restart", "chip", () => void restartTV()));
  panel.append(
    settingRow(
      "Home screen",
      [installed ? "FreeTitan is the Home screen." : "The stock Home screen is active."],
      homeActions,
    ),
  );

  if (data.settings.homekit?.enabled && data.settings.homekit.pin) {
    const row = el("div", "setting-row");
    const text = el("div", "setting-body");
    text.append(el("h3", "setting-title", "Apple Home"));
    text.append(el("p", "setting-desc", "Add the TV in the Home app with this code."));
    text.append(el("p", "code", formatPin(data.settings.homekit.pin)));
    if (data.settings.homekit.error) text.append(el("p", "setting-desc", data.settings.homekit.error));
    row.append(text);
    panel.append(row);
  }

  if (data.settings.integrations) {
    const active: string[] = [];
    for (const [id, view] of Object.entries(data.settings.integrations)) {
      if (view.active) active.push(integrationLabel(id) + " · " + view.url);
    }
    panel.append(
      settingRow(
        "Connections",
        active.length ? active : ["No connections yet. Edit them on the phone remote at /remote/."],
      ),
    );
  }

  const aboutLines = [
    "Version " + (data.state.version || "dev") + " · Level " + data.caps.level + (data.caps.safe ? " · userspace ready" : ""),
  ];
  if (data.state.tv.model) aboutLines.push("Model " + data.state.tv.model);
  panel.append(settingRow("About", aboutLines));

  const links = el("div", "setting-actions");
  for (const [label, href] of [["Phone remote", "/remote/"], ["Server settings", "/admin/"]]) {
    const a = document.createElement("a");
    a.className = "chip";
    a.href = href;
    a.textContent = label;
    a.dataset.focus = "1";
    links.append(a);
  }
  panel.append(links);
  right.append(panel);

  body.append(left, right);
  openOverlay("Settings", body, 4);
}

async function togglePrivacy(block: boolean): Promise<void> {
  try {
    data.settings = await setCloudBlocked(block);
    toast(block ? "Telemetry and ads blocked" : "Telemetry and ads allowed");
    closeOverlay();
    openSettings();
  } catch (err) {
    toast(errText(err), true);
  }
}

async function toggleHome(install: boolean): Promise<void> {
  try {
    if (install) toast("Installing FreeTitan Home…");
    data.homeHook = await homeHook(install ? "install" : "remove");
    toast(install ? "Home installed. Restart to apply." : "Stock Home restored. Restart to apply.");
    closeOverlay();
    openSettings();
  } catch (err) {
    toast(errText(err), true);
  }
}

async function restartTV(): Promise<void> {
  try {
    await reboot();
  } catch {
    location.replace("/");
  }
}

function onDock(action: string): void {
  switch (action) {
    case "apps":
      openApps();
      break;
    case "inputs":
      openInputs();
      break;
    case "ambilight":
      openAmbilight();
      break;
    case "settings":
      openSettings();
      break;
    default:
      homeGrid.row = homeGrid.rows[0]?.length ? 0 : firstNonEmptyRow(homeGrid.rows);
      homeGrid.col = 0;
      paintFocus();
  }
}

async function launchApp(app: AppEntry): Promise<void> {
  if (MOCK) {
    toast("Preview mode: " + app.label);
    return;
  }
  try {
    data.state = await launch(app.id);
    toast("Opening " + app.label);
    tick();
  } catch (err) {
    toast(errText(err), true);
  }
}

async function switchSource(input: InputState): Promise<void> {
  if (MOCK) {
    toast("Preview mode: " + (input.name || "input"));
    return;
  }
  try {
    data.state = await setSource(input.type_id);
    toast("Switching to " + (input.name || "input"));
    tick();
  } catch (err) {
    toast(errText(err), true);
  }
}

async function ambilight(body: { power?: string; mode?: string }): Promise<void> {
  if (MOCK) {
    toast("Preview mode: Ambilight");
    return;
  }
  try {
    data.state = await setAmbilight(body);
    toast("Ambilight updated");
    tick();
  } catch (err) {
    toast(errText(err), true);
  }
}

async function chooseClock(timeFormat: string, dateFormat: string): Promise<void> {
  if (MOCK) {
    data.settings.profile.time_format = timeFormat;
    data.settings.profile.date_format = dateFormat;
    tick();
    closeOverlay();
    openSettings();
    return;
  }
  try {
    data.settings = await setClock(timeFormat, dateFormat);
    tick();
    closeOverlay();
    openSettings();
    toast("Clock saved");
  } catch (err) {
    toast(errText(err), true);
  }
}

async function chooseBackground(mode: string, interval: number): Promise<void> {
  const bg = data.settings.profile.background;
  if (mode !== "builtin" && (bg.pictures?.length ?? 0) === 0) {
    toast("Add background pictures in the phone remote first.", true);
    return;
  }
  if (MOCK) {
    bg.mode = mode;
    bg.interval = interval;
    applyBackground();
    closeOverlay();
    openSettings();
    return;
  }
  try {
    data.settings = await setBackground(mode, interval);
    applyBackground();
    closeOverlay();
    openSettings();
    toast("Background saved");
  } catch (err) {
    toast(errText(err), true);
  }
}

async function chooseAccent(hex: string): Promise<void> {
  if (MOCK) {
    data.settings.profile.accent = hex;
    accentVars(hex);
    for (const node of document.querySelectorAll<HTMLElement>(".swatch")) {
      node.classList.toggle("on", (node.style.getPropertyValue("--sw") || "").toLowerCase() === hex.toLowerCase());
    }
    return;
  }
  try {
    data.settings = await setAccent(hex);
    accentVars(hex);
    for (const node of document.querySelectorAll<HTMLElement>(".swatch")) {
      node.classList.toggle("on", (node.style.getPropertyValue("--sw") || "").toLowerCase() === hex.toLowerCase());
    }
    toast("Accent saved");
  } catch (err) {
    toast(errText(err), true);
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function clockText(d: Date): string {
  const twelve = (data.settings.profile.time_format || "24h") === "12h";
  return d.toLocaleTimeString([], twelve
    ? { hour: "numeric", minute: "2-digit", hour12: true }
    : { hour: "2-digit", minute: "2-digit", hour12: false });
}

function dateText(d: Date): string {
  switch (data.settings.profile.date_format || "long") {
    case "iso":
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    case "eu":
      return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
    case "us":
      return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${d.getFullYear()}`;
    case "short":
      return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    default:
      return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  }
}

function intervalLabel(seconds: number): string {
  if (seconds >= 86400) return "1 day";
  if (seconds >= 3600) return seconds / 3600 + "h";
  if (seconds >= 60) return seconds / 60 + "m";
  return seconds + "s";
}

function tick(): void {
  const now = new Date();
  const label = clockText(now);
  const dateLabel = dateText(now);
  const time = document.getElementById("time");
  if (time) time.textContent = label;
  const date = document.getElementById("date");
  if (date) date.textContent = dateLabel;
  const idleTime = document.getElementById("idle-time");
  if (idleTime) idleTime.textContent = label;
  const idleDate = document.getElementById("idle-date");
  if (idleDate) idleDate.textContent = dateLabel;

  const tv = data.state.tv;
  const sub = document.getElementById("sub");
  if (sub) {
    const bits = [greeting()];
    if (tv.reachable) {
      if (tv.source?.label) bits.push(tv.source.label);
      if (tv.volume) bits.push("Volume " + tv.volume.current);
    } else {
      bits.push("TV offline");
    }
    sub.textContent = bits.join(" · ");
  }
}

function paintWeather(): void {
  const box = document.getElementById("weather");
  if (!box) return;
  if (!weather) {
    box.hidden = true;
    box.textContent = "";
    return;
  }
  box.hidden = false;
  box.textContent = `${weather.temp}${weather.unit} · ${weather.label}`;
}

async function loadWeather(): Promise<void> {
  if (MOCK) {
    weather = { temp: 12, unit: "°C", code: 2, label: "Partly cloudy", kind: "cloud", updated: Math.floor(Date.now() / 1000) };
    paintWeather();
    return;
  }
  try {
    const res = await getWeather();
    weather = res.enabled && res.weather ? res.weather : null;
  } catch {
    weather = null;
  }
  paintWeather();
}

// applyBackground sets the Home picture and, for random/order, its timer.
function applyBackground(): void {
  if (bgTimer !== undefined) {
    window.clearInterval(bgTimer);
    bgTimer = undefined;
  }
  const image = document.querySelector<HTMLElement>(".bg-image");
  if (!image) return;
  const pref = data.settings.profile.background;
  const urls = new Map(data.backgrounds.map((p) => [p.id, p.url]));
  const pictures = (pref?.pictures ?? []).map((id) => urls.get(id)).filter((u): u is string => Boolean(u));
  if (!pref || pref.mode === "builtin" || pictures.length === 0) {
    image.style.backgroundImage = "";
    return;
  }
  const show = (index: number) => {
    bgIndex = ((index % pictures.length) + pictures.length) % pictures.length;
    image.style.backgroundImage = `url("${pictures[bgIndex]}")`;
  };
  show(0);
  if (pref.mode === "static" || pictures.length === 1) return;
  const ms = Math.max(15, pref.interval || 300) * 1000;
  bgTimer = window.setInterval(() => {
    if (pref.mode === "random") {
      let next = bgIndex;
      while (pictures.length > 1 && next === bgIndex) next = Math.floor(Math.random() * pictures.length);
      show(next);
    } else {
      show(bgIndex + 1);
    }
  }, ms);
}

async function refreshConfig(): Promise<void> {
  if (MOCK) return;
  try {
    const [settings, backgrounds] = await Promise.all([getSettings(), getBackgrounds()]);
    const before = JSON.stringify([data.settings.profile.background, data.backgrounds.map((p) => p.id)]);
    const after = JSON.stringify([settings.profile.background, backgrounds.pictures.map((p) => p.id)]);
    const beforeWeather = JSON.stringify(data.settings.launcher?.weather ?? null);
    const afterWeather = JSON.stringify(settings.launcher?.weather ?? null);
    data.settings = settings;
    data.backgrounds = backgrounds.pictures;
    accentVars(settings.profile.accent || ACCENTS[0]);
    if (before !== after) applyBackground();
    if (beforeWeather !== afterWeather) void loadWeather();
  } catch {
    /* keep the last good settings */
  }
}

async function refreshState(): Promise<void> {
  if (MOCK) return;
  try {
    data.state = await getState();
    tick();
  } catch {
    /* keep the last state */
  }
}

function maybeIdle(): void {
  if (!idleOn && Date.now() - lastInput > 60_000 && idleEl) {
    idleOn = true;
    idleEl.classList.add("on");
  }
}

function onKey(event: KeyboardEvent): void {
  if (idleOn) {
    idleOn = false;
    if (idleEl) idleEl.classList.remove("on");
    lastInput = Date.now();
    return;
  }
  lastInput = Date.now();

  const key = event.key;
  const code = event.keyCode;
  const rawCode: unknown = code;
  if (IN_FRAME && typeof rawCode === "string") {
    if (rawCode === "VK_BACK") {
      event.preventDefault();
      if (event.type === "keydown" && overlayGrid) closeOverlay();
      return;
    }
    postHook({ type: "key", ev: event.type, keyCode: rawCode, key: event.key || null, repeat: !!event.repeat });
    return;
  }
  const back = key === "Escape" || key === "Backspace" || key === "BrowserBack" || key === "GoBack" || code === 27 || code === 8;
  if (back) {
    if (overlayGrid) {
      event.preventDefault();
      closeOverlay();
    }
    return;
  }
  const left = key === "ArrowLeft" || code === 37;
  const right = key === "ArrowRight" || code === 39;
  const up = key === "ArrowUp" || code === 38;
  const down = key === "ArrowDown" || code === 40;
  if (left || right || up || down) {
    event.preventDefault();
    moveFocus(right ? 1 : left ? -1 : 0, down ? 1 : up ? -1 : 0);
  } else if (key === "Enter" || code === 13) {
    event.preventDefault();
    const grid = activeGrid();
    grid.rows[grid.row]?.[grid.col]?.click();
  }
}

function render(): void {
  const root = document.getElementById("app");
  if (!root) return;
  if (overlayEl) {
    overlayEl.remove();
    overlayEl = null;
    overlayGrid = null;
  }
  root.replaceChildren(home());
  accentVars(data.settings.profile.accent || ACCENTS[0]);
  buildHomeGrid();
  paintFocus();
  tick();
  applyBackground();
  paintWeather();
}

function buildIdle(): HTMLElement {
  const box = el("div", "idle");
  box.setAttribute("aria-hidden", "true");
  box.append(el("div", "idle-word", "FreeTitan"));
  const time = el("div", "idle-time");
  time.id = "idle-time";
  const date = el("div", "idle-date");
  date.id = "idle-date";
  box.append(time, date);
  return box;
}

function startTimers(): void {
  if (timers) return;
  timers = true;
  window.setInterval(() => {
    tick();
    maybeIdle();
  }, 1000);
  if (!MOCK) {
    window.setInterval(() => void refreshState(), 5000);
    window.setInterval(() => void refreshConfig(), 30_000);
    window.setInterval(() => void loadWeather(), 5 * 60_000);
  }
}

function startUi(): void {
  render();
  startTimers();
  window.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", () => {
    lastInput = Date.now();
    if (idleOn && idleEl) {
      idleOn = false;
      idleEl.classList.remove("on");
    }
  });
  const overlay = new URLSearchParams(location.search).get("overlay");
  if (overlay === "settings") openSettings();
  else if (overlay === "apps") openApps();
}

function fatal(err: unknown): void {
  const root = document.getElementById("app");
  if (!root) return;
  const box = el("div", "fatal");
  box.append(el("h1", "", "FreeTitan cannot reach its daemon"));
  box.append(el("p", "", errText(err)));
  const remote = document.createElement("a");
  remote.href = "/remote/";
  remote.textContent = "Open the phone remote";
  box.append(remote);
  root.replaceChildren(box);
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;
  announceLauncher();
  if (MOCK) {
    data = mockData();
    const toastNode = el("div", "toast");
    toastNode.setAttribute("role", "status");
    toastNode.setAttribute("aria-live", "polite");
    toastEl = toastNode;
    document.body.append(toastNode);
    const idleNode = buildIdle();
    idleEl = idleNode;
    document.body.append(idleNode);
    startUi();
    void loadWeather();
    return;
  }
  root.replaceChildren(el("div", "loading", "Loading FreeTitan…"));
  try {
    const [settings, catalog, caps, state, home, backgrounds] = await Promise.all([
      getSettings(),
      getCatalog(),
      getCaps(),
      getState(),
      getHomeHook().catch(() => null),
      getBackgrounds().catch(() => ({ pictures: [] })),
    ]);
    data = { settings, apps: catalog.apps, backgrounds: backgrounds.pictures, caps, state, homeHook: home };
    const toastNode = el("div", "toast");
    toastNode.setAttribute("role", "status");
    toastNode.setAttribute("aria-live", "polite");
    toastEl = toastNode;
    document.body.append(toastNode);
    const idleNode = buildIdle();
    idleEl = idleNode;
    document.body.append(idleNode);
    startUi();
    void loadWeather();
  } catch (err) {
    fatal(err);
  }
}

void boot();
