// Character density ramps ordered from densest (darkest) to lightest
// Used to map luminance values to characters

/** 70-character full ramp — maximum fidelity */
export const RAMP_FULL =
  "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. "

/** 10-character medium ramp */
export const RAMP_MEDIUM = '@%#*+=-:. '

/** 12-character simple ramp */
export const RAMP_SIMPLE = '@#S%?*+;:,. '

/** Returns the appropriate character ramp for a detail level (1–5) */
export function getRampForDetail(detailLevel: number): string {
  if (detailLevel <= 1) return RAMP_SIMPLE
  if (detailLevel === 2) return RAMP_MEDIUM
  return RAMP_FULL
}

/** Returns the output width in characters for a detail level (1–5) */
export function getWidthForDetail(detailLevel: number): number {
  switch (detailLevel) {
    case 1: return 60
    case 2: return 90
    case 3: return 120
    case 4: return 180
    case 5: return 250
    default: return 120
  }
}
