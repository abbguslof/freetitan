# Publication audit

**Date:** 2026-12-22
**Target:** FreeTitan `0.4.0`, lab unit `55PUS8000/12` (`TPA256E` / `TPN256E`)
**Verdict:** **GO** for public release with the owner settings checklist below.

## What changed for publication readiness

- Added a documentation site with MkDocs Material, a docs workflow, and a
  strict build check.
- Added community files: issue forms, pull request template, Discussions
  config, funding file, conduct, security, accessibility, and this audit.
- Added a repository banner, logo, and social preview in `assets/`.
- Added customisation, sharing, FAQ, testing, configuration reference, and
  decision pages. Updated the state, server, compatibility, install, dev setup,
  and troubleshooting pages for the current `0.4.0` behavior.
- Removed a personal TV name from the state page and fixed stale references to
  `third_party/cactarium`, `design/variants`, and the removed `levels/` path.
- Fixed the first-run app selection so the Home and All apps views honor the
  chosen app ids and order.

## Checks completed

| Check | Result |
| :--- | :--- |
| Secrets and device identifiers | No real serials, MACs, SSIDs, IPs, tokens, pairing credentials, private keys, or vendor firmware in the tracked tree. The personal TV name in the state page was replaced. |
| Licence and notices | MIT for original code and art. Cactarium, Glasshouse, brutella/hap, and font notices are in `CREDITS.md` and `THIRD_PARTY_NOTICES.md`. |
| Vendor assets | Firmware and app logos stay out of git. `assets/` ignores local firmware and tracks only the banner, logo, and social preview. |
| Status labels | Docs use VERIFIED, BUILT, REPORTED, OPEN, and PLANNED. Hardware claims link to state or toolkit research. |
| Docs links | `python3 tests/check_docs_links.py` passes. |
| Docs site | `mkdocs build --strict` passes with the docs workflow. |
| Host tests | `python3 -m unittest discover tests` passes. |
| CI | Tests, Go checks, ARM build, three UI builds, shell syntax, and docs links run in `.github/workflows/ci.yml`. |
| Art provenance | `design/PROVENANCE.md`, `CREDITS.md`, and `THIRD_PARTY_NOTICES.md` cover screenshots, wallpapers, fonts, and new branding assets. |

## Owner settings checklist

GitHub repository settings live outside the repository. Set these before or
right after the first push:

- [ ] Enable **GitHub Discussions** with categories: Announcements, General,
      Ideas, Q&A, Show and tell, Models and firmware.
- [ ] Confirm **Issues** are enabled and the issue forms render.
- [ ] Confirm **Private vulnerability reporting** is enabled under Security, so
      the advisory link in `SECURITY.md` and the issue template config works.
- [ ] Set **GitHub Pages** source to **GitHub Actions** so
      `.github/workflows/docs.yml` can deploy the docs site.
- [ ] Upload `assets/social-preview.png` under Settings, Social preview.
- [ ] Add the repository description: "A local home, phone remote, and Apple
      Home for a rooted Philips Titan OS TV."
- [ ] Add topics: `philips-titan-os`, `titan-os`, `rooted-tv`, `custom-launcher`,
      `tv-launcher`, `homekit`, `home-assistant`, `right-to-repair`.
- [ ] Check the repository website field points to
      `https://abbguslof.github.io/freetitan/`.
- [ ] Check that the Actions workflows have permission to deploy Pages
      (`pages: write`, `id-token: write`) and that the environment allows
      `main`.
- [ ] Add the repository to the toolkit's related links if desired, and add a
      link back from the toolkit docs.

## Non-blocking follow-ups

- Run `mkdocs build --strict` in a clean Python 3.12 environment before the
  first Pages deploy; the local checks used the workstation environment.
- Replace the screenshots in `design/` after the next visual change so the
  README, docs site, and app match.
- Pair HomeKit, confirm the on-TV overlay, Wi-Fi setup, and web launch on the
  replacement board, then update `STATE.md`.
- Add built-in profile export and import when the share format has real use.
- Add a small set of example community profiles after the first owners share
  theirs.

## Files that stay private

- `assets/firmware/` and local model assets.
- `dist/` build output.
- `/var/lib/freetitan/server.json`, uploads, and pairing data.
- Full eMMC backups and raw captures.
