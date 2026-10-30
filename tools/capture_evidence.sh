#!/bin/sh
# Capture a redaction-friendly snapshot of the TV state for an experiment.
# Run on the TV as root. Output: /mtd_rwarea/apdat/evidence-<timestamp>.txt

set -u
BASE=/mtd_rwarea/apdat
STAMP=$(date +%Y%m%d-%H%M%S 2>/dev/null || echo unknown)
OUT="$BASE/evidence-$STAMP.txt"

{
    echo "=== date ==="; date 2>/dev/null
    echo "=== id ==="; id 2>/dev/null
    echo "=== uptime ==="; cat /proc/uptime 2>/dev/null
    echo "=== cmdline ==="; cat /proc/cmdline 2>/dev/null
    echo "=== selinux ==="; cat /sys/fs/selinux/enforce 2>/dev/null
    echo "=== ui-page ==="; readlink -f /mtd_apdat/ui/page 2>/dev/null; readlink /mtd_apdat/ui/page 2>/dev/null
    echo "=== mounts ==="; cat /proc/mounts
    echo "=== ps ==="; ps w 2>/dev/null
    echo "=== netstat ==="; netstat -ltn 2>/dev/null
    echo "=== df ==="; df -h /mtd_rwarea /swdl 2>/dev/null
    echo "=== apdat ==="; ls -la "$BASE" 2>/dev/null
    echo "=== swdl ==="; ls -la /swdl 2>/dev/null
    echo "=== swdl/UI ==="; ls -la /swdl/UI 2>/dev/null
    echo "=== iptables ==="; iptables -S INPUT 2>/dev/null
} > "$OUT" 2>&1

echo "captured: $OUT"
echo "copy it to the workstation under assets/evidence/ and redact the TV IP/MAC/serial"
