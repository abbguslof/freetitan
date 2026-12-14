#!/bin/sh
# Sourced snippet for /mtd_rwarea/apdat/customer_env.sh.
# BEGIN FREETITAN CUSTOM ROOTFS
(
    BB=/mtd_rwarea/apdat/busybox
    FR=/tmp/freetitan-root
    FD=/tmp/freetitan-data
    INSTALL=/swdl/freetitan
    if [ ! -f /mtd_rwarea/apdat/no_custom_rootfs ] &&
       [ -f "$INSTALL/rootfs.sqsh" ] &&
       ! grep -q " $FR " /proc/mounts; then
        mkdir -p "$FR" "$FD" 2>/dev/null
        $BB losetup /dev/loop6 "$INSTALL/rootfs.sqsh" 2>/dev/null
        mount -t squashfs -o ro /dev/loop6 "$FR" 2>/dev/null
        # The host-built image has no SELinux xattrs. Use the stock labeled
        # executables (same files) and the labeled static BusyBox so the
        # chroot can execute. The custom dashboard/init/server are seeded into
        # the writable data /etc before the stock /usr bind hides the image /usr.
        for d in bin lib lib32 sbin; do
            mount --bind "/$d" "$FR/$d" 2>/dev/null
        done
        if [ -f "$INSTALL/data.img" ]; then
            $BB losetup /dev/loop5 "$INSTALL/data.img" 2>/dev/null
            mount -t ext4 /dev/loop5 "$FD" 2>/dev/null
            for d in etc var home root opt usr/local; do
                mkdir -p "$FD/$d" 2>/dev/null
            done
            if [ -z "$(ls -A "$FD/etc" 2>/dev/null)" ]; then
                cp -a "$FR/etc/." "$FD/etc/" 2>/dev/null
            fi
            mkdir -p "$FD/etc/freetitan/bin" "$FD/var/lib/freetitan" 2>/dev/null

            # The dashboard and init are image products, so update them when
            # the image changes. The runtime server config is never overwritten.
            want=$(cat "$FR/etc/freetitan/dashboard.version" 2>/dev/null)
            have=$(cat "$FD/etc/freetitan/dashboard.version" 2>/dev/null)
            if [ -d "$FR/usr/share/freetitan/dashboard" ] &&
               { [ ! -d "$FD/etc/freetitan/dashboard" ] ||
                 { [ -n "$want" ] && [ "$want" != "$have" ]; }; }; then
                rm -rf "$FD/etc/freetitan/dashboard" 2>/dev/null
                cp -a "$FR/usr/share/freetitan/dashboard" "$FD/etc/freetitan/dashboard" 2>/dev/null
                printf '%s\n' "$want" > "$FD/etc/freetitan/dashboard.version" 2>/dev/null
            fi

            if [ -f "$FR/usr/bin/freetitan-init" ]; then
                cp -a "$FR/usr/bin/freetitan-init" "$FD/etc/freetitan/freetitan-init.new" 2>/dev/null
                sed -i 's#^BASE=.*#BASE=/etc/freetitan/dashboard#; s#^BB=.*#BB=/mtd_rwarea/apdat/busybox#' \
                    "$FD/etc/freetitan/freetitan-init.new" 2>/dev/null
                chmod 755 "$FD/etc/freetitan/freetitan-init.new" 2>/dev/null
                if ! cmp -s "$FD/etc/freetitan/freetitan-init.new" \
                            "$FD/etc/freetitan/freetitan-init" 2>/dev/null; then
                    mv -f "$FD/etc/freetitan/freetitan-init.new" \
                          "$FD/etc/freetitan/freetitan-init" 2>/dev/null
                else
                    rm -f "$FD/etc/freetitan/freetitan-init.new" 2>/dev/null
                fi
            fi

            if [ -f "$FR/usr/bin/freetitan-server" ] &&
               ! cmp -s "$FR/usr/bin/freetitan-server" \
                         "$FD/etc/freetitan/bin/freetitan-server" 2>/dev/null; then
                cp -f "$FR/usr/bin/freetitan-server" \
                      "$FD/etc/freetitan/bin/freetitan-server" 2>/dev/null
                chmod 755 "$FD/etc/freetitan/bin/freetitan-server" 2>/dev/null
            fi

            if [ -f "$FR/usr/bin/freetitan-nam" ] &&
               ! cmp -s "$FR/usr/bin/freetitan-nam" \
                         "$FD/etc/freetitan/bin/freetitan-nam" 2>/dev/null; then
                cp -f "$FR/usr/bin/freetitan-nam" \
                      "$FD/etc/freetitan/bin/freetitan-nam" 2>/dev/null
                chmod 755 "$FD/etc/freetitan/bin/freetitan-nam" 2>/dev/null
            fi

            # A stock iptables_exec_t binary transitions to the iptables domain,
            # which is denied traversal of the unlabeled chroot root under the
            # stock enforcing policy. Copy the same xtables binary into the
            # custom bin (unlabeled) so it runs without that transition.
            for tool in iptables ip6tables; do
                if [ -x "$FR/usr/sbin/$tool" ] &&
                   ! cmp -s "$FR/usr/sbin/$tool" \
                             "$FD/etc/freetitan/bin/$tool" 2>/dev/null; then
                    cp -f "$FR/usr/sbin/$tool" \
                          "$FD/etc/freetitan/bin/$tool" 2>/dev/null
                    chmod 755 "$FD/etc/freetitan/bin/$tool" 2>/dev/null
                fi
            done

            if [ -f "$FR/etc/freetitan/server.json" ] &&
               [ ! -f "$FD/etc/freetitan/server.json" ]; then
                cp -f "$FR/etc/freetitan/server.json" "$FD/etc/freetitan/server.json" 2>/dev/null
            fi
            if [ -f "$FD/etc/freetitan/server.json" ] &&
               [ ! -f "$FD/var/lib/freetitan/server.json" ]; then
                cp -f "$FD/etc/freetitan/server.json" "$FD/var/lib/freetitan/server.json" 2>/dev/null
                chmod 600 "$FD/var/lib/freetitan/server.json" 2>/dev/null
            fi

            # New image products that are seed-once: the app catalog and the
            # conservative capability default. A user or level layer that has
            # already edited them is never overwritten.
            for f in catalog.json caps.json; do
                if [ -f "$FR/etc/freetitan/$f" ] &&
                   [ ! -f "$FD/etc/freetitan/$f" ]; then
                    cp -f "$FR/etc/freetitan/$f" "$FD/etc/freetitan/$f" 2>/dev/null
                fi
            done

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
            $BB chroot "$FR" /bin/sh /etc/freetitan/freetitan-init boot 2>/dev/null
        fi
    fi
)
# END FREETITAN CUSTOM ROOTFS
