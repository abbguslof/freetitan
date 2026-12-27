# Glossary

Terms used in FreeTitan and its docs.

**FreeTitan**
: The local layer after root: chroot, data image, server, Home, phone remote,
  Apple Home bridge, and Home hook. It is not the jailbreak.

**Toolkit**
: The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
  which provides root, persistence, recovery, firmware tooling, the WPE WebKit
  recipes, and the `titan-shell` launcher building blocks.

**Custom rootfs**
: The read-only SquashFS image built from the stock userland, the FreeTitan
  overlay, and the web apps.

**Data image**
: The writable ext4 image mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`,
  and `/usr/local` inside the chroot.

**Boot hook**
: The `customer_env.sh` block that mounts the images and starts
  `freetitan-init` before `appmgr`/`idtv`.

**Home**
: The Vite and TypeScript home served at `/`. It shows the clock, optional
  weather, app row, inputs row, dock, overlays, and background.

**Profile**
: The `profile` block in the runtime config. It holds the name, hostname,
  accent, clock and date formats, app selection, audio preference, and Home
  background choice.

**Shareable profile**
: A sanitised subset of the settings JSON that an owner can post in
  Discussions and apply through `/api/settings`. It carries UI preferences and
  no credentials, tokens, or device ids. See
  [Share your setup](docs/guides/share.md).

**Admin page**
: The embedded Cactarium and Glasshouse-derived dashboard at `/admin/` for
  control, metrics, apps, picture, audio, game, Ambilight, system, MQTT, and
  server pairing.

**Access code**
: The code the first-run wizard sets. The TV keeps a same-site session; the
  phone enters the code once. LAN API requests send it in
  `X-Cactarium-Token`, `?token=`, or the session cookie. Loopback requests from
  the TV are trusted.

**Home hook**
: The optional loader that makes Home open FreeTitan. The wizard can install
  it; Settings can restore the stock Home. It copies the native PHI page under
  `/swdl/UI` and adds `freetitan-hook.js`.

**Telemetry block**
: The default network rule set that rejects known Titan OS telemetry, ACR, and
  ad-bidding hosts. It keeps `app.titanos.tv` reachable so NetTV sign-up and
  Wi-Fi setup work. The Home hook hides the cloud home.

**Debloat**
: FreeTitan takes the cloud home out of the daily path. It keeps the vendor
  apps and does not uninstall them.

**FreeTitan server**
: The first-party daemon in `daemon/`. It provides JointSpace control, pairing,
  telemetry, MQTT and Home Assistant, the PHI bridge, the app catalog, the
  capability contract, integrations, HomeKit, and the API.

**Cactarium**
: The MIT upstream project the FreeTitan server began as, by Pedram Teymoori.
  The daemon keeps its licence and notice. Docs call the running service the
  FreeTitan server.

**Glasshouse**
: The LG webOS project Cactarium draws on, by Rory Gallagher. Its MIT notice
  travels with the daemon.

**PHI bridge**
: The FreeTitan server endpoint and Home hook that call native TV functions
  such as Settings, sources, and app launch.

**NAM fallback**
: The optional ARMHF helper `/etc/freetitan/bin/freetitan-nam` that opens a
  web app through the TV's `libnam` `generic` shortcut when the PHI hook cannot
  launch it.

**App catalog**
: The manifest at `/etc/freetitan/catalog.json`. Each entry is a native, web, or
  action tile. The seed lives in `rootfs-overlay/etc/freetitan/catalog.json`.

**Capability contract**
: The `caps.json` file that reports the jailbreak level and the available
  hardware flags. The UI gates features on it.

**Integrations**
: Web apps such as Jellyfin, Plex, Stremio, and Home Assistant. Each has a URL
  and an on switch.

**Kill switch**
: `/mtd_rwarea/apdat/no_custom_rootfs`. Create it and cold boot to disable the
  custom rootfs.

**Track B**
: The toolkit's term for a modified NFSB image. FreeTitan does not use it.
