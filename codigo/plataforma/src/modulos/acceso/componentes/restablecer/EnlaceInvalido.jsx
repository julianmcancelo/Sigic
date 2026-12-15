import { AlertTriangle } from 'lucide-react'

/** Se abrió la pantalla sin el enlace del correo (o el enlace está incompleto). */
export function EnlaceInvalido() {
  return (
    <div className="space-y-4">
      <div role="alert" className="flex items-start gap-3 rounded-2xl bg-alerta-suave p-4 text-sm text-alerta">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <span>Este enlace no es válido o está incompleto. Abrí el enlace completo del correo, o pedí uno nuevo desde «¿Olvidaste tu contraseña?».</span>
      </div>
      <a href="/admin" className="flex w-full items-center justify-center rounded-control border border-borde bg-superficie px-5 py-3 text-sm font-bold text-texto hover:bg-suave">
        Ir a la pantalla de ingreso
      </a>
    </div>
  )
}
