# Security policy

## What this project is

`linux.svg` is a document that executes JavaScript, starts a WebAssembly x86
emulator, and boots a Linux guest. Treat it like an executable, not like a
passive image.

## Reporting a vulnerability

Please report security issues privately using GitHub's security advisories:

https://github.com/dvrudrava/linux-svg/security/advisories/new

Do not open a public issue for a vulnerability before it has been addressed.

Include:

- the browser and version used;
- a description of the issue and its impact;
- steps to reproduce, or a minimal proof of concept;
- whether the issue is in this project's code or in a bundled component
  (v86, the Linux kernel, BusyBox, etc.).

## Scope

In scope:

- the SVG/HTML wrapper and build scripts in this repository;
- unsafe handling of embedded assets or user input by the wrapper;
- accidental network access, credential exposure, or data leakage.

Out of scope:

- vulnerabilities in the bundled third-party components that are already
  known upstream (report those to the upstream project as well);
- the fact that opening an untrusted SVG can run code — that is the nature
  of the artifact. Do not open files you do not trust.

## Safety notes for users

- Download `linux.svg` only from this repository's releases or from a source
  you trust.
- The artifact makes no network requests at runtime and stores no data.
- The guest has no disk and no network device; state disappears when the page
  is closed.
- GitHub's SVG preview and `<img>` embedding do not run scripts. The file must
  be opened as a top-level document.
