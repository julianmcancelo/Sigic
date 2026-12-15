import { useState } from 'react'
import { BookOpen, Pencil, Trash2 } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { materiasDe } from '../datos/docentes'

const VISIBLES = 3

/** Un docente con sus materias y las acciones Editar y Quitar. */
export function TarjetaDocente({ docente, alEditar, alQuitar }) {
  const [verTodas, setVerTodas] = useState(false)
  const materias = materiasDe(docente)
  const mostradas = verTodas ? materias : materias.slice(0, VISIBLES)

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-borde bg-superficie p-4 shadow-tarjeta">
      <div>
        <div className="flex items-center gap-3">
          <div aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-suave text-sm font-black text-acento">
            {docente.nombre?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-texto" title={docente.nombre}>{docente.nombre}</h3>
            <p className="text-xs text-apagado">{docente.dni ? `DNI ${docente.dni}` : 'Sin DNI cargado'}</p>
          </div>
        </div>

        <div className="mt-3 border-t border-borde pt-3">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-texto-secundario">
            <BookOpen size={13} className="text-acento" /> {materias.length === 1 ? '1 materia' : `${materias.length} materias`}
          </p>
          {!materias.length ? (
            <p className="rounded-xl bg-alerta-suave px-3 py-2 text-xs font-semibold text-alerta">Todavía no tiene materias asignadas.</p>
          ) : (
            <ul className="space-y-1">
              {mostradas.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-fondo px-2.5 py-1.5 text-xs" title={m.carrera || ''}>
                  <span className="truncate font-semibold text-texto-secundario">{m.nombre}</span>
                  <span className="shrink-0 text-[11px] text-apagado">{m.anio_cursada ? `${m.anio_cursada}° año · ` : ''}{m.carrera_sigla || ''}</span>
                </li>
              ))}
            </ul>
          )}
          {materias.length > VISIBLES && (
            <button type="button" onClick={() => setVerTodas(!verTodas)} className="mt-1.5 text-xs font-bold text-acento hover:underline cursor-pointer">
              {verTodas ? 'Ver menos' : `Ver las ${materias.length}`}
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-1.5 border-t border-borde pt-3">
        <Boton tamano="chico" variante="fantasma" icono={Trash2} onClick={alQuitar}>Quitar</Boton>
        <Boton tamano="chico" icono={Pencil} onClick={alEditar}>Editar</Boton>
      </div>
    </article>
  )
}
