import { CampoTexto, Campo, CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { LARGO_ASUNTO, LARGO_MENSAJE } from '../datos/enviar'

/** Paso 2: asunto y mensaje. */
export function EscribirMensaje({ asunto, setAsunto, mensaje, setMensaje }) {
  return (
    <section aria-labelledby="titulo-mensaje" className="space-y-4 rounded-tarjeta border border-borde bg-superficie p-5 sm:p-6">
      <h2 id="titulo-mensaje" className="flex items-center gap-2 text-base font-black text-texto">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-suave text-sm text-acento">2</span> ¿Qué les querés decir?
      </h2>
      <CampoTexto etiqueta="Asunto" value={asunto} maxLength={LARGO_ASUNTO} onChange={(e) => setAsunto(e.target.value)}
        placeholder="Por ejemplo: Cambio de horario de la colación" />
      <Campo etiqueta="Mensaje" id="campo-mensaje"
        ayuda={`Cada correo empieza con «Hola,» y el nombre de la persona, y termina con la firma del equipo. ${mensaje.length}/${LARGO_MENSAJE}`}>
        <textarea id="campo-mensaje" value={mensaje} maxLength={LARGO_MENSAJE} onChange={(e) => setMensaje(e.target.value)} rows={9}
          placeholder={'Escribí el mensaje como si le hablaras a un compañero.\n\nDejá un renglón en blanco para separar párrafos. Los enlaces se pueden tocar.'}
          className={`${CLASES_CONTROL} h-auto min-h-48 resize-y py-2.5 leading-relaxed`} />
      </Campo>
    </section>
  )
}
