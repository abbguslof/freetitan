# Project

Current release: `0.4.0`. The repository is MIT-licensed. FreeTitan is an
experimental work in progress; see the warning in the
[root README](https://github.com/abbguslof/freetitan#readme).

| Page | Use it for |
| :--- | :--- |
| [Project state](https://github.com/abbguslof/freetitan/blob/main/STATE.md) | What is verified on hardware, what is open, and the next checks. |
| [Changelog](https://github.com/abbguslof/freetitan/blob/main/CHANGELOG.md) | Release history. |
| [Contributing](https://github.com/abbguslof/freetitan/blob/main/CONTRIBUTING.md) | Development setup, tests, redaction rules, and the PR checklist. |
| [Security](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md) | Threat model, disclosure, and redaction. |
| [Accessibility](https://github.com/abbguslof/freetitan/blob/main/ACCESSIBILITY.md) | UI and docs scope, known gaps, and reporting. |
| [Community](community.md) | Discussions, issues, show and tell, and support boundaries. |
| [Publication audit](https://github.com/abbguslof/freetitan/blob/main/PUBLICATION_AUDIT.md) | Public-release checks and repository settings checklist. |
| [Support](https://github.com/sponsors/abbguslof) | Optional GitHub Sponsors; it buys project time, not features or priority. |
| [Licence](https://github.com/abbguslof/freetitan/blob/main/LICENSE) | MIT. |

## How the project is organized

- `daemon/` contains the first-party Go server, its packages, and the embedded
  admin UI and Home hook.
- `ui/` contains the three Vite and TypeScript apps: home, phone remote, and
  first-run wizard.
- `rootfs-overlay/` contains the boot init and seed config, catalog, and
  bind-mount manifest.
- `tools/` contains the image build, deploy, Home hook, safety, and TV shell
  tools.
- `tests/` contains the host test suite and the docs link check.
- `design/` contains product screenshots and the built-in wallpaper.
- `assets/` contains the repository banner, logo, and social preview.
- `docs/` contains this site and the architecture records.

## Sister project

The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
owns root, persistence, recovery, firmware research, and the WPE and
`titan-shell` launcher building blocks. FreeTitan owns the product layer:
local home, setup wizard, phone remote, Apple Home bridge, app catalog, and the
community setup format.

Each repo stands on its own. FreeTitan links to the toolkit for rooting and
restoring, and the toolkit links to FreeTitan for a ready-made home. Changes
to the root path, boot hooks, or recovery belong in the toolkit. Changes to
the home, apps, server, docs, and community guides belong here.

The root [README](https://github.com/abbguslof/freetitan#readme) is the GitHub
front door. This site is the searchable reference.
