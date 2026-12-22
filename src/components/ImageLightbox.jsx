import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

export default function ImageLightbox({ image, title, downloadName, onClose }) {
  const handleDownload = () => {
    const link = document.createElement('a')
    link.href = image
    link.download = downloadName || 'propuesta-laser-360.png'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <Dialog open={Boolean(image)} onOpenChange={(open) => !open && onClose()}>
      <div
        className="animate-fade-up w-full max-w-5xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="studio-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
          <p className="text-sm font-bold text-white">{title || 'Vista ampliada'}</p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              Descargar imagen
            </Button>
            <Button variant="outline" size="icon-sm" onClick={onClose} aria-label="Cerrar">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#ddd7cf] shadow-2xl">
          <img
            src={image}
            alt={title || 'Vista ampliada'}
            className="mx-auto max-h-[78vh] w-auto object-contain"
          />
        </div>
      </div>
    </Dialog>
  )
}
