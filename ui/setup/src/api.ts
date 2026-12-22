export type AppEntry = {
  id: string;
  label: string;
  kind: "native" | "web" | "action";
  target?: string;
  icon?: string;
  rows?: string[];
  hidden?: boolean;
};

export type Profile = {
  onboarded: boolean;
  hostname: string;
  accent: string;
  theme: string;
  audio: string;
  apps: string[];
};

export type HomeKit = {
  enabled: boolean;
  pin: string;
  port: number;
  running: boolean;
  paired: boolean;
  error?: string;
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
  name: string;
  profile: Profile;
  options: { themes: string[]; audio: string[] };
  homekit: HomeKit;
  mqtt?: MqttView;
  access_code?: string;
  launcher?: { block_titanos: boolean };
};

export type Caps = {
  level: number;
  safe: boolean;
  flags: Record<string, boolean>;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(res.status + " " + text.trim());
  }
  return (await res.json()) as T;
}

export const getSettings = () => request<Settings>("/api/settings");
export const getCatalog = () => request<{ apps: AppEntry[] }>("/api/catalog");
export const getCaps = () => request<Caps>("/api/caps");

export type SettingsPatch = {
  name?: string;
  profile: {
    onboarded?: boolean;
    hostname?: string;
    accent?: string;
    theme?: string;
    audio?: string;
    apps?: string[];
  };
  launcher?: { block_titanos: boolean };
  mqtt?: {
    enabled: boolean;
    host: string;
    port: number;
    user: string;
    pass?: string;
    prefix: string;
    discovery_prefix: string;
    interval: number;
  };
};

export const saveSettings = (patch: SettingsPatch) =>
  request<Settings>("/api/settings", {
    method: "POST",
    body: JSON.stringify(patch),
  });

export const claim = (token: string) =>
  request<Settings>("/api/setup/claim", {
    method: "POST",
    body: JSON.stringify({ token }),
  });

export const installHomeHook = () =>
  request<unknown>("/api/setup/home-hook", {
    method: "POST",
    body: JSON.stringify({ action: "install" }),
  });

export const rebootTV = () =>
  request<void>("/api/tv/reboot", { method: "POST", body: "{}" });
