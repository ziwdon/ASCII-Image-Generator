import { useState, useCallback } from 'react'
import type { AsciiChar } from '../types'
import { toPlainText } from '../lib/exportUtils'
import { downloadAsPng, downloadAsHtml } from '../lib/exportUtils'

interface Props {
  result: AsciiChar[][]
  colorEnabled: boolean
}

type ButtonState = 'idle' | 'copied' | 'error'

function ActionButton({
  onClick,
  label,
  successLabel = '✓ Done',
  variant = 'ghost',
}: {
  onClick: () => Promise<void>
  label: string
  successLabel?: string
  variant?: 'primary' | 'secondary' | 'ghost'
}) {
  const [state, setState] = useState<ButtonState>('idle')

  const handleClick = useCallback(async () => {
    try {
      await onClick()
      setState('copied')
      setTimeout(() => setState('idle'), 2000)
    } catch {
      setState('error')
      setTimeout(() => setState('idle'), 2000)
    }
  }, [onClick])

  const cls = variant === 'primary'
    ? 'btn-primary'
    : variant === 'secondary'
      ? 'btn-secondary'
      : 'btn-ghost'

  return (
    <button
      onClick={handleClick}
      className={`${cls} min-w-[130px] transition-all`}
      disabled={state !== 'idle'}
    >
      {state === 'copied' ? (
        <span className="text-terminal-green">{successLabel}</span>
      ) : state === 'error' ? (
        <span className="text-red-400">Error</span>
      ) : (
        label
      )}
    </button>
  )
}

export function CopyButton({ result, colorEnabled }: Props) {
  const copyText = useCallback(async () => {
    const text = toPlainText(result)
    await navigator.clipboard.writeText(text)
  }, [result])

  const copyHtml = useCallback(async () => {
    const plain = toPlainText(result)
    const rows = result.map(row => {
      return row.map(c => {
        const color = colorEnabled ? `rgb(${c.r},${c.g},${c.b})` : '#00ff41'
        const escaped = c.char === ' ' ? '&nbsp;' : c.char
        return `<span style="color:${color}">${escaped}</span>`
      }).join('')
    }).join('\n')
    const html = `<pre style="font-family:'JetBrains Mono',monospace;line-height:1.2;background:#0a0a0f;padding:1rem">${rows}</pre>`

    try {
      const htmlBlob = new Blob([html], { type: 'text/html' })
      const textBlob = new Blob([plain], { type: 'text/plain' })
      await navigator.clipboard.write([
        new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob }),
      ])
    } catch {
      await navigator.clipboard.writeText(plain)
    }
  }, [result, colorEnabled])

  const downloadPng = useCallback(async () => {
    downloadAsPng(result, colorEnabled)
  }, [result, colorEnabled])

  const downloadHtml = useCallback(async () => {
    downloadAsHtml(result, colorEnabled)
  }, [result, colorEnabled])

  return (
    <div className="flex flex-wrap gap-2 items-center">
      <ActionButton onClick={copyText} label="Copy as Text" successLabel="✓ Copied!" />
      <ActionButton onClick={copyHtml} label="Copy as HTML" successLabel="✓ Copied!" variant="ghost" />
      <ActionButton onClick={downloadPng} label="Download PNG" successLabel="✓ Saved!" variant="secondary" />
      <ActionButton onClick={downloadHtml} label="Download HTML" successLabel="✓ Saved!" variant="ghost" />
    </div>
  )
}
