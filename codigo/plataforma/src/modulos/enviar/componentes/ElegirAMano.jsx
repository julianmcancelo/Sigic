import { useMemo, useState } from 'react'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { tieneCorreo } from '../datos/enviar'

/** Lista de graduados con casillas, para elegir uno por uno. */
export function ElegirAMano({ datos }) {
  const { graduados, cargandoGraduados, elegidos, setElegidos, alternarElegido } = datos
  const [busqueda, setBusqueda] = useState('')
  const conCorreo = useMemo(() => graduados.filter(tieneCorreo), [graduados])
  const lista = useMemo(() => {
    const q = busqueda.toLowerCase().trim()
    return !q ? conCorreo : conCorreo.filter((g) => g.nombre?.toLowerCase().includes(q) || g.correo?.toLowerCase().includes(q) || g.carrera?.toLowerCase().includes(q) || String(g.dni || '').includes(q))
  }, [conCorreo, busqueda])
  const todos = lista.length > 0 && lista.every((g) => elegidos.includes(String(g.id)))

  if (cargandoGraduados) return <Cargando texto="Cargando graduados…" className="py-6" />
  return (
    <div className="space-y-2">
      <Buscador valor={busqueda} alCambiar={setBusqueda} etiqueta="Buscar graduado" placeholder="Nombre, DNI, correo o carrera" />
      <div className="overflow-hidden rounded-xl border border-borde">
        <label className="flex cursor-pointer items-center gap-3 border-b border-borde bg-fondo px-3 py-2 text-xs font-bold text-apagado">
          <input type="checkbox" checked={todos} className="h-4 w-4 accent-[var(--sg-acento)]"
            onChange={() => setElegidos((l) => (todos ? l.filter((id) => !lista.some((g) => String(g.id) === id)) : [...new Set([...l, ...lista.map((g) => String(g.id))])]))} />
          {todos ? 'Desmarcar a todos los de la lista' : 'Marcar a todos los de la lista'} ({lista.length})
        </label>
        <ul className="max-h-72 divide-y divide-borde overflow-y-auto">
          {lista.map((g) => (
            <li key={g.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-entrada">
                <input type="checkbox" checked={elegidos.includes(String(g.id))} onChange={() => alternarElegido(String(g.id))} className="h-4 w-4 accent-[var(--sg-acento)]" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-texto">{g.nombre}</span>
                  <span className="block truncate text-xs text-apagado">{g.correo}</span>
                </span>
              </label>
            </li>
          ))}
          {!lista.length && <li className="px-3 py-6 text-center text-sm text-apagado">No hay graduados con correo que coincidan.</li>}
        </ul>
      </div>
      {conCorreo.length < graduados.length && (
        <p className="text-xs text-apagado">{graduados.length - conCorreo.length} sin correo cargado no aparecen en la lista.</p>
      )}
    </div>
  )
}
