# Telemetry and privacy

Status: **VERIFIED** in the public repo; the blocking plan is **PLANNED** here.

The public repo documents the observed traffic:

- ad auctions (`springserve`, `bidtheatre`, `wurl`, `adnxs`),
- Titan/TPV telemetry (`dac-api-prod.tpv-analytics.com`,
  `events-prod01.eu.prod.titanos.tv`, `api.rollbar.com`),
- Samba TV ACR (`platform.cid.samba.tv`),
- connectivity watchdogs (`google.com`, `yahoo.com`, `clients3.google.com`).

## Phase 1 plan

1. Do not block `app.titanos.tv` / `eu.app.titanos.tv` until the local UI is
   working. Blocking them breaks the launcher/input field.
2. Add a local DNS sink or firewall rules for telemetry/ad domains only.
3. Keep streaming/CDN domains and connectivity watchdogs working.
4. Measure before/after: DNS query counts, boot time, CPU/RAM.
5. Keep the blocklist configurable; a bad block should be a one-line revert.

## What not to do

- Do not use a DNS/TLS hijack of the cloud UI as the local UI strategy.
- Do not block the vendor CDN or app auth domains before testing the specific
  apps you use.
- Do not commit real DNS logs, MACs, serials, or IPs.
