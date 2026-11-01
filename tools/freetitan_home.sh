#!/bin/sh
# Re-open the FreeTitan offline launcher when the native web UI gets focus
# (the Home key), instead of waiting for the blocked cloud home to time out.
# Run on the TV as root from customer_env.sh. Disable with:
#   rm /mtd_rwarea/apdat/freetitan-home.on
#
# Requires /mtd_rwarea/tbrowser_log_to_file so browser.out writes
# /tmp/tbrowser.log. The match is deliberately narrow (webui focus only).

set -u

BASE=/mtd_rwarea/apdat
FLAG=$BASE/freetitan-home.on
LOG=$BASE/freetitan-home.log
PRELOAD=$BASE/libfreetitan-open-offline.so
BROWSER_LOG=/tmp/tbrowser.log

[ -f "$FLAG" ] || exit 0
[ -f "$PRELOAD" ] || exit 0

# Let the boot trigger open the first FreeTitan window before watching Home.
sleep 20

n=0
while [ ! -f "$BROWSER_LOG" ] && [ "$n" -lt 60 ]; do
    sleep 1
    n=$((n + 1))
done
[ -f "$BROWSER_LOG" ] || exit 0

echo "$(date 2>/dev/null || echo unknown) watching" >> "$LOG"
last=0

tail -n 0 -F "$BROWSER_LOG" 2>/dev/null | while IFS= read -r line; do
    case "$line" in
        *focus_win_id=26*|*webuiInfoNotify*showFocus*)
            now=$(date +%s 2>/dev/null || echo 0)
            if [ "$now" -ge "$((last + 3))" ] 2>/dev/null; then
                last=$now
                LD_PRELOAD="$PRELOAD" /usr/bin/id >/dev/null 2>&1
                echo "$(date 2>/dev/null || echo unknown) trigger" >> "$LOG"
            fi
            ;;
    esac
done
