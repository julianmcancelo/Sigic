import { BookmarkCheck, Calendar, CheckCircle2, MapPin } from 'lucide-react'

const ESTILO_ENLACE = 'flex items-center gap-1.5 rounded-xl border border-borde bg-entrada px-3.5 py-2 text-xs font-bold text-texto-secundario transition hover:bg-pista active:scale-95 cursor-pointer'

/** Agendar el acto. No se muestra si la ceremonia todavía no tiene fecha. */
function AgregarCalendario({ calendario, descargarICal }) {
  if (!calendario) return null
  return (
    <div className="border-t border-borde pt-2">
      <p className="mb-2.5 text-xs font-bold text-apagado">Agregalo a tu calendario</p>
      <div className="flex flex-wrap gap-2">
        <a href={calendario.google} target="_blank" rel="noopener noreferrer" className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" /> Google Calendar</a>
        <button type="button" onClick={descargarICal} className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" /> Apple / iCal (.ics)</button>
        <a href={calendario.outlook} target="_blank" rel="noopener noreferrer" className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" /> Outlook</a>
      </div>
    </div>
  )
}

/** «¡Tu lugar está confirmado!», datos del acto, qué hacer el día y calendario. */
export function ConfirmacionPase({ pase }) {
  const { graduado, nombreCeremonia, textoFecha, lugar, faltanButacas, calendario, descargarICal } = pase
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-borde bg-superficie p-6 shadow-xl sm:p-8">
      <div className="relative z-10 space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-exito-suave px-3 py-1 text-xs font-bold text-exito">
          <CheckCircle2 size={15} /> Inscripción confirmada
        </div>

        <div>
          <h2 className="flex items-center gap-2.5 text-2xl font-black leading-tight tracking-tight text-texto sm:text-3xl">
            <BookmarkCheck size={28} className="shrink-0 text-acento" />
            ¡Tu lugar está confirmado!
          </h2>
          <p className="mt-1 text-xs font-medium text-apagado sm:text-sm">Tu inscripción y la de tu grupo ya están registradas.</p>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-borde bg-suave p-4">
          <p className="text-xs font-black text-acento">{nombreCeremonia}</p>
          <div className="flex flex-col gap-2 text-xs font-bold text-texto sm:flex-row sm:items-center sm:gap-6 sm:text-sm">
            <span className="flex items-center gap-2"><Calendar size={16} className="shrink-0 text-acento" /> {textoFecha}</span>
            <span className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-exito" /> {lugar}</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-texto-secundario">
          Enviamos el comprobante a <span className="font-bold text-texto">{graduado?.correo || 'tu correo registrado'}</span>. El día del acto, mostrá el código QR en el celular o impreso en Portería para entrar con tus acompañantes.
        </p>
        {faltanButacas && (
          <p className="rounded-xl bg-suave p-3 text-xs text-texto-secundario">
            Tu ubicación todavía está a asignar. Podés volver a mirar este pase más adelante. Si el día del acto sigue pendiente, mostrá tu QR en Portería y te indican dónde sentarte.
          </p>
        )}

        <AgregarCalendario calendario={calendario} descargarICal={descargarICal} />
      </div>
    </div>
  )
}
