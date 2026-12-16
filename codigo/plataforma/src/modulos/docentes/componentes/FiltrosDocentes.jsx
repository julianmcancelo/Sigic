import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { ORDENES } from '../datos/docentes'

/** Búsqueda, carrera (o «Sin materias») y orden. */
export function FiltrosDocentes({ filtros, alCambiar, carreras, total, sinMaterias }) {
  const cambiar = (campo) => (valor) => alCambiar({ ...filtros, [campo]: valor })
  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
      <Buscador valor={filtros.busqueda} alCambiar={cambiar('busqueda')} etiqueta="Buscar docente" placeholder="Buscar por nombre, DNI, materia o carrera…" className="flex-1" />
      <select aria-label="Carrera" value={filtros.carrera} onChange={(e) => cambiar('carrera')(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer md:max-w-[280px]`}>
        <option value="TODAS">Todas las carreras ({total})</option>
        {carreras.map((c) => <option key={c.valor} value={c.valor}>{c.texto} ({c.cantidad})</option>)}
        <option value="SIN_MATERIAS">Sin materias asignadas ({sinMaterias})</option>
      </select>
      <select aria-label="Ordenar" value={filtros.orden} onChange={(e) => cambiar('orden')(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer md:max-w-[220px]`}>
        {ORDENES.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  )
}
