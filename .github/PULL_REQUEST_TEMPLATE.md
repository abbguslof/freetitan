## What changed

<!-- One or two sentences. -->

## Verification

- [ ] `python3 -m unittest discover tests` passes.
- [ ] `(cd daemon && gofmt -l . && go vet ./... && go test ./...)` passes.
- [ ] UI builds: `sh tools/build_ui.sh` passes when `ui/` changed.
- [ ] `python3 -m compileall -q tools tests` passes.
- [ ] `sh -n tools/*.sh rootfs-overlay/usr/bin/freetitan-init` passes when shell files changed.
- [ ] `python3 tests/check_docs_links.py` passes.
- [ ] `mkdocs build --strict` passes when docs changed.
- [ ] Hardware-tested? If yes, state the model and firmware and attach a redacted log or update `STATE.md`.

## Safety

- [ ] No real serial, MAC, SSID, IP, access code, token, pairing credential, HomeKit code, or private key.
- [ ] No vendor firmware, extracted vendor filesystem, or raw device dump.
- [ ] Shared profiles carry UI settings only and no `server.json` fields.
- [ ] The change preserves the documented restore path and the toolkit's ownership of root.
- [ ] Docs, screenshots, or decision records are updated when behaviour changed.
