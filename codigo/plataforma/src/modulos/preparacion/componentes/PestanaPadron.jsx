import { AlertTriangle, CheckCheck, Filter, Sparkles } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { acompanantesDe } from '../datos/padron'
import { FiltrosPadron } from './FiltrosPadron'
import { FilaPadron } from './FilaPadron'

const COLUMNAS = ['Graduado', 'Carrera', 'Juramento', 'Butaca', 'Acompañantes', '']

/** Lista de graduados con su butaca, filtros y aviso de quién falta ubicar. */
export function PestanaPadron({ graduados, invitados, totales, filtros, alFiltrar, alAutoAsignar, alFamiliares, alSubsanar, alAsignar }) {
  const viendoSinButaca = filtros.asignacion === 'SIN_ASIENTO'
  return (
    <div className="overflow-hidden rounded-xl border border-borde bg-superficie">
      {totales.sinButaca > 0 ? (
        <div className="flex flex-col justify-between gap-2.5 border-b border-borde bg-alerta-suave p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="shrink-0 text-alerta" />
            <div>
              <p className="text-sm font-black text-texto">Faltan ubicar {totales.sinButaca} de {totales.graduados} graduados</p>
              <p className="text-xs text-apagado">Podés darle butaca a cada uno o dejar que el sistema las reparta.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Boton tamano="chico" variante="primario" icono={Sparkles} onClick={alAutoAsignar}>Repartir automáticamente</Boton>
            <Boton tamano="chico" icono={Filter} aria-pressed={viendoSinButaca} onClick={() => alFiltrar({ ...filtros, asignacion: viendoSinButaca ? 'TODOS' : 'SIN_ASIENTO' })}>
              {viendoSinButaca ? 'Ver todos' : 'Ver sólo los que faltan'}
            </Boton>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b border-borde bg-exito-suave p-3 text-exito">
          <CheckCheck size={18} className="shrink-0" />
          <p className="text-sm font-black">{totales.graduados > 0 ? `Todos los graduados tienen butaca (${totales.graduados}/${totales.graduados}).` : 'Todavía no hay graduados cargados en esta ceremonia.'}</p>
        </div>
      )}

      <FiltrosPadron filtros={filtros} alCambiar={alFiltrar} totales={totales} mostrados={graduados.length} />

      <div className="max-h-[500px] overflow-x-auto [scrollbar-width:thin]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-borde bg-fondo text-[10px] font-bold uppercase text-apagado">
            <tr>{COLUMNAS.map((c, i) => <th key={i} className={`px-3 py-2 ${i === 5 ? 'text-right' : ''}`}>{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {graduados.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-xs font-bold text-tenue">No hay graduados que coincidan con la búsqueda.</td></tr>
            ) : graduados.map((g) => (
              <FilaPadron key={g.id} graduado={g} acompanantes={acompanantesDe(invitados, g.id)}
                alFamiliares={() => alFamiliares(g)} alSubsanar={() => alSubsanar(g)} alAsignar={() => alAsignar(g)} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
