# FreeTitan

The local-first, debloated TV layer for the owned Philips Titan OS set. This
glossary fixes the language used by the plan, research notes, and tools.

## Language

**FreeTitan**:
The user-facing and repository name of the local-first TV shell: the dashboard,
local app manager, and local controls.
_Avoid_: FreeOS, FreeTitan OS, custom ROM

**Custom OS**:
The FreeTitan local-first shell running on stock Titan OS. It keeps the certified
media stack and replaces the cloud-dependent UX.
_Avoid_: Firmware replacement, distro, ROM

**Track A**:
Removal of bloat from startup, the app manifest, and the running system without
writing to the read-only image.
_Avoid_: Debloat, cleanup

**Track B**:
Removal of unwanted binaries and scripts by building a modified stock image.
_Avoid_: Custom firmware, reflash

**Visible home**:
The UI the panel actually shows. On this build it is the cloud `app.titanos.tv`
surface, not the native UI page.
_Avoid_: Home screen, launcher

**Cloud home**:
The remote `app.titanos.tv` launcher and its ad/recommendation feed.
_Avoid_: Titan home, smart launcher

**Local dashboard**:
The FreeTitan home page served locally, with tiles for inputs, settings, apps,
Ambilight, and system status.
_Avoid_: Kiosk, local UI

**Native UI**:
The stock `idtv` framework that owns settings, sources, tuner, picture, audio,
and the OSD.
_Avoid_: Stock UI, old UI

**App manifest**:
The per-TV list that defines which apps exist and how they start.
_Avoid_: App list, config

**Stock store**:
The removed cloud app-store route exposed by the browser. It is a bookmark/web
front, not a package manager; entries are links, not installed native apps.
_Avoid_: App store, installer

**Local app manager**:
The FreeTitan install surface for custom web apps and, later, native ARM apps.
In v1 it is a `tv-cli`/USB workflow, not a dashboard UI. It has no cloud store,
ads, recommendations, or auto-updates.
_Avoid_: Store, installer

**Custom app**:
An app added outside the stock store: a local web app or a native ARM
program/script registered in the custom manifest.
_Avoid_: Sideload, third-party app

**Native app**:
An ARM hard-float program or script that the app manager starts from the
manifest.
_Avoid_: Binary, daemon

**Web app**:
A local or remote page opened in the browser.
_Avoid_: Website, kiosk

**Offline launcher**:
The local page `browser.out` shows when the cloud home is unavailable. It is the
focused surface used for the local dashboard.
_Avoid_: Fallback launcher, error page

**Sideload**:
Adding a custom app without the stock store.
_Avoid_: Install, jailbreak app

**Bloat**:
Ads, ACR, telemetry, recommendations, preloaded ad surfaces, and unused
background apps. The browser and app store are tools, not bloat.
_Avoid_: Junk, crapware

**Essential app**:
An app the user chooses to keep and opens on demand: Netflix, Prime, Disney+,
YouTube, Spotify, the browser, the app store, Stremio, Moonlight, Steam Link.
_Avoid_: Stock app, built-in app

**Remove**:
Stop an app from starting and from being part of the product. In Track A this is
manifest/startup removal; in Track B it also removes files.
_Avoid_: Block, disable, kill

**User-initiated traffic**:
Network traffic caused by an explicit user action, such as opening the browser,
the app store, Stremio, or a streaming app. It is allowed only while that app is
open.
_Avoid_: Background traffic, normal traffic

**Essential traffic**:
Traffic strictly required for a core TV function or a user-opened app. Everything
else is denied.
_Avoid_: Allowed traffic, whitelisted

**Default-deny**:
The outbound policy: loopback, local LAN, local DNS, and local NTP are allowed;
everything else is denied unless an explicit user-initiated exception exists.
_Avoid_: Firewall, blocklist

**Allowlist**:
The measured set of destinations a specific user-opened app needs.
_Avoid_: Whitelist, exceptions

**Action bridge**:
The local control surface the FreeTitan dashboard uses to open inputs, settings,
and apps without returning to the cloud home.
_Avoid_: Launcher, RPC

**Native launch RPC**:
The local framework service that opens and foregrounds apps/URLs for the
dashboard and the app manager.
_Avoid_: MQTT, deeplink

**Foreground/focus**:
The app that owns the panel and receives remote input. A visible app is not
necessarily focused.
_Avoid_: Active app, front app

**Companion**:
An optional local feature added after the core TV works: AirPlay/HomeKit,
Moonlight, Steam Link, Stremio, Hue/WLED, phone remote.
_Avoid_: Extra, plugin

**MVP**:
The first usable FreeTitan build: local dashboard, remote input, native
settings/sources/inputs, essential apps on demand, and the install path.
_Avoid_: Phase 1, first release
