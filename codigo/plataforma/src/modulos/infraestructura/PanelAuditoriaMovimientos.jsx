import { useAuditoria } from './ganchos/useAuditoria'
import { VistaAuditoriaSimple } from './componentes/VistaAuditoriaSimple'
import { VistaAuditoriaDetallada } from './componentes/VistaAuditoriaDetallada'

export { generarNarrativaHumana } from './datos/auditoria'

/** Movimientos registrados en el sistema: vista simple o detallada (se recuerda en este equipo). */
export function PanelAuditoriaMovimientos() {
  const a = useAuditoria()
  return (
    <div className="space-y-4 text-texto">
      {a.modoMinimalista ? <VistaAuditoriaSimple a={a} /> : <VistaAuditoriaDetallada a={a} />}
    </div>
  )
}
