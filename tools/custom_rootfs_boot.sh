#!/bin/sh
# Sourced snippet for /mtd_rwarea/apdat/customer_env.sh.
# BEGIN FREETITAN CUSTOM ROOTFS
(
    FR=/tmp/freetitan-root
    FD=/tmp/freetitan-data
    INSTALL=/swdl/freetitan
    if [ ! -f /mtd_rwarea/apdat/no_custom_rootfs ] &&
       [ -f "$INSTALL/rootfs.sqsh" ] &&
       ! grep -q " $FR " /proc/mounts; then
        mkdir -p "$FR" "$FD" 2>/dev/null
        losetup /dev/loop6 "$INSTALL/rootfs.sqsh" 2>/dev/null
        mount -t squashfs -o ro /dev/loop6 "$FR" 2>/dev/null
        # The host-built image has no SELinux xattrs. Use the stock labeled
        # executables (same files) and the labeled static BusyBox so the
        # chroot can execute. The custom dashboard/init are seeded into the
        # writable data /etc before the stock /usr bind hides the image /usr.
        for d in bin lib lib32 sbin; do
            mount --bind "/$d" "$FR/$d" 2>/dev/null
        done
        if [ -f "$INSTALL/data.img" ]; then
            losetup /dev/loop5 "$INSTALL/data.img" 2>/dev/null
            mount -t ext4 /dev/loop5 "$FD" 2>/dev/null
            for d in etc var home root opt usr/local; do
                mkdir -p "$FD/$d" 2>/dev/null
            done
            if [ -z "$(ls -A "$FD/etc" 2>/dev/null)" ]; then
                cp -a "$FR/etc/." "$FD/etc/" 2>/dev/null
            fi
            if [ ! -f "$FD/etc/freetitan/freetitan-init" ] &&
               [ -f "$FR/usr/bin/freetitan-init" ]; then
                mkdir -p "$FD/etc/freetitan" 2>/dev/null
                cp -a "$FR/usr/share/freetitan/dashboard" "$FD/etc/freetitan/" 2>/dev/null
                cp -a "$FR/usr/bin/freetitan-init" "$FD/etc/freetitan/freetitan-init" 2>/dev/null
                sed -i 's#^BASE=.*#BASE=/etc/freetitan/dashboard#; s#^BB=.*#BB=/mtd_rwarea/apdat/busybox#' "$FD/etc/freetitan/freetitan-init" 2>/dev/null
                chmod 755 "$FD/etc/freetitan/freetitan-init" 2>/dev/null
            fi
            for d in etc var home root opt usr/local; do
                mount --bind "$FD/$d" "$FR/$d" 2>/dev/null
            done
        fi
        for d in usr proc sys dev run tmp mtd_apexe mtd_rwarea swdl; do
            mount --bind "/$d" "$FR/$d" 2>/dev/null
        done
        if [ -f "$FR/etc/freetitan/bind-mounts" ]; then
            while IFS=: read -r src dst; do
                case "$src" in
                    ''|'#'*) continue ;;
                esac
                [ -n "$dst" ] || continue
                [ -e "$FR$src" ] || continue
                [ -e "$dst" ] || continue
                mount --bind "$FR$src" "$dst" 2>/dev/null
            done < "$FR/etc/freetitan/bind-mounts"
        fi
        if [ -x "$FR/etc/freetitan/freetitan-init" ]; then
            /mtd_rwarea/apdat/busybox chroot "$FR" /bin/sh /etc/freetitan/freetitan-init boot 2>/dev/null
        fi
    fi
)
# END FREETITAN CUSTOM ROOTFS
