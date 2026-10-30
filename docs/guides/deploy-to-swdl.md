# Deploy to `/swdl`

Status: **PLANNED.** Use only with a recovery stick.

`/swdl` is a writable ext4 partition. `run_custom_impl.sh` bind-mounts parts of
it over the read-only application partition early in boot. The vendor checks:

```text
/swdl/UI/page
/swdl/com.tpv.opera
/swdl/com.nvt.opera
/swdl/framework-daemon
/swdl/rpc_plugins
/swdl/libnettvp.so
```

## Build a bundle

```bash
python3 tools/deploy_swdl.py build --source src/dashboard --output dist/local-ui.tar.gz
```

The bundle contains the dashboard and a manifest. It does not contain vendor
files or secrets.

## Stage on the TV

The safest first target is a marker page, not the full UI. Serve the bundle from
the workstation:

```bash
python3 -m http.server 8000 --bind 0.0.0.0
```

On the TV root shell:

```sh
mkdir -p /swdl/UI/page.poc
cd /tmp
wget -O local-ui.tar.gz http://<WORKSTATION_IP>:8000/dist/local-ui.tar.gz
tar -xzf local-ui.tar.gz -C /swdl/UI/page.poc
ls -l /swdl/UI/page.poc
```

Do not move it into `/swdl/UI/page` until the marker test is understood and the
rollback is ready.

## Rollback

```sh
mv /swdl/UI/page /swdl/UI/page.bak 2>/dev/null || true
# or remove the POC directory
rm -rf /swdl/UI/page.poc
```

Cold boot. If `/swdl/UI/page` is gone, the vendor overlay is skipped and the
stock page is used.

## Space check

```sh
df -h /swdl
```

If `/swdl` is too small, use a `customer_env.sh` bind mount from
`/mtd_rwarea/apdat` instead. Do not delete vendor files to make room.
