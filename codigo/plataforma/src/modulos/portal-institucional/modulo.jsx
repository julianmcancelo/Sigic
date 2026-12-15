import { Globe } from 'lucide-react'
import { PortalInstitucionalBeltran } from './PortalInstitucionalBeltran'

/** Módulo «Portal institucional»: definición que usa el registro de módulos. */
export const moduloPortalInstitucional = {
  id: 'landing-page',
  titulo: 'Portal Institucional Beltrán',
  tituloCorto: 'Portal institucional',
  icono: Globe,
  color: 'bg-sky-700',
  alias: ['landing'],
  enMenu: false,
  renderizar: (contexto) => (
    <PortalInstitucionalBeltran
      onIrAEgresado={contexto.irAlPortalGraduado}
      onIrAAdmin={contexto.volverAlInicio}
      onIrAManual={() => contexto.navegar('manual-usuario')}
      onVolver={contexto.volverAlInicio}
    />
  ),
}
