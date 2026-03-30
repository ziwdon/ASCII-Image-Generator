import type { AsciiChar } from '../types'

/**
 * Exports the ASCII art as a plain text string.
 */
export function toPlainText(result: AsciiChar[][]): string {
  return result.map(row => row.map(c => c.char).join('')).join('\n')
}

/**
 * Exports the ASCII art as a styled HTML string (standalone file).
 */
export function toHtmlFile(result: AsciiChar[][], colorEnabled: boolean): string {
  const rows = result.map(row => {
    const spans = row.map(c => {
      const color = colorEnabled
        ? `rgb(${c.r},${c.g},${c.b})`
        : '#00ff41'
      const escaped = c.char
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/ /g, '&nbsp;')
      return `<span style="color:${color}">${escaped}</span>`
    })
    return spans.join('')
  }).join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ASCII Art</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
  <style>
    body {
      margin: 0;
      padding: 2rem;
      background: #0a0a0f;
      display: flex;
      justify-content: center;
    }
    pre {
      font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
      font-size: 10px;
      line-height: 1.2;
      letter-spacing: 0;
      white-space: pre;
    }
  </style>
</head>
<body>
  <pre>${rows}</pre>
</body>
</html>`
}

/**
 * Renders colored ASCII art to a canvas and triggers a PNG download.
 */
export function downloadAsPng(
  result: AsciiChar[][],
  colorEnabled: boolean,
  fontSize = 10,
): void {
  if (result.length === 0) return

  const lineHeight = Math.floor(fontSize * 1.2)
  const charWidth = fontSize * 0.6  // approximate monospace char width ratio

  const canvasWidth = Math.ceil((result[0]?.length ?? 0) * charWidth)
  const canvasHeight = result.length * lineHeight

  const canvas = document.createElement('canvas')
  canvas.width = canvasWidth
  canvas.height = canvasHeight

  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#0a0a0f'
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)

  ctx.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`
  ctx.textBaseline = 'top'

  for (let y = 0; y < result.length; y++) {
    const row = result[y]!
    for (let x = 0; x < row.length; x++) {
      const c = row[x]!
      ctx.fillStyle = colorEnabled
        ? `rgb(${c.r},${c.g},${c.b})`
        : '#00ff41'
      ctx.fillText(c.char, x * charWidth, y * lineHeight)
    }
  }

  canvas.toBlob(blob => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ascii-art.png'
    a.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}

/**
 * Generates a standalone HTML file and triggers download.
 */
export function downloadAsHtml(result: AsciiChar[][], colorEnabled: boolean): void {
  const html = toHtmlFile(result, colorEnabled)
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'ascii-art.html'
  a.click()
  URL.revokeObjectURL(url)
}
