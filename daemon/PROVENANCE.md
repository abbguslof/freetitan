# Provenance: Cactarium-derived daemon

`daemon/` is FreeTitan's first-party TV daemon. It started as the Cactarium
server from `https://github.com/PedramTeymoori/cactarium` at commit `ba2b2a3`
and has since been absorbed into this repository so FreeTitan can own its
control plane, API and device integrations. The upstream MIT licence is in
`LICENSE`; the Glasshouse-derived material keeps the notice in `NOTICE`.

The daemon is the local TV engine: JointSpace control and pairing, telemetry,
MQTT/Home Assistant, the telemetry and ad-host block, the PHI bridge, the
FreeTitan app catalog, and the capability surface. In the FreeTitan product it
serves the built `ui/tv` home at `/` and `/launcher`, the wizard at `/setup/`,
and the phone remote at `/remote/`, while the Cactarium and Glasshouse-derived
dashboard stays available at `/admin/` for control, metrics, pairing, MQTT, and
advanced settings. With no `-dashboard` directory it falls back to the
embedded Glasshouse-derived launcher.

## Module

The Go module is `freetitan` (not `cactarium`). Packages import as
`freetitan/lib/...` and `freetitan/assets`.

## Changes since the upstream snapshot

The upstream `deploy.sh` and `cactariumctl` helpers were removed; FreeTitan has
its own `tools/` build, deploy and Home-hook tooling.

- `main.go`: `-dashboard` flag, FreeTitan log prefix, passes the dashboard
  directory to the route server.
- `lib/routes/server.go`: optional external dashboard served at `/` and
  `/launcher`; `/admin/` keeps the embedded Cactarium dashboard; `/ui/` and
  `/fonts/` serve its assets; loopback and file-origin CORS for the home page;
  a cross-origin write guard on the control API.
- `lib/routes/*_test.go`: the test helper sets the JSON content type the
  dashboard and TV app send.
- `lib/jointspace/api.go`, `lib/routes/commands.go`, `lib/routes/handlers.go`:
  read and set `/6/ambilight/mode` so the Ambilight controls can use the TV's
  `lounge` mode.
- `assets/phi-hook.js`: default base and diagnostic fallback use
  `localhost:8088`; the loader still derives the base from its own script URL.
- `lib/routes/freetitan_test.go`: tests for the dashboard directory, the
  embedded default, the write guard and the CORS allowlist.

## Syncing with upstream

Upstream updates are no longer a drop-in replacement: the module path differs
and FreeTitan now adds first-party packages. To pull in a change, diff upstream
`server/` against `ba2b2a3`, port the relevant hunks into `daemon/`, and run
`go test ./...` from `daemon/`.

## Third-party modules

The daemon imports `github.com/brutella/hap` v0.0.35 (Apache-2.0) for the
HomeKit bridge. `go.mod` and `go.sum` are the source of truth. `vendor/` is not
committed, so a build fetches modules from the Go proxy (or a warm module
cache).
