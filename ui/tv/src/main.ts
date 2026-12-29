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
  resetHome,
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
import { fixedGrid, focusedNode, layoutGrid, moveHorizontal, moveVertical, type Grid as FocusGrid } from "./grid";

type Data = { settings: Settings; apps: AppEntry[]; backgrounds: BackgroundPicture[]; caps: Caps; state: State; homeHook: HomeHook | null };
type Grid = FocusGrid<HTMLElement>;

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
    homeGrid.row = homeGrid.rows[0]?.nodes.length ? 0 : firstNonEmptyRow(homeGrid.rows.map((row) => row.nodes));
    homeGrid.col = 0;
    paintFocus();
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
        onboarded: true, hostname: "living-room", accent: ACCENTS[0], theme: "cinema", audio: "auto",
        apps: ["netflix", "youtube", "prime", "disney", "spotify", "appletv"],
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
      { id: "netflix", label: "Netflix", kind: "native", icon: "/icons/banner/netflix.jpg", accent: "#e50914", tagline: "Series, films, and originals.", genre: "Streaming", featured: [
        { title: "Stranger Things", meta: "Series · Sci-fi · Horror", summary: "A group of friends uncover dark secrets in Hawkins, Indiana." },
        { title: "Wednesday", meta: "Series · Comedy · Mystery", summary: "Wednesday Addams studies at Nevermore Academy and investigates a mystery." },
        { title: "Squid Game", meta: "Series · Thriller · Drama", summary: "Cash-strapped players compete in deadly children's games." },
      ] },
      { id: "youtube", label: "YouTube", kind: "native", icon: "/icons/banner/youtube.jpg", accent: "#ff0033", tagline: "Videos, music, and live streams.", genre: "Video", featured: [
        { title: "Trending", meta: "Videos · Music · Live", summary: "Popular videos and live streams from around the world." },
        { title: "Live now", meta: "Live · News · Sports", summary: "Live coverage and events from channels you follow." },
      ] },
      { id: "prime", label: "Prime Video", kind: "native", icon: "/icons/banner/prime.jpg", accent: "#00a8e1", tagline: "Films, series, and originals.", genre: "Streaming", featured: [
        { title: "The Boys", meta: "Series · Action · Drama", summary: "Superheroes abuse their powers and a team of vigilantes takes them on." },
        { title: "The Rings of Power", meta: "Series · Fantasy · Adventure", summary: "The history of Middle-earth returns to the Second Age." },
      ] },
      { id: "disney", label: "Disney+", kind: "native", icon: "/icons/banner/disney.jpg", accent: "#1f80e0", tagline: "Disney, Pixar, Marvel, Star Wars, and National Geographic.", genre: "Streaming", featured: [
        { title: "The Mandalorian", meta: "Series · Sci-fi · Western", summary: "A lone bounty hunter travels the galaxy with a mysterious child." },
        { title: "Loki", meta: "Series · Sci-fi · Adventure", summary: "The God of Mischief steps into a new timeline." },
      ] },
      { id: "spotify", label: "Spotify", kind: "native", icon: "/icons/banner/spotify.jpg", accent: "#1db954", tagline: "Music, podcasts, and playlists.", genre: "Music", featured: [
        { title: "Discover Weekly", meta: "Playlist · Music", summary: "A personal playlist built from the music you listen to." },
        { title: "Today's Top Hits", meta: "Playlist · Music", summary: "The biggest songs on Spotify right now." },
      ] },
      { id: "appletv", label: "Apple TV", kind: "native", icon: "/icons/banner/appletv.jpg", accent: "#e5e7eb", tagline: "Apple originals and films.", genre: "Streaming", featured: [
        { title: "Foundation", meta: "Series · Sci-fi · Drama", summary: "A band of exiles fights to save humanity and rebuild civilization." },
        { title: "Severance", meta: "Series · Drama · Mystery", summary: "Employees at Lumon Industries separate work memories from personal life." },
      ] },
      { id: "rakuten", label: "Rakuten TV", kind: "native", icon: "/icons/banner/rakuten.jpg", accent: "#bf0000", tagline: "Films, series, and rentals.", genre: "Streaming", featured: [
        { title: "New releases", meta: "Films · Rent or buy", summary: "Recent films and series to rent or buy from the store." },
      ] },
      { id: "crunchyroll", label: "Crunchyroll", kind: "native", icon: "/icons/banner/crunchyroll.jpg", accent: "#f47521", tagline: "Anime series, films, and simulcasts.", genre: "Anime", featured: [
        { title: "One Piece", meta: "Anime · Adventure · Fantasy", summary: "Monkey D. Luffy and his crew search for the ultimate treasure." },
      ] },
      { id: "redbull", label: "Red Bull TV", kind: "native", icon: "/icons/banner/redbull.jpg", accent: "#ffd400", tagline: "Action sports, adventure, and live events.", genre: "Sports", featured: [
        { title: "Red Bull Rampage", meta: "Event · Mountain biking", summary: "Riders take on a steep desert course built for big lines." },
      ] },
      { id: "plex_tv", label: "Plex", kind: "native", icon: "/icons/banner/plex_tv.jpg", accent: "#e5a00d", tagline: "Your media library and free channels.", genre: "Media", featured: [
        { title: "Your library", meta: "Films · Series · Music", summary: "Play media from your own Plex server on the TV." },
      ] },
      { id: "jellyfin_tv", label: "Jellyfin", kind: "native", icon: "/icons/banner/jellyfin_tv.jpg", accent: "#00a4dc", tagline: "Your open-source media server.", genre: "Media" },
      { id: "hbomax", label: "HBO Max", kind: "native", icon: "/icons/banner/hbomax.jpg", accent: "#6f3ff5", tagline: "HBO originals, films, and series.", genre: "Streaming", featured: [
        { title: "House of the Dragon", meta: "Series · Fantasy · Drama", summary: "The Targaryen civil war begins two centuries before Game of Thrones." },
      ] },
      { id: "paramount", label: "Paramount+", kind: "native", icon: "/icons/banner/paramount.jpg", accent: "#0064ff", tagline: "Paramount originals, films, and live TV.", genre: "Streaming" },
      { id: "twitch", label: "Twitch", kind: "native", icon: "/icons/banner/twitch.jpg", accent: "#9146ff", tagline: "Live streams, gaming, and chat.", genre: "Live" },
      { id: "deezer", label: "Deezer", kind: "native", icon: "/icons/banner/deezer.jpg", accent: "#a238ff", tagline: "Music, podcasts, and playlists.", genre: "Music" },
      { id: "tidal", label: "Tidal", kind: "native", icon: "/icons/banner/tidal.jpg", accent: "#00d2d3", tagline: "High-fidelity music and videos.", genre: "Music" },
      { id: "youtube_music", label: "YouTube Music", kind: "native", icon: "/icons/banner/youtube_music.jpg", accent: "#ff0033", tagline: "Songs, videos, and live sets.", genre: "Music" },
      { id: "kodi", label: "Kodi", kind: "native", icon: "/icons/banner/kodi.jpg", accent: "#17b2e5", tagline: "Your local media player.", genre: "Media", hidden: true },
      { id: "stremio", label: "Stremio", kind: "web", icon: "/icons/banner/stremio.jpg", accent: "#7b5cff", tagline: "Streaming add-ons in the browser.", genre: "Media" },
      { id: "homeassistant", label: "Home Assistant", kind: "web", icon: "/icons/banner/homeassistant.jpg", accent: "#41bdf5", tagline: "Your smart home dashboard.", genre: "Home" },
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
      mqtt: { enabled: true, connected: true },
    },
  };
}

let data: Data = emptyData();
let homeGrid: Grid = { rows: [], row: 0, col: 0 };
let overlayGrid: Grid | null = null;
let overlayFixedGrid = false;
let overlayGridTimer = 0;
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

function toast(message: string, bad = false, ms = 3200): void {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.className = "toast on" + (bad ? " bad" : "");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    if (toastEl) toastEl.className = "toast";
  }, ms);
}

// Server pages (/admin/, /remote/) are for a phone or computer. In the TV home
// frame the page origin is localhost, so show the TV's LAN address instead of
// navigating the home frame.
function openServerPage(path: string): void {
  closeOverlay();
  if (!IN_FRAME) {
    window.open(location.origin + path, "_blank", "noopener");
    return;
  }
  const address = data.state.stats?.addresses?.[0] || "<TV IP>";
  const host = address.includes(":") ? "[" + address + "]" : address;
  const port = location.port ? ":" + location.port : "";
  toast("Open http://" + host + port + path + " on your phone or computer", false, 10000);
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

const ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
const ICON_INPUTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h10M14 9l3 3-3 3"/></svg>';
const ICON_MORE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>';

let featureTimer: number | undefined;
let featureIndex = 0;
let featureApp: AppEntry | null = null;
let heroAppId = "";

function accentInk(hex: string): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return "#fff";
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#05060a" : "#fff";
}

function applyAccentTint(node: HTMLElement, app: AppEntry): void {
  if (!app.accent) return;
  node.style.setProperty("--tile-accent-bg", rgba(app.accent, 0.3));
  node.style.setProperty("--tile-accent-fg", accentInk(app.accent));
}

function appTile(app: AppEntry, cls: string): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.dataset.focus = "1";
  b.dataset.app = app.id;
  b.setAttribute("aria-label", app.label + (app.kind === "web" ? ", web app" : ", app"));
  if (app.icon) b.classList.add("has-icon");
  applyAccentTint(b, app);
  b.append(appIcon(app));
  if (!cls.includes("pinned-tile")) b.append(el("span", "tile-label", app.label));
  b.addEventListener("click", () => void launchApp(app));
  return b;
}

function launchableApps(): AppEntry[] {
  return data.apps.filter((a) => !a.hidden && a.kind !== "action" && a.id !== "tv");
}

function orderedApps(includeTV: boolean): AppEntry[] {
  const all = data.apps.filter((a) => !a.hidden && a.kind !== "action" && (includeTV || a.id !== "tv"));
  const chosen = data.settings.profile.apps ?? [];
  if (!chosen.length) return all;
  const byId = new Map(all.map((a) => [a.id, a]));
  const picked = chosen.map((id) => byId.get(id)).filter((a): a is AppEntry => a !== undefined);
  return picked.length ? picked : all;
}

function pinnedApps(): AppEntry[] {
  return orderedApps(false).slice(0, 6);
}

function libraryApps(): AppEntry[] {
  const preferred = orderedApps(false);
  const chosen = new Set(preferred.map((a) => a.id));
  const rest = launchableApps().filter((a) => !chosen.has(a.id));
  return [...preferred, ...rest];
}

function findApp(id: string): AppEntry | undefined {
  return data.apps.find((a) => a.id === id);
}

function stopFeatureCycle(): void {
  if (featureTimer !== undefined) {
    window.clearInterval(featureTimer);
    featureTimer = undefined;
  }
}

function renderFeature(items: NonNullable<AppEntry["featured"]>, app: AppEntry): void {
  const item = items[featureIndex % items.length];
  const appName = document.getElementById("hero-app-name");
  const title = document.getElementById("hero-title");
  const meta = document.getElementById("hero-meta");
  const summary = document.getElementById("hero-summary");
  const dots = document.getElementById("feature-dots");
  if (appName) appName.textContent = app.label;
  if (title) title.textContent = item.title || app.label;
  if (meta) meta.textContent = item.meta || "";
  if (meta) meta.hidden = !item.meta;
  if (summary) summary.textContent = item.summary || "";
  if (summary) summary.hidden = !item.summary;
  if (dots) {
    dots.hidden = items.length < 2;
    dots.replaceChildren();
    for (let i = 0; i < items.length; i++) dots.append(el("span", "feature-dot" + (i === featureIndex ? " on" : "")));
  }
}

function renderDefaultHero(): void {
  stopFeatureCycle();
  heroAppId = "";
  featureApp = null;
  const def = document.getElementById("hero-default");
  const appBox = document.getElementById("hero-app");
  if (def) def.hidden = false;
  if (appBox) appBox.hidden = true;
  const bgApp = document.querySelector<HTMLElement>(".bg-app");
  if (bgApp) bgApp.classList.remove("on");
  const name = document.getElementById("tv-name");
  if (name) name.textContent = data.settings.name || "FreeTitan";
}

function renderHero(app: AppEntry): void {
  const def = document.getElementById("hero-default");
  const appBox = document.getElementById("hero-app");
  if (!def || !appBox) return;
  def.hidden = true;
  appBox.hidden = false;
  heroAppId = app.id;
  featureApp = app;
  const bgApp = document.querySelector<HTMLElement>(".bg-app");
  if (bgApp) {
    if (app.background) {
      bgApp.style.backgroundImage = `url("${app.background}")`;
      bgApp.classList.add("on");
    } else {
      bgApp.classList.remove("on");
      bgApp.style.backgroundImage = "";
    }
  }
  stopFeatureCycle();
  const items = app.featured ?? [];
  if (items.length) {
    featureIndex = 0;
    renderFeature(items, app);
    featureTimer = window.setInterval(() => {
      if (!featureApp || featureApp.id !== app.id) return;
      featureIndex = (featureIndex + 1) % items.length;
      renderFeature(items, app);
    }, 6000);
  } else {
    const appName = document.getElementById("hero-app-name");
    const title = document.getElementById("hero-title");
    const meta = document.getElementById("hero-meta");
    const summary = document.getElementById("hero-summary");
    const dots = document.getElementById("feature-dots");
    if (appName) appName.textContent = app.genre || (app.kind === "web" ? "Web app" : "App");
    if (title) title.textContent = app.label;
    if (meta) {
      meta.textContent = app.tagline || "";
      meta.hidden = !app.tagline;
    }
    if (summary) summary.hidden = true;
    if (dots) dots.hidden = true;
  }
}

function toolButton(label: string, action: string, icon: string, onClick: () => void): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tool-btn";
  b.dataset.focus = "1";
  b.dataset.action = action;
  b.setAttribute("aria-label", label);
  const iconWrap = el("span", "tool-icon");
  iconWrap.innerHTML = icon;
  b.append(iconWrap, el("span", "", label));
  b.addEventListener("click", onClick);
  return b;
}

function home(): HTMLElement {
  const wrap = el("div", "home");
  const bg = el("div", "bg");
  bg.append(el("div", "bg-image"), el("div", "bg-app"));
  wrap.append(bg);

  const heroScreen = el("section", "hero-screen");
  const top = el("header", "topbar");
  const brandGroup = el("div", "brand-group");
  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark"), el("span", "wordmark", "FreeTitan"));
  const weatherChip = el("div", "weather");
  weatherChip.id = "weather";
  weatherChip.hidden = true;
  brandGroup.append(brand, weatherChip);

  const capsule = el("div", "clock-capsule");
  const clock = el("div", "clockbox");
  const date = el("div", "date");
  date.id = "date";
  const time = el("div", "time");
  time.id = "time";
  clock.append(date, time);
  capsule.append(clock);
  top.append(brandGroup, capsule);
  heroScreen.append(top);

  const hero = el("section", "hero");
  const heroDefault = el("div", "hero-default");
  heroDefault.id = "hero-default";
  heroDefault.append(el("h1", "tv-name", data.settings.name || "FreeTitan"));
  const sub = el("p", "sub");
  sub.id = "sub";
  heroDefault.append(sub);

  const heroApp = el("div", "hero-app");
  heroApp.id = "hero-app";
  heroApp.hidden = true;
  const heroAppName = el("p", "hero-app-name");
  heroAppName.id = "hero-app-name";
  const heroTitle = el("h1", "hero-title");
  heroTitle.id = "hero-title";
  const heroMeta = el("p", "hero-meta");
  heroMeta.id = "hero-meta";
  const heroSummary = el("p", "hero-summary");
  heroSummary.id = "hero-summary";
  const featureDots = el("div", "feature-dots");
  featureDots.id = "feature-dots";
  heroApp.append(heroAppName, heroTitle, heroMeta, heroSummary, featureDots);
  hero.append(heroDefault, heroApp);
  heroScreen.append(hero);

  const pinned = pinnedApps();
  const pinnedCard = el("section", "pinned");
  pinnedCard.setAttribute("aria-label", "Pinned apps");
  const pinnedRow = el("div", "pinned-grid");
  pinnedRow.id = "pinned-row";
  if (pinned.length) {
    for (const app of pinned) pinnedRow.append(appTile(app, "pinned-tile"));
  } else {
    pinnedRow.append(el("p", "empty", "No pinned apps yet. Choose apps in Settings or the first-run wizard."));
  }
  pinnedCard.append(pinnedRow);
  heroScreen.append(pinnedCard);
  wrap.append(heroScreen);

  const library = el("section", "library");
  const head = el("div", "library-head");
  const heading = el("div", "library-heading");
  heading.append(el("h2", "library-title", "All apps"));
  const all = libraryApps();
  const count = el("span", "library-count", all.length + (all.length === 1 ? " app" : " apps"));
  count.id = "library-count";
  heading.append(count);
  const actions = el("div", "library-actions");
  actions.id = "library-actions";
  actions.append(
    toolButton("Search", "search", ICON_SEARCH, openSearch),
    toolButton("Inputs", "inputs", ICON_INPUTS, openInputs),
    toolButton("More", "more", ICON_MORE, openMore),
  );
  head.append(heading, actions);
  const grid = el("div", "library-grid");
  grid.id = "all-apps-grid";
  if (all.length) {
    for (const app of all) grid.append(appTile(app, "library-tile"));
  } else {
    grid.append(el("p", "empty", "No apps yet. Add connections from the phone remote."));
  }
  library.append(head, grid);
  wrap.append(library);
  return wrap;
}

function activeGrid(): Grid {
  return overlayGrid ?? homeGrid;
}

function paintFocus(): void {
  for (const node of document.querySelectorAll<HTMLElement>(".focus")) node.classList.remove("focus");
  const grid = activeGrid();
  const node = focusedNode(grid);
  if (!node) return;
  node.classList.add("focus");
  node.focus({ preventScroll: true });
  const homeEl = document.querySelector<HTMLElement>(".home");
  if (!overlayGrid && homeEl && node.closest(".hero-screen")) homeEl.scrollTo({ top: 0, behavior: "auto" });
  else node.scrollIntoView({ block: "nearest", inline: "nearest" });
  const appId = node.dataset.app;
  if (appId) {
    const app = findApp(appId);
    if (app) renderHero(app);
  } else if (!overlayGrid) {
    renderDefaultHero();
  }
}

function firstNonEmptyRow(rows: HTMLElement[][]): number {
  for (let i = 0; i < rows.length; i++) if (rows[i].length) return i;
  return 0;
}

function buildHomeGrid(): void {
  const pinned = Array.from(document.querySelectorAll<HTMLElement>("#pinned-row [data-focus]"));
  const tools = Array.from(document.querySelectorAll<HTMLElement>("#library-actions [data-focus]"));
  const gridTiles = Array.from(document.querySelectorAll<HTMLElement>("#all-apps-grid [data-focus]"));
  const rows: HTMLElement[][] = [pinned, tools];
  for (let i = 0; i < gridTiles.length; i += 6) rows.push(gridTiles.slice(i, i + 6));
  if (rows.length === 2 && !pinned.length && !gridTiles.length) rows.push([]);
  const start = pinned.length ? 0 : firstNonEmptyRow(rows);
  homeGrid = { ...fixedGrid(rows), row: start };
}

function moveFocus(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void {
  const grid = activeGrid();
  if (dy !== 0) moveVertical(grid, dy);
  if (dx !== 0) moveHorizontal(grid, dx);
  paintFocus();
}

// overlayLayout reads the D-pad grid from the rendered sheet. Settings columns
// count as columns only while the stylesheet shows them side by side.
function overlayLayout(sheet: HTMLElement): Grid {
  const columns = Array.from(sheet.querySelectorAll<HTMLElement>(".settings-col"));
  const sideBySide = new Set(columns.map((column) => Math.round(column.getBoundingClientRect().left))).size > 1;
  const nodes = Array.from(sheet.querySelectorAll<HTMLElement>("[data-focus]"));
  return layoutGrid(
    nodes.map((node) => ({
      node,
      box: node.getBoundingClientRect(),
      column: sideBySide ? columns.findIndex((column) => column.contains(node)) + 1 : 0,
    })),
  );
}

function closeOverlay(): void {
  if (overlayEl) overlayEl.remove();
  overlayEl = null;
  overlayGrid = null;
  overlayFixedGrid = false;
  paintFocus();
}

function scheduleOverlayGridRefresh(): void {
  window.clearTimeout(overlayGridTimer);
  overlayGridTimer = window.setTimeout(() => {
    if (!overlayEl || overlayFixedGrid) return;
    const focused = document.activeElement instanceof HTMLElement && overlayEl.contains(document.activeElement) ? document.activeElement : undefined;
    syncOverlayFocus(focused);
  }, 150);
}

function syncOverlayFocus(preferred?: HTMLElement): void {
  if (!overlayEl) return;
  const prev = overlayGrid;
  overlayGrid = overlayLayout(overlayEl);
  if (preferred) {
    for (let r = 0; r < overlayGrid.rows.length; r++) {
      const c = overlayGrid.rows[r].nodes.indexOf(preferred);
      if (c >= 0) {
        overlayGrid.row = r;
        overlayGrid.col = c;
        break;
      }
    }
  } else if (prev) {
    overlayGrid.row = Math.min(prev.row, Math.max(overlayGrid.rows.length - 1, 0));
    overlayGrid.col = Math.min(prev.col, Math.max((overlayGrid.rows[overlayGrid.row]?.nodes.length ?? 1) - 1, 0));
  }
  paintFocus();
}

function openOverlay(title: string, body: HTMLElement, subtitle?: string): void {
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
  overlayFixedGrid = false;
  overlayGrid = overlayLayout(sheet);
  paintFocus();
}

function openSearch(): void {
  const body = el("div", "search-body");
  const input = document.createElement("input");
  input.type = "search";
  input.className = "search-input";
  input.placeholder = "Search apps, genres, or shows";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.dataset.focus = "1";
  input.setAttribute("aria-label", "Search apps");
  const list = el("div", "search-list");
  body.append(input, list);
  let results: AppEntry[] = [];

  const syncGrid = () => {
    if (!overlayEl) return;
    const nodes = Array.from(overlayEl.querySelectorAll<HTMLElement>("[data-focus]"));
    overlayGrid = fixedGrid(nodes.map((n) => [n]));
  };

  const renderResults = () => {
    const q = input.value.trim().toLowerCase();
    const apps = libraryApps();
    results = q
      ? apps.filter((a) => {
          const text = [a.label, a.genre || "", a.tagline || "", ...(a.featured || []).map((f) => f.title)].join(" ").toLowerCase();
          return text.includes(q);
        })
      : apps;
    list.replaceChildren();
    for (const app of results.slice(0, 40)) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "search-result";
      row.dataset.focus = "1";
      row.append(appIcon(app));
      const text = el("span", "result-text");
      text.append(el("span", "result-label", app.label));
      text.append(el("span", "result-meta", [app.genre, app.tagline].filter(Boolean).join(" · ") || (app.kind === "web" ? "Web app" : "App")));
      row.append(text);
      row.addEventListener("click", () => {
        closeOverlay();
        void launchApp(app);
      });
      list.append(row);
    }
    if (!results.length) list.append(el("p", "search-empty", "No apps match that search."));
    syncGrid();
  };

  input.addEventListener("input", () => {
    renderResults();
    input.focus();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      if (results[0]) {
        closeOverlay();
        void launchApp(results[0]);
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      const first = overlayEl?.querySelector<HTMLElement>(".search-result");
      const row = overlayGrid && first ? overlayGrid.rows.findIndex((r) => r.nodes[0] === first) : -1;
      if (overlayGrid && row >= 0) {
        overlayGrid.row = row;
        overlayGrid.col = 0;
        paintFocus();
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeOverlay();
    }
  });

  openOverlay("Search", body, "Search the full app library.");
  overlayFixedGrid = true;
  renderResults();
  input.focus();
}

function openMore(): void {
  const body = el("div", "more-body");
  const hiddenApps = data.apps.filter((a) => a.hidden && a.kind !== "action" && a.id !== "tv");
  if (hiddenApps.length) {
    body.append(el("h3", "more-title", "Hidden apps"));
    const grid = el("div", "app-grid");
    for (const app of hiddenApps) {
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
    body.append(grid);
  }
  body.append(el("h3", "more-title", "TV tools"));
  const tools = el("div", "app-grid");
  const addTool = (label: string, onClick: () => void) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "app-card";
    card.dataset.focus = "1";
    card.append(el("span", "mono", label.slice(0, 1).toUpperCase()));
    card.append(el("span", "app-name", label));
    card.addEventListener("click", onClick);
    tools.append(card);
  };
  addTool("Inputs", () => { closeOverlay(); openInputs(); });
  addTool("Ambilight", () => { closeOverlay(); openAmbilight(); });
  addTool("Settings", () => { closeOverlay(); openSettings(); });
  for (const [label, path] of [["Server settings", "/admin/"], ["Phone remote", "/remote/"]]) {
    addTool(label, () => openServerPage(path));
  }
  body.append(tools);
  openOverlay("More", body, hiddenApps.length ? "Hidden apps and TV tools." : "TV tools. Set hidden in catalog.json to keep an app here.");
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
  openOverlay("Inputs", grid, "The TV's own inputs.");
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
  openOverlay("Ambilight", body);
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

  const resetGroup = el("section", "setting-group");
  resetGroup.append(el("h3", "group-title", "Default Home"));
  resetGroup.append(
    el("p", "hint", "Open the built-in Home once, or reset the Home to its defaults. A reset moves a custom UI to a backup folder."),
  );
  const goButton = button("Go to default Home", "chip", goToDefaultHome);
  const resetButton = button("Reset default Home", "chip danger", () => showResetConfirm());
  const resetActions = el("div", "confirm-actions");
  resetActions.append(goButton, resetButton);
  const confirmBox = el("div", "confirm-box");
  confirmBox.hidden = true;
  confirmBox.append(
    el(
      "p",
      "confirm-text",
      "Reset FreeTitan Home? This restores the default look, dock order, wallpaper, and weather. It moves any custom UI to a backup folder. You cannot undo this from the TV.",
    ),
  );
  const confirmActions = el("div", "confirm-actions");
  const cancelButton = button("Cancel", "chip", () => cancelResetConfirm());
  const confirmButton = button("Reset Home", "chip danger", () => void resetDefaultHome());
  confirmActions.append(cancelButton, confirmButton);
  confirmBox.append(confirmActions);
  resetGroup.append(resetActions, confirmBox);
  left.append(resetGroup);

  const mqtt = data.state.mqtt;
  const smartGroup = el("section", "setting-group");
  smartGroup.append(el("h3", "group-title", "Home Assistant & MQTT"));
  if (mqtt?.enabled) {
    smartGroup.append(
      el(
        "p",
        "hint",
        mqtt.connected
          ? "Connected. Home Assistant discovers the TV; other MQTT hubs can use the same topics."
          : "MQTT bridge is on, but the broker is not connected." + (mqtt.error ? " " + mqtt.error : ""),
      ),
    );
  } else {
    smartGroup.append(
      el("p", "hint", "MQTT bridge is off. Set a broker in the phone remote under Home Assistant & MQTT."),
    );
  }
  left.append(smartGroup);

  function showResetConfirm(): void {
    resetActions.hidden = true;
    confirmBox.hidden = false;
    syncOverlayFocus(cancelButton);
  }

  function cancelResetConfirm(): void {
    confirmBox.hidden = true;
    resetActions.hidden = false;
    syncOverlayFocus(resetButton);
  }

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
  for (const [label, path] of [["Phone remote", "/remote/"], ["Server settings", "/admin/"]]) {
    links.append(button(label, "chip", () => openServerPage(path)));
  }
  panel.append(links);
  right.append(panel);

  body.append(left, right);
  openOverlay("Settings", body);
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

function goToDefaultHome(): void {
  if (MOCK) {
    toast("Preview mode: opening default Home");
    return;
  }
  const target = location.pathname.startsWith("/launcher") ? "/launcher?default=1" : "/?default=1";
  location.href = target;
}

async function resetDefaultHome(): Promise<void> {
  if (MOCK) {
    data.settings.profile.accent = ACCENTS[0];
    data.settings.profile.time_format = "24h";
    data.settings.profile.date_format = "long";
    data.settings.profile.apps = [];
    data.settings.profile.background = { mode: "builtin", pictures: [], interval: 300 };
    if (data.settings.launcher) data.settings.launcher.weather = { latitude: null, longitude: null };
    closeOverlay();
    render();
    toast("Preview mode: default Home reset");
    return;
  }
  try {
    await resetHome();
    data.settings = await getSettings();
    data.backgrounds = (await getBackgrounds()).pictures;
    accentVars(data.settings.profile.accent || ACCENTS[0]);
    closeOverlay();
    render();
    toast("Default Home reset");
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
  if (heroAppId === "") {
    const name = document.getElementById("tv-name");
    if (name) name.textContent = data.settings.name || "FreeTitan";
  }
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
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
    if (key === "Escape" && overlayGrid) {
      event.preventDefault();
      closeOverlay();
    }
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
    focusedNode(activeGrid())?.click();
  }
}

function render(): void {
  const root = document.getElementById("app");
  if (!root) return;
  stopFeatureCycle();
  heroAppId = "";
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
  window.addEventListener("resize", scheduleOverlayGridRefresh);
  if (document.fonts && document.fonts.ready) void document.fonts.ready.then(() => scheduleOverlayGridRefresh());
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
  else if (overlay === "apps") openMore();
  else if (overlay === "search") openSearch();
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
