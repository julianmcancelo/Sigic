import { Settings } from 'lucide-react'
import { PanelAjustes } from './PanelAjustes'

/** Módulo «Ajustes»: definición que usa el registro de módulos. */
export const moduloAjustes = {
  id: 'ajustes',
  titulo: 'Configuración del Sistema',
  tituloCorto: 'Ajustes',
  icono: Settings,
  color: 'bg-slate-500',
  alias: ['configuracion'],
  renderizar: (contexto) => (
    <PanelAjustes
      usuario={contexto.usuario}
      onVolver={contexto.volverAlInicio}
      onCerrarSesion={contexto.cerrarSesion}
      onNavegar={contexto.navegar}
      ceremoniaActiva={contexto.ceremoniaActiva}
    />
  ),
}
