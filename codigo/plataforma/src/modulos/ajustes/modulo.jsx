import { Settings } from 'lucide-react'
import { PanelAjustes } from './PanelAjustes'

/** Módulo «Ajustes»: definición que usa el registro de módulos. */
export const moduloAjustes = {
  id: 'ajustes',
  titulo: 'Ajustes',
  tituloCorto: 'Ajustes',
  sinTarjeta: true,
  icono: Settings,
  color: 'bg-slate-500',
  alias: ['configuracion'],
  renderizar: (contexto) => <PanelAjustes usuario={contexto.usuario} ceremoniaActiva={contexto.ceremoniaActiva} />,
}
