# Publication audit

**Date:** 2026-12-22
**Target:** FreeTitan `0.4.0`, lab unit `55PUS8000/12` (`TPA256E` / `TPN256E`)
**Verdict:** **GO for public preview as an experimental work in progress**, with the owner settings checklist below.

## What changed for publication readiness

- Added work-in-progress and experimental notices across the README, docs site,
  state page, contributing guide, setup wizard, issue forms, and community
  docs. They state that custom app support and correct banner artwork are still
  being worked on and that the shipped banner icons are placeholders.
- Surface Home Assistant and generic MQTT setup in the setup wizard, phone
  remote, TV Settings status, and admin page, with a smart home guide covering
  HomeKit, Home Assistant discovery, and raw MQTT topics for other platforms.
- Added a documentation site with MkDocs Material, a docs workflow, a strict
  build check, and a wider content area for tables and long sections.
- Added community files: YAML issue forms for bugs, hardware reports, and
  feature requests; Discussions templates for Q&A, Show and tell, and Ideas; a
  template chooser that links to the toolkit for root and recovery reports and
  to private vulnerability reporting; a pull request template; funding; code
  of conduct; security; accessibility; and this audit.
- Reworked the Home toward Apple TV and Hume Launcher: a full-bleed focused app
  banner, a bottom glass dock for six apps with placeholder banner icons, a
  compact corner clock with the date to its left, a 100px library peek, and
  Search, Inputs, and More in the library header.
- Reworked the setup wizard for the new Home: a **Pick your dock** step capped
  at six apps, live six-slot dock preview, numbered dock order, banner icons on
  app rows, dock selection saved to `profile.apps`, a finish summary that names
  the dock apps, and an experimental notice.
- Added **Go to default Home** to TV Settings and the phone remote for a
  one-time switch to the built-in Home, backed by `POST /api/home/default`.
  Added **Reset default Home**, backed by `POST /api/home/reset`, with a
  confirmation warning before it resets defaults and moves a custom UI
  directory to a backup folder. Tests cover both routes.
- Added a repository banner, logo, and social preview in `assets/`, refreshed
  to show the current Home, and updated the Home, setup, and Settings
  screenshots.
- Added customisation, sharing, FAQ, testing, configuration reference, and
  decision pages. Updated the state, server, compatibility, install, dev setup,
  and troubleshooting pages for the current `0.4.0` behaviour.
- Removed a personal TV name from the state page and fixed stale references to
  `third_party/cactarium`, `design/variants`, and the removed `levels/` path.
- Fixed the first-run app selection so the Home and All apps views honour the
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
| Community files | Issue forms, PR template, Discussions templates, chooser links, security policy, conduct, funding, and accessibility records are present and checked by tests. |
| Art provenance | `design/PROVENANCE.md`, `CREDITS.md`, and `THIRD_PARTY_NOTICES.md` cover screenshots, wallpapers, fonts, placeholder banner icons, and new branding assets. |

## Owner settings checklist

GitHub repository settings live outside the repository. Status checked on
2026-12-22:

- [x] Enable **GitHub Discussions** with categories Announcements, General,
      Ideas, Polls, Q&A, Show and tell. The Q&A, Show and tell, and Ideas
      templates live in `.github/DISCUSSION_TEMPLATE/`.
- [x] Welcome discussion created at
      [discussions/1](https://github.com/abbguslof/freetitan/discussions/1) in
      Announcements.
- [ ] Pin the welcome discussion in Announcements. GitHub has no public API
      mutation for pinning Discussions.
- [x] Confirm **Issues** are enabled. The bug, hardware report, and feature
      request forms live in `.github/ISSUE_TEMPLATE/`, and the template chooser
      links to Discussions, the toolkit, and private advisories.
- [x] **Private vulnerability reporting** is enabled. The API reports
      `enabled: true` on the public repository, so the advisory link in
      `SECURITY.md` and the issue template config work.
- [x] Set **GitHub Pages** source to **GitHub Actions** so
      `.github/workflows/docs.yml` can deploy the docs site. Verified Pages
      reports `build_type: workflow`.
- [ ] Upload `assets/social-preview.png` under Settings, Social preview.
      GitHub has no public API endpoint for this setting.
- [x] Repository description: "Experimental work in progress: a local home,
      phone remote, and Apple Home for a rooted Philips Titan OS TV."
- [x] Topics: `philips-titan-os`, `titan-os`, `rooted-tv`, `custom-launcher`,
      `tv-launcher`, `experimental`, `homekit`, `home-assistant`,
      `right-to-repair`, `philips-tv`, `smart-tv`, `golang`, `typescript`,
      `custom-firmware`, `reverse-engineering`, `mqtt`, `jellyfin`, `plex`,
      `stremio`.
- [x] Website field: `https://abbguslof.github.io/freetitan/`.
- [x] Actions workflows have Pages permissions (`pages: write`,
      `id-token: write`), and the CI and docs workflows pass on `main`.
- [ ] Add the repository to the toolkit's related links if desired, and add a
      link back from the toolkit docs.

## Non-blocking follow-ups

- Replace the placeholder banner icons with correct artwork and finish custom
  app support. Keep the README and docs warning current until then.
- Run `mkdocs build --strict` in a clean Python 3.12 environment before the
  first Pages deploy; the local checks used the workstation environment.
- Pair HomeKit, confirm the on-TV overlay, Wi-Fi setup, and web launch on the
  lab TV, then update `STATE.md`.
- Add built-in profile export and import when the share format has real use.
- Add a small set of example community profiles after the first owners share
  theirs.

## Files that stay private

- `assets/firmware/` and local model assets.
- `dist/` build output.
- `/var/lib/freetitan/server.json`, uploads, and pairing data.
- Full eMMC backups and raw captures.
