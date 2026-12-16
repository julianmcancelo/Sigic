import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

/** Qué preguntar en cada paso y a dónde ir antes o después. */
const PASOS = {
  'gestion-ceremonias': { numero: 1, pregunta: '¿Ya están la fecha y el lugar de la ceremonia?', siguiente: ['gestion-graduados', 'Cargar graduados'] },
  'gestion-graduados': { numero: 2, pregunta: '¿Ya está completo el listado de graduados?', anterior: ['gestion-ceremonias', 'Ceremonia'], siguiente: ['convocatoria', 'Enviar invitaciones'] },
  convocatoria: { numero: 3, pregunta: '¿Ya mandaste las invitaciones?', anterior: ['gestion-graduados', 'Graduados'], siguiente: ['preparacion-ceremonia', 'Armar butacas'] },
  'preparacion-ceremonia': { numero: 4, pregunta: '¿Ya tienen butaca todos los graduados y acompañantes?', anterior: ['convocatoria', 'Invitaciones'], siguiente: ['despacho-credenciales', 'Enviar credenciales'] },
  'despacho-credenciales': { numero: 4, pregunta: '¿Ya se enviaron las credenciales con QR?', anterior: ['preparacion-ceremonia', 'Butacas'], siguiente: ['control-ingreso', 'Control de ingreso'] },
}

const CLAVE_VISTOS = 'sigic_sugerencias_cerradas'
const yaCerrada = (vista) => typeof window !== 'undefined' && (sessionStorage.getItem(CLAVE_VISTOS) || '').split(',').includes(vista)
function recordarCerrada(vista) {
  const lista = new Set((sessionStorage.getItem(CLAVE_VISTOS) || '').split(',').filter(Boolean))
  lista.add(vista)
  sessionStorage.setItem(CLAVE_VISTOS, [...lista].join(','))
}

/**
 * Recordatorio chico que aparece tras un rato en un paso de la ceremonia para
 * ofrecer seguir al siguiente. Una vez cerrado, no vuelve a salir en esa
 * pantalla hasta la próxima sesión.
 */
export function SugerenciaFlotantePaso({ vistaActual, onNavegar, segundosEspera = 20 }) {
  const [visibleEn, setVisibleEn] = useState(null)
  const paso = PASOS[vistaActual]

  useEffect(() => {
    if (!paso || !onNavegar || yaCerrada(vistaActual)) return
    const temporizador = setTimeout(() => setVisibleEn(vistaActual), segundosEspera * 1000)
    return () => clearTimeout(temporizador)
  }, [vistaActual, paso, onNavegar, segundosEspera])

  if (!paso || visibleEn !== vistaActual) return null

  function cerrar() {
    recordarCerrada(vistaActual)
    setVisibleEn(null)
  }

  function ir(destino) {
    cerrar()
    onNavegar(destino)
  }

  return (
    <aside aria-label="Siguiente paso" className="fixed bottom-6 right-6 z-30 w-[calc(100vw-3rem)] max-w-sm">
      <div className="rounded-2xl border border-borde bg-superficie p-4 text-texto shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-acento">Paso {paso.numero} de 5</span>
            <p className="text-sm font-bold">{paso.pregunta}</p>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-lg p-1 text-apagado hover:bg-entrada cursor-pointer"><X size={15} /></button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {paso.anterior ? (
            <button type="button" onClick={() => ir(paso.anterior[0])}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-borde px-2.5 text-xs font-bold text-texto-secundario hover:bg-entrada cursor-pointer">
              <ArrowLeft size={13} /> {paso.anterior[1]}
            </button>
          ) : <span />}
          <button type="button" onClick={() => ir(paso.siguiente[0])}
            className="inline-flex h-8 items-center gap-1.5 rounded-control bg-primario px-3 text-xs font-bold text-sobre-primario hover:brightness-110 cursor-pointer">
            Sí, {paso.siguiente[1].toLowerCase()} <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </aside>
  )
}
