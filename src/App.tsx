import { useState, useCallback, useEffect, useRef } from 'react'
import type { AsciiChar, ConversionSettings } from './types'
import { getWidthForDetail } from './lib/charRamp'
import { useAsciiWorker } from './hooks/useAsciiWorker'
import { Header } from './components/Header'
import { ImageUploader } from './components/ImageUploader'
import { Controls } from './components/Controls'
import { AsciiOutput } from './components/AsciiOutput'
import { CopyButton } from './components/CopyButton'
import { Footer } from './components/Footer'

const DEFAULT_SETTINGS: ConversionSettings = {
  width: 120,
  detailLevel: 3,
  colorEnabled: true,
  invertLuminance: false,
}

export default function App() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [asciiResult, setAsciiResult] = useState<AsciiChar[][] | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [settings, setSettings] = useState<ConversionSettings>(DEFAULT_SETTINGS)

  const { convert } = useAsciiWorker()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runConversion = useCallback(
    async (file: File, currentSettings: ConversionSettings) => {
      setIsProcessing(true)
      try {
        const bitmap = await createImageBitmap(file)
        const result = await convert(bitmap, currentSettings)
        setAsciiResult(result)
      } catch (err) {
        console.error('Conversion failed:', err)
      } finally {
        setIsProcessing(false)
      }
    },
    [convert],
  )

  const handleImageSelected = useCallback(
    (file: File, url: string) => {
      setPreviewUrl(url)
      setImageFile(file)
      setAsciiResult(null)
      runConversion(file, settings)
    },
    [runConversion, settings],
  )

  // Re-run conversion with debounce when settings change
  const handleSettingsChange = useCallback(
    (newSettings: ConversionSettings) => {
      // Sync width to detail level if user changed detailLevel
      const updatedSettings =
        newSettings.detailLevel !== settings.detailLevel
          ? { ...newSettings, width: getWidthForDetail(newSettings.detailLevel) }
          : newSettings

      setSettings(updatedSettings)

      if (!imageFile) return

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        runConversion(imageFile, updatedSettings)
      }, 150)
    },
    [imageFile, runConversion, settings.detailLevel],
  )

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const hasImage = previewUrl !== null

  return (
    <div className="min-h-screen bg-terminal-dark flex flex-col">
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 pb-8">
        <Header />

        <main className="space-y-4">
          {/* Upload zone — compact strip when image is loaded */}
          <ImageUploader
            onImageSelected={handleImageSelected}
            previewUrl={previewUrl}
            compact={hasImage}
          />

          {/* Controls + Output — only visible after upload */}
          {hasImage && (
            <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 items-start">
              {/* Controls panel */}
              <Controls settings={settings} onChange={handleSettingsChange} />

              {/* ASCII output */}
              <div className="space-y-3">
                <AsciiOutput
                  result={asciiResult}
                  isProcessing={isProcessing}
                  colorEnabled={settings.colorEnabled}
                  filename={imageFile?.name ?? 'output.txt'}
                />

                {/* Action buttons */}
                {asciiResult && !isProcessing && (
                  <div className="animate-fade-in">
                    <CopyButton result={asciiResult} colorEnabled={settings.colorEnabled} />
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <Footer />
    </div>
  )
}
