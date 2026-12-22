# Contributing

Thanks for helping improve FreeTitan.

FreeTitan is an experimental work in progress. Incomplete features, rough edges,
and placeholder app banners are expected. Clear bug reports, small fixes, and
notes about what broke are useful.

FreeTitan is the custom userspace after root. The jailbreak, persistence, and
recovery path live in the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Please send root-path changes there.

## Community

Use [GitHub Discussions](https://github.com/abbguslof/freetitan/discussions)
for questions, setup help, show and tell, and ideas. Use
[issues](https://github.com/abbguslof/freetitan/issues/new/choose) for
reproducible bugs, hardware reports, and feature requests. Share profiles and
themes with the rules in [Share your setup](docs/guides/share.md).

## Security

Use the [private vulnerability report](https://github.com/abbguslof/freetitan/security/advisories/new)
for security issues. Do not open a public issue or Discussion. GitHub requires
a CWE; pick the closest match and explain any uncertainty in the report.

## Development setup

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m unittest discover tests
(cd daemon && go test ./...)
python3 tests/check_docs_links.py
```

Build the web apps and the docs site when you change them:

```bash
sh tools/build_ui.sh
python3 -m pip install -r requirements-docs.txt
mkdocs build --strict
```

The Python tests use the standard library. Go 1.22 and Node 20+ build the
server and the three Vite apps. See [Dev setup](docs/guides/dev-setup.md) and
[Testing](docs/guides/testing.md).

## Repository rules

- **No secrets or real device data.** Access codes, tokens, JointSpace
  credentials, app secrets, MQTT passwords, HomeKit codes, serials, MACs,
  SSIDs, private or public IPs, workstation usernames, private keys, and raw
  captures are not accepted. Use placeholders (`<TV_IP>`, `192.0.2.0/24`,
  `02:00:00:00:00:00`).
- **No vendor firmware.** Do not commit `.pkg`, `.zip`, SquashFS, extracted
  rootfs, vendor app logos, or other proprietary payloads. `assets/` is
  gitignored for local firmware except for the tracked banner, logo, and
  social preview. Document how to obtain and verify firmware instead.
- **Shared profiles stay sanitised.** A profile posted in a Discussion,
  issue, or pull request must carry UI settings only. Never include
  `/var/lib/freetitan/server.json` or the fields listed in
  [Share your setup](docs/guides/share.md).
- **Write scope is small.** FreeTitan writes only `/swdl/freetitan` and its
  hook and backups under `/mtd_rwarea/apdat`. Do not add rootfs, bootloader,
  eMMC boot-area, kernel, or NFSB writes.
- **Every TV-side change needs a recovery note and a rollback command.**
- **Use the existing seams:** `customer_env.sh`, `/swdl/freetitan`,
  `/etc/freetitan/bind-mounts`, and the Home hook.
- **No third-party binaries without notices.** If you add a binary or asset,
  add its licence and source to `THIRD_PARTY_NOTICES.md` and `CREDITS.md`.
- **Label status.** Use **VERIFIED**, **BUILT**, **REPORTED**, **OPEN**, or
  **PLANNED** in docs. Keep a design idea out of a verified section.
- **Keep docs and site consistent.** Follow the existing voice, use plain
  sentences, and avoid em dashes. Update the matching page when behaviour
  changes.
- **Custom UI changes.** Keep the Home hook handshake and helper in
  `daemon/assets/custom-ui.js` compatible with the contract in
  `docs/guides/custom-ui.md`. Test `examples/custom-ui/` in a browser before
  changing the helper or API it uses.

## Issues

- **Bug report** for a reproducible problem in the home, remote, wizard,
  server, install, or docs.
- **Hardware report** for a result on another model or firmware. Include the
  model, chassis, firmware, FreeTitan revision, commands, observed result, and
  recovery path.
- **Feature request** for a customisation, custom app, banner art, or community
  feature.
- **Ideas** in Discussions for an open-ended proposal.
- For a TV-side security issue, use the private advisory form.

## Pull requests

1. Describe the change and the hardware or host checks you ran.
2. Run the tests, Go tests, UI builds, docs link check, and the docs build
   when relevant.
3. Confirm no secrets, real identifiers, vendor firmware, or credentials are
   in the diff.
4. Update the matching doc, screenshot, or decision record when behaviour
   changes.
5. Keep commits focused. Prefix with `docs:`, `ui:`, `daemon:`, `tools:`,
   `tests:`, or `chore:`.

Suggested local checks:

```bash
python3 -m unittest discover tests
(cd daemon && gofmt -l . && go vet ./... && go test ./...)
sh tools/build_ui.sh
python3 -m compileall -q tools tests
python3 tests/check_docs_links.py
sh -n tools/*.sh rootfs-overlay/usr/bin/freetitan-init
python3 -m pip install -r requirements-docs.txt
mkdocs build --strict
```

By contributing you agree that your original code, documentation, and art are
licensed under the MIT License. Third-party material must keep its own licence.
