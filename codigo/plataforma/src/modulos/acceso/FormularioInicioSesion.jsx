import { useInicioSesion } from '@/modulos/acceso/ganchos/useInicioSesion'
import { FormularioIngreso } from '@/modulos/acceso/componentes/FormularioIngreso'
import { RecuperarClave } from '@/modulos/acceso/componentes/RecuperarClave'
import { AccesosAyuda } from '@/modulos/acceso/componentes/AccesosAyuda'
import { SelectorAcceso } from '@/modulos/acceso/componentes/SelectorAcceso'

/** Inicio de sesión del personal, o la recuperación de clave si la pidió. */
export function FormularioInicioSesion({ onInicioSesionExitoso, onIrAEgresado, onIrAManual }) {
  const s = useInicioSesion({ onInicioSesionExitoso })
  if (s.recuperandoClave) return <RecuperarClave s={s} />

  return (
    <div className="space-y-6 text-left">
      <SelectorAcceso onIrAEgresado={onIrAEgresado} />
      <header className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-texto sm:text-[28px]">Ingresar</h1>
        <p className="text-sm text-apagado">Usá el correo y la contraseña de tu cuenta.</p>
      </header>
      <FormularioIngreso s={s} />
      <AccesosAyuda onIrAManual={onIrAManual} />
    </div>
  )
}
