import "./style.css";
import {
  getCatalog,
  getSettings,
  getState,
  launchById,
  pressKey,
  saveIntegrations,
  sendText,
  setMuted,
  setPower,
  setToken,
  setVolume,
  Unauthorized,
  type AppEntry,
  type Integrations,
  type State,
} from "./api";

type Ui = {
  state: State | null;
  apps: AppEntry[];
  tokenNeeded: boolean;
  homekitPin: string;
  integrations: Integrations | null;
  privacy: boolean;
  accessCode: string;
};

const MOCK = new URLSearchParams(location.search).has("mock");
const ui: Ui = {
  state: null,
  apps: [],
  tokenNeeded: false,
  homekitPin: "",
  integrations: null,
  privacy: false,
  accessCode: "",
};
let poll: number | null = null;

function formatPin(pin: string): string {
  return pin.length === 8 ? `${pin.slice(0, 3)}-${pin.slice(3, 5)}-${pin.slice(5)}` : pin;
}

function el(tag: string, cls = "", text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn " + cls;
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function relabel(id: string, text: string): void {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

function setError(message: string): void {
  const box = document.getElementById("error");
  if (!box) return;
  box.textContent = message;
  box.classList.toggle("is-on", message !== "");
}

async function send(fn: () => Promise<unknown>): Promise<void> {
  setError("");
  try {
    await fn();
    await refresh();
  } catch (err) {
    if (err instanceof Unauthorized) {
      ui.tokenNeeded = true;
      render();
      return;
    }
    setError(err instanceof Error ? err.message : String(err));
  }
}

function paint(): void {
  const tv = ui.state?.tv;
  relabel("tv-name", ui.state?.name || "FreeTitan");
  const dot = document.getElementById("dot");
  if (dot) dot.className = "dot " + (tv?.reachable ? "ok" : "down");
  relabel(
    "status-text",
    tv ? (tv.reachable ? (tv.paired ? "Connected" : "Connected · unpaired") : "TV offline") : "Connecting…",
  );
  relabel("power-btn", tv?.power === "On" ? "Standby" : "Power on");
  relabel("vol-value", String(tv?.volume?.current ?? "–"));
  relabel("mute-btn", tv?.volume?.muted ? "Unmute" : "Mute");
  relabel("now", tv?.screen ? "Screen " + tv.screen : "");
}

async function refresh(): Promise<void> {
  if (MOCK) return;
  try {
    ui.state = await getState();
    paint();
  } catch (err) {
    if (err instanceof Unauthorized) {
      ui.tokenNeeded = true;
      render();
      return;
    }
    setError(err instanceof Error ? err.message : String(err));
  }
}

function startPolling(): void {
  if (poll !== null) return;
  poll = window.setInterval(() => {
    if (!document.hidden) void refresh();
  }, 2000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void refresh();
  });
}

function tokenScreen(): HTMLElement {
  const wrap = el("div", "token");
  wrap.append(el("h1", "title", "Connect to the TV"));
  wrap.append(el("p", "lede", "This server has an access token. Enter it once on this phone."));
  const form = el("form", "token-form");
  const input = document.createElement("input");
  input.type = "password";
  input.placeholder = "Access token";
  input.autocomplete = "off";
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "btn primary";
  save.textContent = "Connect";
  form.append(input, save);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    setToken(input.value.trim());
    ui.tokenNeeded = false;
    void boot();
  });
  wrap.append(form);
  return wrap;
}

function dpad(): HTMLElement {
  const pad = el("div", "dpad");
  const add = (cls: string, label: string, key: string) => {
    const b = button(label, "key " + cls, () => void send(() => pressKey(key)));
    b.setAttribute("aria-label", key);
    pad.append(b);
  };
  add("up", "▲", "CursorUp");
  add("left", "◀", "CursorLeft");
  add("ok", "OK", "Confirm");
  add("right", "▶", "CursorRight");
  add("down", "▼", "CursorDown");
  return pad;
}

function connections(): HTMLElement {
  const det = document.createElement("details");
  det.className = "card conn";
  det.append(el("summary", "section", "Connections"));
  det.append(el("p", "hint", "Jellyfin, Plex, Stremio and Home Assistant open in the TV browser."));

  const defs = [
    ["jellyfin", "Jellyfin", "http://jellyfin.lan:8096/"],
    ["plex", "Plex", "https://app.plex.tv/"],
    ["stremio", "Stremio", "https://web.stremio.com/"],
    ["homeassistant", "Home Assistant", "http://homeassistant.local:8123/"],
  ] as const;

  const rows: { key: string; url: HTMLInputElement; on: HTMLInputElement }[] = [];
  for (const [key, label, placeholder] of defs) {
    const view = ui.integrations?.[key];
    const row = el("div", "conn-row");
    row.append(el("span", "conn-label", label));
    const url = document.createElement("input");
    url.type = "url";
    url.placeholder = placeholder;
    url.value = view?.url ?? "";
    url.autocomplete = "off";
    url.spellcheck = false;
    const toggle = el("label", "conn-on");
    const on = document.createElement("input");
    on.type = "checkbox";
    on.checked = view ? view.enabled : true;
    toggle.append(on, el("span", "", "On"));
    row.append(url, toggle);
    det.append(row);
    rows.push({ key, url, on });
  }

  const privacyRow = el("label", "conn-on");
  const cloud = document.createElement("input");
  cloud.type = "checkbox";
  cloud.checked = ui.privacy;
  privacyRow.append(cloud, el("span", "", "Block the TitanOS cloud home"));
  det.append(privacyRow);
  if (ui.accessCode) det.append(el("p", "hint", "Access code: " + ui.accessCode));

  det.append(
    button("Save connections", "primary", () => {
      void (async () => {
        const patch: Record<string, { enabled: boolean; url: string }> = {};
        for (const row of rows) patch[row.key] = { enabled: row.on.checked, url: row.url.value.trim() };
        try {
          await saveIntegrations({ integrations: patch, launcher: { block_titanos: cloud.checked } });
          await boot();
        } catch (err) {
          if (err instanceof Unauthorized) {
            ui.tokenNeeded = true;
            render();
            return;
          }
          setError(err instanceof Error ? err.message : String(err));
        }
      })();
    }),
  );
  return det;
}

function remote(): HTMLElement {
  const wrap = el("div", "remote");

  const header = el("header", "head");
  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark"));
  brand.append(el("span", "brand-name", "FreeTitan"));
  header.append(brand);
  const status = el("div", "status");
  const dot = el("span", "dot");
  dot.id = "dot";
  const statusText = el("span", "");
  statusText.id = "status-text";
  status.append(dot, statusText);
  header.append(status);
  wrap.append(header);

  const title = el("div", "tv");
  const name = el("h1", "tv-name");
  name.id = "tv-name";
  const now = el("p", "muted");
  now.id = "now";
  title.append(name, now);
  wrap.append(title);

  const bar = el("div", "powerbar");
  const power = button("Standby", "primary", () =>
    void send(() => setPower(ui.state?.tv.power === "On" ? "Standby" : "On")),
  );
  power.id = "power-btn";
  bar.append(power);
  wrap.append(bar);

  wrap.append(dpad());

  const nav = el("div", "row");
  nav.append(button("Back", "key", () => void send(() => pressKey("Back"))));
  nav.append(button("Home", "key", () => void send(() => pressKey("Home"))));
  wrap.append(nav);

  const media = el("div", "row small");
  for (const [label, key] of [
    ["⏮", "Rewind"],
    ["⏯", "Play"],
    ["⏭", "FastForward"],
    ["⏹", "Stop"],
    ["Sources", "Sources"],
    ["Info", "Info"],
  ] as const) {
    media.append(button(label, "pill", () => void send(() => pressKey(key))));
  }
  wrap.append(media);

  const volume = el("div", "volume");
  volume.append(button("–", "key", () => void send(() => setVolume(-1))));
  const value = el("span", "vol-value");
  value.id = "vol-value";
  volume.append(value);
  volume.append(button("+", "key", () => void send(() => setVolume(1))));
  const muteBtn = button("Mute", "pill", () => void send(() => setMuted(!ui.state?.tv.volume?.muted)));
  muteBtn.id = "mute-btn";
  volume.append(muteBtn);
  wrap.append(volume);

  const launchable = ui.apps.filter((a) => a.kind === "native" || a.kind === "web");
  if (launchable.length) {
    wrap.append(el("h2", "section", "Apps"));
    const grid = el("div", "apps");
    for (const app of launchable) {
      grid.append(button(app.label, "app", () => void send(() => launchById(app.id))));
    }
    wrap.append(grid);
  }
  wrap.append(connections());

  wrap.append(el("h2", "section", "Keyboard"));
  const form = el("form", "typebar");
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Type on the TV";
  input.autocomplete = "off";
  const go = document.createElement("button");
  go.type = "submit";
  go.className = "btn primary";
  go.textContent = "Send";
  form.append(input, go);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!input.value) return;
    void send(() => sendText(input.value));
  });
  wrap.append(form);
  wrap.append(el("p", "hint", "Experimental: some firmware has no text injection. If it fails, use the TV's on-screen keyboard."));

  const air = el("div", "card");
  air.append(el("h2", "section", "AirPlay & Cast"));
  air.append(
    el(
      "p",
      "muted",
      "The TV has a built-in AirPlay and Google Cast receiver. On iPhone: Control Center → Screen Mirroring. On Android: Cast. This app does not replace or intercept them.",
    ),
  );
  if (ui.homekitPin) {
    air.append(el("p", "muted", "HomeKit code: " + formatPin(ui.homekitPin) + " (Home app → Add Accessory)."));
  }
  wrap.append(air);

  const foot = el("div", "foot");
  const dash = document.createElement("a");
  dash.className = "link";
  dash.href = "/";
  dash.textContent = "Open dashboard";
  foot.append(dash);
  wrap.append(foot);

  const error = el("div", "error");
  error.id = "error";
  wrap.append(error);
  return wrap;
}

function render(): void {
  const root = document.getElementById("app");
  if (!root) return;
  root.replaceChildren(ui.tokenNeeded ? tokenScreen() : remote());
}

function mockBoot(): void {
  ui.state = {
    version: "0.2.0",
    name: "Living Room",
    device_id: "demo",
    tv: {
      reachable: true,
      paired: true,
      model: "55PUS8000/12",
      power: "On",
      screen: "On",
      volume: { muted: false, current: 18, max: 60 },
    },
  };
  ui.apps = [
    { id: "netflix", label: "Netflix", kind: "native" },
    { id: "youtube", label: "YouTube", kind: "native" },
    { id: "jellyfin", label: "Jellyfin", kind: "web" },
    { id: "plex", label: "Plex", kind: "web" },
  ];
  ui.homekitPin = "48291573";
  ui.accessCode = "482915";
  ui.privacy = true;
  ui.integrations = {
    jellyfin: { enabled: true, url: "http://jellyfin.lan:8096/", active: true },
    plex: { enabled: true, url: "https://app.plex.tv/", active: true },
    stremio: { enabled: true, url: "https://web.stremio.com/", active: true },
    homeassistant: { enabled: true, url: "http://homeassistant.local:8123/", active: true },
  };
  render();
  paint();
  startPolling();
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;
  root.replaceChildren(el("p", "loading", "Connecting…"));
  if (MOCK) {
    mockBoot();
    return;
  }
  try {
    const [state, catalog] = await Promise.all([getState(), getCatalog()]);
    ui.state = state;
    ui.apps = catalog.apps.filter((a) => !a.hidden);
    try {
      const settings = await getSettings();
      if (settings.profile?.accent) document.documentElement.style.setProperty("--accent", settings.profile.accent);
      if (settings.homekit?.enabled) ui.homekitPin = settings.homekit.pin;
      ui.integrations = settings.integrations ?? null;
      ui.privacy = settings.launcher?.block_titanos ?? false;
      ui.accessCode = settings.access_code ?? "";
    } catch {
      /* accent and HomeKit are optional */
    }
    ui.tokenNeeded = false;
    render();
    paint();
    startPolling();
  } catch (err) {
    if (err instanceof Unauthorized) {
      ui.tokenNeeded = true;
      render();
      return;
    }
    root.replaceChildren(
      el("p", "loading", "Could not reach the TV: " + (err instanceof Error ? err.message : String(err))),
    );
  }
}

void boot();
