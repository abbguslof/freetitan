#!/bin/sh
# One-shot boot trigger: open the stock offline launcher (with the FreeTitan
# page installed) after browser.out starts.
#
# Run on the TV as root, normally from customer_env.sh:
#   [ -f /mtd_rwarea/apdat/freetitan-boot.sh ] && \
#       /bin/sh /mtd_rwarea/apdat/freetitan-boot.sh &
#
# Disable with: rm /mtd_rwarea/apdat/freetitan-boot.on
# Recovery: remove the customer_env.sh line or cold boot; the USB root stick
# remains the first-class recovery path.

set -u

BASE=/mtd_rwarea/apdat
FLAG=$BASE/freetitan-boot.on
LOCK=/tmp/freetitan-boot.lock
LOG=$BASE/freetitan-boot.log
PRELOAD=$BASE/libfreetitan-open-offline.so

[ -f "$FLAG" ] || exit 0
[ -f "$PRELOAD" ] || {
    echo "$(date 2>/dev/null) missing $PRELOAD" >> "$LOG"
    exit 1
}

# The lock lives in /tmp, so it is per-boot.
[ -f "$LOCK" ] && exit 0
touch "$LOCK"

echo "$(date 2>/dev/null) waiting for browser.out" >> "$LOG"
n=0
while [ "$n" -lt 90 ]; do
    pgrep -x browser.out >/dev/null 2>&1 && break
    sleep 1
    n=$((n + 1))
done
if [ "$n" -ge 90 ]; then
    echo "$(date 2>/dev/null) browser.out not found" >> "$LOG"
    exit 1
fi

# Let the stock home finish creating its window before opening the launcher.
sleep 3
LD_PRELOAD="$PRELOAD" /usr/bin/id >/dev/null 2>&1
rc=$?
echo "$(date 2>/dev/null) trigger rc=$rc" >> "$LOG"
exit "$rc"
