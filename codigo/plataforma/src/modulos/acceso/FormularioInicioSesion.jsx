import { useInicioSesion } from '@/modulos/acceso/ganchos/useInicioSesion'
import { FormularioIngreso } from '@/modulos/acceso/componentes/FormularioIngreso'
import { RecuperarClave } from '@/modulos/acceso/componentes/RecuperarClave'
import { AccesosAyuda } from '@/modulos/acceso/componentes/AccesosAyuda'

/** Inicio de sesión del personal, o la recuperación de clave si la pidió. */
export function FormularioInicioSesion({ onInicioSesionExitoso, onIrAEgresado, onIrAManual }) {
  const s = useInicioSesion({ onInicioSesionExitoso })
  if (s.recuperandoClave) return <RecuperarClave s={s} />

  return (
    <div className="animate-reveal-up space-y-6 text-left">
      <header className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-suave px-2.5 py-0.5 text-xs font-bold text-acento">
          <span className="h-1.5 w-1.5 rounded-full bg-acento" /> Personal del Instituto
        </span>
        <h1 className="text-2xl font-black tracking-tight text-texto sm:text-3xl">Ingresar</h1>
        <p className="text-sm text-apagado">Usá el correo y la contraseña de tu cuenta.</p>
      </header>
      <FormularioIngreso s={s} />
      <AccesosAyuda onIrAEgresado={onIrAEgresado} onIrAManual={onIrAManual} />
    </div>
  )
}
