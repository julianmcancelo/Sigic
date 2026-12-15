import { SeleccionAsientos } from '@/compartido/componentes/SeleccionAsientos'
import { FichaAsiento } from './FichaAsiento'
import { LeyendaJuramento } from './LeyendaJuramento'
import { PanelPinceles } from './PanelPinceles'
import '@/compartido/componentes/mapa-asientos.css'

/** Plano del anfiteatro con la ficha de la butaca tocada y, al costado, los colores de sector. */
export function PestanaMapa({ ceremoniaId, plano, mapa, totales, ficha, alTocarAsiento, alReasignar, alCargarAqui, alCerrarFicha }) {
  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
      <div className={`${mapa.panelVisible ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'} flex min-h-[460px] flex-col items-center gap-2 overflow-hidden rounded-xl border border-borde bg-superficie p-3`}>
        <FichaAsiento ficha={ficha} ubicados={totales.graduadosUbicados} alReasignar={alReasignar} alCargarAqui={alCargarAqui} alCerrar={alCerrarFicha} />
        {mapa.verJuramento && <LeyendaJuramento totales={totales} />}
        <div className="flex w-full justify-center overflow-x-auto py-1 [&_.sigic-mapa]:rounded-xl [&_.sigic-mapa]:p-2 [&_.sigic-escenario]:mb-2 [&_.sigic-escenario__sombra]:h-1 [&_.sigic-stats__pill]:px-2 [&_.sigic-stats__pill]:py-1">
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
          />
        </div>
      </div>

      {mapa.panelVisible && (
        <div className="lg:col-span-4 xl:col-span-3">
          <PanelPinceles
            editando={mapa.editando}
            alEditar={() => mapa.setEditando(true)}
            pincel={mapa.pincel}
            alElegirPincel={mapa.setPincel}
            zoom={mapa.zoom}
            alAchicar={() => mapa.setZoom((z) => Math.max(0.5, z - 0.1))}
            alAgrandar={() => mapa.setZoom((z) => Math.min(1.3, z + 0.1))}
          />
        </div>
      )}
    </div>
  )
}
