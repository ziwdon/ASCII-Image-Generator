import { useRef, useCallback, useEffect } from 'react'
import type { AsciiChar, ConversionSettings, WorkerMessage, WorkerResult } from '../types'

function createWorker(): Worker {
  return new Worker(
    new URL('../workers/ascii.worker.ts', import.meta.url),
    { type: 'module' },
  )
}

export function useAsciiWorker() {
  const workerRef = useRef<Worker | null>(null)
  const resolveRef = useRef<((result: AsciiChar[][]) => void) | null>(null)
  const rejectRef = useRef<((err: Error) => void) | null>(null)

  useEffect(() => {
    workerRef.current = createWorker()
    workerRef.current.onmessage = (event: MessageEvent<WorkerResult>) => {
      resolveRef.current?.(event.data.result)
      resolveRef.current = null
      rejectRef.current = null
    }
    workerRef.current.onerror = (err) => {
      rejectRef.current?.(new Error(err.message))
      resolveRef.current = null
      rejectRef.current = null
    }

    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  const convert = useCallback(
    (imageBitmap: ImageBitmap, settings: ConversionSettings): Promise<AsciiChar[][]> => {
      // If a conversion is already in flight, restart with a fresh worker
      if (resolveRef.current !== null) {
        workerRef.current?.terminate()
        workerRef.current = createWorker()
        workerRef.current.onmessage = (event: MessageEvent<WorkerResult>) => {
          resolveRef.current?.(event.data.result)
          resolveRef.current = null
          rejectRef.current = null
        }
        workerRef.current.onerror = (err) => {
          rejectRef.current?.(new Error(err.message))
          resolveRef.current = null
          rejectRef.current = null
        }
      }

      return new Promise<AsciiChar[][]>((resolve, reject) => {
        resolveRef.current = resolve
        rejectRef.current = reject

        const message: WorkerMessage = { imageBitmap, settings }
        // Transfer the ImageBitmap (zero-copy)
        workerRef.current!.postMessage(message, [imageBitmap])
      })
    },
    [],
  )

  return { convert }
}
