import { convertToAscii } from '../lib/asciiConverter'
import type { WorkerMessage, WorkerResult } from '../types'

self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const { imageBitmap, settings } = event.data

  try {
    const result = convertToAscii(imageBitmap, settings)
    imageBitmap.close() // free GPU memory

    const response: WorkerResult = { result }
    self.postMessage(response)
  } catch (err) {
    imageBitmap.close()
    throw err
  }
}
