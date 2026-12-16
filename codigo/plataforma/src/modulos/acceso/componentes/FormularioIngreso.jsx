import { AlertTriangle, ArrowRight, Check, Loader2, LockKeyhole, Mail } from 'lucide-react'
import { CampoFormulario } from '@/modulos/acceso/CampoFormulario'
import { formatearEspera } from '@/modulos/acceso/ganchos/useInicioSesion'

function ContenidoBoton({ s }) {
  if (s.verificado) return <><Check size={18} /> Listo</>
  if (s.bloqueoSegundos > 0) return <>Esperá {formatearEspera(s.bloqueoSegundos)} para volver a intentar</>
  if (s.cargando) return <><Loader2 size={16} className="animate-spin" /> Ingresando…</>
  return <>Ingresar <ArrowRight size={16} /></>
}

/** Correo, contraseña, recordar usuario, aviso de mayúsculas y botón de ingreso. */
export function FormularioIngreso({ s }) {
  return (
    <form className="space-y-4" onSubmit={s.ingresar} noValidate>
      <CampoFormulario
        etiqueta="Correo electrónico"
        tipo="email"
        nombre="correo"
        valor={s.formulario.correo}
        placeholder="nombre@ibeltran.com.ar"
        mensajeError={s.errores.correo}
        onChange={s.cambiarCampo}
        icono={Mail}
        mostrarEtiqueta
        reservarError
        autoComplete="username"
      />
      <CampoFormulario
        etiqueta="Contraseña"
        tipo="password"
        nombre="clave"
        valor={s.formulario.clave}
        placeholder="Tu contraseña"
        mensajeError={s.errores.clave}
        onChange={s.cambiarCampo}
        icono={LockKeyhole}
        mostrarEtiqueta
        reservarError
        autoComplete="current-password"
        onKeyDown={s.revisarMayusculas}
        onKeyUp={s.revisarMayusculas}
        onBlur={s.quitarMayusculas}
      />

      <div className="flex items-center justify-between gap-3 pt-0.5 text-xs text-apagado">
        <label className="flex cursor-pointer items-center gap-2 font-medium hover:text-texto">
          <input type="checkbox" checked={s.recordarCorreo} onChange={(e) => s.setRecordarCorreo(e.target.checked)} className="h-4 w-4 cursor-pointer accent-[var(--sg-primario)]" />
          Recordar mi correo
        </label>
        {s.bloqMayus ? (
          <span className="flex items-center gap-1 rounded-md bg-alerta-suave px-2 py-0.5 text-[11px] font-bold text-alerta">
            <AlertTriangle size={12} /> Mayúsculas activadas
          </span>
        ) : (
          <button type="button" onClick={s.abrirRecuperacion} className="font-bold text-acento hover:underline cursor-pointer">
            ¿Olvidaste tu contraseña?
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={s.cargando || s.bloqueoSegundos > 0}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-control bg-primario px-5 py-3.5 text-sm font-bold text-sobre-primario shadow-md transition hover:brightness-110 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        <ContenidoBoton s={s} />
      </button>

      {s.mensajeEstado && (
        <p role={s.verificado ? 'status' : 'alert'} className={`rounded-xl p-3 text-xs font-semibold ${s.verificado ? 'bg-exito-suave text-exito' : 'bg-peligro-suave text-peligro'}`}>
          {s.mensajeEstado}
        </p>
      )}
    </form>
  )
}
