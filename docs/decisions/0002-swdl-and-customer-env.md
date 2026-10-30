# Prefer `/swdl` and `customer_env.sh` over DNS/TLS hijacks

`run_custom_impl.sh` already bind-mounts `/swdl` payloads over the read-only application partition, and `run.sh` sources `/mtd_apdat/customer_env.sh` as root before appmgr. We will use these seams for local UI/browser/config changes. We will not use a DNS or TLS hijack of `eu.app.titanos.tv` as the local-UI strategy.

**Status:** accepted

**Consequences:** The local UI must work with the stock browser/native UI or a page loaded through a supported local path. `DP_203` and the cloud-keyboard dependency are avoided rather than worked around.
