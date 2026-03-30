/**
 * Calculates relative luminance using ITU-R BT.709 coefficients.
 * Returns a value in [0, 1] where 0 = black, 1 = white.
 */
export function relativeLuminance(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

/**
 * Maps a luminance value [0,1] to an index in the given character ramp.
 * The ramp goes from dense/dark (index 0) to sparse/light (last index).
 */
export function charForLuminance(luminance: number, ramp: string): string {
  const index = Math.floor(luminance * (ramp.length - 1))
  return ramp[index]!
}

/**
 * Converts RGB to CSS color string.
 */
export function rgbToCSS(r: number, g: number, b: number): string {
  return `rgb(${r},${g},${b})`
}
