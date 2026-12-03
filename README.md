# Linux in an SVG

**A real Linux 2.6.34 machine that boots inside a single SVG file.**

No server, no CD, no disk image, no network. Download one image file, open it in a browser, and you are at a BusyBox root shell.

![Linux console running inside linux.svg](docs/screenshot.png)

**Artifact:** 2.76 MiB · **Guest:** Linux 2.6.34.14 / BusyBox 1.21.1 · **Emulator:** [v86](https://github.com/copy/v86)

**Project page:** [dvrudrava.github.io/linux-svg](https://dvrudrava.github.io/linux-svg/)

---

## Why

An SVG file opened as a top-level document is allowed to run JavaScript. That makes it an unusual but genuine single-file application container: an image format that can carry a whole computer.

This project keeps the container, removes the usual virtual-machine baggage, and boots the smallest useful Linux guest directly:

- no ISO, El Torito, or ISOLINUX stage;
- no multi-megabyte ext2 root filesystem;
- just a kernel, a tiny BusyBox/uClibc initramfs, and v86.

The result is a 2.76 MiB SVG that reaches a shell in roughly 4–7 seconds in headless Chrome. The previous ISO-based version was 4.1 MiB.

> This is not a new CPU emulator. The x86 emulation is [v86](https://github.com/copy/v86), an existing BSD-2-Clause project. The novel part is the SVG container and the tiny direct-boot guest.

---

## Intended use and disclaimer

This is an **educational and experimental project**: a demonstration of what a
single image file can contain. Use it only on systems you own or have explicit
permission to test.

**Do not use this project for unauthorized access, attacks, evasion,
surveillance, malware delivery, or any activity that violates the law.** The
authors do not condone or support misuse. You are responsible for how you use
the code and the artifact, and it is provided **as-is, without warranty**.

The guest itself has no network device and no persistent disk, but the SVG
container executes JavaScript and starts a virtual machine. Treat untrusted
SVGs of this kind as executable code.

---

## Try it

1. **[Download `linux.svg`](https://github.com/dvrudrava/linux-svg/releases/latest)** (or clone this repository).
2. Open the file **directly in a browser** — drag it into a tab, or use `File → Open`.
3. Click the console and type:

```text
uname -a
free
ls /
cat /proc/cpuinfo
dmesg | head -40
```

> **Important:** GitHub's SVG preview and `<img src="linux.svg">` do **not** execute scripts. The file must be opened as the top-level document, not embedded as an image.

No data leaves the page. The boot does not make network requests; every byte is inside the SVG.

---

## What is inside

| Component | Role |
| --- | --- |
| `linux.svg` | The artifact: SVG shell + HTML app + six compressed binary assets |
| Linux 2.6.34.14 `bzImage` | The guest kernel (i686) |
| BusyBox 1.21.1 + uClibc | 226 Unix applets in one small initramfs |
| v86 `.wasm` + `libv86.js` | x86 PC emulation and the browser API |
| SeaBIOS + VGA BIOS | Virtual PC firmware |

The guest has 64 MiB of RAM (about 46 MiB free after boot), a text console, `/proc`, `/sys`, and `/dev`. It has no disk, no network, and no persistence.

---

## How it boots

```text
browser opens linux.svg
  └─ SVG <script> copies an embedded HTML page into an <iframe srcdoc>
       └─ app inflates gzip + base64 assets with DecompressionStream
            └─ new V86({ bzimage, initrd, bios, vga_bios })
                 └─ SeaBIOS → Linux bzImage → raw cpio initramfs
                      └─ /init mounts /proc, /sys, /dev
                           └─ /bin/sh  →  /root%
```

Two details make the tiny guest work:

1. **The kernel has no gzip initramfs decompressor.** The SVG stores the initramfs gzipped for transport, and the JavaScript inflates it before handing v86 the raw newc cpio archive.
2. **v86 hardcodes the initrd at the 64 MiB mark.** The build patches that single address to 32 MiB, so the initramfs fits inside a 64 MiB guest.

The build fails loudly if the v86 patch site is missing, rather than producing a broken image.

See [`docs/how-it-works.txt`](docs/how-it-works.txt) for the full walkthrough.

---

## Repository layout

```text
linux.svg              prebuilt, runnable artifact
build-guest.sh         builds the BusyBox/uClibc initramfs from extract/ROOT.BIN
build-svg.js           patches v86, embeds assets, writes app.html and linux.svg
svg.template.svg       SVG shell with the __APP_HTML__ placeholder
test-svg.js            headless Chrome boot and keyboard test
package.json           npm build/test scripts
extract/BZIMAGE        kernel input extracted from the original Buildroot image
extract/ROOT.BIN       Buildroot rootfs used as the BusyBox/uClibc source
seabios.bin            x86 firmware
vgabios.bin            VGA option ROM
docs/how-it-works.txt  architecture, sizes, and build notes
docs/screenshot.png    console screenshot used above
```

Generated files (`app.html`, `build/rootfs.cpio*`, `node_modules/`) are ignored by Git. The committed `linux.svg` is the release artifact.

---

## Build from source

**Requirements**

- Node.js 18+
- Python 3
- `debugfs` (e2fsprogs)
- `fakeroot`, `cpio`, `gzip`

```bash
git clone https://github.com/dvrudrava/linux-svg.git
cd linux-svg
npm ci
npm run build
```

`npm run build` runs `build-guest.sh` first (rebuilding the initramfs from `extract/ROOT.BIN`), then `build-svg.js` (gzipping and base64-encoding every asset, patching `libv86.js`, and writing `linux.svg`).

To rebuild only the final image after editing the HTML/SVG wrapper:

```bash
node build-svg.js
```

---

## Test

The test opens the SVG in headless Chrome, waits for the banner, types commands, and saves a screenshot.

```bash
CHROME_PATH=/usr/bin/google-chrome npm test
```

`CHROME_PATH` is optional; it defaults to `/usr/bin/google-chrome`. The test writes to the operating system's temporary directory unless you pass a screenshot path:

```bash
NODE_PATH=$PWD/node_modules node test-svg.js \
  "file://$PWD/linux.svg" /tmp/linux-svg.png
```

It also works over HTTP:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
NODE_PATH=$PWD/node_modules node test-svg.js \
  http://127.0.0.1:8765/linux.svg /tmp/linux-svg-http.png
```

---

## Technical notes

### Sizes

| Asset | Raw | Gzip | Base64 in SVG |
| --- | ---: | ---: | ---: |
| `BZIMAGE` (kernel) | 1,168,608 | 1,156,456 | 1,541,944 |
| `rootfs.cpio` (initramfs) | 858,624 | 456,771 | 609,028 |
| `v86.wasm` | 1,994,187 | 379,577 | 506,104 |
| `libv86.js` | 360,207 | 93,934 | 125,248 |
| `seabios.bin` | 131,072 | 65,607 | 87,476 |
| `vgabios.bin` | 36,352 | 15,944 | 21,260 |
| **`linux.svg` total** | | | **~2,896,000** |

### Browser support

Requires WebAssembly, SVG scripting, `foreignObject` iframes, and `DecompressionStream`:

- Chrome/Chromium 80+
- Firefox 113+
- Safari 16.4+

Tested in Chrome/Chromium from `file://` and `http://`.

### Limits

- Top-level document only; scripts are disabled in image contexts.
- Text console only: no GUI, no networking, no persistent disk.
- 64 MiB guest RAM; roughly 46 MiB free after boot.
- The shell prints `can't access tty; job control turned off` because PID 1 is a bare shell. Commands work normally.

---

## Security

This is a document that executes JavaScript and boots a virtual machine. Treat an untrusted SVG of this kind the same way you would treat an untrusted HTML file or executable: **do not open one you did not build or download from a source you trust.**

The artifact makes no network requests at runtime and stores no credentials. If you find a security issue in the project's own code, please open a private [security advisory](https://github.com/dvrudrava/linux-svg/security/advisories/new) rather than a public issue. See [`SECURITY.md`](SECURITY.md).

---

## Credits and licenses

Original project code (build scripts, SVG wrapper, documentation) is **MIT** licensed. See [`LICENSE`](LICENSE).

The bundled guest and emulator remain under their own licenses:

- **v86** — BSD-2-Clause, © Fabian Hemmer and contributors
- **Linux kernel 2.6.34.14** — GPL-2.0
- **BusyBox 1.21.1** — GPL-2.0
- **uClibc** — LGPL-2.1
- **Buildroot 2013.08.1** — GPL-2.0
- **SeaBIOS** — LGPLv3
- **VGA BIOS** — LGPL (Bochs/v86 distribution)

The kernel and rootfs were extracted from the Buildroot guest image distributed by the v86 project. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for source links and attribution.

---

## Contributing

Issues and pull requests are welcome. For changes that affect the guest size or boot chain, please include the before/after size and a boot test result.
