import { useEffect, useState } from 'react'
import { UserPlus, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  company: '',
  notes: '',
}

export default function ClientModal({ isOpen, initialClient, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      setForm(
        initialClient
          ? {
              name: initialClient.name || '',
              phone: initialClient.phone || '',
              email: initialClient.email || '',
              company: initialClient.company || '',
              notes: initialClient.notes || '',
            }
          : EMPTY_FORM,
      )
      setError('')
    }
  }, [isOpen, initialClient])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!form.name.trim()) {
      setError('Ingresa el nombre del cliente.')
      return
    }
    onSave({
      ...(initialClient || {}),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      notes: form.notes.trim(),
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        accentClass="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500"
        onClose={onClose}
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>
                {initialClient ? 'Editar carpeta de cliente' : 'Nuevo cliente'}
              </DialogTitle>
              <DialogDescription>
                Guarda los datos para levantar pedidos y cotizaciones al instante.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="client-name">Nombre completo *</Label>
            <Input
              id="client-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej. Mariana López"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="client-phone">Teléfono / WhatsApp</Label>
              <Input
                id="client-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Ej. 55 1234 5678"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-email">Correo electrónico</Label>
              <Input
                id="client-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="cliente@correo.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-company">Empresa / Negocio (opcional)</Label>
            <Input
              id="client-company"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Ej. Constructora Hernández"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-notes">Notas de la carpeta</Label>
            <Textarea
              id="client-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Preferencias de tipografía, dirección de entrega, datos de facturación, etc."
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              {initialClient ? 'Guardar cambios' : 'Crear carpeta'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
