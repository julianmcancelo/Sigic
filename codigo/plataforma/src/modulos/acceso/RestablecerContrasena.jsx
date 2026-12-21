import { KeyRound, Lock, ShieldAlert } from 'lucide-react'
import { DisenoAutenticacion } from '@/modulos/acceso/DisenoAutenticacion'
import { CampoFormulario } from '@/modulos/acceso/CampoFormulario'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { useRestablecerContrasena } from '@/modulos/acceso/ganchos/useRestablecerContrasena'
import { MedidorSeguridad, RequisitosContrasena } from '@/modulos/acceso/componentes/restablecer/RequisitosContrasena'
import { EnlaceInvalido } from '@/modulos/acceso/componentes/restablecer/EnlaceInvalido'
import { ContrasenaGuardada } from '@/modulos/acceso/componentes/restablecer/ContrasenaGuardada'

function Formulario({ s }) {
  return (
    <form className="space-y-4" onSubmit={s.guardar} noValidate>
      <div className="space-y-2">
        <CampoFormulario etiqueta="Contraseña nueva" tipo="password" nombre="clave-nueva" valor={s.clave} placeholder="Al menos 8 caracteres"
          onChange={(e) => s.setClave(e.target.value)} icono={Lock} mostrarEtiqueta autoComplete="new-password" />
        <MedidorSeguridad nivel={s.evaluacion.nivel} />
      </div>
      <CampoFormulario etiqueta="Repetí la contraseña" tipo="password" nombre="clave-confirmacion" valor={s.confirmacion} placeholder="La misma de arriba"
        onChange={(e) => s.setConfirmacion(e.target.value)} icono={Lock} mostrarEtiqueta autoComplete="new-password"
        mensajeError={s.evaluacion.noCoinciden ? 'Las dos contraseñas no coinciden.' : ''} />
      <RequisitosContrasena requisitos={s.evaluacion.requisitos} />
      {s.error && (
        <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-peligro-suave p-3.5 text-sm font-semibold text-peligro">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" /> {s.error}
        </p>
      )}
      <Boton type="submit" variante="primario" tamano="grande" anchoCompleto cargando={s.cargando} disabled={!s.evaluacion.valida}>
        {s.cargando ? 'Guardando…' : 'Guardar contraseña'}
      </Boton>
    </form>
  )
}

/** Pantalla del enlace «restablecer contraseña» que llega por correo. */
export function RestablecerContrasena() {
  const s = useRestablecerContrasena()

  let contenido = <Formulario s={s} />
  if (s.completado) contenido = <ContrasenaGuardada />
  else if (!s.tieneToken) contenido = <EnlaceInvalido />

  return (
    <DisenoAutenticacion variante="restablecer">
      <div className="w-full text-left">
        <header className="mb-6 flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario"><KeyRound size={22} /></span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-texto sm:text-[28px]">Crear contraseña nueva</h1>
            <p className="mt-1 text-sm leading-relaxed text-apagado">Elegí una contraseña que sólo sepas vos.</p>
          </div>
        </header>
        {contenido}
      </div>
    </DisenoAutenticacion>
  )
}
