import { SeleccionAsientos } from '@/compartido/componentes/SeleccionAsientos'
import { FichaAsiento } from './FichaAsiento'
import { LeyendaJuramento } from './LeyendaJuramento'
import { BarraSectores } from './BarraSectores'

/** Plano del anfiteatro a todo el ancho; arriba, los colores de sector y la ficha de la butaca tocada. */
export function PestanaMapa({ ceremoniaId, plano, mapa, totales, ficha, alTocarAsiento, alReasignar, alCargarAqui, alCerrarFicha }) {
  return (
    <div className="space-y-3">
      {mapa.panelVisible && (
        <BarraSectores
          editando={mapa.editando}
          alEditar={() => mapa.setEditando(true)}
          pincel={mapa.pincel}
          alElegirPincel={mapa.setPincel}
          zoom={mapa.zoom}
          alAchicar={() => mapa.setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
          alAgrandar={() => mapa.setZoom((z) => Math.min(1.3, Math.round((z + 0.1) * 10) / 10))}
        />
      )}

      <div className="flex min-h-[460px] flex-col items-center gap-2 rounded-xl border border-borde bg-superficie p-3">
        <FichaAsiento ficha={ficha} ubicados={totales.graduadosUbicados} alReasignar={alReasignar} alCargarAqui={alCargarAqui} alCerrar={alCerrarFicha} />
        {mapa.verJuramento && <LeyendaJuramento totales={totales} />}
        <SeleccionAsientos
          ceremoniaId={ceremoniaId}
          nivel={mapa.nivel}
          setNivel={mapa.setNivel}
          zoom={mapa.zoom}
          setZoom={mapa.setZoom}
          estructura={plano.estructura}
          mapaRoles={plano.roles}
          seleccionados={[]}
          onAsientoClick={alTocarAsiento}
          compacto={true}
          datosPorAsiento={plano.datosPorAsiento}
          ajustarAlAncho={!mapa.zoomManual}
        />
      </div>
    </div>
  )
}
