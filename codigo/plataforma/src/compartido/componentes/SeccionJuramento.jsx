import { useState } from 'react'
import { Check, CheckCircle2, LoaderCircle, Sparkles, MessageSquare } from 'lucide-react'
import { actualizarJuramentoGraduado } from '@/cliente/api/graduados'

export const FORMULAS_JURAMENTO = {
  DIOS_Y_PATRIA: {
    id: 'DIOS_Y_PATRIA',
    titulo: 'Por Dios y por La Patria',
    subtitulo: 'Fórmula tradicional',
    textoCompleto: 'JURO POR DIOS Y LA PATRIA, AJUSTAR MI CONDUCTA AL BIEN COMUN Y EN EL MARCO DE LA LEY, DEDICAR MIS ESFUERZOS AL DESARROLLO SOSTENIBLE DE LA NACION Y PONER AL SERVICIO DE LA SOCIEDAD LOS CONOCIMIENTOS DE MI PROFESION.',
    etiquetaCorta: 'Dios y Patria',
    textoLeible: 'Juro por Dios y la Patria, ajustar mi conducta al bien común y en el marco de la ley, dedicar mis esfuerzos al desarrollo sostenible de la Nación y poner al servicio de la sociedad los conocimientos de mi profesión.',
    numero: 'I',
    elementoId: 'tarjeta-formula-dios-patria'
  },
  PATRIA: {
    id: 'PATRIA',
    titulo: 'Por La Patria',
    subtitulo: 'Fórmula cívica',
    textoCompleto: 'JURO POR LA PATRIA, AJUSTAR MI CONDUCTA AL BIEN COMUN Y EN EL MARCO DE LA LEY, DEDICAR MIS ESFUERZOS AL DESARROLLO SOSTENIBLE DE LA NACION Y PONER AL SERVICIO DE LA SOCIEDAD LOS CONOCIMIENTOS DE MI PROFESION.',
    etiquetaCorta: 'Por la Patria',
    textoLeible: 'Juro por la Patria, ajustar mi conducta al bien común y en el marco de la ley, dedicar mis esfuerzos al desarrollo sostenible de la Nación y poner al servicio de la sociedad los conocimientos de mi profesión.',
    numero: 'II',
    elementoId: 'tarjeta-formula-patria'
  }
}

export function SeccionJuramento({ graduado, onActualizar }) {
  const [formulaSeleccionada, setFormulaSeleccionada] = useState(
    graduado?.formula_juramento === 'DIOS_Y_PATRIA' ? 'DIOS_Y_PATRIA' : 'PATRIA'
  )
  const [comentarios, setComentarios] = useState(graduado?.comentarios || '')
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  async function guardarFormula(nuevaFormula, nuevosComentarios = comentarios) {
    setFormulaSeleccionada(nuevaFormula)
    setGuardando(true)
    setMensaje('')
    try {
      await actualizarJuramentoGraduado(graduado.id, nuevaFormula, nuevosComentarios)
      setMensaje('Tu elección de juramento quedó registrada correctamente.')
      if (onActualizar) onActualizar({ formula_juramento: nuevaFormula, comentarios: nuevosComentarios })
    } catch (err) {
      setMensaje('No se pudo guardar la elección. Por favor, reintentá.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="m-0 text-xl font-black tracking-tight text-texto sm:text-2xl">Tu juramento</h2>
        <p className="m-0 mt-1 max-w-xl text-sm leading-relaxed text-apagado">
          Elegí con qué fórmula vas a jurar en el acto. Podés cambiarla hasta que confirmes tu inscripción.
        </p>
      </div>

      {mensaje && (
        <div role="status" className="flex items-center gap-2.5 rounded-2xl bg-exito-suave px-4 py-3 text-sm font-semibold text-exito">
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{mensaje}</span>
        </div>
      )}

      <div role="radiogroup" aria-label="Fórmula de juramento" className="grid gap-3.5 sm:grid-cols-2">
        {Object.values(FORMULAS_JURAMENTO).map((formula) => {
          const elegida = formulaSeleccionada === formula.id
          return (
            <button
              key={formula.id}
              id={formula.elementoId}
              type="button"
              role="radio"
              aria-checked={elegida}
              onClick={() => guardarFormula(formula.id)}
              className={`flex flex-col rounded-2xl border p-4 text-left transition sm:p-5 cursor-pointer ${
                elegida ? 'border-acento bg-suave ring-2 ring-acento/25' : 'border-borde bg-superficie hover:border-acento/50 hover:bg-entrada'
              }`}
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block text-base font-black tracking-tight text-texto sm:text-lg">{formula.titulo}</span>
                  <span className="mt-0.5 block text-xs font-semibold text-apagado">{formula.subtitulo}</span>
                </span>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${
                  elegida ? 'border-acento bg-acento text-fondo' : 'border-borde bg-superficie text-transparent'
                }`}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
              </span>
              <span className="mt-4 block rounded-xl border border-borde bg-fondo p-3.5 text-sm italic leading-relaxed text-texto-secundario">
                &ldquo;{formula.textoLeible}&rdquo;
              </span>
              <span className="mt-4 flex items-center justify-between gap-2 border-t border-borde pt-3 text-xs text-apagado">
                <span>Cuando te lo pregunten, respondés:</span>
                <span className="rounded-lg bg-pista px-2.5 py-1 font-black text-texto">¡Sí, juro!</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="space-y-3 rounded-2xl border border-borde bg-superficie p-4 sm:p-5">
        <label htmlFor="textarea-juramento-comentarios" className="flex items-center gap-2 text-sm font-bold text-texto">
          <MessageSquare size={15} className="text-apagado" aria-hidden="true" />
          ¿Querés avisarnos algo? <span className="font-medium text-apagado">(opcional)</span>
        </label>
        <textarea
          id="textarea-juramento-comentarios"
          rows={3}
          value={comentarios}
          onChange={(e) => setComentarios(e.target.value)}
          placeholder="Una duda, o algo que necesites para el acto…"
          className="w-full rounded-xl border border-borde bg-entrada p-3.5 text-sm text-texto outline-none transition placeholder:text-tenue focus:border-acento focus:ring-2 focus:ring-acento/20"
        />
        <div className="flex justify-end">
          <button
            id="btn-guardar-juramento"
            type="button"
            onClick={() => guardarFormula(formulaSeleccionada, comentarios)}
            disabled={guardando}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primario px-4 text-sm font-black text-sobre-primario transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {guardando ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            <span>{guardando ? 'Guardando…' : 'Guardar mensaje'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
