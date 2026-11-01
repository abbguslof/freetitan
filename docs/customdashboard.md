# GustavOS Deck: Custom TV Dashboard Specification

> **Visual direction superseded.** The approved dashboard look is
> [Dashboard design](dashboard-design.md). This document remains as an early
> technical sketch; its visual tokens, component sizes, and notification ideas
> are not the contract.

A local, zero-telemetry dashboard that combines the floating glassmorphic physics of Apple tvOS with an enthusiast HUD tailored for local streaming (Stremio), low-latency PC mirroring (Arch Linux / Moonlight), and direct ambient lighting control.

---

## 1. Design System & Visual Language

```
+-----------------------------------------------------------------------------------------+
| [Gustav's Panel]         [🟢 Arch PC: Online (0.8ms)]      [💡 Ambilight: Video Sync]  18:42 |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|   HERO SPOTLIGHT STAGE                                                                  |
|   Good evening, Gustav                                                                  |
|   DUNE: PART TWO                                                                        |
|   [4K HDR] [Dolby Atmos] [2h 46m] • "Press OK to continue"                             |
|                                                                                         |
+-----------------------------------------------------------------------------------------+
| QUICK LAUNCH DOCK (High-Radius Glass Cards)                                            |
|   +---------------+   +---------------+   +---------------+   +---------------+         |
|   |   🎬 STREMIO  |   |   🎮 ARCH PC  |   |   🖥️ HDMI 1   |   |  💡 AMBILIGHT |   ...   |
|   | Media Engine  |   |   Moonlight   |   | Direct Input  |   |  Lounge Glow  |         |
|   +---------------+   +---------------+   +---------------+   +---------------+         |
+-----------------------------------------------------------------------------------------+
| CONTINUE WATCHING (Local Stremio JSON Feed)                                             |
|   +-------+   +-------+   +-------+   +-------+   +-------+   +-------+                 |
|   | Poster|   | Poster|   | Poster|   | Poster|   | Poster|   | Poster|                 |
|   | Item 1|   | Item 2|   | Item 3|   | Item 4|   | Item 5|   | Item 6|                 |
|   +-------+   +-------+   +-------+   +-------+   +-------+   +-------+                 |
+-----------------------------------------------------------------------------------------+

```

### Visual Foundations

| Element | Specification | Implementation |
| --- | --- | --- |
| **Color Scheme** | Deep Obsidian Base (`#07080B`) | Prevents OLED/LCD panel glow bleed in dark rooms |
| **Surface Cards** | Frosted Glass (`rgba(255, 255, 255, 0.05)`) | `backdrop-filter: blur(28px); border: 1px solid rgba(255,255,255,0.1)` |
| **Focus Physics** | Specular Highlight + 1.08x Scale | `transform: scale3d(1.08, 1.08, 1.08); transition: cubic-bezier(0.18, 0.9, 0.32, 1.2)` |
| **Atmospheric Glow** | Dynamic Palette Extraction | Samples dominant poster colors and renders a 90px blurred radial gradient behind the focused tile |
| **Wallpapers** | 4K Minimal Landscapes / Abstracts | Stored locally in `/mtd_rwarea/wallpapers/`, cycling every 15 minutes with a 1.2s cross-dissolve |

---

## 2. Technical Architecture: How It Operates

The TV runs Titan OS on a Novatek NT72690 SoC utilizing a Chromium-based browser runtime (`/mtd_apexe/board/com.tpv.opera/` or Chromium 112+) for its frontend. The custom dashboard completely replaces cloud-hosted tiles (`app.titanos.tv`) without modifying read-only system partitions.

```
                     ┌──────────────────────────────────────────────┐
                     │          Philips Remote / D-Pad              │
                     └──────────────────────┬───────────────────────┘
                                            │ KeyEvents
                                            ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ FRONTEND LAYER (10-Foot UI)                                                      │
│ • Path: /mtd_rwarea/dashboard/index.html                                         │
│ • Engine: Native WebKit/Chromium Kiosk (1920x1080 Hardware Accelerated)         │
│ • Local Server: Python/Lighttpd listening on 127.0.0.1:8080                      │
└───────────────────────┬───────────────────────────────────┬──────────────────────┘
                        │ HTTP / JSON                       │ WebSocket / Events
                        ▼                                   ▼
┌───────────────────────────────────────────┐   ┌──────────────────────────────────┐
│ STREMIO DAEMON                            │   │ HARDWARE BRIDGE DAEMON           │
│ • Path: /mtd_rwarea/bin/stremio-service   │   │ • Path: /mtd_rwarea/daemon.py    │
│ • Listening: 127.0.0.1:11470              │   │ • Root Context: initrc_t         │
│ • Provides: Continue Watching, Meta       │   │ • Port: 127.0.0.1:8081           │
└───────────────────────────────────────────┘   └───────────────┬──────────────────┘
                                                                │ Direct Hardware Calls
                  ┌─────────────────────────────────────────────┼────────────────────────────┐
                  ▼                                             ▼                            ▼
┌───────────────────────────────────┐       ┌───────────────────────────────┐   ┌───────────────────────────┐
│ MOONLIGHT CLIENT                  │       │ HARDWARE VIDEO PIPELINE       │   │ AMBILIGHT CONTROLLER      │
│ Launches low-latency NVENC/AV1    │       │ Executes `/bin/idtv_switch`   │   │ Sets LED PWM registers or │
│ stream from Arch PC               │       │ directly to HDMI 1 input      │   │ drives WLED room sync UDP │
└───────────────────────────────────┘       └───────────────────────────────┘   └───────────────────────────┘

```

---

## 3. Core Component Implementation

### A. The Dashboard Frontend (`/mtd_rwarea/dashboard/index.html`)

A pure Vanilla HTML5/CSS3 application with zero external framework dependencies to ensure a locked 60 fps rendering loop on ARM64.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Gustav's Panel</title>
  <style>
    :root {
      --bg: #07080b;
      --card-surface: rgba(255, 255, 255, 0.05);
      --card-border: rgba(255, 255, 255, 0.12);
      --card-focus-border: rgba(255, 255, 255, 0.9);
      --accent: #0a84ff;
      --text: #ffffff;
      --text-muted: rgba(255, 255, 255, 0.55);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body {
      width: 1920px; height: 1080px; overflow: hidden;
      background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }

    /* Dynamic Ambient Glow Backdrop */
    #ambient-canvas {
      position: absolute; top: -100px; left: 10%; width: 80%; height: 600px;
      filter: blur(90px); opacity: 0.35; z-index: 1;
      transition: background 0.5s ease;
    }

    /* Rotating Local Wallpapers */
    #wallpaper-layer {
      position: absolute; inset: 0; z-index: 0;
      background-size: cover; background-position: center;
      filter: brightness(0.35) contrast(1.1);
      transition: opacity 1.2s ease-in-out;
    }

    .container { position: relative; z-index: 2; padding: 50px 70px; display: flex; flex-direction: column; gap: 32px; }

    /* Top HUD */
    header { display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
    .hud-pills { display: flex; gap: 14px; }
    .pill {
      background: var(--card-surface); border: 1px solid var(--card-border);
      backdrop-filter: blur(20px); padding: 8px 18px; border-radius: 30px;
      font-size: 14px; display: flex; align-items: center; gap: 8px;
    }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #30d158; box-shadow: 0 0 10px #30d158; }

    /* Hero Spotlight */
    .hero { height: 250px; display: flex; flex-direction: column; justify-content: flex-end; }
    .hero-tag { font-size: 14px; font-weight: 600; text-transform: uppercase; color: var(--accent); letter-spacing: 1.5px; }
    .hero-title { font-size: 46px; font-weight: 800; letter-spacing: -1px; margin: 4px 0 8px; }
    .hero-meta { font-size: 16px; color: var(--text-muted); }

    /* Grid & Cards */
    .row-title { font-size: 18px; font-weight: 600; color: var(--text-muted); margin-bottom: 14px; }
    .card-row { display: flex; gap: 24px; }
    
    .card {
      position: relative; background: var(--card-surface);
      border: 1px solid var(--card-border); backdrop-filter: blur(24px);
      border-radius: 22px; cursor: pointer; outline: none;
      transform: translate3d(0, 0, 0);
      transition: transform 0.22s cubic-bezier(0.18, 0.9, 0.32, 1.2), box-shadow 0.22s ease, border-color 0.22s ease;
    }
    .card.dock { width: 250px; height: 140px; padding: 22px; display: flex; flex-direction: column; justify-content: space-between; }
    .card.poster { width: 170px; height: 245px; background-size: cover; border-radius: 18px; overflow: hidden; }

    /* Apple tvOS Focus Physics */
    .card:focus {
      transform: scale3d(1.08, 1.08, 1.08);
      border-color: var(--card-focus-border);
      background: rgba(255, 255, 255, 0.12);
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.7), 0 0 0 3px rgba(255,255,255,0.7);
      z-index: 10;
    }
  </style>
</head>
<body>
  <div id="wallpaper-layer"></div>
  <div id="ambient-canvas"></div>

  <div class="container">
    <header>
      <div class="brand">Gustav's Panel</div>
      <div class="hud-pills">
        <div class="pill"><div class="status-dot" id="pc-dot"></div> Arch PC: <span id="pc-status">Ready</span></div>
        <div class="pill">💡 Ambilight: Active</div>
        <div class="pill" id="clock">18:42</div>
      </div>
    </header>

    <div class="hero">
      <div class="hero-tag" id="hero-tag">System Ready</div>
      <div class="hero-title" id="hero-title">Select an Application</div>
      <div class="hero-meta" id="hero-meta">Use the directional keys on your remote to navigate</div>
    </div>

    <section>
      <div class="row-title">Quick Launch</div>
      <div class="card-row" id="dock-row">
        <div class="card dock" tabindex="1" data-action="stremio" data-glow="#8e44ad" data-title="Stremio" data-tag="Media Engine" data-meta="Local Service • 4K Decoders Loaded">
          <span style="font-size:32px;">🎬</span>
          <div><strong>Stremio</strong><div style="font-size:12px; color:var(--text-muted)">Continue watching</div></div>
        </div>
        <div class="card dock" tabindex="2" data-action="moonlight" data-glow="#00bcd4" data-title="Arch Workstation" data-tag="Sunshine Remote" data-meta="Direct Stream • 3840x2160 @ 60Hz">
          <span style="font-size:32px;">🎮</span>
          <div><strong>Arch PC</strong><div style="font-size:12px; color:var(--text-muted)">Low-latency desktop</div></div>
        </div>
        <div class="card dock" tabindex="3" data-action="hdmi1" data-glow="#4caf50" data-title="HDMI 1 Passthrough" data-tag="Hardware Video" data-meta="Instant Video Switch • Zero Processing">
          <span style="font-size:32px;">🖥️</span>
          <div><strong>HDMI 1</strong><div style="font-size:12px; color:var(--text-muted)">Direct input source</div></div>
        </div>
        <div class="card dock" tabindex="4" data-action="ambilight" data-glow="#ff9800" data-title="Ambilight Presets" data-tag="Lighting Engine" data-meta="Lounge Mood Mode • Static Warm White">
          <span style="font-size:32px;">💡</span>
          <div><strong>Ambilight</strong><div style="font-size:12px; color:var(--text-muted)">Lounge & sync toggles</div></div>
        </div>
      </div>
    </section>

    <section>
      <div class="row-title">Continue Watching (Stremio)</div>
      <div class="card-row" id="stremio-shelf"></div>
    </section>
  </div>

  <script>
    // Remote D-Pad & Focus Handling
    document.addEventListener('keydown', (e) => {
      const active = document.activeElement;
      if (!active || !active.classList.contains('card')) {
        document.querySelector('.card').focus();
        return;
      }
      if (e.key === 'Enter') {
        const action = active.dataset.action;
        fetch(`http://127.0.0.1:8081/api/launch?target=${action}`);
      }
    });

    // Reactive Spotlight & Ambient Backdrop
    document.querySelectorAll('.card').forEach(card => {
      card.addEventListener('focus', () => {
        document.getElementById('hero-title').textContent = card.dataset.title;
        document.getElementById('hero-tag').textContent = card.dataset.tag;
        document.getElementById('hero-meta').textContent = card.dataset.meta;
        document.getElementById('ambient-canvas').style.background = `radial-gradient(circle, ${card.dataset.glow || '#0a84ff'} 0%, transparent 70%)`;
      });
    });

    // Initial Focus
    window.onload = () => document.querySelector('.card').focus();
  </script>
</body>
</html>

```

---

### B. Hardware Dispatcher (`/mtd_rwarea/daemon.py`)

Runs as a background daemon under the privileged `initrc_t` context. It handles input switching, process spawning, and status probing without touching read-only partitions.

```python
#!/usr/bin/env python3
import http.server
import subprocess
import urllib.parse
import os

class TVHardwareHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(url.query)
        target = params.get('target', [''])[0]

        if url.path == "/api/launch":
            if target == "moonlight":
                # Launch Moonlight client streaming from Arch PC
                subprocess.Popen(["/mtd_rwarea/bin/moonlight", "stream", "192.168.0.X", "-app", "Desktop"])
            elif target == "hdmi1":
                # Signal video pipeline to switch input layer to HDMI 1
                os.system("/bin/idtv_switch_input hdmi1")
            elif target == "stremio":
                # Focus local stremio-service webview
                os.system("curl -s http://127.0.0.1:11470")
            elif target == "ambilight":
                # Toggle Lounge Light via direct register control
                os.system("/bin/sh /mtd_rwarea/toggle_lounge.sh")

            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status":"ok"}')

        elif url.path == "/api/status/arch":
            # Ping Arch PC to check online status
            res = os.system("ping -c 1 -W 1 192.168.0.X > /dev/null 2>&1")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"online": true}' if res == 0 else b'{"online": false}')

if __name__ == "__main__":
    server = http.server.HTTPServer(('127.0.0.1', 8081), TVHardwareHandler)
    server.serve_forever()

```

---

## 4. Boot Interception & Loading Flow

To have the TV boot directly into this custom interface without modifying the signed SquashFS `/etc` partition:

1. **Host Binding:** Map the cloud UI endpoint to localhost inside `/mtd_rwarea/hosts`:
```text
127.0.0.1 app.titanos.tv

```


2. **Local HTTP Redirection:** Configure a lightweight web server on the TV (`127.0.0.1:80` / `8080`) that serves `/mtd_rwarea/dashboard/index.html` whenever the browser attempts to fetch `app.titanos.tv`.
3. **Persistent Autostart (`/mtd_rwarea/boot.txt` or startup hooks):**
Execute the background services on system boot:
```sh
/usr/bin/python3 /mtd_rwarea/daemon.py &
/mtd_rwarea/bin/stremio-service &

```



The TV starts up silently, bypasses all cloud-driven recommendations and tracking rails, and loads the custom deck straight into RAM.

---
