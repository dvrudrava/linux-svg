#!/bin/bash
# Build the minimal initramfs for the SVG guest.
#
# Source of the userland is the Buildroot rootfs from the original v86
# linux.iso (extract/ROOT.BIN). We keep only BusyBox + uClibc, rebuild the
# applet symlinks and device nodes, and pack a newc cpio archive.
set -euo pipefail

PROJECT="$(cd "$(dirname "$0")" && pwd)"
WORK="${WORK:-/tmp/opencode/guest}"
ROOT="$WORK/rootfs"
OUT="$PROJECT/build"

rm -rf "$ROOT"
mkdir -p "$ROOT"/{bin,sbin,usr/bin,usr/sbin,lib,etc,dev,proc,sys,tmp,run,root,var/log,var/run,mnt,home}
mkdir -p "$OUT"

dump() {
    debugfs -R "dump $1 $2" "$PROJECT/extract/ROOT.BIN" >/dev/null 2>&1
    test -s "$2"
}

dump /bin/busybox "$ROOT/bin/busybox"
dump /lib/libuClibc-0.9.33.2.so "$ROOT/lib/libuClibc-0.9.33.2.so"
dump /lib/ld-uClibc-0.9.33.2.so "$ROOT/lib/ld-uClibc-0.9.33.2.so"
dump /etc/passwd "$ROOT/etc/passwd"
dump /etc/group "$ROOT/etc/group"

chmod 755 "$ROOT/bin/busybox"
chmod 755 "$ROOT/lib/libuClibc-0.9.33.2.so" "$ROOT/lib/ld-uClibc-0.9.33.2.so"
ln -sf libuClibc-0.9.33.2.so "$ROOT/lib/libc.so.0"
ln -sf ld-uClibc-0.9.33.2.so "$ROOT/lib/ld-uClibc.so.0"

# Recreate every applet symlink that existed in the original rootfs.
python3 - "$PROJECT/extract/ROOT.BIN" "$ROOT" <<'PY'
import os, subprocess, sys

image, root = sys.argv[1], sys.argv[2]
seen = set()
for directory in ("/bin", "/sbin", "/usr/bin", "/usr/sbin"):
    out = subprocess.run(
        ["debugfs", "-R", f"ls -l {directory}", image],
        capture_output=True, text=True,
    ).stdout
    for line in out.splitlines():
        fields = line.split()
        if len(fields) < 8 or not fields[1].startswith("12") or not fields[1].endswith("777"):
            continue
        name = fields[-1]
        if name in (".", "..", "busybox") or name in seen:
            continue
        seen.add(name)
        link = os.path.join(root, "bin", name)
        if not os.path.lexists(link):
            os.symlink("busybox", link)
print(f"applet symlinks: {len(seen)}")
PY

cat > "$ROOT/etc/hostname" <<'EOF'
linuxsvg
EOF

cat > "$ROOT/etc/hosts" <<'EOF'
127.0.0.1	localhost linuxsvg
EOF

cat > "$ROOT/etc/profile" <<'EOF'
export PATH=/bin:/sbin:/usr/bin:/usr/sbin
export TERM=linux
export HOME=/root
PS1='/root% '
cd /root
EOF

cat > "$ROOT/etc/motd" <<'EOF'

  +------------------------------------------------------------------+
  |                                                                  |
  |   L I N U X . S V G                                              |
  |                                                                  |
  |   This is an SVG image that boots a real Linux kernel.           |
  |   No CD. No disk image. No host operating system.                |
  |                                                                  |
  +------------------------------------------------------------------+
      kernel  : Linux 2.6.34.14 i686
      userland: Buildroot 2013.08.1 / BusyBox / uClibc
      storage : the whole OS lives in a compressed initramfs
      console : you are talking to PID 1 through a raw shell

      try:  uname -a      cat /proc/cpuinfo      free
            ls /          dmesg | head -40      ps

EOF

cat > "$ROOT/init" <<'EOF'
#!/bin/sh
export PATH=/bin:/sbin:/usr/bin:/usr/sbin
mount -t proc proc /proc 2>/dev/null
mount -t sysfs sysfs /sys 2>/dev/null
mount -t tmpfs tmpfs /tmp 2>/dev/null
mount -t tmpfs tmpfs /run 2>/dev/null
mount -t devtmpfs devtmpfs /dev 2>/dev/null
hostname linuxsvg 2>/dev/null
printf '\033[2J\033[1;1H'
cat /etc/motd
export HOME=/root
export TERM=linux
export PS1='/root% '
cd /root
exec /bin/sh
EOF
chmod 755 "$ROOT/init"

# Device nodes must be created and archived in one fakeroot session,
# otherwise they end up as zero-byte regular files.
fakeroot bash -c '
set -e
R="$1"
rm -rf "$R/dev"
mkdir -p "$R/dev"
mknod "$R/dev/console" c 5 1
mknod "$R/dev/null"    c 1 3
mknod "$R/dev/zero"    c 1 5
mknod "$R/dev/full"    c 1 7
mknod "$R/dev/random"  c 1 8
mknod "$R/dev/urandom" c 1 9
mknod "$R/dev/tty"     c 5 0
mknod "$R/dev/tty0"    c 4 0
mknod "$R/dev/tty1"    c 4 1
mknod "$R/dev/ttyS0"   c 4 64
mknod "$R/dev/ptmx"    c 5 2
mknod "$R/dev/kmsg"    c 1 11
chmod 600 "$R/dev/console"
cd "$R"
find . -print0 | cpio --null -o -H newc --owner=0:0 2>/dev/null | gzip -9 > "$2"
' bash "$ROOT" "$OUT/rootfs.cpio.gz"

gzip -dc "$OUT/rootfs.cpio.gz" > "$OUT/rootfs.cpio"

printf 'initramfs: %s raw / %s gzip\n' \
    "$(stat -c%s "$OUT/rootfs.cpio")" "$(stat -c%s "$OUT/rootfs.cpio.gz")"
