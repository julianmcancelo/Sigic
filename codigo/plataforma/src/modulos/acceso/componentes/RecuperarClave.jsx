import { ArrowLeft, Check, Mail } from 'lucide-react'
import { CampoFormulario } from '@/modulos/acceso/CampoFormulario'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Pide un enlace por correo para restablecer la contraseña. */
export function RecuperarClave({ s }) {
  return (
    <div className="animate-reveal-up space-y-6 text-left">
      <button type="button" onClick={s.cerrarRecuperacion} className="inline-flex items-center gap-1.5 text-xs font-bold text-apagado hover:text-acento cursor-pointer">
        <ArrowLeft size={14} /> Volver
      </button>

      <header className="space-y-1.5">
        <h1 className="text-2xl font-black tracking-tight text-texto">Restablecer tu contraseña</h1>
        <p className="text-sm leading-relaxed text-apagado">Escribí tu correo y te mandamos un enlace para crear una contraseña nueva.</p>
      </header>

      {s.recuperacionEnviada ? (
        <div className="space-y-4">
          <div role="status" className="flex items-start gap-3 rounded-2xl bg-exito-suave p-4 text-sm text-exito">
            <Check size={17} className="mt-0.5 shrink-0" />
            <span>Si el correo está registrado, en unos minutos te llega el enlace. Revisá también la carpeta de correo no deseado.</span>
          </div>
          <Boton variante="secundario" anchoCompleto onClick={s.cerrarRecuperacion}>Volver a ingresar</Boton>
        </div>
      ) : (
        <form onSubmit={s.pedirEnlace} className="space-y-4">
          <CampoFormulario
            etiqueta="Correo electrónico"
            tipo="email"
            nombre="correoRecuperacion"
            valor={s.correoRecuperacion}
            placeholder="nombre@ibeltran.com.ar"
            onChange={(e) => s.setCorreoRecuperacion(e.target.value)}
            icono={Mail}
            mostrarEtiqueta
          />
          {s.errorRecuperacion && <p role="alert" className="rounded-xl bg-peligro-suave p-3 text-xs font-semibold text-peligro">{s.errorRecuperacion}</p>}
          <Boton type="submit" variante="primario" tamano="grande" anchoCompleto cargando={s.enviandoRecuperacion}>
            {s.enviandoRecuperacion ? 'Enviando…' : 'Mandarme el enlace'}
          </Boton>
        </form>
      )}
    </div>
  )
}
