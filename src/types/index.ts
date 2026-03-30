export interface AsciiChar {
  char: string
  r: number
  g: number
  b: number
}

export interface ConversionSettings {
  width: number           // output width in characters (60–250)
  detailLevel: number     // 1–5, maps to ramp + width selection
  colorEnabled: boolean   // true = original colors, false = monochrome green
  invertLuminance: boolean // for light backgrounds
}

export interface WorkerMessage {
  imageBitmap: ImageBitmap
  settings: ConversionSettings
}

export interface WorkerResult {
  result: AsciiChar[][]
}
