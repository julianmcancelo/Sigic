import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto, CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { FORMULARIO_VACIO, materiasDe } from '../datos/docentes'

/** Carrera de arranque: la de su primera materia, o la primera carrera. */
function carreraInicial(docente, catalogo, carreras) {
  const primera = docente && catalogo.find((m) => m.id === materiasDe(docente)[0]?.id)
  return primera?.carrera_id || carreras[0]?.id || ''
}

/** Alta y edición de un docente con sus materias. alGuardar(formulario) devuelve true si salió bien. */
export function ModalDocente({ docente, carreras, catalogo, alCerrar, alGuardar }) {
  const [formulario, setFormulario] = useState(() => docente
    ? { nombre: docente.nombre || '', dni: docente.dni || '', materias: materiasDe(docente).map((m) => m.id) }
    : FORMULARIO_VACIO)
  const [carrera, setCarrera] = useState(() => carreraInicial(docente, catalogo, carreras))
  const [busqueda, setBusqueda] = useState('')
  const [guardando, setGuardando] = useState(false)

  const visibles = useMemo(() => {
    const q = busqueda.toLowerCase().trim()
    return catalogo.filter((m) => (!carrera || String(m.carrera_id) === String(carrera)) && (!q || m.nombre?.toLowerCase().includes(q)))
  }, [catalogo, carrera, busqueda])

  const alternar = (id) => setFormulario((f) => ({ ...f, materias: f.materias.includes(id) ? f.materias.filter((x) => x !== id) : [...f.materias, id] }))

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    const ok = await alGuardar(formulario)
    setGuardando(false)
    if (ok) alCerrar()
  }

  return (
    <Modal abierto alCerrar={alCerrar} ancho="grande" titulo={docente ? 'Editar docente' : 'Agregar docente'}
      descripcion="Cargá sus datos y marcá las materias que dicta."
      acciones={(
        <>
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton variante="primario" type="submit" form="form-docente" cargando={guardando} disabled={!formulario.nombre.trim()}>{docente ? 'Guardar cambios' : 'Agregar'}</Boton>
        </>
      )}>
      <form id="form-docente" onSubmit={enviar} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoTexto etiqueta="Nombre y apellido" required autoFocus placeholder="Ej.: Lic. Martín Gómez" value={formulario.nombre} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} />
          <CampoTexto etiqueta="DNI (si lo tenés)" inputMode="numeric" placeholder="Ej.: 30123456" value={formulario.dni} onChange={(e) => setFormulario({ ...formulario, dni: e.target.value })} />
        </div>

        <fieldset className="space-y-2 border-t border-borde pt-4">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-xs font-bold text-texto-secundario">Materias que dicta · {formulario.materias.length === 1 ? '1 marcada' : `${formulario.materias.length} marcadas`}</legend>
            {formulario.materias.length > 0 && (
              <button type="button" onClick={() => setFormulario({ ...formulario, materias: [] })} className="text-xs font-bold text-peligro hover:underline cursor-pointer">Desmarcar todas</button>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select aria-label="Carrera de las materias" value={carrera} onChange={(e) => setCarrera(e.target.value)} className={`${CLASES_CONTROL} cursor-pointer sm:max-w-[280px]`}>
              <option value="">Todas las carreras</option>
              {carreras.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <Buscador valor={busqueda} alCambiar={setBusqueda} etiqueta="Buscar materia" placeholder="Buscar materia…" className="flex-1" />
          </div>
          <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-borde bg-fondo p-2 sm:grid-cols-2">
            {!visibles.length ? (
              <p className="col-span-full py-6 text-center text-xs text-apagado">No hay materias para mostrar con esta carrera o búsqueda.</p>
            ) : visibles.map((m) => {
              const marcada = formulario.materias.includes(m.id)
              const deOtro = m.profesor_nombre && m.profesor_titular_id !== docente?.id
              return (
                <button key={m.id} type="button" role="checkbox" aria-checked={marcada} onClick={() => alternar(m.id)}
                  className={`flex items-start gap-2 rounded-lg border p-2 text-left transition cursor-pointer ${marcada ? 'border-acento bg-suave' : 'border-borde bg-superficie hover:bg-entrada'}`}>
                  <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${marcada ? 'border-transparent bg-primario text-sobre-primario' : 'border-borde'}`}>
                    {marcada && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-texto">{m.nombre}</span>
                    <span className="block text-[11px] text-apagado">{m.anio_cursada ? `${m.anio_cursada}° año · ` : ''}{m.carrera_nombre || ''}</span>
                    {deOtro && !marcada && <span className="block truncate text-[11px] font-semibold text-alerta">La dicta {m.profesor_nombre}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
