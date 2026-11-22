# Cactarium (vendored)

This tree is the Cactarium server from
`https://github.com/PedramTeymoori/cactarium` at commit
`ba2b2a3` (the only commit in the local checkout at vendoring time), copied
under the MIT licence in `LICENSE`; the Glasshouse-derived material keeps the
notice in `NOTICE`.

FreeTitan uses it as the local TV engine: JointSpace control and pairing,
telemetry, MQTT/Home Assistant, the TitanOS cloud-launcher block, and the PHI
bridge. It does not replace FreeTitan's Cinema design: the vendored server is
built into the custom rootfs and serves `design/variants` at `/` and
`/launcher`, while the original Cactarium dashboard stays available at
`/admin/` for pairing and settings.

Local changes to the vendored tree:

- `server/deploy.sh`: the Home-hook preflight uses the public
  `/api/launcher/enabled` endpoint, so an API access token does not block
  installation. This is upstream
  [PR #2](https://github.com/PedramTeymoori/cactarium/pull/2)
  (`fix: allow launcher installation with API token enabled`).
- `server/cactarium.go`: `-dashboard` flag, FreeTitan log prefix, passes the
  dashboard directory to the route server.
- `server/lib/routes/server.go`: optional external dashboard served at `/` and
  `/launcher`; `/admin/` keeps the embedded Cactarium dashboard; `/ui/` and
  `/fonts/` serve its assets; loopback/file-origin CORS for the Cinema page;
  a cross-origin write guard on the control API (same-origin or loopback
  origins, JSON for body-carrying writes).
- `server/lib/routes/*_test.go`: the existing test helper sets the JSON content
  type the dashboard and TV app already send.
- `server/lib/jointspace/api.go`, `server/lib/routes/commands.go`,
  `server/lib/routes/handlers.go`: read and set `/6/ambilight/mode` so the
  Cinema Ambilight sheet can use the TV's `lounge` mode.
- `server/assets/phi-hook.js`: default base and diagnostic fallback use
  `localhost:8088` (FreeTitan's port); the loader still derives the base from
  its own script URL, and the old 8090 origins stay allowed.
- `server/lib/routes/freetitan_test.go`: tests for the dashboard directory,
  the embedded default, the write guard and the CORS allowlist.

Update by replacing the tree with a newer upstream `server/` and `go.mod`, then
re-applying the changes above and running `go test ./...` here.
