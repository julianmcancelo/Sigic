import { Check, X } from 'lucide-react'

const TONO_TEXTO = { peligro: 'text-peligro', alerta: 'text-alerta', acento: 'text-acento', exito: 'text-exito' }
const TONO_BARRA = { peligro: 'bg-peligro', alerta: 'bg-alerta', acento: 'bg-acento', exito: 'bg-exito' }

/** Barra de seguridad debajo de la contraseña. */
export function MedidorSeguridad({ nivel }) {
  if (!nivel) return null
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-apagado">Seguridad</span>
        <span className={TONO_TEXTO[nivel.tono]}>{nivel.texto}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-pista">
        <div className={`h-full rounded-full transition-all duration-300 ${TONO_BARRA[nivel.tono]}`} style={{ width: nivel.ancho }} />
      </div>
    </div>
  )
}

/** Lista de lo que tiene que cumplir la contraseña, con tilde o cruz. */
export function RequisitosContrasena({ requisitos }) {
  return (
    <ul className="grid grid-cols-1 gap-1.5 rounded-2xl border border-borde bg-entrada p-3 sm:grid-cols-2" aria-label="Requisitos de la contraseña">
      {requisitos.map((requisito) => {
        const clase = requisito.cumple ? 'text-exito' : requisito.falla ? 'text-peligro' : 'text-apagado'
        const marca = requisito.cumple ? 'bg-exito text-superficie' : requisito.falla ? 'bg-peligro text-superficie' : 'bg-pista text-tenue'
        return (
          <li key={requisito.id} className={`flex items-center gap-2 rounded-lg p-1.5 text-xs font-semibold ${clase}`}>
            <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${marca}`}>
              {requisito.falla ? <X size={11} strokeWidth={3} /> : <Check size={11} strokeWidth={3} />}
            </span>
            {requisito.texto}
          </li>
        )
      })}
    </ul>
  )
}
