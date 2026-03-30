import type { ConversionSettings } from '../types'
import { getWidthForDetail } from '../lib/charRamp'

interface Props {
  settings: ConversionSettings
  onChange: (settings: ConversionSettings) => void
}

const DETAIL_LABELS: Record<number, string> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Very High',
  5: 'Maximum',
}

export function Controls({ settings, onChange }: Props) {
  const update = (patch: Partial<ConversionSettings>) =>
    onChange({ ...settings, ...patch })

  const autoWidth = getWidthForDetail(settings.detailLevel)

  return (
    <div className="terminal-window p-4 space-y-5">
      <div className="terminal-titlebar -mx-4 -mt-4 mb-4 px-4">
        <span className="terminal-dot bg-red-500" />
        <span className="terminal-dot bg-yellow-400" />
        <span className="terminal-dot bg-green-500" />
        <span className="text-xs text-slate-500 font-mono ml-2">controls.sh</span>
      </div>

      {/* Detail Level */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className="text-xs text-slate-400 font-mono uppercase tracking-wider">
            Detail Level
          </label>
          <span className="text-xs font-mono text-terminal-green">
            {DETAIL_LABELS[settings.detailLevel]} ({autoWidth} chars wide)
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={settings.detailLevel}
          onChange={(e) => update({ detailLevel: parseInt(e.target.value) })}
          className="slider-input"
        />
        <div className="flex justify-between text-xs text-slate-600 font-mono px-0.5">
          <span>Low</span>
          <span>Maximum</span>
        </div>
      </div>

      {/* Output Width (fine-tune) */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className="text-xs text-slate-400 font-mono uppercase tracking-wider">
            Output Width
          </label>
          <span className="text-xs font-mono text-terminal-cyan">
            {settings.width} chars
          </span>
        </div>
        <input
          type="range"
          min={40}
          max={300}
          step={10}
          value={settings.width}
          onChange={(e) => update({ width: parseInt(e.target.value) })}
          className="slider-input"
        />
        <div className="flex justify-between text-xs text-slate-600 font-mono px-0.5">
          <span>40</span>
          <span>300</span>
        </div>
      </div>

      {/* Color Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Color Mode</p>
          <p className="text-xs text-slate-600 font-mono mt-0.5">
            {settings.colorEnabled ? 'Original colors' : 'Terminal green'}
          </p>
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={settings.colorEnabled}
            onChange={(e) => update({ colorEnabled: e.target.checked })}
          />
          <span className="toggle-slider" />
        </label>
      </div>

      {/* Invert Luminance */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Invert</p>
          <p className="text-xs text-slate-600 font-mono mt-0.5">
            {settings.invertLuminance ? 'Light background mode' : 'Dark background mode'}
          </p>
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={settings.invertLuminance}
            onChange={(e) => update({ invertLuminance: e.target.checked })}
          />
          <span className="toggle-slider" />
        </label>
      </div>
    </div>
  )
}
