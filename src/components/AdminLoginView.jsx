import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { saveAdminSession, verifyAdminCredentials } from '../lib/adminAuth'

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_SECONDS = 15

export default function AdminLoginView({ businessName = 'Ingeniebros 3D', onSuccess, onBackToStore }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberSession, setRememberSession] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0)

  useEffect(() => {
    if (lockSecondsLeft <= 0) return undefined
    const timer = window.setInterval(() => {
      setLockSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [lockSecondsLeft])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || lockSecondsLeft > 0) return

    const cleanUser = username.trim()
    if (!cleanUser || !password) {
      setError('Ingresa tu usuario y contraseña para continuar.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const valid = await verifyAdminCredentials(cleanUser, password)
      if (!valid) {
        const nextAttempts = failedAttempts + 1
        setFailedAttempts(nextAttempts)
        if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
          setLockSecondsLeft(LOCKOUT_SECONDS)
          setFailedAttempts(0)
          setError(`Demasiados intentos fallidos. Espera ${LOCKOUT_SECONDS} segundos e intenta de nuevo.`)
        } else {
          setError('Usuario o contraseña incorrectos.')
        }
        return
      }

      const session = saveAdminSession(cleanUser, rememberSession)
      onSuccess?.(session)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.14),transparent_48%),radial-gradient(circle_at_bottom_right,rgba(148,163,184,0.08),transparent_45%)]"
      />

      <div className="relative z-10 w-full max-w-md animate-fade-up">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-3 h-14 w-14 drop-shadow-[0_10px_24px_rgba(245,158,11,0.28)]" />
          <div className="flex items-center gap-2">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-white">
              {businessName}
            </h1>
            <Badge className="text-[10px] uppercase tracking-wider">Panel Admin</Badge>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Acceso restringido · Carpeta de clientes, cotizador y pedidos
          </p>
        </div>

        <Card className="border-white/[0.1] bg-[#0b1120]/90 shadow-2xl backdrop-blur-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/12 text-amber-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base">Iniciar sesión</CardTitle>
                <CardDescription>
                  Ingresa tus credenciales de administrador para administrar el estudio.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="admin-username">Usuario</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="admin-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    placeholder="Usuario de administrador"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      if (error) setError('')
                    }}
                    disabled={submitting || lockSecondsLeft > 0}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Contraseña</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (error) setError('')
                    }}
                    disabled={submitting || lockSecondsLeft > 0}
                    className="pr-11 pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-slate-900 accent-amber-500"
                />
                <span>Mantener sesión iniciada en este dispositivo (24 h)</span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    {lockSecondsLeft > 0
                      ? `Acceso bloqueado temporalmente. Reintenta en ${lockSecondsLeft}s.`
                      : error}
                  </span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={submitting || lockSecondsLeft > 0}
                className="w-full"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Verificando...'
                    : lockSecondsLeft > 0
                      ? `Espera ${lockSecondsLeft}s`
                      : 'Entrar al Panel Admin'}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={onBackToStore}
                className="w-full"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Volver a la Tienda</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
