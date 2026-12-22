const TOKEN_KEY = "freetitan.token";

export class Unauthorized extends Error {}

export function setToken(token: string): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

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

export type State = {
  version: string;
  name: string;
  device_id: string;
  tv: {
    reachable: boolean;
    paired: boolean;
    error?: string;
    model?: string;
    power?: string;
    screen?: string;
    volume?: Volume;
  };
  mqtt?: { enabled: boolean; connected: boolean; error?: string };
};

export type AppEntry = {
  id: string;
  label: string;
  kind: string;
  target?: string;
  rows?: string[];
  hidden?: boolean;
  icon?: string;
};

export type BackgroundPicture = { id: string; url: string };
export type BackgroundPreference = { mode: string; pictures: string[]; interval: number };

export type IntegrationView = { enabled: boolean; url: string; active: boolean };
export type Integrations = {
  jellyfin: IntegrationView;
  plex: IntegrationView;
  stremio: IntegrationView;
  homeassistant: IntegrationView;
};

export type MqttView = {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  has_pass: boolean;
  prefix: string;
  discovery_prefix: string;
  interval: number;
};

export type Settings = {
  profile: { accent: string; time_format?: string; date_format?: string; background?: BackgroundPreference };
  homekit?: { enabled: boolean; pin: string };
  mqtt?: MqttView;
  integrations?: Integrations;
  access_code?: string;
  launcher?: {
    block_titanos: boolean;
    weather?: { latitude: number | null; longitude: number | null };
  };
};

export const getState = () => request<State>("/api/state");
export const getCatalog = () => request<{ apps: AppEntry[] }>("/api/catalog");
export const getSettings = () => request<Settings>("/api/settings");
export const getBackgrounds = () => request<{ pictures: BackgroundPicture[] }>("/api/backgrounds");

export const pressKey = (key: string) =>
  request<void>("/api/key", { method: "POST", body: JSON.stringify({ key }) });
export const setPower = (state: string) =>
  request<void>("/api/power", { method: "POST", body: JSON.stringify({ state }) });
export const setVolume = (step: number) =>
  request<void>("/api/volume", { method: "POST", body: JSON.stringify({ step }) });
export const setMuted = (muted: boolean) =>
  request<void>("/api/volume", { method: "POST", body: JSON.stringify({ muted }) });
export const sendText = (text: string) =>
  request<void>("/api/text", { method: "POST", body: JSON.stringify({ text }) });
export const launchById = (id: string) =>
  request<void>("/api/launch", { method: "POST", body: JSON.stringify({ id }) });

export type IntegrationsPatch = {
  integrations: Record<string, { enabled: boolean; url: string }>;
  launcher?: { block_titanos: boolean };
};

export const saveIntegrations = (patch: IntegrationsPatch) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify(patch) });

export const saveBackground = (mode: string, interval: number, pictures: string[]) =>
  request<Settings>("/api/settings", {
    method: "POST",
    body: JSON.stringify({ profile: { background: { mode, interval, pictures } } }),
  });
export const removeBackground = (id: string) =>
  request<{ pictures: BackgroundPicture[] }>("/api/backgrounds/remove", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
export const saveWeather = (latitude: number, longitude: number) =>
  request<Settings>("/api/settings", {
    method: "POST",
    body: JSON.stringify({ launcher: { weather: { latitude, longitude } } }),
  });
export const clearWeather = () =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ launcher: { weather: { clear: true } } }) });
export const showDefaultHome = () =>
  request<{ ok: boolean }>("/api/home/default", { method: "POST", body: "{}" });
export const resetHome = () =>
  request<{ ok: boolean; custom_ui_removed?: string }>("/api/home/reset", { method: "POST", body: "{}" });

export type MqttPatch = {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  pass?: string;
  prefix: string;
  discovery_prefix: string;
  interval: number;
};
export const saveMqtt = (mqtt: MqttPatch) =>
  request<Settings>("/api/settings", { method: "POST", body: JSON.stringify({ mqtt }) });

// prepareBackground turns any image the phone can decode into a max-1080p JPEG,
// so a 12 MP photo or a HEIC camera roll item uploads quickly and the TV never
// has to decode a huge picture.
async function prepareBackground(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Choose an image this phone can open."));
      img.src = url;
    });
    const scale = Math.min(1, 1920 / image.naturalWidth, 1080 / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the picture.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("Could not prepare the picture.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The upload sends the picture bytes, not JSON, so it cannot use request().
export async function uploadBackground(file: File): Promise<BackgroundPicture> {
  const blob = await prepareBackground(file);
  const headers: Record<string, string> = {};
  const tok = token();
  if (tok) headers["X-Cactarium-Token"] = tok;
  const res = await fetch("/api/backgrounds", { method: "POST", headers, body: blob });
  if (res.status === 401) throw new Unauthorized("Access token required");
  const body = await res.text();
  if (!res.ok) throw new Error(res.status + " " + body.trim());
  return JSON.parse(body) as BackgroundPicture;
}
