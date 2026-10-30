#!/bin/sh
# Backup/restore the small, user-space state used by the custom-OS experiments.
# Run on the TV as root. It never touches the rootfs, bootloader, or eMMC.

set -u

BASE=/mtd_rwarea/apdat
STAMP=$(date +%Y%m%d-%H%M%S 2>/dev/null || echo unknown)
BACKUP_DIR="$BASE/backup-$STAMP"

usage() {
    echo "usage: $0 backup|status|restore <backup-dir>"
}

do_backup() {
    mkdir -p "$BACKUP_DIR" || exit 1
    {
        echo "date: $(date 2>/dev/null)"
        echo "id: $(id 2>/dev/null)"
        echo "cmdline: $(cat /proc/cmdline 2>/dev/null)"
        echo "ui-page: $(readlink -f /mtd_apdat/ui/page 2>/dev/null)"
        echo "ui-link: $(readlink /mtd_apdat/ui/page 2>/dev/null)"
        echo
        echo "--- customer_env.sh ---"
        cat "$BASE/customer_env.sh" 2>/dev/null
        echo
        echo "--- df ---"
        df -h /mtd_rwarea /swdl 2>/dev/null
        echo
        echo "--- mounts ---"
        cat /proc/mounts
        echo
        echo "--- ps ---"
        ps w 2>/dev/null
    } > "$BACKUP_DIR/state.txt"

    [ -f "$BASE/customer_env.sh" ] && cp -a "$BASE/customer_env.sh" "$BACKUP_DIR/customer_env.sh"
    [ -f "$BASE/root_boot.sh" ] && cp -a "$BASE/root_boot.sh" "$BACKUP_DIR/root_boot.sh"
    if [ -d /swdl/UI ]; then
        tar -czf "$BACKUP_DIR/swdl-UI.tar.gz" -C /swdl UI 2>/dev/null || true
    fi
    sync
    echo "backup: $BACKUP_DIR"
}

do_status() {
    echo "ui-page: $(readlink -f /mtd_apdat/ui/page 2>/dev/null)"
    echo "ui-link: $(readlink /mtd_apdat/ui/page 2>/dev/null)"
    echo "customer_env.sh:"
    cat "$BASE/customer_env.sh" 2>/dev/null || echo "(missing)"
    echo "df:"
    df -h /mtd_rwarea /swdl 2>/dev/null
    echo "swdl/UI:"
    ls -la /swdl/UI 2>/dev/null || echo "(missing)"
}

do_restore() {
    dir=$1
    [ -d "$dir" ] || { echo "missing backup dir: $dir"; exit 1; }
    if [ -f "$dir/customer_env.sh" ]; then
        cp -a "$dir/customer_env.sh" "$BASE/customer_env.sh"
        echo "restored $BASE/customer_env.sh"
    fi
    rm -f /mtd_apdat/ui/page
    ln -s /mtd_apexe/board/mframework/webui/PHI/page /mtd_apdat/ui/page
    echo "reset /mtd_apdat/ui/page to the stock page"
    echo "if you staged /swdl/UI/page.poc, remove it and cold boot:"
    echo "  rm -rf /swdl/UI/page.poc"
}

case "${1:-}" in
    backup) do_backup ;;
    status) do_status ;;
    restore) [ $# -eq 2 ] || { usage; exit 1; }; do_restore "$2" ;;
    *) usage; exit 1 ;;
esac
