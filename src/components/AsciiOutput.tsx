import { useRef, useState, useMemo } from 'react'
import type { AsciiChar } from '../types'

interface Props {
  result: AsciiChar[][] | null
  isProcessing: boolean
  colorEnabled: boolean
  filename?: string
}

const TERMINAL_GREEN = '#00ff41'

export function AsciiOutput({ result, isProcessing, colorEnabled, filename = 'output.txt' }: Props) {
  const preRef = useRef<HTMLPreElement>(null)
  const [fontSize, setFontSize] = useState(10)

  // Build the rendered rows as HTML string for performance
  const htmlContent = useMemo(() => {
    if (!result) return ''
    return result.map(row => {
      return row.map(c => {
        const color = colorEnabled
          ? `rgb(${c.r},${c.g},${c.b})`
          : TERMINAL_GREEN
        const escaped = c.char === ' ' ? '\u00A0' : c.char
        return `<span style="color:${color}">${escaped}</span>`
      }).join('')
    }).join('\n')
  }, [result, colorEnabled])

  return (
    <div className="terminal-window animate-fade-in">
      {/* Title bar */}
      <div className="terminal-titlebar">
        <span className="terminal-dot bg-red-500" />
        <span className="terminal-dot bg-yellow-400" />
        <span className="terminal-dot bg-green-500" />
        <span className="text-xs text-slate-500 font-mono ml-2 flex-1">{filename}</span>

        {/* Font size controls */}
        {result && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFontSize(s => Math.max(4, s - 1))}
              className="text-slate-500 hover:text-slate-300 font-mono text-xs px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors"
              title="Decrease font size"
            >
              A-
            </button>
            <span className="text-xs text-slate-600 font-mono w-8 text-center">{fontSize}px</span>
            <button
              onClick={() => setFontSize(s => Math.min(20, s + 1))}
              className="text-slate-500 hover:text-slate-300 font-mono text-xs px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors"
              title="Increase font size"
            >
              A+
            </button>
          </div>
        )}
      </div>

      {/* Content area */}
      <div className="overflow-auto p-4 max-h-[70vh]">
        {isProcessing ? (
          <div className="flex items-center gap-2 py-8 justify-center">
            <span className="text-terminal-green font-mono text-sm">Converting</span>
            <span className="text-terminal-green font-mono text-lg animate-blink">█</span>
          </div>
        ) : result ? (
          <pre
            ref={preRef}
            className="ascii-output shimmer-ready"
            style={{ fontSize: `${fontSize}px` }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-600">
            <span className="font-mono text-4xl">░░░</span>
            <p className="font-mono text-sm">Upload an image to generate ASCII art</p>
          </div>
        )}
      </div>

      {/* Status bar */}
      {result && (
        <div className="border-t border-slate-800 px-4 py-2 flex gap-4 text-xs font-mono text-slate-600">
          <span>{result[0]?.length ?? 0} × {result.length} chars</span>
          <span>·</span>
          <span>{colorEnabled ? 'COLOR' : 'MONO'}</span>
          <span>·</span>
          <span className="text-terminal-green">READY</span>
        </div>
      )}
    </div>
  )
}
