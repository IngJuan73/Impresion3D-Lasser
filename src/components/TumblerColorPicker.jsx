import { Check, Palette } from 'lucide-react'
import { getTumblerColors } from '../data/catalog'

export default function TumblerColorPicker({
  tumbler,
  selectedColorId,
  selectedColorName,
  selectedColorHex,
  onSelectColor,
  allowCustom = false,
  compact = false,
  label = 'Color del termo',
}) {
  const colors = getTumblerColors(tumbler)
  const activeName =
    selectedColorName ||
    colors.find((c) => c.id === selectedColorId)?.name ||
    colors[0]?.name ||
    'Negro Mate'
  const activeHex =
    selectedColorHex ||
    colors.find((c) => c.id === selectedColorId)?.hex ||
    colors[0]?.hex ||
    '#181a1f'

  const isCustomActive =
    allowCustom &&
    !colors.some(
      (c) =>
        c.id === selectedColorId ||
        (selectedColorName && c.name.toLowerCase() === selectedColorName.trim().toLowerCase()),
    )

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Palette className="h-3.5 w-3.5 text-amber-400" />
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
          <span
            className="h-2.5 w-2.5 rounded-full border border-white/30"
            style={{ backgroundColor: activeHex }}
          />
          {activeName}
        </span>
      </div>

      <div className={`flex flex-wrap items-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {colors.map((color) => {
          const isSelected =
            selectedColorId === color.id ||
            (!selectedColorId &&
              selectedColorName &&
              selectedColorName.toLowerCase() === color.name.toLowerCase()) ||
            (!selectedColorId && !selectedColorName && color.isDefault)
          return (
            <button
              key={color.id}
              type="button"
              onClick={() =>
                onSelectColor?.({
                  id: color.id,
                  name: color.name,
                  hex: color.hex,
                })
              }
              title={color.name}
              aria-label={`Seleccionar color ${color.name}`}
              aria-pressed={isSelected}
              className={`group relative flex cursor-pointer items-center justify-center rounded-full border-2 transition ${
                compact ? 'h-7 w-7' : 'h-8 w-8'
              } ${
                isSelected
                  ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                  : 'border-white/20 hover:scale-105 hover:border-white/60'
              }`}
              style={{ backgroundColor: color.hex }}
            >
              {isSelected && (
                <Check
                  className={`h-3.5 w-3.5 drop-shadow ${
                    color.isLight ? 'text-slate-900' : 'text-white'
                  }`}
                  strokeWidth={3}
                />
              )}
            </button>
          )
        })}
      </div>

      {allowCustom && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300">
            <span>Tono libre:</span>
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(activeHex) ? activeHex : '#181a1f'}
              onChange={(e) =>
                onSelectColor?.({
                  id: 'custom',
                  name: isCustomActive && selectedColorName ? selectedColorName : 'Personalizado',
                  hex: e.target.value,
                })
              }
              className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label="Elegir color personalizado"
            />
          </label>
          <input
            type="text"
            value={selectedColorName || ''}
            onChange={(e) =>
              onSelectColor?.({
                id: 'custom',
                name: e.target.value,
                hex: activeHex,
              })
            }
            placeholder="Nombre del color en cotización (ej. Azul Marino, Rosa Pastel...)"
            className="min-w-[200px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
      )}
    </div>
  )
}
