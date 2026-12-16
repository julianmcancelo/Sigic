import { Download } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { GRUPOS } from '../datos/convocatoria'

/** Grupos con su cantidad, búsqueda, carrera y descarga de la lista. */
export function FiltrosConvocatoria({ filtros, alCambiar, cantidades, carreras, hayResultados, alDescargar }) {
  const cambiar = (clave) => (valor) => alCambiar({ ...filtros, [clave]: valor })
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-1.5">
        {GRUPOS.map((g) => {
          const elegido = filtros.grupo === g.id
          return (
            <button key={g.id} id={`tab-convocatoria-${g.id.toLowerCase()}`} type="button" aria-pressed={elegido} onClick={() => cambiar('grupo')(g.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-control border px-3 text-sm font-bold transition cursor-pointer ${elegido ? 'border-transparent bg-primario text-sobre-primario' : 'border-borde bg-superficie text-texto-secundario hover:bg-entrada'}`}>
              {g.texto} <span className={`rounded-full px-1.5 text-xs tabular-nums ${elegido ? 'bg-white/20' : 'bg-entrada'}`}>{cantidades[g.id]}</span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Buscador valor={filtros.busqueda} alCambiar={cambiar('busqueda')} etiqueta="Buscar graduado" placeholder="Buscar por nombre, DNI, carrera o correo…" className="flex-1" />
        {carreras.length > 0 && (
          <select aria-label="Carrera" value={filtros.carrera} onChange={(e) => cambiar('carrera')(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer sm:max-w-[260px]`}>
            <option value="TODAS">Todas las carreras</option>
            {carreras.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <Boton icono={Download} disabled={!hayResultados} onClick={alDescargar} title="Descarga la lista que estás viendo, para abrir con Excel">Descargar lista</Boton>
      </div>
    </div>
  )
}
