# Full-control report — Philips 55PUS8000/12

Date: 2026-11-01. Target: `55PUS8000/12`, chassis `TPA256E`/`TPN256E`,
mainboard `715GD542`, firmware `TPA256E_V056.002.236.191`, kernel
`6.1.124-gd063554eebf5-ab6` (aarch64, armv7l userspace).

This is the consolidated record of the root, SELinux, kernel, cloud, keyboard,
and custom rootfs work. It links to the detailed research pages instead of
duplicating every raw probe.

## 2026-11-05 update

The full custom rootfs is verified on hardware. The NFSB verifier runs only for
the `nfsb` mount; the inner SquashFS mounts directly at runtime. The product
uses a raw SquashFS (`/swdl/freetitan/rootfs.sqsh`) and a 64 MiB ext4 data image
over `/etc`, `/var`, `/home`, `/root`, `/opt`, and `/usr/local`. The boot hook
runs before `appmgr`/`idtv`, binds the stock labeled `/bin`, `/lib`, `/sbin`,
`/usr`, seeds the dashboard and init into the data `/etc`, and starts the custom
init. The stock UI continues.

Verified: `chroot /tmp/freetitan-root /bin/sh` runs as `uid=0`;
`freetitan-init check` reports `httpd: listening`; the served page is
`FreeTitan — Cinema`; `/etc/freetitan/test` keeps writes across reboots.

The boot chain, eMMC, XBoot, ATF, kernel, and NFSB images are untouched. Track B
flash stays blocked. The custom rootfs is a chroot on the stock kernel.

See [research/09](research/09-runtime-squashfs-bypass.md),
[research/10](research/10-custom-rootfs.md), and
[ADR 0007](decisions/0007-runtime-custom-rootfs.md).

## 1. Executive summary

We have root, a persistent permissive SELinux policy, a boot-loaded kernel
payload that clears `selinux_state.initialized`, a full custom rootfs (chroot),
and a local cinema dashboard. The stock cloud TitanOS launcher/search keyboard
was not broken by FreeTitan or SELinux. It is **cloud-bootstrapped**: blocking
`titanos.tv` in Pi-hole removes the home search and the Browser on-screen
keyboard; unblocking restores them.

The keyboard **assets** are local, but the working browser/systemwide keyboard
is gated by the TitanOS cloud boot/IME path. The only fully local keyboard we
have is the FreeTitan dashboard keypad, which types only into the dashboard.
A genuinely local systemwide keyboard still needs a custom input layer.

We have not cracked the signed boot chain, the boot-time NFSB verification, or
Widevine/VPU replacement. The runtime raw mount is a separate read-only
userspace path. No boot-chain or partition writes were made.

## 2. Current TV state

This section is the 2026-11-01 record. The 2026-11-05 update above covers the
current custom rootfs, data image, and dashboard. The stock UI and the overlay
`.off` state are unchanged.

- Stock `com.tpv.opera` app is active; FreeTitan is preserved at
  `/swdl/com.tpv.opera.off`.
- `/swdl/data` is not mounted; stock appmgr data is active.
- SELinux: `getenforce` says `Enforcing`; the loaded policy is a v33 policy
  with all 1120 types permissive; the persistent seloff carrier clears
  `selinux_state.initialized`.
- `titanos.tv`/`app.titanos.tv` are currently **unblocked** in Pi-hole so the
  default home search and Browser keyboard work.
- Browser default OSK: appears when the search bar is first selected; after
  closing it, the field must be reselected manually.
- FreeTitan dashboard is off during the A/B test; its local keyboard is
  dashboard-only.
- Root shell: TCP `:2323`, default `initrc_t`.
- No signed image or boot partition was modified.

## 3. Firmware and boot chain

### 3.1 Chain

```text
XBoot rev 2a4184c
  -> ARM Trusted Firmware a64m
  -> Linux kernel at EL1, entry 0x2800000
  -> Titan OS userspace
```

There is no interactive U-Boot prompt. Serial `SERV.U` TX works, RX never
received a byte; serial cannot rescue a boot failure.

### 3.2 Kernel command line

```text
console=ttynull,115200 rootfstype=squashfs quiet maxcpus=4 rootwait
no_console_suspend earlycon=uart8250,mmio32,0xfd099000,baudrate=115200
nvt_pstore_mmc.blkdev=/dev/mmcblk0p36 page_pinner=on page_owner=on
root=/dev/mmcblk0p20 ro
```

The command line is in the FDT/ATF/boot image, not NVM p9. There is no
`selinux=`/`enforcing=` and no writable `bootargs` path.

### 3.3 Storage map

`mmcblk0` has 40 partitions and a capacity of 7,634,944 KiB.

| Partition | Role |
| :--- | :--- |
| p1 | vendor `boot0`; `UMFG` marker at `0x1A0200` |
| p2 | vendor `boot1`; `UMFG` marker |
| p3, p4 | DDR config (`DDRC` magic) |
| p7, p8 | `PIDX` magic; not fully identified |
| p9 | U-Boot-style NVM environment; no `bootargs` |
| p13-p18, p21 | U-Boot legacy raw images |
| p19, p20, p32-p35 | `NFSB` secure filesystem images; p20 is rootfs |
| p31 | `apdat` -> `/mtd_rwarea`; rw ext4, persistence |
| p36 | pstore |

`mmcblk0boot0` and `boot1` are 4 MiB eMMC boot areas containing XBoot. They are
not the vendor `boot0` partition. Both were read to `/swdl/boot0.bin` (4 MiB).

Mounted storage is mostly read-only: `/` is SquashFS, `/mtd_apexe` and
`/apexe_ext` are NFSB SquashFS. `/mtd_rwarea` (`apdat`) and `/swdl` are rw
ext4. `/swdl` is where the custom app copy lives.

### 3.4 Firmware container

- Outer `TIMG`/`PIMG` components use MD5.
- Inner `NFSB` uses SHA-256 plus RSA-2048; `nfsb_verify` /
  `nvt_dm_check_nfsb` enforce it.
- `enc=gzip` decompresses to SquashFS LZO.
- A modified inner SquashFS cannot be re-signed without the vendor key.
- Track B (modified image) is blocked. Do not flash.

### 3.5 Userspace layers

```text
/              rootfs (squashfs, ro)
/mtd_apexe     board apps, idtv, appmgr, run.sh, browser, modules
/apexe_ext     app extensions, AirPlay, etc.
/mtd_rwarea    apdat, rw: customer_env.sh, root hook, backups
/swdl          rw vendor overlay: com.tpv.opera copy, etc.
```

`/etc/init.d/S21idtv.sh` runs `run_idtv`; `run.sh` sources
`/mtd_apdat/customer_env.sh` early. That is the persistence hook.

Kernel modules are in `/mtd_apexe/board/modules`; they are unsigned and load
with `insmod`. `/lib/modules` is absent. `modules_disabled=0`.

## 4. Cloud TitanOS

### 4.1 What it is

The smart home is a cloud-loaded web app at `app.titanos.tv` /
`eu.app.titanos.tv`. The TV opens it with a multi-kilobyte auth token in the
URL. It is a Vite/React app; the public shell is about 7.9 KiB. The main bundle
we fetched is `assets/main-CrBAgRaF.js` (2.35 MB), plus
`useCustomKeyDown-BWJfSd9U.js` (280 KB), endpoints, setup, and a service worker.

The shell includes `BrowserIpcPluginClass` (`application/browser-ipc-2`),
platform messages, network initialization, and the loader. The app is built
for dynamic content: home rails, search, account, ads, regional catalogs, and
A/B updates.

### 4.2 Why the keyboard is cloud-gated

The local keyboard assets already exist:

```text
/mtd_apexe/board/com.nvt.opera/browser_dir/virtual_keyboard_v2.pak
/mtd_apexe/board/com.nvt.opera/browser_dir/browser_ui/imeui.html
/mtd_apexe/board/com.tpv.opera/browser_dir/virtual_keyboard_v2.pak
/mtd_apexe/board/com.tpv.opera/browser_dir/browser_ui/imeui.html
/mtd_apexe/board/mframework/webui/PHI/page/pages/oskb/
```

The cloud home is the **bootstrapper/trigger** for the platform IME. The cloud
app's device API contains:

```js
openOSKB() {
  window.omi_platform.sendPlatformMessage(JSON.stringify({
    cmd: "GamepadKeyhandle",
    data: { key_value: 323584 }
  }));
}
```

The constant `323584` (`0x4F000`) is the native OSK key. It works from the
cloud home context. Sending it from the blank Browser page did **not** open the
OSK, and `loadLocalUI("oskb")` did not show it either. The trigger is coupled to
the cloud UI/platform state, not just the key.

### 4.3 What the block did

Pi-hole blocking `titanos.tv` caused:

- no search field in the stock offline home;
- no on-screen keyboard in the Browser app;
- no keyboard after closing/reopening the search bar.

Unblocking `titanos.tv` restored the stock home search and the Browser OSK.
The A/B test was run with:
- stock `com.tpv.opera`,
- FreeTitan off,
- seloff disabled,
- browser VK flags removed,
- no USB keyboard.

The keyboard still returned only after unblocking `titanos.tv`. So the root
cause is the cloud bootstrap, not FreeTitan, SELinux, or USB.

### 4.4 Can the whole cloud app be downloaded and hosted locally?

The public static assets can be downloaded and inspected; we did. A functional
local copy is not a drop-in:

- The webview pins the cloud origin; a private CA/mirror fails with `DP_203`.
- The app uses an auth token and device/account APIs.
- It needs dynamic API endpoints, service worker/cache semantics, and
  region-specific data.
- It includes ads, telemetry, and account flows, not just a keyboard.
- A static mirror at a different origin will not satisfy the TLS/auth/pinning
  path.

So: **inspectable yes, fully local drop-in no**. Do not expect a mirrored
`app.titanos.tv` to behave like the cloud service.

### 4.5 Can we pick pieces out?

Yes, for analysis and local UI work:

- Local keyboard assets are already on the TV; no download needed.
- The cloud bundle shows the platform messages and the `GamepadKeyhandle` key.
- The local OSK page/JS is the actual UI; the cloud only bootstraps it.
- We can reuse the local page and a local trigger in a custom dashboard.

But the trigger/IME must be made local. Copying the cloud bundle alone does not
create a systemwide IME.

## 5. Keyboard status

### 5.1 What works

- Stock cloud home search (with `titanos.tv` allowed).
- Browser default OSK: appears on first search-bar selection; after closing,
  reselect the field to bring it back.
- FreeTitan dashboard keypad: fully local, D-pad navigation, OK types,
  DEL/SPACE/CLOSE, BACK closes. It types only into the dashboard search field.
- Dashboard search itself is a stub; it does not run a query.

### 5.2 What does not work

- A local systemwide/browser OSK without the cloud bootstrap.
- `--enable-virtual-keyboard`/`--touch-events=enabled` on `browser.out` and
  `nbrowser` did not create a keyboard.
- `loadLocalUI("oskb")`/`Native OSK` local UI did not appear.
- `GamepadKeyhandle` `323584` from a non-cloud page did nothing.
- The default OSK does not automatically reopen after closing; reselect the
  field.

### 5.3 Why the cloud design exists

The vendor put the launcher, search, account, ads, and update surfaces in a
cloud web app so they can change UI/content without a firmware update and can
run regional/A/B/account/ads/telemetry. The keyboard is part of that web UI
bootstrap. It is a product/monetization/update design, not a hardware
requirement.

## 6. SELinux

### 6.1 Stock state

- `getenforce` = `Enforcing`.
- Kernel `policyvers` = 33.
- Stock policy reports version 30, 1120 types, 0 permissives.
- `setenforce 0` and `/sys/fs/selinux/disable` return `EINVAL`.
- `/etc/selinux/config` is read-only.
- `cat > /sys/fs/selinux/load` fails with `ebitmap: truncated map` because
  `cat` writes in 128 KiB chunks. One `dd bs=1048576 count=1` write works.
- The running policy (sha256 `d18f...`) and on-disk policy (`b006...`) differ;
  both are version 30.

### 6.2 What we changed

- Built a v33 policy from the stock policy with `checkpolicy -b -C -c 33`,
  marked all 1120 types permissive, compiled with `secilc -c 33`.
- Loaded it with a single `dd`; persisted at
  `/mtd_rwarea/apdat/policy.33.perm.bin`; loaded from `customer_env.sh`.
- `getenforce` still reports `Enforcing`, but all known types are permissive.
- A patched unsigned vendor module (`ndp_logo` carrier) executes kernel code.
  It read `selinux_state` (`0x01010100`) and wrote `initialized=0`
  (`0x01010000`), proving kernel read/write.
- A persistent seloff payload at
  `/mtd_rwarea/apdat/ndp_logo_seloff_boot.ko` clears
  `selinux_state.initialized` at boot. It is active.
- SELinux context/audit errors are expected:
  `security_sid_to_context_core: called before initial load_policy`.

### 6.3 Limits

- True `selinux=0`/`enforcing=0` is still boot-chain-only.
- `/dev/mem`, `/dev/kmem`, `/proc/kcore`, `kexec`, and a kernel build tree are
  absent.
- Custom kernel/module builds need vendor source/config; the carrier route is
  patch-based, not a clean module build.
- The boot chain is signed and has no proven unbrick path.
- The permissive v33 policy is the stable fallback; `initialized=0` is a
  kernel-state hack with log noise.

## 7. Kernel and hardware control

- `/mtd_apexe/board/modules` has matching vendor `.ko` files.
- `modules_disabled=0`; unsigned `insmod`/`rmmod` works.
- We loaded/unloaded vendor modules; a patched `ndp_logo.ko` carrier runs
  arbitrary kernel code.
- We dumped `selinux_state`, wrote it, and restored it; the TV cold-booted
  clean.
- Hardware nodes available: `/dev/ntkmem`, `/dev/ndp_hwmem`, `/dev/ntgpio`,
  `/dev/ntkiic0`, `/dev/i2c-*`, `/dev/ntkled`, `/dev/ntktcon`, `/dev/ntkci`,
  `/dev/ntktspu`, `/dev/ntkhdmi`, `/dev/ntkdvif`, `/dev/ntkdemod`,
  `/dev/uinput`, `/dev/uhid`, `/dev/fusion*`, `/dev/dri/*`, `/dev/fb*`.
- `ndp_nvtmem` is a RAM-test allocator, not arbitrary kernel memory.
- `/dev/uinput` exists, so a virtual HID keyboard is feasible for injection;
  the missing piece is a systemwide, focus-preserving keyboard UI/IME.

## 8. What is possible now

| Capability | Status |
| :--- | :--- |
| Root shell, cold boot | Yes |
| Per-domain SELinux bypass / permissive policy | Yes |
| Persistent seloff kernel payload | Yes, with audit noise |
| Kernel code execution via unsigned vendor module | Yes, research-grade |
| Custom home UI / dashboard | Yes (FreeTitan overlay, currently off) |
| Full custom rootfs (chroot) | Yes; `/swdl/freetitan/rootfs.sqsh` + `data.img`, stock exec binds, dashboard |
| Runtime raw SquashFS mount | Yes; read-only, no `nfsb` verifier for that mount |
| Local dashboard keyboard | Yes, dashboard-only |
| App overlay / mounton | Yes |
| Debloat stock apps via data seam | Yes, reversible; previously broke Settings |
| Telemetry/ad/ACR DNS blocking | Yes, but `titanos.tv` block breaks keyboard/home |
| Local network/default-deny | Possible, but needs per-app allowlisting |
| Native USB keyboard | Yes, TV accepts it; not on-screen |
| Custom kernel / bootloader / rootfs | No; signed NFSB, no recovery |
| Full custom OS replacement | No; would lose DRM/VPU/tuner/HDMI stack |
| True global `selinux=0` | No; boot chain only |
| Local systemwide OSK without cloud | Not yet; custom input layer needed |

## 9. Current limitations and blockers

1. **Cloud-gated browser OSK** — the default keyboard depends on the TitanOS
   cloud bootstrap. No local trigger currently reproduces it.
2. **Systemwide local keyboard** — needs a local IME/overlay. The dashboard
   keypad cannot leave the dashboard; `uinput` injection is feasible but the
   focus/overlay problem remains.
3. **Signed boot chain** — XBoot/ATF and NFSB are signed; no proven recovery.
4. **Read-only rootfs** — only `/swdl` and `/mtd_rwarea` are writable.
5. **No kernel build tree** — kernel changes are patch-based, not a clean
   custom kernel.
6. **DRM/VPU/hardware** — stock Widevine, VPU, tuner, HDMI, and Ambilight
   drivers cannot be replaced.
7. **Seloff noise** — `initialized=0` logs context/audit errors; permissive
   policy is the stable option.
8. **Debloat risk** — the appmgr data debloat previously broke Settings;
   reapply in small groups.
9. **Cloud app not locally hostable** — TLS pinning, auth, dynamic APIs, ads.
10. **No serial recovery** — serial RX is dead; SAM/USB and hardware recovery
    only.
11. **Stock image xattrs** — the host-built rootfs loses the stock
    `security.selinux` xattrs. The hook binds the stock labeled
    `/bin`, `/lib`, `/sbin`, `/usr`; the custom dashboard and init live in the
    data `/etc`.
12. **Chroot, not boot chain** — the custom rootfs runs on the stock kernel.
    A custom kernel, ATF, or PID-1 rootfs is still blocked.

## 10. Cloud-free options

### A. Local dashboard only

FreeTitan overlay + local dashboard keypad. No cloud home, no cloud keyboard.
Browser text fields have no OSK unless a USB keyboard is used.

### B. Cloud allowed only for the keyboard

Keep `titanos.tv`/`app.titanos.tv` allowed; block telemetry/ad/ACR separately.
This gives normal browser OSK behavior but keeps a cloud dependency.

### C. Custom systemwide local keyboard

The only path to normal behavior with **no cloud at all**:

- Use the local OSK assets (`mframework/pages/oskb`, `imeui.html`,
  `virtual_keyboard_v2.pak`).
- Build a local input method/overlay that stays visible over other apps and
  injects via `uinput`/the platform input path.
- Solve focus/IME ownership, not just key injection.

This is a larger project. It is feasible in principle; it is not built yet.

### D. Mirror the cloud app locally

Not practical as a drop-in due origin pinning/`DP_203`, auth, dynamic APIs,
ads/telemetry, and service-worker/cache semantics. Inspectable, not hostable.

### E. Full custom OS image

Blocked by NFSB RSA/SHA-256 and secure boot. Do not flash.

### F. Runtime custom rootfs (VERIFIED)

The raw SquashFS mount and data image run a full custom rootfs as a chroot on
the stock kernel. The stock UI continues and the boot chain stays stock. See
[research/09](research/09-runtime-squashfs-bypass.md) and
[research/10](research/10-custom-rootfs.md).

## 11. Recommended next steps

1. Integrate the cinema dashboard into the visible UI through
   `/etc/freetitan/bind-mounts` and reboot.
2. Resize the data image or install local packages under `/usr/local`.
3. Keep the boot chain stock. Custom kernel/ATF/XBoot work remains blocked by
   the signed chain, encrypted images, and `NVHC`.
4. Keep the seloff and permissive policy as the stable control layer; keep
   Track B blocked.
5. Reapply debloat only in small reversible groups if needed.

## 12. Evidence and detailed pages

- Boot chain: `philips-titan-tools/docs/research/01-boot-chain-xboot-atf.md`
- Flash layout: `.../02-flash-layout-and-partitions.md`
- Firmware container: `.../03-firmware-container-timg-pimg-nfsb.md`
- NVM: `.../04-uboot-nvm-format.md`
- USB autoroot: `.../05-usb-autorun-hook.md`
- Persistence: `.../06-persistence-customer-env.md`
- Hardware serial: `.../07-hardware-serv-u.md`
- JointSpace/Ambilight: `.../08-jointspace-api.md`
- SAM: `.../09-service-mode-sam.md`
- Channel maps: `.../10-channel-maps.md`
- Network telemetry: `.../11-network-telemetry.md`
- Verified/dead ends: `.../12-verified-findings-and-dead-ends.md`
- Webview/launcher: `.../13-webview-launcher-ipc.md`
- App framework: `.../14-app-framework.md`
- SELinux: `.../15-selinux-runtime-control.md`
- Kernel/modules/hardware: `.../16-kernel-and-hardware-control.md`
- Local UI/keyboard: `freetitan/docs/research/01-local-ui-and-keyboard.md`
- Custom OS plan: `freetitan/docs/custom-os-plan.md`
- State handoff: `freetitan/docs/STATE.md`
- Runtime NFSB: `freetitan/docs/research/09-runtime-squashfs-bypass.md`; public
  `philips-titan-tools/docs/research/17-runtime-nfsb-squashfs.md`
- Full custom rootfs: `freetitan/docs/research/10-custom-rootfs.md`
- Custom rootfs ADR: `freetitan/docs/decisions/0007-runtime-custom-rootfs.md`

Cloud bundle inspection (host copy, not TV): `/tmp/opencode/titanos-cloud/`
- `index.html` (7,949 bytes)
- `assets/main-CrBAgRaF.js` (2,345,967 bytes)
- `assets/useCustomKeyDown-BWJfSd9U.js` (279,906 bytes)
- `assets/endpoints-BXY-ZF0n.js` (86,405 bytes)
- `lib/zeasn_sdk.js` (13,782 bytes)

## 13. Safety and recovery

- The custom rootfs and data are runtime layers on `/swdl/freetitan`. The kill
  switch is `no_custom_rootfs`; hook backups are
  `customer_env.sh.bak-before-clean-hook-*` and
  `bak-before-custom-rootfs-*`.
- No boot-chain, eMMC, or partition writes were made.
- Keep the root hook, permissive policy, and seloff backup.
- `no_kernel_module` skips seloff for one boot.
- Autoroot USB is backed up; the current stick is the SAM/PHILIPS stick.
- NVM/EDID/channel backups are under `assets/nvm-backup-2026-10-31/`.
- Do not flash Track B or write `mmcblk0boot*` without a proven ISP/vendor
  recovery path.
