import { AlertTriangle, Calendar, Footprints, MapPin, QrCode, Armchair } from 'lucide-react'

const PASOS_DEL_DIA = [
  { Icono: Footprints, titulo: 'Llegá con tiempo', detalle: 'Con tus acompañantes y tu DNI.' },
  { Icono: QrCode, titulo: 'Mostrá tu QR en Portería', detalle: 'En el celular o impreso.' },
  { Icono: Armchair, titulo: 'Buscá tu butaca', detalle: 'Está en tu credencial.' },
]

const ESTILO_ENLACE = 'inline-flex items-center gap-1.5 rounded-full border border-borde bg-superficie px-3.5 py-2 text-xs font-semibold text-texto-secundario transition hover:border-acento/40 hover:text-texto active:scale-95 cursor-pointer'

/** «El día del acto»: fecha, lugar, qué hacer, aviso de butaca pendiente y agendar. */
export function ConfirmacionPase({ pase }) {
  const { graduado, textoFecha, lugar, faltanButacas, calendario, descargarICal } = pase
  return (
    <section className="portal-tarjeta flex flex-col gap-5 p-5 sm:p-6" aria-labelledby="pase-dia">
      <h2 id="pase-dia" className="m-0 text-lg font-bold tracking-tight text-texto">El día del acto</h2>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl bg-entrada p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-suave text-acento"><Calendar size={17} aria-hidden="true" /></span>
          <span className="min-w-0"><span className="block text-[11px] font-semibold text-apagado">Fecha</span><b className="block text-sm text-texto">{textoFecha}</b></span>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-entrada p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-exito-suave text-exito"><MapPin size={17} aria-hidden="true" /></span>
          <span className="min-w-0"><span className="block text-[11px] font-semibold text-apagado">Lugar</span><b className="block text-sm text-texto">{lugar}</b></span>
        </div>
      </div>

      <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
        {PASOS_DEL_DIA.map(({ Icono, titulo, detalle }, i) => (
          <li key={titulo} className="flex gap-3 sm:flex-col sm:gap-2">
            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-borde bg-superficie text-acento">
              <Icono size={16} aria-hidden="true" />
              <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-primario text-[9px] font-bold text-sobre-primario">{i + 1}</span>
            </span>
            <span><b className="block text-[13px] text-texto">{titulo}</b><span className="text-xs text-apagado">{detalle}</span></span>
          </li>
        ))}
      </ol>

      {faltanButacas && (
        <p role="status" className="m-0 flex gap-2.5 rounded-2xl bg-alerta-suave p-3 text-xs leading-relaxed text-texto-secundario">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-alerta" aria-hidden="true" />
          <span>Tu ubicación todavía está a asignar. Podés volver a mirar este pase más adelante. Si el día del acto sigue pendiente, mostrá tu QR en Portería y te indican dónde sentarte.</span>
        </p>
      )}

      <p className="m-0 text-xs leading-relaxed text-apagado">
        Te mandamos el comprobante a <b className="text-texto">{graduado?.correo || 'tu correo registrado'}</b>.
      </p>

      {calendario && (
        <div className="border-t border-borde pt-4">
          <p className="m-0 mb-2.5 text-xs font-semibold text-apagado">Agendalo</p>
          <div className="flex flex-wrap gap-2">
            <a href={calendario.google} target="_blank" rel="noopener noreferrer" className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" aria-hidden="true" /> Google Calendar</a>
            <button type="button" onClick={descargarICal} className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" aria-hidden="true" /> Apple / iCal (.ics)</button>
            <a href={calendario.outlook} target="_blank" rel="noopener noreferrer" className={ESTILO_ENLACE}><Calendar size={13} className="text-acento" aria-hidden="true" /> Outlook</a>
          </div>
        </div>
      )}
    </section>
  )
}
