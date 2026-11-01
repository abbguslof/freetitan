#!/bin/sh
# Stage, label, verify, and page the runtime com.tpv.opera copy on /swdl.
# Run on the TV as root. No rootfs, bootloader, or eMMC writes.
#
# Why /swdl: the stock run_custom_impl.sh bind-mounts /swdl/com.tpv.opera over
# /mtd_apexe/board/com.tpv.opera at boot, before appmgr. Unlike /mtd_rwarea,
# /swdl is not touched by run.sh's `restorecon -RF /mtd_rwarea` (line 515), so
# the copy keeps its labels across reboots.
#
# Label scheme (matches the live app):
#   directories      idtv_data_t      (appmgr/tpvopera can traverse)
#   regular files    default_t
#   executables      tpvopera_exec_t  (from the live app; entrypoints/scripts)
#   symlinks         default_t
#
# Recovery: remove /swdl/com.tpv.opera and /mtd_rwarea/apdat/freetitan-boot.on,
# then cold boot. The USB root stick remains the first-class recovery path.

set -u

SRC=/mtd_apexe/board/com.tpv.opera
DST=/swdl/com.tpv.opera
BASE=/mtd_rwarea/apdat
EXECLIST=$BASE/opera-exec.list
MANIFEST=$BASE/opera-app.md5
PAGE_DIR=$BASE/ui/freetitan-page
PAGE_REL=browser_dir/pages/offlinelauncher
PAGE_BACKUP=$BASE/offlinelauncher.stock.tar
PRELOAD=$BASE/libfreetitan-open-offline.so
LOG=$BASE/opera-overlay.log

log() {
    printf '%s %s\n' "$(date 2>/dev/null || echo unknown)" "$*" >> "$LOG"
}

say() {
    printf '%s\n' "$*"
}

usage() {
    cat <<'EOF'
usage: opera-overlay.sh <command> [args]

  stage              copy the live app to /swdl and relabel it
  relabel            re-apply the label scheme to the /swdl copy
  verify             compare the /swdl copy to the recorded manifest
  page [dir]         install the FreeTitan page (default: staged dashboard)
  trigger            send 0x74 to open the stock offline launcher
  status             show the copy, mount, page, and boot flag
  unmount            unmount the /swdl copy from the app path

The /swdl copy is mounted by the stock run_custom_impl.sh on the next boot.
`stage` must run while the copy is NOT mounted. To restage:
  mv /swdl/com.tpv.opera /swdl/com.tpv.opera.old
  cold boot (the vendor no longer mounts the old path)
  opera-overlay.sh stage
  rm -rf /swdl/com.tpv.opera.old
Recovery: remove /swdl/com.tpv.opera and the boot flag, then cold boot.
EOF
}

require_root() {
    [ "$(id -u 2>/dev/null)" = "0" ] || { say "run as root"; exit 1; }
}

overlay_mounted() {
    # /proc/mounts has no "on": device mountpoint fstype options ...
    # The live squashfs mount is always present; the /swdl bind mount adds one.
    [ "$(grep -c " $SRC " /proc/mounts 2>/dev/null)" -gt 1 ]
}

hash_manifest() {
    # The offline-launcher slot is FreeTitan's page, not stock app integrity.
    ( cd "$1" && find . -type f ! -path "./$PAGE_REL/*" -exec md5sum {} + 2>/dev/null | sort -k2 )
}

exec_list() {
    # List paths whose live SELinux type is tpvopera_exec_t.
    find "$1" -type f -exec sh -c '
        src=$1
        shift 1
        for f do
            ctx=$(ls -ldZ "$f" 2>/dev/null | awk "{print \$5}")
            case "$ctx" in
                *tpvopera_exec_t*) printf "%s\n" "${f#"$src/"}" ;;
            esac
        done
    ' sh "$1" {} + | sort
}

relabel() {
    [ -d "$DST" ] || { say "missing $DST"; exit 1; }
    [ -s "$EXECLIST" ] || { say "missing $EXECLIST; run stage first"; return 1; }
    tmp=/tmp/opera-relabel.$$
    : > "$tmp"

    find "$DST" -type d -exec chcon -t idtv_data_t {} + >> "$tmp" 2>&1
    find "$DST" -type f -exec chcon -t default_t {} + >> "$tmp" 2>&1
    while IFS= read -r rel; do
        [ -n "$rel" ] || continue
        chcon -t tpvopera_exec_t "$DST/$rel" >> "$tmp" 2>&1 ||
            printf "relabel-failed %s\n" "$rel" >> "$tmp"
    done < "$EXECLIST"
    find "$DST" -type l -exec chcon -h -t default_t {} + >> "$tmp" 2>&1

    if [ -s "$tmp" ]; then
        cat "$tmp"
        log "relabel failures: $(wc -l < "$tmp")"
        rm -f "$tmp"
        return 1
    fi
    rm -f "$tmp"
    say "relabeled directories, files, executables, and symlinks"
    log "relabel done"
}

stage() {
    if overlay_mounted; then
        say "the /swdl copy is mounted; restage from a boot without it"
        say "move it aside, cold boot, then run stage (see usage)"
        exit 1
    fi
    [ -d "$SRC" ] || { say "missing $SRC"; exit 1; }
    say "staging $SRC -> $DST"
    log "stage start"
    rm -rf "$DST" || exit 1
    mkdir -p "$DST" || exit 1
    tar -C "$SRC" -cf - . | tar -C "$DST" -xpf - || {
        say "copy failed"
        log "copy failed"
        exit 1
    }
    hash_manifest "$SRC" > "$MANIFEST" || {
        say "cannot record source manifest"
        exit 1
    }
    exec_list "$SRC" > "$EXECLIST" || {
        say "cannot record executable list"
        exit 1
    }
    say "executables: $(wc -l < "$EXECLIST")"
    relabel || exit 1
    say "staged $(du -sh "$DST" 2>/dev/null | cut -f1)"
    log "stage done"
}

verify() {
    [ -d "$DST" ] || { say "missing $DST"; exit 1; }
    [ -f "$MANIFEST" ] || { say "missing $MANIFEST; run stage first"; exit 1; }
    b=/tmp/opera-dst.md5
    hash_manifest "$DST" > "$b" || { say "hash copy failed"; exit 1; }
    if diff -u "$MANIFEST" "$b" > /tmp/opera-diff.$$ 2>&1; then
        say "hashes match ($(wc -l < "$MANIFEST") files)"
        log "hashes match"
    else
        say "hash mismatch"
        head -40 /tmp/opera-diff.$$ 2>/dev/null
        log "hash mismatch"
        rm -f /tmp/opera-diff.$$
        return 1
    fi
    rm -f /tmp/opera-diff.$$ "$b"
}

install_page() {
    src=${1:-$PAGE_DIR}
    [ -d "$src" ] || { say "missing page source $src"; exit 1; }
    [ -d "$DST/$PAGE_REL" ] || { say "missing $DST/$PAGE_REL"; exit 1; }

    if [ ! -f "$PAGE_BACKUP" ]; then
        tar -C "$DST/$PAGE_REL" -cf "$PAGE_BACKUP" . || {
            say "page backup failed"
            exit 1
        }
        say "backed up stock page to $PAGE_BACKUP"
    fi

    count=0
    for f in "$src"/*; do
        [ -f "$f" ] || continue
        name=${f##*/}
        cp -f "$f" "$DST/$PAGE_REL/$name" || { say "copy failed: $name"; exit 1; }
        chcon -t default_t "$DST/$PAGE_REL/$name" 2>/dev/null ||
            say "warn: label $name"
        count=$((count + 1))
    done
    [ "$count" -gt 0 ] || { say "no page files found in $src"; exit 1; }
    say "installed $count page files into $DST/$PAGE_REL"
    log "page installed from $src ($count files)"
}

trigger() {
    [ -f "$PRELOAD" ] || { say "missing $PRELOAD"; exit 1; }
    LD_PRELOAD="$PRELOAD" /usr/bin/id >/dev/null 2>&1
    say "offline-launcher trigger sent"
    log "trigger sent"
}

unmount() {
    if overlay_mounted; then
        umount "$SRC" >> "$LOG" 2>&1 && say "unmounted" || say "unmount failed (busy)"
    else
        say "not mounted from /swdl"
    fi
}

status() {
    if [ -d "$DST" ]; then
        say "copy: $(du -sh "$DST" 2>/dev/null | cut -f1) at $DST"
    else
        say "copy: missing"
    fi
    say "overlay: $(overlay_mounted && echo on || echo off)"
    say "execs: $(wc -l < "$EXECLIST" 2>/dev/null || echo missing)"
    if [ -f "$BASE/freetitan-boot.on" ]; then
        say "boot trigger: on"
    else
        say "boot trigger: off"
    fi
    if [ -d "$DST/$PAGE_REL" ]; then
        say "page: $DST/$PAGE_REL"
        ls -lZ "$DST/$PAGE_REL/index.html" "$DST/$PAGE_REL/app.js" 2>/dev/null
    fi
    say "log:"
    tail -10 "$LOG" 2>/dev/null
}

require_root

case "${1:-}" in
    stage) stage ;;
    relabel) relabel ;;
    verify) verify ;;
    page) install_page "${2:-$PAGE_DIR}" ;;
    trigger) trigger ;;
    status) status ;;
    unmount) unmount ;;
    *) usage; exit 1 ;;
esac
