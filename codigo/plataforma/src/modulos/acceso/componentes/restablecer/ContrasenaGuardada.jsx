import { ArrowRight, CheckCircle2 } from 'lucide-react'

/** La contraseña se guardó: sólo queda ir a ingresar. */
export function ContrasenaGuardada() {
  return (
    <div className="space-y-5">
      <div role="status" className="flex items-start gap-3 rounded-2xl bg-exito-suave p-5 text-exito">
        <CheckCircle2 size={22} className="mt-0.5 shrink-0" />
        <div>
          <h2 className="text-base font-bold">Listo, guardamos tu contraseña</h2>
          <p className="mt-1 text-sm">Ya podés ingresar con tu correo y la contraseña nueva.</p>
        </div>
      </div>
      <a href="/admin" className="flex w-full items-center justify-center gap-2 rounded-control bg-primario px-5 py-3.5 text-sm font-bold text-sobre-primario shadow-md hover:brightness-110">
        Ir a ingresar <ArrowRight size={16} />
      </a>
    </div>
  )
}
