import { Shield } from 'lucide-react'
import { GestionPorteria } from './GestionPorteria'

/** Módulo «Portería»: definición que usa el registro de módulos. */
export const moduloPorteria = {
  id: 'gestion-porteria',
  titulo: 'Portería',
  tituloCorto: 'Portería',
  icono: Shield,
  color: 'bg-violet-500',
  alias: ['seguridad', 'porteria'],
  sinTarjeta: true,
  renderizar: (contexto) => <GestionPorteria usuario={contexto.usuario} />,
}
