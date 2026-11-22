# Glossary

Terms used in FreeTitan and its docs.

**FreeTitan**
: The custom userspace layer: chroot, data image, local server, Cinema
  dashboard, and Home hook. It is not the jailbreak.

**Toolkit**
: The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
  which provides root, persistence, recovery, firmware tooling, and the
  underlying research.

**Custom rootfs**
: The read-only SquashFS image built from the stock userland plus the FreeTitan
  overlay and the dashboard.

**Data image**
: The writable ext4 image mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`,
  and `/usr/local` inside the chroot.

**Boot hook**
: The `customer_env.sh` block that mounts the images and starts
  `freetitan-init` before `appmgr`/`idtv`.

**Cinema**
: The FreeTitan dashboard design: a photo-led home surface with a small dock,
  input panel, Ambilight sheet, and app grid.

**Scene**
: A background image in `design/variants/wallpapers/`. The Cinema page rotates
  through the set.

**Cactarium**
: The local Go server vendored under `third_party/cactarium/`. It provides
  JointSpace control, pairing, telemetry, MQTT/Home Assistant, and the PHI
  bridge.

**Glasshouse**
: The LG webOS project that Cactarium is modelled on. Its MIT notice travels
  with the vendored server.

**PHI bridge**
: The Cactarium endpoint and Home hook that call native TV functions such as
  Settings, sources, and app launch.

**Home hook**
: The optional `phi-hook.js` loader that makes Home open Cinema and Home twice
  open the stock TitanOS home.

**Kill switch**
: `/mtd_rwarea/apdat/no_custom_rootfs`. Create it and cold boot to disable the
  custom rootfs.

**Track B**
: The toolkit's term for a modified NFSB image. FreeTitan does not use it.
