import { useState } from 'react'
import { ArrowDownAZ, GraduationCap, ScrollText, Sparkles } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'

const ORDENES = [
  { id: 'JURAMENTO', titulo: 'Por juramento', descripcion: 'Junta a quienes juran igual, así se toma el juramento de una vez.', icono: ScrollText },
  { id: 'CARRERA', titulo: 'Por carrera', descripcion: 'Agrupa por carrera y, dentro de cada una, por apellido.', icono: GraduationCap },
  { id: 'ALFABETICO', titulo: 'Por apellido (A a Z)', descripcion: 'Todos juntos en orden alfabético.', icono: ArrowDownAZ },
]

const PRIORIDADES = [
  { id: 'DIOS_Y_PATRIA_PRIMERO', texto: 'Primero «Dios y Patria»' },
  { id: 'PATRIA_PRIMERO', texto: 'Primero «Por la Patria»' },
]

/**
 * Opciones para que el sistema reparta las butacas. onConfirmar recibe
 * { criterio, prioridadJuramento, incluirPendientes, ubicarInvitados }.
 */
export function ModalAsignacionAutomatica({ abierto, onCerrar, onConfirmar, cargando = false, totalGraduados = 0, graduadosAceptados = 0, totalInvitados = 0 }) {
  const [criterio, setCriterio] = useState('JURAMENTO')
  const [prioridadJuramento, setPrioridadJuramento] = useState('DIOS_Y_PATRIA_PRIMERO')
  const [incluirPendientes, setIncluirPendientes] = useState(true)
  const [ubicarInvitados, setUbicarInvitados] = useState(true)
  const aUbicar = incluirPendientes ? totalGraduados : graduadosAceptados

  return (
    <Modal
      abierto={abierto}
      alCerrar={cargando ? undefined : onCerrar}
      titulo="Repartir butacas automáticamente"
      descripcion="El sistema guarda el plano actual y ubica a todos según el orden que elijas."
      acciones={(
        <>
          <Boton onClick={onCerrar} disabled={cargando}>Cancelar</Boton>
          <Boton id="btn-confirmar-auto-asignar" variante="primario" icono={Sparkles} cargando={cargando} disabled={aUbicar === 0}
            onClick={() => onConfirmar({ criterio, prioridadJuramento, incluirPendientes, ubicarInvitados })}>
            {cargando ? 'Repartiendo...' : 'Repartir butacas'}
          </Boton>
        </>
      )}
    >
      <div className="space-y-5">
        <fieldset className="space-y-2">
          <legend className="mb-2 text-xs font-black text-texto-secundario">¿En qué orden los sentamos?</legend>
          {ORDENES.map(({ id, titulo, descripcion, icono: Icono }) => {
            const elegido = criterio === id
            return (
              <div key={id} className={`rounded-xl border-2 p-3 transition ${elegido ? 'border-acento bg-suave' : 'border-borde'}`}>
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="radio" name="criterio" checked={elegido} onChange={() => setCriterio(id)} className="mt-1 accent-[var(--sg-acento)]" />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-bold text-texto"><Icono size={15} className="text-acento" /> {titulo}</span>
                    <span className="block text-xs text-apagado">{descripcion}</span>
                  </span>
                </label>
                {elegido && id === 'JURAMENTO' && (
                  <div role="radiogroup" aria-label="Qué grupo va adelante" className="mt-2 ml-7 flex flex-wrap gap-1.5">
                    {PRIORIDADES.map((p) => (
                      <button key={p.id} type="button" role="radio" aria-checked={prioridadJuramento === p.id} onClick={() => setPrioridadJuramento(p.id)}
                        className={`h-8 rounded-control border px-3 text-xs font-bold transition cursor-pointer ${prioridadJuramento === p.id ? 'border-transparent bg-primario text-sobre-primario' : 'border-borde bg-superficie text-texto-secundario hover:bg-entrada'}`}>
                        {p.texto}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-xs font-black text-texto-secundario">¿A quiénes incluimos?</legend>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-borde p-3">
            <input type="checkbox" checked={incluirPendientes} onChange={(e) => setIncluirPendientes(e.target.checked)} className="mt-1 accent-[var(--sg-acento)]" />
            <span>
              <span className="block text-sm font-bold text-texto">También a quienes todavía no confirmaron ({totalGraduados} en total)</span>
              <span className="block text-xs text-apagado">{incluirPendientes ? 'Sirve para tener el plano armado con tiempo.' : `Sólo los ${graduadosAceptados} que ya confirmaron.`}</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-borde p-3">
            <input type="checkbox" checked={ubicarInvitados} onChange={(e) => setUbicarInvitados(e.target.checked)} className="mt-1 accent-[var(--sg-acento)]" />
            <span>
              <span className="block text-sm font-bold text-texto">Ubicar también a los acompañantes ({totalInvitados})</span>
              <span className="block text-xs text-apagado">Los sienta en las butacas generales que queden libres.</span>
            </span>
          </label>
        </fieldset>

        <p className="rounded-lg bg-entrada p-3 text-xs font-bold text-texto-secundario">
          Se van a ubicar {aUbicar} graduados{ubicarInvitados ? ` y ${totalInvitados} acompañantes` : ''}.
        </p>
      </div>
    </Modal>
  )
}
