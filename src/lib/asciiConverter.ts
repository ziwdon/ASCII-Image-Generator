import type { AsciiChar, ConversionSettings } from '../types'
import { getRampForDetail, getWidthForDetail } from './charRamp'
import { relativeLuminance, charForLuminance } from './colorUtils'

/**
 * Converts an ImageBitmap to a 2D array of AsciiChar objects.
 * Designed to run inside a Web Worker (uses OffscreenCanvas).
 */
export function convertToAscii(
  imageBitmap: ImageBitmap,
  settings: ConversionSettings,
): AsciiChar[][] {
  const ramp = getRampForDetail(settings.detailLevel)

  // Determine output dimensions
  const outputWidth = settings.width > 0
    ? settings.width
    : getWidthForDetail(settings.detailLevel)

  const aspectRatio = imageBitmap.width / imageBitmap.height

  // 0.5 corrects for monospace chars being ~2x taller than wide
  const outputHeight = Math.max(1, Math.floor(outputWidth / aspectRatio * 0.5))

  // For tiny images, cap output width to avoid upscaling beyond source
  const cappedWidth = Math.min(outputWidth, imageBitmap.width)
  const cappedHeight = Math.min(outputHeight, imageBitmap.height)

  // Scale the image to output dimensions via OffscreenCanvas
  const canvas = new OffscreenCanvas(cappedWidth, cappedHeight)
  const ctx = canvas.getContext('2d')!

  // For small pixel-art images, disable smoothing to preserve crisp pixels
  if (imageBitmap.width < 64 || imageBitmap.height < 64) {
    ctx.imageSmoothingEnabled = false
  } else {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
  }

  // Fill with dark background first to handle transparent PNGs
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, cappedWidth, cappedHeight)

  // Draw the image scaled to output dimensions
  ctx.drawImage(imageBitmap, 0, 0, cappedWidth, cappedHeight)

  // Read all pixel data at once
  const imageData = ctx.getImageData(0, 0, cappedWidth, cappedHeight)
  const data = imageData.data // Uint8ClampedArray [r,g,b,a, r,g,b,a, ...]

  const result: AsciiChar[][] = []

  for (let y = 0; y < cappedHeight; y++) {
    const row: AsciiChar[] = []
    for (let x = 0; x < cappedWidth; x++) {
      const idx = (y * cappedWidth + x) * 4
      const r = data[idx]!
      const g = data[idx + 1]!
      const b = data[idx + 2]!

      let lum = relativeLuminance(r, g, b)

      // Optionally invert for light backgrounds
      if (settings.invertLuminance) {
        lum = 1 - lum
      }

      const char = charForLuminance(lum, ramp)
      row.push({ char, r, g, b })
    }
    result.push(row)
  }

  return result
}
