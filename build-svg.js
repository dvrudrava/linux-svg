#!/usr/bin/env node
// Build linux.svg: a single image file that boots Linux in the browser.
//
// Payload: v86 (WASM) + SeaBIOS + VGA BIOS + bzImage + BusyBox initramfs.
// Every binary is gzipped and base64-encoded into the SVG; at runtime the
// page inflates the assets, injects libv86.js and starts the emulator.
"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const root = __dirname;
const asset = p => path.join(root, p);

const gz64 = p =>
  zlib.gzipSync(fs.readFileSync(p), { level: 9 }).toString("base64");

// v86's bzImage loader always places the initrd at the 64 MiB mark, which
// does not fit in a 64 MiB guest. Move it to 32 MiB so the guest can stay
// at 64 MiB of RAM (the initramfs itself is under 1 MiB).
let lib = fs.readFileSync(asset("node_modules/v86/build/libv86.js"), "utf8");
const patch = "h=67108864,e=c.byteLength";
if (lib.split(patch).length - 1 !== 1) {
  throw new Error("unexpected libv86.js layout: initrd patch site not found once");
}
lib = lib.replace(patch, "h=33554432,e=c.byteLength");

const assets = {
  wasm: gz64(asset("node_modules/v86/build/v86.wasm")),
  bios: gz64(asset("seabios.bin")),
  vga: gz64(asset("vgabios.bin")),
  bz: gz64(asset("extract/BZIMAGE")),
  rd: gz64(asset("build/rootfs.cpio")),
  lib: zlib.gzipSync(Buffer.from(lib), { level: 9 }).toString("base64")
};

const app = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Linux inside an SVG</title>
<style>
  html,body{margin:0;height:100%;background:#000;overflow:hidden}
  #wrap{position:relative;height:100%}
  #screen_container{position:relative;width:100%;height:100%;background:#000;
    outline:none;overflow:hidden;cursor:text}
  #screen_container>div{position:relative;white-space:pre;color:#d7e2ea;
    font:24px/30px "DejaVu Sans Mono","Liberation Mono","Courier New",monospace}
  #screen_container>div>div{white-space:pre;height:30px}
  #screen_container canvas{display:none;image-rendering:pixelated}
  #boot{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
    color:#3f4d58;font:13px/20px "DejaVu Sans Mono","Liberation Mono",monospace;
    letter-spacing:.22em;text-transform:uppercase;pointer-events:none;
    transition:opacity .3s}
  #boot.gone{opacity:0}
  #err{position:absolute;inset:0;margin:0;padding:16px;color:#d7e2ea;
    font:14px/20px "DejaVu Sans Mono","Liberation Mono",monospace;white-space:pre-wrap}
</style>
</head>
<body>
<div id="wrap">
  <div id="screen_container" tabindex="0" title="Click to type"><div></div><canvas></canvas></div>
  <div id="boot">loading linux</div>
</div>
<script>window.__ASSETS__ = ${JSON.stringify(assets)};</script>
<script>
(async () => {
  const screen = document.getElementById('screen_container');
  const boot = document.getElementById('boot');
  const b64 = s => {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };
  const gunzip = async s => new Response(
    new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
  try {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser does not support DecompressionStream.');
    }
    const A = window.__ASSETS__;
    const [wasm, bios, vga, bz, rd, lib] = await Promise.all([
      gunzip(A.wasm), gunzip(A.bios), gunzip(A.vga),
      gunzip(A.bz), gunzip(A.rd), gunzip(A.lib)
    ]);

    const tag = document.createElement('script');
    tag.textContent = new TextDecoder().decode(lib);
    document.head.appendChild(tag);
    if (!window.V86) throw new Error('the emulator failed to load');

    const emulator = new V86({
      wasm_path: URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })),
      memory_size: 64 * 1024 * 1024,
      vga_memory_size: 4 * 1024 * 1024,
      screen_container: screen,
      bios: { buffer: bios },
      vga_bios: { buffer: vga },
      bzimage: { buffer: bz },
      initrd: { buffer: rd },
      cmdline: 'console=tty0',
      autostart: true,
      disable_speaker: true
    });
    window.emulator = emulator;

    const hideBoot = () => {
      if (!boot || boot.classList.contains('gone')) return;
      boot.classList.add('gone');
      setTimeout(() => boot.remove(), 400);
    };
    const watch = setInterval(() => {
      if (screen.textContent.trim()) { hideBoot(); clearInterval(watch); }
    }, 100);
    setTimeout(hideBoot, 10000);

    screen.addEventListener('pointerdown', () => screen.focus());
    screen.focus();
  } catch (e) {
    if (boot) boot.remove();
    const err = document.createElement('pre');
    err.id = 'err';
    err.textContent = 'boot error: ' + e.message;
    document.body.appendChild(err);
    console.error(e);
  }
})();
</script>
</body>
</html>
`;

fs.writeFileSync(asset("app.html"), app);

let svgApp = app;
if (svgApp.includes("]]>")) {
  svgApp = svgApp.split("]]>").join("]]]]><![CDATA[>");
}
const tpl = fs.readFileSync(asset("svg.template.svg"), "utf8");
if (!tpl.includes("__APP_HTML__")) throw new Error("missing placeholder");
const svg = tpl.replace("__APP_HTML__", () => svgApp);
fs.writeFileSync(asset("linux.svg"), svg);

const mb = n => (n / 1024 / 1024).toFixed(2) + " MB";
console.log("app.html ", mb(Buffer.byteLength(app)));
console.log("linux.svg", mb(Buffer.byteLength(svg)));
for (const [k, v] of Object.entries(assets)) {
  console.log("  " + k.padEnd(5), mb(v.length));
}
