import { Send } from 'lucide-react'
import { GestionConvocatoria } from './GestionConvocatoria'

/** Módulo «Convocatoria»: definición que usa el registro de módulos. */
export const moduloConvocatoria = {
  id: 'convocatoria',
  titulo: 'Convocatoria e Invitaciones',
  tituloCorto: 'Convocatoria',
  icono: Send,
  color: 'bg-blue-500',
  alias: [],
  renderizar: (contexto) => (
    <GestionConvocatoria
      onNavegar={contexto.navegar}
      ceremoniaActiva={contexto.ceremoniaActiva}
      usuario={contexto.usuario}
    />
  ),
}
