import { useEffect, useState } from 'react'
import { Sparkles, Ban } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { getEngravingFontMeta, getEngravingPositionLabel } from '../data/catalog'
import { renderSingleSilverLogo } from '../lib/render360Mockup'
import ColoredTumblerImage from './ColoredTumblerImage'

export default function TumblerLaserPreview({
  tumbler,
  tumblerColorName,
  tumblerColorHex,
  hasLaserEngraving,
  engravingText,
  engravingFont,
  engravingPosition,
  engravingDesignImage,
  engravingDesignName,
  engravingTypeLabel,
  compact = false,
}) {
  const fontMeta = getEngravingFontMeta(engravingFont)
  const isVertical = engravingPosition === 'vertical-lateral'
  const previewBox = tumbler?.previewBox || { top: '46%', left: '50%', width: '26%', height: '30%' }
  const [silverLogoUrl, setSilverLogoUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    if (!engravingDesignImage || !hasLaserEngraving) {
      setSilverLogoUrl('')
      return
    }
    renderSingleSilverLogo(engravingDesignImage, true).then((url) => {
      if (!cancelled) setSilverLogoUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [engravingDesignImage, hasLaserEngraving])

  return (
    <Card
      className={`relative overflow-hidden ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Vista previa acero plata
        </span>
        {hasLaserEngraving ? (
          <Badge>
            <Sparkles className="h-3 w-3" />
            Grabado láser plata
          </Badge>
        ) : (
          <Badge variant="secondary">
            <Ban className="h-3 w-3" />
            Sin grabado (liso)
          </Badge>
        )}
      </div>

      <div
        className={`product-stage relative mx-auto flex items-center justify-center overflow-hidden rounded-xl ring-1 ring-black/10 ${
          compact ? 'h-48' : 'h-72'
        }`}
      >
        <ColoredTumblerImage
          tumbler={tumbler}
          colorHex={tumblerColorHex}
          alt={tumbler?.name || 'Termo'}
          className="h-full w-full object-contain p-2 select-none"
        />

        {hasLaserEngraving && (
          <div
            style={{
              top: previewBox.top,
              left: previewBox.left,
              width: previewBox.width,
              height: previewBox.height,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300/35 px-1.5 py-1 text-center"
          >
            {silverLogoUrl && (
              <img
                src={silverLogoUrl}
                alt={engravingDesignName || 'Diseño láser acero plata'}
                className="max-h-[58%] max-w-[88%] object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
              />
            )}

            {engravingText?.trim() ? (
              <span
                className={`laser-etched-text ${fontMeta.className} ${
                  isVertical
                    ? '[writing-mode:vertical-rl] rotate-180 text-xs sm:text-sm'
                    : 'text-xs sm:text-sm leading-tight'
                } max-w-full break-words font-bold`}
              >
                {engravingText}
              </span>
            ) : (
              !silverLogoUrl && (
                <span className="text-[10px] font-medium uppercase tracking-widest text-slate-300/80">
                  Acero plata láser
                </span>
              )
            )}
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1 text-xs text-slate-400">
        <p className="font-semibold text-slate-200">{tumbler?.name}</p>
        <p className="flex flex-wrap items-center gap-1.5 text-slate-400">
          <span>{tumbler?.capacity}</span>
          <span>·</span>
          {tumblerColorHex && (
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
              style={{ backgroundColor: tumblerColorHex }}
            />
          )}
          <span className="font-medium text-slate-200">
            {tumblerColorName || tumbler?.color}
          </span>
        </p>
        {hasLaserEngraving && (
          <div className="mt-2 flex flex-wrap gap-1.5 pt-1">
            {engravingTypeLabel && (
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300">
                {engravingTypeLabel}
              </span>
            )}
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              {getEngravingPositionLabel(engravingPosition)}
            </span>
          </div>
        )}
      </div>
    </Card>
  )
}
