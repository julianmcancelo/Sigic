import { Send } from 'lucide-react'
import { GestionConvocatoria } from './GestionConvocatoria'

/** Módulo «Convocatoria»: definición que usa el registro de módulos. */
export const moduloConvocatoria = {
  id: 'convocatoria',
  titulo: 'Invitaciones',
  tituloCorto: 'Invitaciones',
  sinTarjeta: true,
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
