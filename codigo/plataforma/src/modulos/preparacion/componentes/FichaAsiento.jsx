import { Armchair, Info, UserCheck, X } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'

/**
 * Ficha de la butaca tocada (ficha: fichaAsiento() de datos/padron.js) o,
 * sin ficha, una ayuda para empezar.
 */
export function FichaAsiento({ ficha, ubicados, alReasignar, alCargarAqui, alCerrar }) {
  if (!ficha) {
    return (
      <div className="flex w-full items-center justify-between gap-2 rounded-lg bg-entrada px-3 py-2 text-xs text-apagado">
        <span className="flex items-center gap-1.5 font-semibold">
          <Info size={14} className="text-acento" /> Tocá una butaca para ver quién está sentado.
        </span>
        <span className="font-bold text-tenue">{ubicados} graduados ubicados</span>
      </div>
    )
  }
  const jura = ficha.objeto?.formula_juramento
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-acento/30 bg-suave p-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primario text-sobre-primario"><Armchair size={18} /></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-black text-texto">{ficha.nombre}</p>
            <Insignia tono={ficha.tipo === 'Vacio' ? 'neutro' : 'info'}>{ficha.tipo === 'Vacio' ? 'Libre' : ficha.tipo}</Insignia>
            {jura && <Insignia tono="neutro">{jura === 'DIOS_Y_PATRIA' ? 'Jura por Dios y la Patria' : 'Jura por la Patria'}</Insignia>}
          </div>
          <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-apagado">
            <span>Butaca <strong className="text-texto">{ficha.asientoId}</strong></span>
            {ficha.dni && <span>· DNI {ficha.dni}</span>}
            {ficha.carrera && <span>· {ficha.carrera}</span>}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {ficha.tipo === 'Graduado' && <Boton tamano="chico" variante="primario" icono={Armchair} onClick={alReasignar}>Cambiar butaca</Boton>}
        {ficha.tipo === 'Vacio' && <Boton tamano="chico" variante="primario" icono={UserCheck} onClick={alCargarAqui} title="Registrar un graduado nuevo y sentarlo en esta butaca">Sentar un graduado nuevo acá</Boton>}
        <button type="button" onClick={alCerrar} aria-label="Cerrar ficha" className="rounded-lg p-1.5 text-apagado hover:bg-superficie hover:text-texto cursor-pointer"><X size={15} /></button>
      </div>
    </div>
  )
}
