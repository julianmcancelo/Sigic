import { FILTROS_ESTADO } from '@/modulos/graduados/datos/estados'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'

/** Buscador, resumen (verificados, listos, sin mail) y filtros por estado. */
export function FiltrosPadron({ busqueda, alBuscar, filtroEstado, alFiltrar, contadores, verificados, sinCorreo }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <Buscador
          id="buscador-graduados"
          className="flex-1"
          valor={busqueda}
          alCambiar={alBuscar}
          placeholder="Buscar en el padrón por nombre, DNI, legajo o correo..."
        />
        <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs font-bold">
          <Resumen clase="border-borde bg-entrada text-texto-secundario" valor={verificados} texto="verificados" />
          <Resumen clase="border-transparent bg-exito-suave text-exito" valor={contadores.COMPLETO} texto="listos" />
          {sinCorreo > 0 && <Resumen clase="border-transparent bg-alerta-suave text-alerta" valor={sinCorreo} texto="sin mail" />}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {FILTROS_ESTADO.map((filtro) => (
          <button
            key={filtro.clave}
            type="button"
            aria-pressed={filtroEstado === filtro.clave}
            onClick={() => alFiltrar(filtro.clave)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer ${
              filtroEstado === filtro.clave
                ? `${filtro.color} shadow-xs`
                : 'border border-borde bg-superficie text-apagado hover:bg-entrada'
            }`}
          >
            {filtro.etiqueta} ({contadores[filtro.clave] || 0})
          </button>
        ))}
      </div>
    </div>
  )
}

function Resumen({ clase, valor, texto }) {
  return (
    <span className={`rounded-lg border px-3 py-1.5 ${clase}`}>
      <strong>{valor}</strong> {texto}
    </span>
  )
}
