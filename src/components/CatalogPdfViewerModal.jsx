import { Download, ExternalLink, FileText, MessageCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { buildWhatsAppDirectUrl } from '../lib/pricing'

export default function CatalogPdfViewerModal({ catalog, business, onClose }) {
  if (!catalog) return null

  const handleAskCatalog = () => {
    const msg = `Hola ${business?.preparedBy || 'Ing. Juan Pablo Barajas'}, vi el *${catalog.title}* en la web de *${business?.name || 'Ingeniebros 3D'}* y me gustaría cotizar un modelo.`
    const url = buildWhatsAppDirectUrl(business?.phone, msg)
    window.open(
      url || `https://wa.me/?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <Dialog open={Boolean(catalog)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-5xl overflow-hidden"
        accentClass="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500"
        onClose={onClose}
      >
        <DialogHeader className="px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div>
              <div className="flex items-center gap-2">
                <Badge>
                  <FileText className="h-3 w-3" />
                  {catalog.badge}
                </Badge>
              </div>
              <DialogTitle className="mt-1.5 text-lg">{catalog.title}</DialogTitle>
              <DialogDescription>{catalog.description}</DialogDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="success" size="sm" onClick={handleAskCatalog}>
                <MessageCircle className="h-3.5 w-3.5" />
                Cotizar un modelo
              </Button>
              <a href={catalog.file} download>
                <Button variant="secondary" size="sm">
                  <Download className="h-3.5 w-3.5" />
                  Descargar
                </Button>
              </a>
              <a href={catalog.file} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Pestaña nueva
                </Button>
              </a>
            </div>
          </div>
        </DialogHeader>

        <div className="h-[70vh] w-full bg-slate-950 p-3">
          <iframe
            src={catalog.file}
            title={catalog.title}
            className="h-full w-full rounded-xl border border-white/10 bg-white"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
