import { ArrowRight, Eye, Send } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título, ver cómo llega el correo y pasar a butacas. */
export function EncabezadoConvocatoria({ ceremonia, alVerCorreo, alSiguiente }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><Send size={22} /></div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Invitaciones</h1>
          <p className="mt-0.5 text-sm text-apagado">
            Mandá la invitación a cada graduado y seguí quién confirmó{ceremonia ? <> · <strong className="text-texto-secundario">{ceremonia.nombre}</strong></> : ''}.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Boton id="btn-template-studio" icono={Eye} onClick={alVerCorreo}>Ver cómo llega el correo</Boton>
        {alSiguiente && <Boton id="btn-paso4-preparacion" variante="primario" onClick={alSiguiente}>Siguiente: armar butacas <ArrowRight size={16} /></Boton>}
      </div>
    </header>
  )
}
