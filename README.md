# ASCII Art Generator

Transform images into high-fidelity colored ASCII art — entirely in your browser. No server, no external image libraries.

## Features

- **Colored output** — each character inherits the original pixel color via inline CSS
- **5 detail levels** — from compact 60-char-wide previews to full 250-char maximum-fidelity output
- **Custom character ramps** — 70-char full ramp, 10-char medium, 12-char simple
- **Web Worker processing** — conversion runs off the main thread; UI stays responsive
- **Zero-copy image transfer** — `ImageBitmap` transferred to worker, no serialization overhead
- **Drag & drop / paste / file picker** — all three upload methods supported
- **Export options** — Copy as Text, Copy as HTML, Download as PNG, Download as HTML
- **Invert mode** — for images with light backgrounds
- **Static site** — deploys directly to Netlify with no server required

## Tech Stack

- React 18 + TypeScript
- Vite 6 (native Web Worker support)
- Tailwind CSS v3 (retro terminal theme)
- Canvas API + OffscreenCanvas (all pixel work in the worker)
- Zero external image processing libraries

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build        # TypeScript check + Vite production build
npm run preview      # Preview the dist/ output locally
```

Output goes to `dist/` — ready for Netlify or any static host.

## Algorithm

1. `createImageBitmap(file)` on the main thread
2. Transfer (zero-copy) to a Web Worker
3. Worker draws the bitmap onto an `OffscreenCanvas` scaled to the target character dimensions
4. `getImageData()` extracts pixel data; each pixel maps to an `AsciiChar { char, r, g, b }`
5. Luminance is computed via ITU-R BT.709: `0.2126R + 0.7152G + 0.0722B`
6. Luminance indexes into a density-ordered character ramp
7. Result posted back to main thread; React renders `<span>` elements with inline `color` styles

## Deployment

Configured for Netlify via `netlify.toml`. Push to your repo and connect to Netlify — done.
