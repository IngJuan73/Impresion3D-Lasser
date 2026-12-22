import { useEffect, useState } from 'react'
import { getTumblerColorZone, isDefaultBlackColor } from '../data/catalog'
import { renderColoredTumblerDataUrl } from '../lib/render360Mockup'

export default function ColoredTumblerImage({
  tumbler,
  tumblerId,
  src,
  colorHex,
  alt = 'Termo',
  className = 'h-full w-full object-contain',
  loading,
}) {
  const baseSrc = !isDefaultBlackColor(colorHex)
    ? tumbler?.studioImage || src || tumbler?.image || ''
    : src || tumbler?.studioImage || tumbler?.image || ''

  const [resolvedSrc, setResolvedSrc] = useState(baseSrc)

  useEffect(() => {
    let cancelled = false
    if (!baseSrc || isDefaultBlackColor(colorHex)) {
      setResolvedSrc(baseSrc)
      return undefined
    }

    const zone = getTumblerColorZone(tumbler || tumblerId)
    renderColoredTumblerDataUrl(baseSrc, colorHex, zone)
      .then((tintedUrl) => {
        if (!cancelled && tintedUrl) {
          setResolvedSrc(tintedUrl)
        }
      })
      .catch(() => {
        if (!cancelled) setResolvedSrc(baseSrc)
      })

    return () => {
      cancelled = true
    }
  }, [baseSrc, colorHex, tumbler, tumblerId])

  return <img src={resolvedSrc || baseSrc} alt={alt} loading={loading} className={className} />
}
