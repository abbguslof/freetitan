# Testing

The host tests run without a TV or vendor firmware. Hardware checks are listed
in [State](https://github.com/abbguslof/freetitan/blob/main/STATE.md).

## Host checks

From the repository root:

```sh
python3 -m unittest discover tests
(cd daemon && gofmt -l . && go vet ./... && go test ./...)
(cd ui/tv && npm ci && npm run typecheck && npm run build)
(cd ui/remote && npm ci && npm run typecheck && npm run build)
(cd ui/setup && npm ci && npm run typecheck && npm run build)
python3 -m compileall -q tools tests
python3 tests/check_docs_links.py
sh -n tools/*.sh rootfs-overlay/usr/bin/freetitan-init
python3 -m pip install -r requirements-docs.txt
mkdocs build --strict
```

CI runs the same groups on Ubuntu 24.04. It also cross-builds the server for
`linux/arm` with `CGO_ENABLED=0` and `GOARM=7`.

## What the host tests cover

| Area | Tests |
| :--- | :--- |
| Rootfs build and overlays | `tests/test_custom_rootfs.py` checks the build inputs, boot hook markers, and overlay init syntax. |
| USB and network deploy | Bundle staging, safety guards, and shell syntax checks. |
| Daemon contracts | Go tests in `daemon/lib/...` cover config, catalog, caps, routes, access code, Home hook routes, integrations, MQTT, HomeKit settings, backgrounds, and the NAM wrapper. |
| Web apps | Source and packaging checks in `tests/test_tv_ui.py`, `test_remote_ui.py`, `test_setup_ui.py`, and `test_dashboard_shipping.py`. |
| Docs | Link check, docs site build, and page tests. |
| TV shell client | `tests/test_tv_shell.py` covers the `:2323` client framing and errors. |

## Checks that need hardware

The host suite does not emulate the TV browser, SELinux policy, iptables, the
PHI page, HomeKit pairing, or app launch. Record those results in a hardware
report with the model, chassis, firmware, FreeTitan version, commands, and
recovery path. Redact device identifiers and credentials.

## Adding a test

Add a unit test when you change parsing, validation, path safety, staging,
routing, or a docs structure. Keep hardware-only steps in docs. Do not write a
test that needs the vendor firmware or a live TV for the default suite.

The `docs` workflow runs `mkdocs build --strict`. A page that leaves the docs
directory or links to a missing file fails that build.
