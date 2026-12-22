import { useEffect, useState } from 'react'
import { CheckCircle2, DollarSign } from 'lucide-react'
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
import { formatMXN } from '../lib/pricing'

export default function PaymentModal({ order, clientName, onClose, onSaveDeposit }) {
  const [deposit, setDeposit] = useState(0)

  useEffect(() => {
    if (order) {
      setDeposit(Number(order.totals?.depositAmount) || 0)
    }
  }, [order])

  const total = Number(order?.totals?.total) || 0
  const safeDeposit = Math.min(total, Math.max(0, Number(deposit) || 0))
  const remaining = Math.max(0, total - safeDeposit)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!order) return
    onSaveDeposit(order.id, safeDeposit)
  }

  return (
    <Dialog open={Boolean(order)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-w-md"
        accentClass="bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500"
        onClose={onClose}
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Registrar anticipo / pago</DialogTitle>
              <DialogDescription>
                {order?.folio} {clientName ? `· ${clientName}` : ''}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="studio-well grid grid-cols-2 gap-3 rounded-xl p-3 text-xs">
            <div>
              <p className="text-slate-400">Total del pedido</p>
              <p className="mt-0.5 font-mono text-base font-extrabold text-white">
                {formatMXN(total)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Saldo resultante</p>
              <p
                className={`mt-0.5 font-mono text-base font-extrabold ${
                  remaining === 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {remaining === 0 ? 'Liquidado' : formatMXN(remaining)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deposit-input">Monto pagado / acumulado (MXN)</Label>
            <Input
              id="deposit-input"
              type="number"
              min={0}
              max={total}
              step="0.01"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              autoFocus
              className="font-mono text-base font-bold"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDeposit(0)}>
              $0 (Sin pago)
            </Button>
            <Button
              variant="amberSoft"
              size="sm"
              onClick={() => setDeposit(Math.round(total * 50) / 100)}
            >
              50% ({formatMXN(total * 0.5)})
            </Button>
            <Button variant="success" size="sm" onClick={() => setDeposit(total)}>
              100% Liquidar
            </Button>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="successSolid" size="sm">
              <CheckCircle2 className="h-4 w-4" />
              Guardar pago
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
