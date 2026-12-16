import { BarChart3 } from 'lucide-react'
import { PanelReportes } from './PanelReportes'

/** Módulo «Reportes»: definición que usa el registro de módulos. */
export const moduloReportes = {
  id: 'panel-reportes',
  titulo: 'Reportes',
  tituloCorto: 'Reportes',
  sinTarjeta: true,
  icono: BarChart3,
  color: 'bg-purple-500',
  alias: ['reportes'],
  renderizar: () => <PanelReportes />,
}
