# Share profiles as sanitised settings JSON

**Status:** accepted, 2026-12-22.

## Context

Owners want to share themes and home setups. The runtime config carries the
access code, JointSpace credentials and app secret, MQTT password, HomeKit
setup code, and device id. Copying `server.json` between TVs would leak those
secrets and break pairing. A future gallery or import bundle should not start
from an unsafe format.

## Decision

Define a shareable profile as a subset of the existing `POST /api/settings`
patch:

- `name` and the `profile` fields for accent, clock, date, audio preference,
  app ids, and background mode or interval;
- optional `launcher.block_titanos`;
- no credentials, tokens, device ids, integration URLs, or weather
  coordinates unless the owner adds them on purpose;
- wallpaper files and CSS stay separate files with their own licence and
  credit.

The daemon keeps the existing authenticated settings route as the import path.
The docs describe the format and a `curl` example. Sharing happens in GitHub
Discussions and pull requests for now. A built-in export or import bundle can
follow the roadmap once the profile format settles.

## Consequences

- The community can share a setup without a new server endpoint or a hosted
  service.
- Importing a profile cannot run a shell command or change the boot hook; it
  only updates validated settings.
- Sharing artwork, catalog entries, or bind mounts stays a separate file or
  code review step.
- A future gallery can reuse the same profile format and add image bundles
  later.
