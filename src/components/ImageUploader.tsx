import { useRef, useState, useCallback, useEffect } from 'react'

interface Props {
  onImageSelected: (file: File, previewUrl: string) => void
  previewUrl: string | null
  compact?: boolean
}

export function ImageUploader({ onImageSelected, previewUrl, compact = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      onImageSelected(file, dataUrl)
    }
    reader.readAsDataURL(file)
  }, [onImageSelected])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false)
  }, [])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // Reset so same file can be re-selected
    e.target.value = ''
  }, [handleFile])

  // Global paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) handleFile(file)
          break
        }
      }
    }
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handleFile])

  if (compact && previewUrl) {
    return (
      <div className="flex items-center gap-3 p-3 terminal-window">
        <img
          src={previewUrl}
          alt="Uploaded"
          className="h-12 w-12 object-cover rounded border border-slate-700"
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-400 font-mono truncate">Image loaded</p>
          <p className="text-xs text-terminal-green font-mono">Processing active</p>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          className="btn-ghost text-xs px-3 py-1.5 shrink-0"
        >
          Change
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
    )
  }

  return (
    <div
      className={`upload-zone rounded-lg p-12 text-center cursor-pointer select-none transition-all ${
        isDragOver ? 'drag-over' : ''
      }`}
      onClick={() => inputRef.current?.click()}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
      aria-label="Upload image"
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />

      <div className="flex flex-col items-center gap-4">
        <div className={`text-5xl font-mono transition-colors ${isDragOver ? 'text-terminal-green' : 'text-slate-600'}`}>
          ▲
        </div>
        <div>
          <p className="text-lg font-mono font-bold text-slate-300">
            Drop an image here
          </p>
          <p className="text-sm text-slate-500 font-mono mt-1">
            or click to browse · paste from clipboard
          </p>
        </div>
        <p className="text-xs text-slate-600 font-mono">
          JPG, PNG, GIF, WebP, BMP · any size
        </p>
      </div>
    </div>
  )
}
