import "./style.css";
import {
  claim,
  getCaps,
  getCatalog,
  getSettings,
  installHomeHook,
  rebootTV,
  saveSettings,
  type AppEntry,
  type Caps,
  type Settings,
} from "./api";

const ACCENTS = ["#4f8dff", "#ff6b6b", "#ffb020", "#2dd4bf", "#a78bfa", "#f472b6", "#84cc16", "#e5e7eb"];
const HOST_RE = /^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const STEPS = ["Welcome", "Colour", "Dock", "Sound", "Smart home", "Finish"];
const MOCK = new URLSearchParams(location.search).has("mock");

type State = {
  settings: Settings;
  apps: AppEntry[];
  caps: Caps | null;
  step: number;
  name: string;
  hostname: string;
  accent: string;
  audio: string;
  selected: Set<string>;
  token: string;
  blockCloud: boolean;
  installHome: boolean;
  mqttEnabled: boolean;
  mqttHost: string;
  mqttPort: number;
  mqttUser: string;
  mqttPass: string;
  mqttPassSaved: boolean;
  mqttPrefix: string;
  mqttDiscovery: string;
  mqttInterval: number;
  busy: boolean;
};

function emptyState(): State {
  return {
    settings: {
      name: "Philips TV",
      profile: { onboarded: false, hostname: "", accent: ACCENTS[0], theme: "cinema", audio: "auto", apps: [] },
      options: { themes: ["cinema"], audio: ["auto", "tv", "hdmi", "optical", "bluetooth"] },
      homekit: { enabled: false, pin: "", port: 0, running: false, paired: false },
    },
    apps: [],
    caps: null,
    step: 0,
    name: "",
    hostname: "",
    accent: ACCENTS[0],
    audio: "auto",
    selected: new Set(),
    token: newCode(),
    blockCloud: true,
    installHome: true,
    mqttEnabled: false,
    mqttHost: "",
    mqttPort: 1883,
    mqttUser: "",
    mqttPass: "",
    mqttPassSaved: false,
    mqttPrefix: "freetitan",
    mqttDiscovery: "homeassistant",
    mqttInterval: 10,
    busy: false,
  };
}

function newCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function checkbox(label: string, value: boolean, onChange: (v: boolean) => void): HTMLElement {
  const wrap = el("label", "check");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = value;
  input.dataset.nav = "1";
  input.addEventListener("change", () => onChange(input.checked));
  wrap.append(input, el("span", "", label));
  return wrap;
}

let state: State = emptyState();
let focusables: HTMLElement[] = [];
let focusIndex = 0;

function el(tag: string, cls = "", text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, onClick: () => void, cls = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "button " + cls;
  b.textContent = label;
  b.dataset.nav = "1";
  b.addEventListener("click", onClick);
  return b;
}

function rgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function applyAccent(): void {
  const root = document.documentElement.style;
  root.setProperty("--accent", state.accent);
  root.setProperty("--accent-soft", rgba(state.accent, 0.2));
  root.setProperty("--accent-glow", rgba(state.accent, 0.45));
  root.setProperty("--accent-line", rgba(state.accent, 0.65));
}

function setError(message: string): void {
  const box = document.getElementById("error");
  if (!box) return;
  box.textContent = message;
  box.classList.toggle("is-on", message !== "");
}

function formatPin(pin: string): string {
  return pin.length === 8 ? `${pin.slice(0, 3)}-${pin.slice(3, 5)}-${pin.slice(5)}` : pin;
}

function field(
  label: string,
  value: string,
  placeholder: string,
  help: string,
  onInput: (v: string) => void,
  password = false,
): HTMLElement {
  const wrap = el("label", "field");
  wrap.append(el("span", "field-label", label));
  const input = document.createElement("input");
  input.type = password ? "password" : "text";
  input.value = value;
  input.placeholder = placeholder;
  input.autocomplete = password ? "new-password" : "off";
  input.spellcheck = false;
  input.dataset.nav = "1";
  input.addEventListener("input", () => {
    onInput(input.value);
    setError("");
  });
  wrap.append(input);
  wrap.append(el("span", "field-help", help));
  return wrap;
}

function stepWelcome(): HTMLElement {
  const sec = el("section", "step step-welcome");
  sec.append(el("h1", "title", state.settings.profile.onboarded ? "Personalise FreeTitan" : "Welcome to FreeTitan"));
  sec.append(el("p", "lede", "Set up your TV in six short steps. You can change every choice later."));
  sec.append(
    el(
      "p",
      "wip-note",
      "Work in progress: FreeTitan is experimental. Some features may not work yet, and app banners are placeholders while custom apps and official artwork are being worked on.",
    ),
  );
  const fields = el("div", "fields");
  fields.append(field("TV name", state.name, "Philips TV", "Shown on the dashboard and to Home Assistant.", (v) => (state.name = v)));
  fields.append(
    field("Network name", state.hostname, "living-room", "Optional. Letters, digits and dashes; no spaces.", (v) => (state.hostname = v)),
  );
  sec.append(fields);
  sec.append(el("p", "hint", "Typing with a remote is slow. Open http://<TV-IP>:8088/setup/ on your phone for a real keyboard."));
  return sec;
}

function stepColour(): HTMLElement {
  const sec = el("section", "step step-colour");
  sec.append(el("h1", "title", "Pick a colour"));
  sec.append(el("p", "lede", "Use this colour for the brand mark and selected controls."));
  const grid = el("div", "swatches");
  for (const colour of ACCENTS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (colour.toLowerCase() === state.accent.toLowerCase() ? " is-selected" : "");
    b.style.setProperty("--swatch", colour);
    b.dataset.nav = "1";
    b.setAttribute("aria-label", "Use " + colour);
    b.addEventListener("click", () => {
      state.accent = colour;
      applyAccent();
      for (const other of grid.querySelectorAll<HTMLElement>(".swatch")) {
        other.classList.toggle("is-selected", other === b);
      }
    });
    grid.append(b);
  }
  sec.append(grid);
  const preview = el("div", "preview");
  preview.append(el("span", "preview-dot"));
  preview.append(el("span", "preview-label", "FreeTitan"));
  preview.append(el("span", "preview-date", "Tue, 22 Dec"));
  preview.append(el("span", "preview-time", "21:04"));
  sec.append(preview);
  return sec;
}

function appChoices(): AppEntry[] {
  return state.apps.filter((a) => a.id !== "tv" && !a.hidden && (a.kind === "native" || a.kind === "web"));
}

function selectedApps(): AppEntry[] {
  const byId = new Map(appChoices().map((a) => [a.id, a]));
  return Array.from(state.selected)
    .map((id) => byId.get(id))
    .filter((a): a is AppEntry => a !== undefined);
}

function dockPreviewSlot(app: AppEntry | undefined): HTMLElement {
  const slot = el("span", "dock-slot");
  if (!app) return slot;
  const fallback = el("span", "dock-fallback", (app.label.trim().charAt(0) || "?").toUpperCase());
  if (!app.icon) {
    slot.append(fallback);
    return slot;
  }
  const img = document.createElement("img");
  img.src = app.icon;
  img.alt = "";
  img.loading = "lazy";
  img.addEventListener("error", () => img.replaceWith(fallback), { once: true });
  slot.append(img);
  return slot;
}

function setDockNotice(message: string): void {
  const note = document.getElementById("dock-notice");
  if (!note) return;
  note.textContent = message;
  note.hidden = !message;
}

function renderApps(): void {
  const grid = document.getElementById("app-chips");
  if (!grid) return;
  const selected = selectedApps();
  const order = selected.map((a) => a.id);
  for (const chip of grid.querySelectorAll<HTMLElement>(".chip")) {
    const idx = order.indexOf(chip.dataset.id ?? "");
    chip.classList.toggle("is-on", idx >= 0);
    chip.setAttribute("aria-pressed", idx >= 0 ? "true" : "false");
    const badge = chip.querySelector<HTMLElement>(".chip-order");
    if (badge) {
      badge.hidden = idx < 0;
      if (!badge.hidden) badge.textContent = String(idx + 1);
    }
  }
  const previewRow = document.getElementById("dock-preview-row");
  if (previewRow) {
    previewRow.replaceChildren();
    for (let i = 0; i < 6; i++) previewRow.append(dockPreviewSlot(selected[i]));
  }
  const count = document.getElementById("app-count");
  if (count) {
    count.textContent = `${selected.length} of 6 pinned · ${appChoices().length} apps in All apps`;
  }
}

function stepApps(): HTMLElement {
  const sec = el("section", "step step-apps");
  sec.append(el("h1", "title", "Pick your dock"));
  sec.append(
    el(
      "p",
      "lede",
      "Choose up to six apps for the bottom dock. They appear in the order you pick, and every app stays in All apps.",
    ),
  );

  const preview = el("div", "dock-preview");
  const meta = el("div", "dock-preview-meta");
  meta.append(el("span", "dock-preview-label", "Pinned dock"));
  const count = el("span", "apps-count");
  count.id = "app-count";
  meta.append(count);
  const previewRow = el("div", "dock-preview-row");
  previewRow.id = "dock-preview-row";
  previewRow.setAttribute("aria-hidden", "true");
  preview.append(meta, previewRow);
  sec.append(preview);

  const choices = appChoices();
  const toolbar = el("div", "apps-toolbar");
  const tools = el("div", "row");
  tools.append(
    button(
      "Clear",
      () => {
        state.selected.clear();
        setDockNotice("");
        renderApps();
      },
      "small",
    ),
  );
  const notice = el("span", "dock-notice");
  notice.id = "dock-notice";
  notice.hidden = true;
  toolbar.append(tools, notice);
  sec.append(toolbar);
  const grid = el("div", "chips");
  grid.id = "app-chips";
  for (const app of choices) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (state.selected.has(app.id) ? " is-on" : "");
    chip.dataset.nav = "1";
    chip.dataset.id = app.id;
    chip.setAttribute("aria-pressed", state.selected.has(app.id) ? "true" : "false");
    if (app.icon) {
      const img = document.createElement("img");
      img.src = app.icon;
      img.alt = "";
      img.loading = "lazy";
      img.className = "chip-icon";
      img.addEventListener("error", () => img.remove(), { once: true });
      chip.append(img);
    }
    chip.append(el("span", "chip-label", app.label));
    const order = el("span", "chip-order");
    order.hidden = true;
    order.setAttribute("aria-hidden", "true");
    chip.append(order);
    chip.addEventListener("click", () => {
      if (state.selected.has(app.id)) {
        state.selected.delete(app.id);
        setDockNotice("");
      } else if (state.selected.size >= 6) {
        setDockNotice("Dock is full. Remove an app to add another.");
        return;
      } else {
        state.selected.add(app.id);
        setDockNotice("");
      }
      renderApps();
    });
    grid.append(chip);
  }
  if (choices.length === 0) grid.append(el("p", "hint", "No catalog apps yet. You can add them later."));
  sec.append(grid);
  return sec;
}

function stepSound(): HTMLElement {
  const sec = el("section", "step step-sound");
  sec.append(el("h1", "title", "Choose a sound output"));
  sec.append(el("p", "lede", "FreeTitan sets this on the TV when the model exposes it. Otherwise it keeps the choice as a preference."));
  const grid = el("div", "chips");
  const options = state.settings.options.audio.length ? state.settings.options.audio : ["auto", "tv", "hdmi", "optical", "bluetooth"];
  for (const output of options) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (output === state.audio ? " is-on" : "");
    chip.dataset.nav = "1";
    chip.append(el("span", "chip-label", output === "auto" ? "Automatic" : output.toUpperCase()));
    chip.addEventListener("click", () => {
      state.audio = output;
      for (const other of grid.querySelectorAll<HTMLElement>(".chip")) {
        other.classList.toggle("is-on", other === chip);
      }
    });
    grid.append(chip);
  }
  sec.append(grid);
  return sec;
}

function stepSmartHome(): HTMLElement {
  const sec = el("section", "step step-smart");
  sec.append(el("h1", "title", "Connect a smart home"));
  sec.append(
    el(
      "p",
      "lede",
      "Apple Home uses the code on the next step. For Home Assistant or another MQTT smart home, point the TV at your broker here. You can change this later in the phone remote.",
    ),
  );
  const card = el("div", "card smart-home");
  card.append(
    checkbox("Publish to an MQTT broker", state.mqttEnabled, (v) => {
      state.mqttEnabled = v;
    }),
  );
  const fields = el("div", "fields smart-fields");
  fields.append(
    field("Broker address", state.mqttHost, "192.168.1.10", "Hostname or IP of the MQTT broker.", (v) => {
      state.mqttHost = v;
      setError("");
    }),
  );
  fields.append(
    field("Port", String(state.mqttPort || 1883), "1883", "Default: 1883.", (v) => {
      state.mqttPort = Number(v) || 1883;
      setError("");
    }),
  );
  fields.append(
    field("Username", state.mqttUser, "optional", "Leave blank for an anonymous broker.", (v) => {
      state.mqttUser = v;
    }),
  );
  fields.append(
    field(
      "Password",
      "",
      state.mqttPassSaved ? "Saved password" : "optional",
      state.mqttPassSaved ? "A password is saved. Leave blank to keep it." : "Optional. Plain MQTT only.",
      (v) => {
        state.mqttPass = v;
      },
      true,
    ),
  );
  fields.append(
    field("Topic prefix", state.mqttPrefix, "freetitan", "State and command topics start with this prefix.", (v) => {
      state.mqttPrefix = v;
    }),
  );
  fields.append(
    field(
      "Discovery prefix",
      state.mqttDiscovery,
      "homeassistant",
      "Home Assistant discovery prefix. Other MQTT tools can ignore it.",
      (v) => {
        state.mqttDiscovery = v;
      },
    ),
  );
  card.append(fields);
  card.append(
    el(
      "p",
      "hint",
      "Home Assistant discovers the TV automatically. Other MQTT smart homes can read the state topic and send commands. Plain MQTT sends broker credentials unencrypted.",
    ),
  );
  sec.append(card);
  return sec;
}

function stepFinish(): HTMLElement {
  const sec = el("section", "step step-finish");
  sec.append(el("h1", "title", "Ready"));
  sec.append(el("p", "lede", "FreeTitan opens on the new Home after this step. You can change every choice later."));

  const cols = el("div", "finish-cols");
  const left = el("div", "finish-col");
  const right = el("div", "finish-col");

  const summary = el("dl", "summary");
  const add = (k: string, v: string) => {
    summary.append(el("dt", "", k));
    summary.append(el("dd", "", v));
  };
  add("Name", state.name.trim() || "Philips TV");
  add("Network name", state.hostname.trim() || "not set");
  add("Colour", state.accent);
  add("Sound", state.audio === "auto" ? "Automatic" : state.audio.toUpperCase());
  const dock = selectedApps().slice(0, 6);
  add("Dock", dock.length ? dock.map((a) => a.label).join(", ") : "none");
  add("App library", String(appChoices().length) + " apps");
  const hk = state.settings.homekit;
  const smart = [hk?.enabled && hk.pin ? "Apple Home" : "", state.mqttEnabled ? "MQTT" : ""].filter(Boolean);
  add("Smart home", smart.length ? smart.join(" + ") : "off");
  left.append(summary);

  const security = el("div", "card");
  security.append(el("h2", "section", "Access code"));
  security.append(el("p", "muted", "The TV stays signed in. Enter this code once on your phone remote."));
  const codeInput = document.createElement("input");
  codeInput.className = "code-input";
  codeInput.value = state.token;
  codeInput.inputMode = "numeric";
  codeInput.autocomplete = "off";
  codeInput.setAttribute("aria-label", "Access code");
  codeInput.addEventListener("input", () => {
    state.token = codeInput.value.trim();
  });
  security.append(codeInput);
  security.append(
    button(
      "New code",
      () => {
        state.token = newCode();
        codeInput.value = state.token;
      },
      "small",
    ),
  );
  left.append(security);

  const privacy = el("div", "card");
  privacy.append(el("h2", "section", "Privacy"));
  privacy.append(
    checkbox("Block TitanOS telemetry and ads", state.blockCloud, (v) => {
      state.blockCloud = v;
    }),
  );
  privacy.append(
    el("p", "hint", "Stops analytics, ACR, and ad-bidding requests. The Home hook keeps the cloud home off screen; turn this off if you need the stock keyboard or sign-up."),
  );
  right.append(privacy);

  const home = el("div", "card");
  home.append(el("h2", "section", "Home screen"));
  home.append(
    checkbox("Make FreeTitan the Home screen", state.installHome, (v) => {
      state.installHome = v;
    }),
  );
  home.append(el("p", "hint", "Copies the native Home page (about 150 MB) and restarts the TV. You can restore the stock Home in Settings."));
  right.append(home);

  if (hk?.enabled && hk.pin) {
    const card = el("div", "card");
    card.append(el("h2", "section", "Apple Home"));
    card.append(el("p", "muted", "In the Home app choose Add Accessory and enter this code:"));
    card.append(el("p", "code", formatPin(hk.pin)));
    if (hk.error) card.append(el("p", "hint", "HomeKit: " + hk.error));
    right.append(card);
  }

  if (state.caps) {
    right.append(el("p", "hint", "Jailbreak level " + state.caps.level + (state.caps.safe ? " · userspace ready" : "")));
  }

  cols.append(left, right);
  sec.append(cols);
  sec.append(
    el(
      "p",
      "hint",
      "Experimental preview: some features are unfinished, and app banners are placeholders while custom apps and official artwork are in progress.",
    ),
  );
  return sec;
}

function stepBody(): HTMLElement {
  switch (state.step) {
    case 0:
      return stepWelcome();
    case 1:
      return stepColour();
    case 2:
      return stepApps();
    case 3:
      return stepSound();
    case 4:
      return stepSmartHome();
    default:
      return stepFinish();
  }
}

function shell(): HTMLElement {
  const app = el("div", "shell");

  const header = el("header", "topbar");
  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark"));
  brand.append(el("span", "brand-name", "FreeTitan"));
  header.append(brand);
  const dots = el("div", "dots");
  dots.setAttribute("role", "group");
  dots.setAttribute("aria-label", "Step " + (state.step + 1) + " of " + STEPS.length);
  for (let i = 0; i < STEPS.length; i++) {
    const dot = el("span", "dot");
    if (i === state.step) dot.classList.add("is-on");
    if (i < state.step) dot.classList.add("is-done");
    dot.title = STEPS[i];
    dots.append(dot);
  }
  header.append(dots);
  app.append(header);

  const main = el("main", "main");
  main.append(stepBody());
  const error = el("div", "error");
  error.id = "error";
  main.append(error);
  app.append(main);

  const bar = el("footer", "bar");
  const left = el("div", "bar-left");
  if (state.step > 0) left.append(button("Back", () => go(state.step - 1), "ghost"));
  bar.append(left);
  const right = el("div", "bar-right");
  if (!state.settings.profile.onboarded) right.append(button("Skip for now", skip, "link"));
  const last = state.step === STEPS.length - 1;
  const primary = button(state.busy ? "Saving…" : last ? "Finish" : "Continue", next, "primary");
  primary.id = "primary";
  primary.disabled = state.busy;
  right.append(primary);
  bar.append(right);
  app.append(bar);

  return app;
}

function render(resetFocus = true): void {
  const root = document.getElementById("app");
  if (!root) return;
  root.replaceChildren(shell());
  applyAccent();
  if (state.step === 2) renderApps();
  if (resetFocus) focusIndex = 0;
  focusables = Array.from(document.querySelectorAll<HTMLElement>("[data-nav]"));
  focusIndex = Math.min(Math.max(focusIndex, 0), Math.max(focusables.length - 1, 0));
  for (const [i, f] of focusables.entries()) f.classList.toggle("is-focus", i === focusIndex);
}

function go(step: number): void {
  state.step = Math.max(0, Math.min(STEPS.length - 1, step));
  setError("");
  render();
}

function move(delta: number): void {
  if (focusables.length === 0) return;
  focusIndex = (focusIndex + delta + focusables.length) % focusables.length;
  for (const [i, f] of focusables.entries()) f.classList.toggle("is-focus", i === focusIndex);
  focusables[focusIndex].focus();
}

function next(): void {
  if (state.busy) return;
  if (state.step === 0) {
    const host = state.hostname.trim();
    if (host && !HOST_RE.test(host)) {
      setError("Network name must be letters, digits and dashes, with no spaces.");
      return;
    }
  }
  if (state.step === 4 && state.mqttEnabled) {
    const host = state.mqttHost.trim();
    if (!host) {
      setError("Enter the MQTT broker address, or turn the MQTT bridge off.");
      return;
    }
    const port = Number(state.mqttPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setError("MQTT port must be between 1 and 65535.");
      return;
    }
  }
  if (state.step === STEPS.length - 1) {
    void finish();
    return;
  }
  go(state.step + 1);
}

async function finish(): Promise<void> {
  state.busy = true;
  setError("");
  const primary = document.getElementById("primary") as HTMLButtonElement | null;
  if (primary) {
    primary.disabled = true;
    primary.textContent = "Saving…";
  }
  try {
    await claim(state.token.trim());
    await saveSettings({
      name: state.name.trim() || undefined,
      profile: {
        onboarded: true,
        hostname: state.hostname.trim() || undefined,
        accent: state.accent,
        theme: state.settings.profile.theme || "cinema",
        audio: state.audio,
        apps: Array.from(state.selected),
      },
      launcher: { block_titanos: state.blockCloud },
      mqtt: {
        enabled: state.mqttEnabled,
        host: state.mqttHost.trim(),
        port: Number(state.mqttPort) || 1883,
        user: state.mqttUser.trim(),
        ...(state.mqttPass ? { pass: state.mqttPass } : {}),
        prefix: state.mqttPrefix.trim() || "freetitan",
        discovery_prefix: state.mqttDiscovery.trim() || "homeassistant",
        interval: state.mqttInterval || 10,
      },
    });
    if (state.installHome) {
      if (primary) primary.textContent = "Installing Home…";
      await installHomeHook();
      if (primary) primary.textContent = "Restarting…";
      try {
        await rebootTV();
      } catch {
        location.replace("/");
      }
      return;
    }
    location.replace("/");
  } catch (err) {
    state.busy = false;
    if (primary) {
      primary.disabled = false;
      primary.textContent = "Finish";
    }
    setError(err instanceof Error ? err.message : String(err));
  }
}

async function skip(): Promise<void> {
  try {
    await claim(state.token.trim());
    await saveSettings({
      profile: { onboarded: true },
      launcher: { block_titanos: state.blockCloud },
    });
    location.replace("/");
  } catch (err) {
    setError(err instanceof Error ? err.message : String(err));
  }
}

function onKey(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null;
  const inField = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
  const key = event.key;
  const code = event.keyCode;
  if (
    key === "Escape" ||
    key === "Backspace" ||
    key === "BrowserBack" ||
    key === "GoBack" ||
    code === 27 ||
    code === 8
  ) {
    if (inField) (target as HTMLInputElement).blur();
    else if (state.step > 0) go(state.step - 1);
    return;
  }
  if (inField) {
    if (key === "Enter" || code === 13) {
      event.preventDefault();
      next();
    }
    return;
  }
  if (key === "Enter" || code === 13) {
    event.preventDefault();
    focusables[focusIndex]?.click();
    return;
  }
  if (key === "ArrowRight" || key === "ArrowDown" || code === 39 || code === 40) {
    event.preventDefault();
    move(1);
  } else if (key === "ArrowLeft" || key === "ArrowUp" || code === 37 || code === 38) {
    event.preventDefault();
    move(-1);
  }
}

function syncFocus(event: FocusEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const index = focusables.indexOf(target);
  if (index < 0) return;
  focusIndex = index;
  for (const [i, f] of focusables.entries()) f.classList.toggle("is-focus", i === focusIndex);
}

function mockState(start: number): State {
  const settings: Settings = {
    name: "Living Room",
    profile: {
      onboarded: false,
      hostname: "living-room",
      accent: ACCENTS[0],
      theme: "cinema",
      audio: "auto",
      apps: [],
    },
    options: {
      themes: ["cinema"],
      audio: ["auto", "tv", "hdmi", "optical", "bluetooth"],
    },
    homekit: { enabled: true, pin: "48291573", port: 51826, running: true, paired: false },
    mqtt: {
      enabled: true,
      host: "homeassistant.local",
      port: 1883,
      user: "freetitan",
      has_pass: true,
      prefix: "freetitan",
      discovery_prefix: "homeassistant",
      interval: 10,
    },
    access_code: "482915",
    launcher: { block_titanos: true },
  };
  const apps: AppEntry[] = [
    { id: "netflix", label: "Netflix", kind: "native", icon: "/icons/banner/netflix.jpg" },
    { id: "youtube", label: "YouTube", kind: "native", icon: "/icons/banner/youtube.jpg" },
    { id: "prime", label: "Prime Video", kind: "native", icon: "/icons/banner/prime.jpg" },
    { id: "disney", label: "Disney+", kind: "native", icon: "/icons/banner/disney.jpg" },
    { id: "spotify", label: "Spotify", kind: "native", icon: "/icons/banner/spotify.jpg" },
    { id: "appletv", label: "Apple TV", kind: "native", icon: "/icons/banner/appletv.jpg" },
    { id: "rakuten", label: "Rakuten TV", kind: "native", icon: "/icons/banner/rakuten.jpg" },
    { id: "crunchyroll", label: "Crunchyroll", kind: "native", icon: "/icons/banner/crunchyroll.jpg" },
    { id: "redbull", label: "Red Bull TV", kind: "native", icon: "/icons/banner/redbull.jpg" },
    { id: "plex_tv", label: "Plex", kind: "native", icon: "/icons/banner/plex_tv.jpg" },
    { id: "jellyfin_tv", label: "Jellyfin", kind: "native", icon: "/icons/banner/jellyfin_tv.jpg" },
    { id: "stremio", label: "Stremio", kind: "web", icon: "/icons/banner/stremio.jpg" },
  ];
  return {
    settings,
    apps,
    caps: { level: 3.5, safe: true, flags: { custom_nfsb_mount: true } },
    step: start,
    name: settings.name,
    hostname: settings.profile.hostname,
    accent: settings.profile.accent,
    audio: settings.profile.audio,
    selected: new Set(apps.slice(0, 6).map((a) => a.id)),
    token: settings.access_code || newCode(),
    blockCloud: true,
    installHome: true,
    mqttEnabled: true,
    mqttHost: "homeassistant.local",
    mqttPort: 1883,
    mqttUser: "freetitan",
    mqttPass: "",
    mqttPassSaved: true,
    mqttPrefix: "freetitan",
    mqttDiscovery: "homeassistant",
    mqttInterval: 10,
    busy: false,
  };
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;
  const requested = Number(new URLSearchParams(location.search).get("step") ?? "0");
  const start = Number.isFinite(requested) ? Math.max(0, Math.min(STEPS.length - 1, Math.floor(requested))) : 0;
  if (MOCK) {
    state = mockState(start);
    render();
    window.addEventListener("keydown", onKey);
    document.addEventListener("focusin", syncFocus);
    return;
  }
  root.replaceChildren(el("p", "loading", "Loading FreeTitan…"));
  try {
    const [settings, catalog, caps] = await Promise.all([getSettings(), getCatalog(), getCaps()]);
    const apps = catalog.apps.filter(
      (a) => !a.hidden && a.id !== "tv" && (a.kind === "native" || a.kind === "web"),
    );
    const chosen = settings.profile.apps.length ? settings.profile.apps : apps.map((a) => a.id);
    state = {
      settings,
      apps,
      caps,
      step: start,
      name: settings.name,
      hostname: settings.profile.hostname,
      accent: settings.profile.accent || ACCENTS[0],
      audio: settings.profile.audio || "auto",
      selected: new Set(chosen.filter((id) => apps.some((a) => a.id === id)).slice(0, 6)),
      token: settings.access_code || newCode(),
      blockCloud: settings.launcher?.block_titanos ?? true,
      installHome: true,
      mqttEnabled: settings.mqtt?.enabled ?? false,
      mqttHost: settings.mqtt?.host ?? "",
      mqttPort: settings.mqtt?.port || 1883,
      mqttUser: settings.mqtt?.user ?? "",
      mqttPass: "",
      mqttPassSaved: settings.mqtt?.has_pass ?? false,
      mqttPrefix: settings.mqtt?.prefix || "freetitan",
      mqttDiscovery: settings.mqtt?.discovery_prefix || "homeassistant",
      mqttInterval: settings.mqtt?.interval || 10,
      busy: false,
    };
    render();
    window.addEventListener("keydown", onKey);
    document.addEventListener("focusin", syncFocus);
  } catch (err) {
    root.replaceChildren(
      el("p", "loading", "Could not reach the FreeTitan daemon: " + (err instanceof Error ? err.message : String(err))),
    );
  }
}

void boot();
