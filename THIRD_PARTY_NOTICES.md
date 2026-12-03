# Third-party notices

`linux.svg` bundles the following third-party components. They are not
relicensed by this project; their original licenses continue to apply.

## v86

- Project: https://github.com/copy/v86
- Version used: 0.5.494 (npm `v86`)
- License: BSD-2-Clause
- Files: `libv86.js`, `v86.wasm` (embedded in `linux.svg`)

```text
Copyright (c) 2012, The v86 contributors
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Linux kernel

- Component: Linux 2.6.34.14, i686 `bzImage`
- License: GPL-2.0
- Source: https://cdn.kernel.org/pub/linux/kernel/v2.6/linux-2.6.34.14.tar.xz
- Original distribution: https://copy.sh/v86/images/linux.iso

The kernel was extracted from the Buildroot guest image distributed by the
v86 project. The corresponding upstream source is available at the link above.

## BusyBox

- Component: BusyBox 1.21.1
- License: GPL-2.0
- Source: https://busybox.net/downloads/busybox-1.21.1.tar.bz2
- Original distribution: https://copy.sh/v86/images/linux.iso

## uClibc

- Component: uClibc 0.9.33.2 (`libuClibc`, `ld-uClibc`)
- License: LGPL-2.1
- Source: https://uclibc.org/downloads/uClibc-0.9.33.2.tar.bz2

## Buildroot

- Component: Buildroot 2013.08.1 userland
- License: GPL-2.0
- Source: https://buildroot.org/downloads/buildroot-2013.08.1.tar.gz

## SeaBIOS

- Component: x86 firmware (`seabios.bin`)
- License: LGPLv3
- Source: https://github.com/coreboot/seabios
- Distributed by: https://github.com/copy/v86

## VGA BIOS

- Component: Bochs/VGA option ROM (`vgabios.bin`)
- License: LGPL-2.1
- Source: https://github.com/copy/v86/tree/master/bios
- Distributed by: https://github.com/copy/v86

## Notes on GPL/LGPL compliance

This repository is a packaging and build project, not the upstream source for
the kernel, BusyBox, uClibc, Buildroot, SeaBIOS, or the VGA BIOS. The links
above point to the corresponding upstream sources. The build inputs in
`extract/` and the scripts in this repository are provided so the packaged
guest can be inspected and rebuilt.

If you redistribute `linux.svg`, keep this notice and the upstream source
links with it.
