# ASCII Image Generator - Implementation Plan

## Context

Build a web app from scratch that converts uploaded images into highly detailed, colored ASCII art. The repository is fresh (only README.md + LICENSE). The app must be deployable as a static site on Netlify.

**Goal:** User uploads an image → it's automatically transformed into a colored ASCII representation with maximum fidelity → user can view and copy the result.

---

## Tech Stack

- **React 18 + TypeScript** (user's preference)
- **Vite** (fast build, native worker support, Netlify-friendly)
- **Tailwind CSS** (retro-modern terminal theme)
- **Canvas API** (pixel reading, no heavy image libraries)
- **Web Worker** (off-main-thread processing)
- **Zero external image/ASCII libraries** — custom implementation for full control

---

## Project Structure

```
ASCII-Image-Generator/
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── vite-env.d.ts
│   ├── types/
│   │   └── index.ts
│   ├── lib/
│   │   ├── charRamp.ts          # Character density ramp definitions
│   │   ├── colorUtils.ts        # Luminance calculation
│   │   ├── asciiConverter.ts    # Core conversion algorithm
│   │   └── exportUtils.ts       # PNG canvas export + HTML file generation
│   ├── workers/
│   │   └── ascii.worker.ts      # Web Worker entry point
│   ├── hooks/
│   │   ├── useAsciiWorker.ts    # Worker lifecycle management
│   │   └── useClipboard.ts      # Clipboard API hook
│   └── components/
│       ├── Header.tsx
│       ├── ImageUploader.tsx     # Drag-and-drop + file picker + paste
│       ├── Controls.tsx          # Detail slider, color toggle, width
│       ├── AsciiOutput.tsx       # Colored <pre> with <span> per char
│       ├── CopyButton.tsx        # Copy as text / copy as HTML
│       └── Footer.tsx
```

---

## Dependencies

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.6.3",
    "vite": "^6.0.5"
  }
}
```

No image processing libraries. The entire conversion is custom code using the Canvas API.

---

## Core Algorithm (`src/lib/asciiConverter.ts`)

### Character Density Ramp

70+ characters ordered from densest (most ink/darkest) to lightest:

```
$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\|()1{}[]?-_+~<>i!lI;:,"^`'.
```

Also provide medium (10 char) and simple (12 char) ramps for lower detail levels:
- **Medium:** `@%#*+=-:. `
- **Simple:** `@#S%?*+;:,. `

### Luminance Calculation (ITU-R BT.709)

```typescript
luminance = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255  // returns 0.0–1.0
```

### Conversion Pipeline

1. **Receive `ImageBitmap`** in the Web Worker (zero-copy transfer from main thread)
2. **Calculate output dimensions** with aspect ratio correction:
   - `outputWidth` = user setting (default 120 chars)
   - `outputHeight = floor(outputWidth / imageAspectRatio * 0.5)` — the 0.5 corrects for monospace chars being ~2x taller than wide
3. **Scale image via OffscreenCanvas** — `drawImage()` to output dimensions. The browser's native bilinear/bicubic scaling effectively block-averages pixels, which is GPU-accelerated and far faster than manual block averaging
4. **Extract pixel data** via `getImageData()`
5. **Map each pixel** to an `AsciiChar { char, r, g, b }`:
   - Calculate luminance → index into character ramp
   - Store the original RGB color for colored output
6. **Return 2D array** `AsciiChar[][]` to main thread via `postMessage`

### Character Mapping Function

```typescript
function charForLuminance(luminance: number, ramp: string): string {
  // luminance is 0..1, where 0=black, 1=white
  // Ramp goes from dense/dark characters to sparse/light characters
  const index = Math.floor(luminance * (ramp.length - 1));
  return ramp[index];
}
```

### Pixel Iteration

```typescript
const result: AsciiChar[][] = [];
const data = imageData.data; // Uint8ClampedArray [r,g,b,a, r,g,b,a, ...]

for (let y = 0; y < outputHeight; y++) {
  const row: AsciiChar[] = [];
  for (let x = 0; x < outputWidth; x++) {
    const idx = (y * outputWidth + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const luminance = relativeLuminance(r, g, b);
    const char = charForLuminance(luminance, selectedRamp);

    row.push({ char, r, g, b });
  }
  result.push(row);
}
```

### Edge Cases

- **Large images (e.g. 8000x6000):** No problem — canvas `drawImage` scales to ~120x67 before we ever read pixels. Memory stays constant.
- **Small images (e.g. 32x32):** Cap output width to source width; set `ctx.imageSmoothingEnabled = false` to preserve pixel art.
- **Transparent PNGs:** Fill canvas with background color first, then composite image on top.
- **Animated GIFs:** Only first frame processed (v1).

### Detail Level Slider (1–5)

| Level | Width | Ramp | Description |
|-------|-------|------|-------------|
| 1 | 60 | Simple (12 chars) | Low, compact |
| 2 | 90 | Medium (10 chars) | Medium |
| 3 | 120 | Full (70 chars) | High (default) |
| 4 | 180 | Full (70 chars) | Very high |
| 5 | 250 | Full (70 chars) | Maximum |

---

## Type Definitions (`src/types/index.ts`)

```typescript
export interface AsciiChar {
  char: string;
  r: number;
  g: number;
  b: number;
}

export interface ConversionSettings {
  width: number;           // output width in characters (60-250)
  detailLevel: number;     // 1-5, maps to ramp selection
  colorEnabled: boolean;   // true = original colors, false = monochrome green
  invertLuminance: boolean; // for light backgrounds
}

export interface WorkerMessage {
  imageBitmap: ImageBitmap;
  settings: ConversionSettings;
}

export interface WorkerResult {
  result: AsciiChar[][];
}
```

---

## Web Worker Integration

### Worker (`src/workers/ascii.worker.ts`)
- Receives `{ imageBitmap, settings }` via `postMessage`
- Calls `convertToAscii()` from the shared lib
- Posts back `{ result: AsciiChar[][] }`
- Closes the `ImageBitmap` after use to free memory

### Hook (`src/hooks/useAsciiWorker.ts`)
- Creates worker on mount, terminates on unmount
- Exposes `convert(imageBitmap, settings) => Promise<AsciiChar[][]>`
- If a new conversion is requested while one is in-flight, terminates old worker and spawns a fresh one (prevents stale results)

### Image Transfer Flow
- Main thread: `createImageBitmap(file)` → transfer to worker via `postMessage(data, [imageBitmap])`
- Zero-copy transfer, no serialization overhead

### Vite Worker Setup
Vite natively supports workers:
```typescript
new Worker(new URL('./workers/ascii.worker.ts', import.meta.url), { type: 'module' })
```
No extra config needed. Vite bundles the worker as a separate chunk.

---

## UI/UX Flow

1. **Initial state:** Header + large centered drop zone ("Drop an image here or click to upload") + Footer. No controls or output visible.
2. **After upload:**
   - Image thumbnail appears in upload area (small, top-left corner)
   - Controls panel slides in (detail slider, color toggle)
   - "Converting..." with blinking cursor animation in output area
   - Worker processes (~10–50ms)
   - ASCII output fades in inside terminal-styled container
   - Copy and download buttons appear below output
3. **Settings change:** Debounce 150ms → re-trigger worker with subtle loading shimmer on output
4. **Re-upload:** Drop zone remains accessible as a compact strip at top. User can drop a new image at any time.

---

## Components

### `App.tsx` — State Orchestrator
Top-level state:
- `uploadedImage: string | null` (data URL for preview)
- `imageFile: File | null` (original file for worker)
- `asciiResult: AsciiChar[][] | null` (2D array from worker)
- `isProcessing: boolean`
- `settings: ConversionSettings` (width, colorEnabled, detailLevel)

State flow: upload triggers worker → worker returns result → result renders in output.

### `Header.tsx`
- App title "ASCII Art Generator" in monospace/pixel font
- Tagline: "Transform images into colored ASCII art"
- Subtle scanline animation overlay

### `ImageUploader.tsx`
- Hidden `<input type="file" accept="image/*">` behind styled button
- Drag-and-drop zone with visual feedback (border highlight on dragover)
- Clipboard paste support (`document.addEventListener('paste', ...)`)
- Reads file via `FileReader.readAsDataURL()` for preview
- Creates `ImageBitmap` via `createImageBitmap(file)` for worker transfer

### `Controls.tsx`
- **Output width slider:** range 60–250 characters, default 120
- **Detail level slider:** 1–5, default 3 (maps to ramp + width as described above)
- **Color toggle:** on/off for colored vs monochrome green output
- All changes trigger re-processing via the worker

### `AsciiOutput.tsx`
- Renders `AsciiChar[][]` as `<pre>` containing `<span style="color: rgb(r,g,b)">char</span>` per character
- Terminal window chrome: rounded top corners, fake title bar with red/yellow/green dots, filename
- `overflow-x: auto` for horizontal scrolling on wide outputs
- Font size adjustment (zoom in/out buttons)
- When `colorEnabled` is false, all characters render in `#00ff41` (terminal green)

### `CopyButton.tsx`
- "Copy as Text" — plain ASCII characters (strips all color info, for pasting into terminals/text editors)
- "Copy as HTML" — preserves colored `<span>` markup (for pasting into rich text editors)
- Uses `navigator.clipboard.writeText()` and `navigator.clipboard.write()` APIs
- Animated checkmark replaces button text on success, auto-resets after 2s

### Export/Download Options (`src/lib/exportUtils.ts`)
- **Download as PNG:** Render the colored ASCII output onto a hidden `<canvas>` element, drawing each character with its color using `ctx.fillText()`. Export via `canvas.toBlob()` → `URL.createObjectURL()` → trigger `<a download>` click. Captures exact visual appearance including colors and monospace font rendering.
- **Download as HTML:** Generate a standalone HTML file string with inline styles — the colored `<pre>` + `<span>` markup, dark background, embedded JetBrains Mono font reference via Google Fonts. Create a `Blob` and trigger download. User can open it in any browser.
- Both download buttons appear alongside copy buttons below the ASCII output.

### `Footer.tsx`
- Minimal: GitHub link, "Built with React + Canvas API"

---

## Styling: Retro-Modern Terminal Theme

### Color Palette
- Page background: `#0a0a0f` (near-black, blue tint)
- Terminal background: `#0d1117` (GitHub dark-style)
- Primary accent: `#00ff41` (classic terminal green)
- Secondary accent: `#00d4ff` (cyan for interactive elements)
- Borders: `#1e293b` (slate-700)
- Hover glow: `box-shadow: 0 0 20px rgba(0, 255, 65, 0.15)`

### Typography
- UI text: `'Inter', system-ui, sans-serif` (modern, clean)
- ASCII output + code: `'JetBrains Mono', 'Fira Code', 'Courier New', monospace`
- Load JetBrains Mono from Google Fonts (single weight, ~20KB)

### Effects
- **Scanline overlay:** CSS pseudo-element with `repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)`
- **Blinking cursor:** `█` character with `animation: blink 1s step-end infinite` during processing
- **Output reveal:** `opacity 0→1` over 300ms with `translateY(8px)→0`
- **Upload zone:** Dashed border with pulsing opacity animation
- **Copy success:** Green checkmark with scale bounce animation

### Tailwind Config Extensions
```typescript
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        terminal: {
          green: '#00ff41',
          cyan: '#00d4ff',
          bg: '#0d1117',
          dark: '#0a0a0f',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
      }
    }
  }
}
```

### Responsive Design
- Mobile (< 768px): ASCII font shrinks to ~6px, controls stack vertically, full-width terminal container
- Desktop: centered max-width container, side-by-side controls where space permits

---

## Netlify Deployment

**`netlify.toml`:**
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

No server functions needed. Pure static site. Vite outputs to `dist/` by default.

---

## Implementation Sequence

### Phase 1: Scaffold
1. `package.json`, `.gitignore`
2. `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`
3. `tailwind.config.ts`, `postcss.config.js`
4. `index.html`

### Phase 2: App Shell
5. `src/vite-env.d.ts`, `src/main.tsx`
6. `src/index.css` (Tailwind directives + retro theme custom CSS)
7. `src/App.tsx` (basic layout with placeholder components)

### Phase 3: Core Algorithm
8. `src/types/index.ts`
9. `src/lib/charRamp.ts`
10. `src/lib/colorUtils.ts`
11. `src/lib/asciiConverter.ts`

### Phase 4: Worker Integration
12. `src/workers/ascii.worker.ts`
13. `src/hooks/useAsciiWorker.ts`

### Phase 5: UI Components
14. `src/components/Header.tsx`
15. `src/components/ImageUploader.tsx`
16. `src/components/Controls.tsx`
17. `src/components/AsciiOutput.tsx`
18. `src/hooks/useClipboard.ts`
19. `src/components/CopyButton.tsx`
20. `src/lib/exportUtils.ts` (PNG canvas export + HTML file download)
21. `src/components/Footer.tsx`

### Phase 6: Polish & Deploy
22. `netlify.toml`
23. `public/favicon.svg` (simple terminal-style icon)
24. Wire everything together in `App.tsx`
25. Update `README.md`

---

## Performance Characteristics

- **Bundle size:** React (~40KB gzip) + Tailwind purged (~10KB) + app code (~5KB) + JetBrains Mono (~20KB) = ~75KB total. Sub-second first paint on Netlify CDN.
- **Conversion speed:** For 120-char-wide output, canvas scaling + pixel iteration takes <20ms on any modern device. Bottleneck is image decoding, handled async by `createImageBitmap`.
- **Memory:** At max settings (250 wide, ~125 tall), the `AsciiChar[][]` array is 31,250 objects at ~40 bytes each = ~1.2MB. Trivial.
- **Rendering:** 31,250 `<span>` elements at max settings. React handles this fine. Could optimize with `dangerouslySetInnerHTML` if needed, but unlikely.

---

## Verification Checklist

1. `npm run dev` — app starts, upload zone visible
2. Upload a photo → colored ASCII output appears within ~100ms
3. Change detail slider → output re-renders with different resolution
4. Toggle color off → output switches to monochrome green
5. Click "Copy as Text" → paste in a text editor, verify plain ASCII
6. Click "Copy as HTML" → paste in a rich editor, verify colors preserved
7. Upload a very large image (8000px+) → still processes quickly, no UI jank
8. Upload a tiny image (32px) → output doesn't stretch beyond source resolution
9. Upload a transparent PNG → renders cleanly against background
10. Click "Download as PNG" → saves a PNG image of the colored ASCII art
11. Click "Download as HTML" → saves a standalone HTML file, opens correctly in browser
12. `npm run build` → builds successfully, `dist/` contains static files
13. Test on mobile viewport → responsive layout, readable output
