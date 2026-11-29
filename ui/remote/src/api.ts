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
};

export type AppEntry = {
  id: string;
  label: string;
  kind: string;
  target?: string;
  rows?: string[];
  hidden?: boolean;
};

export type IntegrationView = { enabled: boolean; url: string; active: boolean };
export type Integrations = {
  jellyfin: IntegrationView;
  plex: IntegrationView;
  stremio: IntegrationView;
  homeassistant: IntegrationView;
};

export type Settings = {
  profile: { accent: string };
  homekit?: { enabled: boolean; pin: string };
  integrations?: Integrations;
  access_code?: string;
  launcher?: { block_titanos: boolean };
};

export const getState = () => request<State>("/api/state");
export const getCatalog = () => request<{ apps: AppEntry[] }>("/api/catalog");
export const getSettings = () => request<Settings>("/api/settings");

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
