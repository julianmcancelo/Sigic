import { useState } from 'react'
import { Armchair, CalendarPlus, CheckCircle2, ChevronRight, GraduationCap, Maximize2, Minimize2, ScanLine, Send } from 'lucide-react'

const CLAVE_COMPRIMIDO = 'sigic_circuito_comprimido'

const PASO_POR_VISTA = {
  'gestion-ceremonias': 1,
  'gestion-graduados': 2,
  convocatoria: 3,
  'preparacion-ceremonia': 4,
  'despacho-credenciales': 4,
  'control-ingreso': 5,
}

/** Los cinco pasos de una ceremonia, con lo que va hecho y a dónde ir en cada uno. */
function armarPasos(ceremonia) {
  const graduados = Number(ceremonia?.total_egresados || 0)
  const invitaciones = Number(ceremonia?.invitaciones_enviadas || 0)
  const confirmados = Number(ceremonia?.egresados_confirmados || 0)
  const plano = Boolean(ceremonia?.plano_configurado || ceremonia?.egresados_con_butaca)
  const terminada = ceremonia?.estado_operativo === 'FINALIZADA'
  return [
    { destino: 'gestion-ceremonias', titulo: 'Ceremonia', icono: CalendarPlus, hecho: Boolean(ceremonia?.id), detalle: ceremonia?.nombre || 'Crear o elegir' },
    { destino: 'gestion-graduados', titulo: 'Graduados', icono: GraduationCap, hecho: graduados > 0, detalle: graduados ? `${graduados} cargados` : 'Cargar el listado' },
    { destino: 'convocatoria', titulo: 'Invitaciones', icono: Send, hecho: graduados > 0 && invitaciones >= graduados, detalle: invitaciones ? `${invitaciones} enviadas · ${confirmados} confirmaron` : 'Mandar los correos' },
    { destino: 'preparacion-ceremonia', titulo: 'Butacas', icono: Armchair, hecho: plano, detalle: plano ? 'Plano armado' : 'Ubicar a todos' },
    { destino: 'control-ingreso', titulo: 'Ingreso', icono: ScanLine, hecho: terminada, detalle: terminada ? 'Terminada' : 'El día del acto' },
  ]
}

/**
 * Barra con los pasos de la ceremonia en curso, arriba de cada pantalla.
 * Marca el paso de la pantalla abierta o, si no es ninguno, el que sigue.
 */
export function CircuitoOperativoPasosCompacto({ ceremonia, vistaActual, onNavegar, className = '' }) {
  const [comprimido, setComprimido] = useState(() => typeof window !== 'undefined' && localStorage.getItem(CLAVE_COMPRIMIDO) === 'true')
  const pasos = armarPasos(ceremonia)
  const sugerido = pasos.findIndex((p) => !p.hecho) + 1 || pasos.length
  const actual = PASO_POR_VISTA[vistaActual] || sugerido

  function alternar() {
    const nuevo = !comprimido
    setComprimido(nuevo)
    localStorage.setItem(CLAVE_COMPRIMIDO, String(nuevo))
  }

  return (
    <nav aria-label="Pasos de la ceremonia" className={`w-full rounded-2xl border border-borde bg-superficie ${comprimido ? 'px-3 py-2' : 'p-3'} ${className}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="truncate text-xs font-bold text-texto-secundario">
          Pasos de la ceremonia{ceremonia?.nombre && <span className="font-normal text-apagado"> · {ceremonia.nombre}</span>}
        </p>
        <button type="button" onClick={alternar} aria-pressed={comprimido}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-borde px-2 py-1 text-[11px] font-bold text-apagado transition hover:bg-entrada cursor-pointer">
          {comprimido ? <Maximize2 size={11} /> : <Minimize2 size={11} />} {comprimido ? 'Agrandar' : 'Achicar'}
        </button>
      </div>

      <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-5">
        {pasos.map((paso, i) => {
          const numero = i + 1
          const esActual = numero === actual
          const Icono = paso.icono
          const estilo = esActual ? 'border-acento bg-suave ring-1 ring-acento/30' : 'border-borde hover:bg-entrada'
          return (
            <li key={paso.destino}>
              <button type="button" onClick={() => onNavegar?.(paso.destino)} aria-current={esActual ? 'step' : undefined}
                className={`group flex w-full items-center gap-2 rounded-xl border text-left transition cursor-pointer ${comprimido ? 'px-2.5 py-1.5' : 'p-2.5'} ${estilo}`}>
                <span className={`flex shrink-0 items-center justify-center rounded-full font-black ${comprimido ? 'h-5 w-5 text-[10px]' : 'h-7 w-7 text-xs'} ${
                  paso.hecho ? 'bg-exito-suave text-exito' : esActual ? 'bg-primario text-sobre-primario' : 'bg-entrada text-apagado'
                }`}>
                  {paso.hecho ? <CheckCircle2 size={comprimido ? 12 : 15} /> : numero}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-xs font-bold ${esActual ? 'text-acento' : 'text-texto'}`}>{paso.titulo}</span>
                  {!comprimido && <span className="block truncate text-[11px] text-apagado">{paso.detalle}</span>}
                </span>
                {!comprimido && (paso.hecho || esActual ? <ChevronRight size={14} className="shrink-0 text-tenue" /> : <Icono size={14} className="shrink-0 text-tenue" />)}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
