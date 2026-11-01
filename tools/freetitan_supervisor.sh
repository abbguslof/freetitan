#!/bin/sh
# Stop the voice-assistant children the native idtv starts outside appmgr.
# Run on the TV as root from customer_env.sh. Disable with:
#   rm /mtd_rwarea/apdat/freetitan-supervisor.on
#
# This is a targeted supervisor, not a broad pkill: it only touches the named
# voice processes. The appmgr manifest already disables det/cul/xtv/poss/
# sambatv/apvr/HbbTV and the other appmgr bloat.

set -u

BASE=/mtd_rwarea/apdat
FLAG=$BASE/freetitan-supervisor.on
LOG=$BASE/freetitan-supervisor.log

[ -f "$FLAG" ] || exit 0

echo "$(date 2>/dev/null || echo unknown) start" >> "$LOG"
while true; do
    for name in WWAlexa TpvGAApp iotapp mvoiceapp; do
        for pid in $(pgrep -x "$name" 2>/dev/null); do
            if kill -9 "$pid" 2>/dev/null; then
                echo "$(date 2>/dev/null || echo unknown) killed $name $pid" >> "$LOG"
            fi
        done
    done
    sleep 5
done
