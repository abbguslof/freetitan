# Glossary

Terms used in FreeTitan and its docs.

**FreeTitan**
: The local layer after root: chroot, data image, server, new home, phone
  remote, HomeKit bridge, and Home hook. It is not the jailbreak.

**Toolkit**
: The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
  which provides root, persistence, recovery, firmware tooling, and the
  underlying research.

**Custom rootfs**
: The read-only SquashFS image built from the stock userland, the FreeTitan
  overlay, and the classic Cinema.

**Data image**
: The writable ext4 image mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`,
  and `/usr/local` inside the chroot.

**Boot hook**
: The `customer_env.sh` block that mounts the images and starts
  `freetitan-init` before `appmgr`/`idtv`.

**New home**
: The catalog-driven home served at `/`. It shows a scene, clock, app row,
  input row, and dock.

**Classic Cinema**
: The earlier photo-led home, kept at `/cinema.html`.

**FreeTitan server**
: The first-party daemon in `daemon/`. It provides JointSpace control, pairing,
  telemetry, MQTT/Home Assistant, the PHI bridge, the app catalog, the
  capability contract, integrations, and HomeKit.

**Cactarium**
: The MIT upstream project the FreeTitan server began as, by Pedram Teymoori.
  The daemon keeps its licence and notice. Docs call the running service the
  FreeTitan server.

**Glasshouse**
: The LG webOS project Cactarium draws on. Its MIT notice travels with the
  daemon.

**PHI bridge**
: The FreeTitan server endpoint and Home hook that call native TV functions such
  as Settings, sources, and app launch.

**Home hook**
: The optional `phi-hook.js` loader that makes Home open FreeTitan and a second
  Home press open the stock TitanOS home.

**App catalog**
: The manifest at `/etc/freetitan/catalog.json`. Each entry is a native, web, or
  action tile.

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
