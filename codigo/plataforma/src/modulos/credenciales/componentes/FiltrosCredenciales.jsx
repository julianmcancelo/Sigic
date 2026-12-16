import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { FILTROS } from '../datos/credenciales'

/** Búsqueda, estado de la credencial y carrera. */
export function FiltrosCredenciales({ filtros, alCambiar, cantidades, carreras }) {
  const cambiar = (campo) => (valor) => alCambiar({ ...filtros, [campo]: valor })
  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
      <Buscador valor={filtros.busqueda} alCambiar={cambiar('busqueda')} etiqueta="Buscar graduado" placeholder="Buscar por nombre, DNI o correo…" className="flex-1" />
      <select aria-label="Estado de la credencial" value={filtros.estado} onChange={(e) => cambiar('estado')(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer md:max-w-[240px]`}>
        {FILTROS.map((f) => <option key={f.valor} value={f.valor}>{f.texto} ({cantidades[f.valor]})</option>)}
      </select>
      {carreras.length > 0 && (
        <select aria-label="Carrera" value={filtros.carrera} onChange={(e) => cambiar('carrera')(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer md:max-w-[240px]`}>
          <option value="todas">Todas las carreras</option>
          {carreras.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      )}
    </div>
  )
}
