import "./style.css";
import {
  clearWeather,
  getBackgrounds,
  getCatalog,
  getSettings,
  getState,
  launchById,
  pressKey,
  removeBackground,
  resetHome,
  saveBackground,
  saveMqtt,
  showDefaultHome,
  saveIntegrations,
  saveWeather,
  sendText,
  setMuted,
  setPower,
  setToken,
  setVolume,
  uploadBackground,
  Unauthorized,
  type AppEntry,
  type BackgroundPicture,
  type BackgroundPreference,
  type Integrations,
  type State,
} from "./api";

type Weather = { latitude: number | null; longitude: number | null };

type MqttConfig = {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  hasPass: boolean;
  prefix: string;
  discoveryPrefix: string;
  interval: number;
};

type Ui = {
  state: State | null;
  apps: AppEntry[];
  tokenNeeded: boolean;
  homekitPin: string;
  integrations: Integrations | null;
  privacy: boolean;
  accessCode: string;
  backgrounds: BackgroundPicture[];
  background: BackgroundPreference;
  weather: Weather;
  mqtt: MqttConfig;
};

function defaultBackground(): BackgroundPreference {
  return { mode: "builtin", pictures: [], interval: 300 };
}

function defaultMqtt(): MqttConfig {
  return {
    enabled: false,
    host: "",
    port: 1883,
    user: "",
    hasPass: false,
    prefix: "freetitan",
    discoveryPrefix: "homeassistant",
    interval: 10,
  };
}

const MOCK = new URLSearchParams(location.search).has("mock");
const ui: Ui = {
  state: null,
  apps: [],
  tokenNeeded: false,
  homekitPin: "",
  integrations: null,
  privacy: false,
  accessCode: "",
  backgrounds: [],
  background: defaultBackground(),
  weather: { latitude: null, longitude: null },
  mqtt: defaultMqtt(),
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
  input.placeholder = "Access code";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Access code");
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

function fail(err: unknown): void {
  if (err instanceof Unauthorized) {
    ui.tokenNeeded = true;
    render();
    return;
  }
  setError(err instanceof Error ? err.message : String(err));
}

function bgThumb(p: BackgroundPicture): HTMLImageElement {
  const img = document.createElement("img");
  img.className = "bg-thumb";
  img.src = p.url;
  img.alt = "";
  img.loading = "lazy";
  return img;
}

function deletePicture(p: BackgroundPicture): void {
  void (async () => {
    try {
      await removeBackground(p.id);
      ui.backgrounds = ui.backgrounds.filter((x) => x.id !== p.id);
      ui.background.pictures = ui.background.pictures.filter((x) => x !== p.id);
      render();
    } catch (err) {
      fail(err);
    }
  })();
}

function weatherCard(): HTMLElement {
  const det = document.createElement("details");
  det.className = "card conn";
  det.append(el("summary", "section", "Weather"));
  det.append(el("p", "hint", "Shows the current temperature and conditions on the TV. Open-Meteo, no account."));
  const searchRow = el("div", "conn-row");
  const query = document.createElement("input");
  query.type = "text";
  query.placeholder = "City or postcode";
  query.autocomplete = "off";
  query.setAttribute("aria-label", "City or postcode");
  const results = el("div", "stack");
  const find = button("Find", "key", () => {
    const name = query.value.trim();
    if (!name) return;
    results.replaceChildren(el("p", "hint", "Looking up…"));
    void (async () => {
      try {
        const res = await fetch(
          "https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=" +
            encodeURIComponent(name),
        );
        if (!res.ok) throw new Error("lookup failed");
        const found = (await res.json()) as {
          results?: Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }>;
        };
        results.replaceChildren();
        if (!found.results?.length) {
          results.append(el("p", "hint", "No place found. Try a nearby city."));
          return;
        }
        for (const place of found.results) {
          const row = el("div", "bg-row");
          row.append(
            el("span", "conn-label", [place.name, place.admin1, place.country].filter(Boolean).join(", ")),
            button("Use", "key", () => {
              lat.value = String(place.latitude);
              lon.value = String(place.longitude);
            }),
          );
          results.append(row);
        }
      } catch {
        results.replaceChildren(el("p", "hint", "Could not look that place up."));
      }
    })();
  });
  searchRow.append(query, find);
  det.append(searchRow, results);

  const row = el("div", "conn-row grid2");
  const lat = document.createElement("input");
  lat.type = "number";
  lat.step = "any";
  lat.placeholder = "Latitude";
  lat.inputMode = "decimal";
  lat.setAttribute("aria-label", "Latitude");
  lat.value = ui.weather.latitude?.toString() ?? "";
  const lon = document.createElement("input");
  lon.type = "number";
  lon.step = "any";
  lon.placeholder = "Longitude";
  lon.inputMode = "decimal";
  lon.setAttribute("aria-label", "Longitude");
  lon.value = ui.weather.longitude?.toString() ?? "";
  row.append(lat, lon);
  det.append(row);
  const actions = el("div", "row small");
  actions.append(
    button("Save weather", "primary", () => {
      const a = Number(lat.value);
      const b = Number(lon.value);
      if (lat.value.trim() === "" || lon.value.trim() === "" ||
          !Number.isFinite(a) || !Number.isFinite(b) || a < -90 || a > 90 || b < -180 || b > 180) {
        setError("Enter a latitude (-90..90) and longitude (-180..180).");
        return;
      }
      void (async () => {
        try {
          await saveWeather(a, b);
          await boot();
        } catch (err) {
          fail(err);
        }
      })();
    }),
    button("Hide weather", "key", () => {
      void (async () => {
        try {
          await clearWeather();
          await boot();
        } catch (err) {
          fail(err);
        }
      })();
    }),
  );
  det.append(actions);
  det.append(el("p", "hint", "Find decimal coordinates in your phone's map app."));
  return det;
}

function backgroundCard(): HTMLElement {
  const det = document.createElement("details");
  det.className = "card conn";

  det.append(el("summary", "section", "Background"));
  det.append(el("p", "hint", "Shown behind FreeTitan. Add JPEG or PNG photos from this phone."));

  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.multiple = true;
  input.className = "file";
  input.setAttribute("aria-label", "Add background pictures");
  input.addEventListener("change", () => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    void (async () => {
      try {
        const added = await Promise.all(files.map(uploadBackground));
        ui.backgrounds.push(...added);
        for (const p of added) if (!ui.background.pictures.includes(p.id)) ui.background.pictures.push(p.id);
        if (ui.background.mode === "builtin") ui.background.mode = "order";
        render();
      } catch (err) {
        fail(err);
      }
    })();
  });
  det.append(input);

  const byId = new Map(ui.backgrounds.map((p) => [p.id, p]));
  const selected = ui.background.pictures.filter((id) => byId.has(id));
  if (selected.length !== ui.background.pictures.length) ui.background.pictures = selected;

  for (let i = 0; i < selected.length; i++) {
    const p = byId.get(selected[i])!;
    const row = el("div", "bg-row");
    row.append(bgThumb(p), el("span", "conn-label", "Photo " + (i + 1)));
    const up = button("↑", "key", () => {
      [ui.background.pictures[i - 1], ui.background.pictures[i]] = [ui.background.pictures[i], ui.background.pictures[i - 1]];
      render();
    });
    up.disabled = i === 0;
    const down = button("↓", "key", () => {
      [ui.background.pictures[i + 1], ui.background.pictures[i]] = [ui.background.pictures[i], ui.background.pictures[i + 1]];
      render();
    });
    down.disabled = i === selected.length - 1;
    row.append(
      up,
      down,
      button("Remove", "key", () => {
        ui.background.pictures = ui.background.pictures.filter((x) => x !== p.id);
        render();
      }),
      button("Delete", "key", () => deletePicture(p)),
    );
    det.append(row);
  }

  const unselected = ui.backgrounds.filter((p) => !ui.background.pictures.includes(p.id));
  if (unselected.length) {
    det.append(el("h3", "section", "Add to rotation"));
    for (const p of unselected) {
      const row = el("div", "bg-row");
      row.append(bgThumb(p), el("span", "conn-label", "Not shown"));
      row.append(
        button("Use", "key", () => {
          ui.background.pictures.push(p.id);
          render();
        }),
        button("Delete", "key", () => deletePicture(p)),
      );
      det.append(row);
    }
  }
  if (!ui.backgrounds.length) det.append(el("p", "hint", "No pictures yet."));

  const controls = el("div", "conn-row grid2");
  const mode = document.createElement("select");
  mode.setAttribute("aria-label", "Background mode");
  for (const [value, label] of [
    ["builtin", "Built-in wallpaper"],
    ["static", "One picture"],
    ["random", "Shuffle"],
    ["order", "Rotate in order"],
  ]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    mode.append(option);
  }
  mode.value = ui.background.mode;
  mode.addEventListener("change", () => { ui.background.mode = mode.value; });
  const interval = document.createElement("select");
  interval.setAttribute("aria-label", "Background rotation interval");
  const intervalChoices: Array<[number, string]> = [
    [15, "Every 15 seconds"], [30, "Every 30 seconds"], [60, "Every minute"],
    [180, "Every 3 minutes"], [300, "Every 5 minutes"], [1800, "Every 30 minutes"], [86400, "Every day"],
  ];
  for (const [value, label] of intervalChoices) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = label;
    interval.append(option);
  }
  interval.value = String(ui.background.interval);
  interval.addEventListener("change", () => { ui.background.interval = Number(interval.value); });
  controls.append(mode, interval);
  det.append(controls);

  det.append(
    button("Save background", "primary", () => {
      const chosen = ui.background.pictures.length ? ui.background.mode : "builtin";
      void (async () => {
        try {
          await saveBackground(chosen, ui.background.interval, ui.background.pictures);
          await boot();
        } catch (err) {
          fail(err);
        }
      })();
    }),
  );
  det.append(el("p", "hint", "Shuffle picks a random photo. Rotate follows the order above."));
  return det;
}

function smartHomeCard(): HTMLElement {
  const det = document.createElement("details");
  det.className = "card conn";
  det.append(el("summary", "section", "Home Assistant & MQTT"));
  det.append(
    el(
      "p",
      "hint",
      "Home Assistant discovers the TV over MQTT. Other MQTT smart homes can read the state topic and send commands.",
    ),
  );
  const mq = ui.mqtt;
  const status = ui.state?.mqtt;
  let statusText = "MQTT bridge is off.";
  if (mq.enabled || status?.enabled) {
    statusText = status?.connected
      ? "Connected to " + (mq.host || "the broker") + ":" + mq.port + "."
      : "MQTT bridge is on, but not connected." + (status?.error ? " " + status.error : "");
  }
  det.append(el("p", "hint", statusText));

  const enabledRow = el("label", "conn-on");
  const enabled = document.createElement("input");
  enabled.type = "checkbox";
  enabled.checked = mq.enabled;
  enabled.setAttribute("aria-label", "Enable MQTT bridge");
  enabledRow.append(enabled, el("span", "", "Enable MQTT bridge"));
  det.append(enabledRow);

  const rows = el("div", "conn-row grid2");
  const host = document.createElement("input");
  host.type = "text";
  host.placeholder = "Broker address";
  host.value = mq.host;
  host.autocomplete = "off";
  host.spellcheck = false;
  host.setAttribute("aria-label", "MQTT broker address");
  const port = document.createElement("input");
  port.type = "number";
  port.min = "1";
  port.max = "65535";
  port.placeholder = "1883";
  port.value = String(mq.port || 1883);
  port.setAttribute("aria-label", "MQTT broker port");
  const user = document.createElement("input");
  user.type = "text";
  user.placeholder = "Username";
  user.value = mq.user;
  user.autocomplete = "off";
  user.spellcheck = false;
  user.setAttribute("aria-label", "MQTT username");
  const pass = document.createElement("input");
  pass.type = "password";
  pass.placeholder = mq.hasPass ? "Saved password" : "Password";
  pass.autocomplete = "new-password";
  pass.setAttribute("aria-label", "MQTT password");
  rows.append(host, port, user, pass);
  det.append(rows);

  const rows2 = el("div", "conn-row grid2");
  const prefix = document.createElement("input");
  prefix.type = "text";
  prefix.placeholder = "freetitan";
  prefix.value = mq.prefix;
  prefix.autocomplete = "off";
  prefix.spellcheck = false;
  prefix.setAttribute("aria-label", "MQTT topic prefix");
  const discovery = document.createElement("input");
  discovery.type = "text";
  discovery.placeholder = "homeassistant";
  discovery.value = mq.discoveryPrefix;
  discovery.autocomplete = "off";
  discovery.spellcheck = false;
  discovery.setAttribute("aria-label", "Home Assistant discovery prefix");
  rows2.append(prefix, discovery);
  det.append(rows2);

  const interval = document.createElement("input");
  interval.type = "number";
  interval.min = "1";
  interval.max = "3600";
  interval.placeholder = "10";
  interval.value = String(mq.interval || 10);
  interval.setAttribute("aria-label", "MQTT publish interval in seconds");
  const intervalRow = el("div", "conn-row");
  intervalRow.append(el("span", "conn-label", "Publish interval (seconds)"), interval);
  det.append(intervalRow);
  det.append(
    el(
      "p",
      "hint",
      "Topics live under " +
        (mq.prefix || "freetitan") +
        "/" +
        (ui.state?.device_id || "<device_id>") +
        "/. Plain MQTT sends broker credentials unencrypted.",
    ),
  );

  det.append(
    button("Save MQTT", "primary", () => {
      void (async () => {
        const hostValue = host.value.trim();
        const portValue = Number(port.value) || 1883;
        if (enabled.checked && !hostValue) {
          setError("Enter the MQTT broker address, or turn the MQTT bridge off.");
          return;
        }
        if (!Number.isInteger(portValue) || portValue < 1 || portValue > 65535) {
          setError("MQTT port must be between 1 and 65535.");
          return;
        }
        const patch = {
          enabled: enabled.checked,
          host: hostValue,
          port: portValue,
          user: user.value.trim(),
          ...(pass.value ? { pass: pass.value } : {}),
          prefix: prefix.value.trim() || "freetitan",
          discovery_prefix: discovery.value.trim() || "homeassistant",
          interval: Number(interval.value) || 10,
        };
        try {
          if (!MOCK) await saveMqtt(patch);
          ui.mqtt = {
            enabled: patch.enabled,
            host: patch.host,
            port: patch.port,
            user: patch.user,
            hasPass: mq.hasPass || !!pass.value,
            prefix: patch.prefix,
            discoveryPrefix: patch.discovery_prefix,
            interval: patch.interval,
          };
          if (MOCK) ui.state = { ...ui.state!, mqtt: { enabled: patch.enabled, connected: patch.enabled } };
          render();
        } catch (err) {
          fail(err);
        }
      })();
    }),
  );
  return det;
}

function defaultHomeCard(): HTMLElement {
  const det = document.createElement("details");
  det.className = "card conn";
  det.append(el("summary", "section", "Default Home"));
  det.append(
    el(
      "p",
      "hint",
      "Open the built-in Home once on the TV, or reset the Home to its defaults. A reset moves a custom UI to a backup folder.",
    ),
  );

  const actions = el("div", "row default-home-actions");
  const status = el("p", "hint");
  status.hidden = true;
  const confirm = el("div", "confirm-inline");
  confirm.hidden = true;
  confirm.append(
    el(
      "p",
      "hint",
      "Reset FreeTitan Home? This restores the default look, dock order, wallpaper, and weather. It moves any custom UI to a backup folder. You cannot undo this from the remote.",
    ),
  );
  const confirmRow = el("div", "row");
  const cancel = button("Cancel", "key", () => {
    confirm.hidden = true;
    actions.hidden = false;
    status.hidden = true;
  });
  const confirmReset = button("Reset Home", "key", () => {
    void (async () => {
      try {
        if (!MOCK) await resetHome();
        if (MOCK) {
          ui.background = defaultBackground();
          render();
        } else {
          await boot();
        }
      } catch (err) {
        fail(err);
      }
    })();
  });
  confirmRow.append(cancel, confirmReset);
  confirm.append(confirmRow);

  actions.append(
    button("Go to default Home", "key", () => {
      void (async () => {
        try {
          if (!MOCK) await showDefaultHome();
          status.textContent = MOCK ? "Preview: opened the default Home." : "Default Home opened on the TV.";
          status.hidden = false;
        } catch (err) {
          fail(err);
        }
      })();
    }),
    button("Reset default Home", "key", () => {
      actions.hidden = true;
      confirm.hidden = false;
      status.hidden = true;
    }),
  );
  det.append(actions, confirm, status);
  return det;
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
    url.setAttribute("aria-label", label + " URL");
    const toggle = el("label", "conn-on");
    const on = document.createElement("input");
    on.type = "checkbox";
    on.checked = view ? view.enabled : true;
    on.setAttribute("aria-label", label + " enabled");
    toggle.append(on, el("span", "", "On"));
    row.append(url, toggle);
    det.append(row);
    rows.push({ key, url, on });
  }

  const privacyRow = el("label", "conn-on");
  const cloud = document.createElement("input");
  cloud.type = "checkbox";
  cloud.checked = ui.privacy;
  cloud.setAttribute("aria-label", "Block TitanOS telemetry and ads");
  privacyRow.append(cloud, el("span", "", "Block TitanOS telemetry and ads"));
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
  brand.append(el("span", "brand-mark"), el("span", "brand-name", "FreeTitan"));
  header.append(brand);
  const status = el("div", "status");
  const statusText = el("span", "");
  statusText.id = "status-text";
  status.append(statusText);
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
  for (const [label, key, name] of [
    ["⏮", "Rewind", "Rewind"],
    ["⏯", "Play", "Play or pause"],
    ["⏭", "FastForward", "Fast forward"],
    ["⏹", "Stop", "Stop"],
    ["Sources", "Sources", "Sources"],
    ["Info", "Info", "Info"],
  ] as const) {
    const b = button(label, "pill", () => void send(() => pressKey(key)));
    b.setAttribute("aria-label", name);
    media.append(b);
  }
  wrap.append(media);

  const volume = el("div", "volume");
  const down = button("–", "key", () => void send(() => setVolume(-1)));
  down.setAttribute("aria-label", "Volume down");
  volume.append(down);
  const value = el("span", "vol-value");
  value.id = "vol-value";
  volume.append(value);
  const up = button("+", "key", () => void send(() => setVolume(1)));
  up.setAttribute("aria-label", "Volume up");
  volume.append(up);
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
  wrap.append(smartHomeCard());
  wrap.append(weatherCard());
  wrap.append(backgroundCard());
  wrap.append(defaultHomeCard());

  wrap.append(el("h2", "section", "Keyboard"));
  const form = el("form", "typebar");
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Type on the TV";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Text to type on the TV");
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
  wrap.append(el("p", "hint", "Types into whichever field is focused on the TV. Accented characters and emoji use the TV's own keyboard."));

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
    version: "0.4.0",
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
    mqtt: { enabled: true, connected: true },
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
  ui.backgrounds = [];
  ui.background = defaultBackground();
  ui.weather = { latitude: 52.37, longitude: 4.9 };
  ui.mqtt = {
    enabled: true,
    host: "homeassistant.local",
    port: 1883,
    user: "freetitan",
    hasPass: true,
    prefix: "freetitan",
    discoveryPrefix: "homeassistant",
    interval: 10,
  };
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
    const [state, catalog, backgrounds] = await Promise.all([getState(), getCatalog(), getBackgrounds()]);
    ui.state = state;
    ui.apps = catalog.apps.filter((a) => !a.hidden);
    ui.backgrounds = backgrounds.pictures;
    try {
      const settings = await getSettings();
      if (settings.profile?.accent) document.documentElement.style.setProperty("--accent", settings.profile.accent);
      if (settings.homekit?.enabled) ui.homekitPin = settings.homekit.pin;
      if (settings.mqtt) {
        ui.mqtt = {
          enabled: settings.mqtt.enabled,
          host: settings.mqtt.host ?? "",
          port: settings.mqtt.port || 1883,
          user: settings.mqtt.user ?? "",
          hasPass: settings.mqtt.has_pass ?? false,
          prefix: settings.mqtt.prefix || "freetitan",
          discoveryPrefix: settings.mqtt.discovery_prefix || "homeassistant",
          interval: settings.mqtt.interval || 10,
        };
      }
      ui.integrations = settings.integrations ?? null;
      ui.privacy = settings.launcher?.block_titanos ?? false;
      ui.accessCode = settings.access_code ?? "";
      const bg = settings.profile?.background;
      ui.background = bg
        ? { mode: bg.mode, pictures: bg.pictures ?? [], interval: bg.interval }
        : defaultBackground();
      ui.weather = settings.launcher?.weather ?? { latitude: null, longitude: null };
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
