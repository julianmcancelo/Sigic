import { GUIAS } from '@/modulos/acceso/datos/guiasAcceso'
import { useGuiaAnimada } from '@/modulos/acceso/ganchos/useGuiaAnimada'
import { ESCENAS } from '@/modulos/acceso/componentes/guia/EscenasGuia'
import './guia-animada.css'

/**
 * Guía animada de 4 pasos que acompaña cada pantalla de acceso.
 * `variante`: 'personal', 'graduado' o 'restablecer'.
 */
export function GuiaAnimada({ variante }) {
  const pasos = GUIAS[variante]
  const escenas = ESCENAS[variante]
  const { escena, progreso, pausar, seguir, ir } = useGuiaAnimada(pasos.length)
  const Escena = escenas[escena]
  const paso = pasos[escena]

  return (
    <section
      className="acceso-guia"
      aria-label="Cómo se usa, paso a paso"
      onMouseEnter={pausar}
      onMouseLeave={seguir}
      onFocus={pausar}
      onBlur={seguir}
    >
      <div className="flex gap-1.5" role="tablist" aria-label="Pasos">
        {pasos.map((item, i) => {
          const activo = i === escena
          return (
            <button
              key={item.corto}
              type="button"
              role="tab"
              aria-selected={activo}
              onClick={() => ir(i)}
              className={`acceso-guia-pestana ${activo ? 'bg-primario text-sobre-primario' : 'bg-superficie text-apagado hover:text-texto'}`}
            >
              <span className="font-bold">{i + 1}</span>
              <span className={`acceso-guia-pestana-texto ${activo ? 'max-w-[120px] opacity-100' : 'max-w-0 opacity-0'}`}>{item.corto}</span>
            </button>
          )
        })}
      </div>

      <div className="acceso-guia-escenario" aria-hidden="true">
        <div key={`${variante}-${escena}`} className="acceso-guia-escena">
          <Escena p={progreso} />
        </div>
      </div>

      <div className="min-h-[56px]" aria-live="polite">
        <b className="block text-[17px] font-bold tracking-tight text-texto">{paso.titulo}</b>
        <span className="text-sm text-apagado">{paso.bajada}</span>
      </div>

      <div className="flex gap-1.5">
        {pasos.map((item, i) => (
          <span key={item.corto} className="h-1 flex-1 overflow-hidden rounded-full bg-pista">
            <span
              className="block h-full rounded-full bg-primario"
              style={{ width: `${i < escena ? 100 : i === escena ? progreso * 100 : 0}%` }}
            />
          </span>
        ))}
      </div>
    </section>
  )
}
