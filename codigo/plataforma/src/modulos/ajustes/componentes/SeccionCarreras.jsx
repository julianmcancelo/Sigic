import { useState } from 'react'
import { Award, GraduationCap, Plus } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { aniosDe } from '../datos/ajustes'
import { ModalCarrera } from './ModalCarrera'
import { ModalMateria } from './ModalMateria'

/** Carreras de la institución y sus materias agrupadas por año. */
export function SeccionCarreras({ carreras: c }) {
  const [modal, setModal] = useState(null) // 'carrera' | 'materia'

  if (c.cargando && !c.carreras.length) return <Cargando texto="Cargando carreras…" className="py-12" />

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-apagado">Las carreras y materias que se usan para los graduados y los docentes.</p>
        <Boton icono={Plus} variante="primario" onClick={() => setModal('carrera')}>Nueva carrera</Boton>
      </div>

      {!c.carreras.length ? (
        <EstadoVacio icono={GraduationCap} titulo="Todavía no hay carreras" descripcion="Cargá la primera para poder agregarle materias." />
      ) : (
        <>
          <div role="tablist" aria-label="Carreras" className="flex flex-wrap gap-2">
            {c.carreras.map((carrera) => {
              const activa = c.elegida?.id === carrera.id
              return (
                <button key={carrera.id} type="button" role="tab" aria-selected={activa} onClick={() => c.elegir(carrera)}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold transition cursor-pointer ${activa ? 'border-transparent bg-primario text-sobre-primario' : 'border-borde bg-superficie text-texto-secundario hover:bg-entrada'}`}>
                  {carrera.nombre}
                </button>
              )
            })}
          </div>

          {c.elegida && (
            <div className="space-y-4 rounded-2xl border border-borde bg-fondo p-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-base font-black text-texto">{c.elegida.nombre}</h3>
                  <p className="text-xs text-apagado">{c.elegida.duracion_anios} años · {c.materias.length === 1 ? '1 materia' : `${c.materias.length} materias`}</p>
                </div>
                <Boton icono={Plus} onClick={() => setModal('materia')}>Agregar materia</Boton>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {aniosDe(c.elegida).map((anio) => {
                  const delAnio = c.materias.filter((m) => Number(m.anio_cursada) === anio)
                  return (
                    <section key={anio} className="space-y-2 rounded-xl border border-borde bg-superficie p-3">
                      <h4 className="text-xs font-black text-acento">{anio}° año</h4>
                      {!delAnio.length ? (
                        <p className="py-2 text-xs text-apagado">Sin materias cargadas.</p>
                      ) : delAnio.map((m) => (
                        <div key={m.id} className="rounded-lg bg-fondo px-2.5 py-2">
                          <p className="text-sm font-bold text-texto">{m.nombre}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-apagado"><Award size={12} className="shrink-0" /> {m.profesor_nombre || 'Sin docente asignado'}</p>
                        </div>
                      ))}
                    </section>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {modal === 'carrera' && <ModalCarrera alCerrar={() => setModal(null)} alGuardar={c.agregarCarrera} />}
      {modal === 'materia' && c.elegida && <ModalMateria carrera={c.elegida} docentes={c.docentes} alCerrar={() => setModal(null)} alGuardar={c.agregarMateria} />}
    </div>
  )
}
