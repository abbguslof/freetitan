const TOKEN_KEY = "freetitan.token";

export class Unauthorized extends Error {}

function token(): string {
  const q = new URLSearchParams(location.search).get("token");
  if (q) {
    localStorage.setItem(TOKEN_KEY, q);
    return q;
  }
  return localStorage.getItem(TOKEN_KEY) ?? "";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const tok = token();
  if (tok) headers["X-Cactarium-Token"] = tok;
  const res = await fetch(path, { headers, ...init });
  if (res.status === 401) throw new Unauthorized("Access token required");
  const body = await res.text();
  if (!res.ok) throw new Error(res.status + " " + body.trim());
  return (body ? JSON.parse(body) : undefined) as T;
}

export type Volume = { muted: boolean; current: number; min?: number; max?: number };

export type InputState = {
  type_id: number;
  name: string;
  label?: string;
  kind?: string;
  current?: boolean;
  connected?: boolean;
};

export type State = {
  version: string;
  name: string;
  tv: {
    reachable: boolean;
    paired: boolean;
    power?: string;
    screen?: string;
    model?: string;
    volume?: Volume;
    source?: { type_id: number; label: string };
    inputs?: InputState[];
  };
  mqtt?: { enabled: boolean; connected: boolean; error?: string };
  stats?: { addresses?: string[] };
};

export type FeaturedItem = { title: string; meta?: string; summary?: string };

export type AppEntry = {
  id: string;
  label: string;
  kind: string;
  target?: string;
  web?: string;
  tagline?: string;
  genre?: string;
  accent?: string;
  background?: string;
  featured?: FeaturedItem[];
  rows?: string[];
  hidden?: boolean;
  icon?: string;
};

export type ProfileBackground = {
  mode: string;
  pictures: string[];
  interval: number;
};

export type BackgroundPicture = { id: string; url: string };

export type WeatherInfo = {
  temp: number;
  unit: string;
  code: number;
  label: string;
  kind: string;
  updated: number;
};

export type WeatherResponse = {
  enabled: boolean;
  ok?: boolean;
  stale?: boolean;
  weather?: WeatherInfo;
};

export type IntegrationView = { enabled: boolean; url: string; active: boolean };

export type Settings = {
  name: string;
  profile: {
    onboarded: boolean;
    hostname: string;
    accent: string;
    theme: string;
    audio: string;
    apps: string[];
    time_format: string;
    date_format: string;
    background: ProfileBackground;
  };
  options?: {
    themes: string[];
    audio: string[];
    time_formats: string[];
    date_formats: string[];
    background_modes: string[];
    background_intervals: number[];
  };
  access_code?: string;
  launcher?: { block_titanos: boolean; weather?: { latitude: number | null; longitude: number | null } };
  homekit?: { enabled: boolean; pin: string; port: number; running: boolean; paired: boolean; error?: string };
  integrations?: {
    jellyfin: IntegrationView;
    plex: IntegrationView;
    stremio: IntegrationView;
    homeassistant: IntegrationView;
  };
};

export type Caps = { level: number; safe: boolean; flags: Record<string, boolean> };

export type Ambilight = { power?: string; mode?: string; config?: Record<string, unknown> };

export const getState = () => request<State>("/api/state");
export const getCatalog = () => request<{ apps: AppEntry[] }>("/api/catalog");
export const getSettings = () => request<Settings>("/api/settings");
export const getCaps = () => request<Caps>("/api/caps");
export const getAmbilight = () => request<Ambilight>("/api/ambilight");
export const getWeather = () => request<WeatherResponse>("/api/launcher/weather");
export const getBackgrounds = () => request<{ pictures: BackgroundPicture[] }>("/api/backgrounds");

export const launch = (id: string) =>
  request<State>("/api/launch", { method: "POST", body: JSON.stringify({ id }) });
export const setSource = (typeID: number) =>
  request<State>("/api/source", { method: "POST", body: JSON.stringify({ type_id: typeID }) });
export const setAmbilight = (body: { power?: string; mode?: string }) =>
  request<State>("/api/ambilight", { method: "POST", body: JSON.stringify(body) });
export const setAccent = (accent: string) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ profile: { accent } }) });
export const setCloudBlocked = (on: boolean) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ launcher: { block_titanos: on } }) });
export const setClock = (time_format: string, date_format: string) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ profile: { time_format, date_format } }) });
export const setBackground = (mode: string, interval: number) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ profile: { background: { mode, interval } } }) });

export type HomeHook = {
  installed: boolean;
  status: { page_copy: boolean; loader: boolean; hook_line: boolean };
};

export const getHomeHook = () => request<HomeHook>("/api/setup/home-hook");
export const homeHook = (action: "install" | "remove" | "status") =>
  request<HomeHook>("/api/setup/home-hook", { method: "POST", body: JSON.stringify({ action }) });
export const resetHome = () =>
  request<{ ok: boolean; custom_ui_removed?: string }>("/api/home/reset", { method: "POST", body: "{}" });
export const reboot = () => request<void>("/api/tv/reboot", { method: "POST", body: "{}" });
