import { Shield } from 'lucide-react'
import { GestionPorteria } from './GestionPorteria'

/** Módulo «Seguridad»: definición que usa el registro de módulos. */
export const moduloPorteria = {
  id: 'gestion-porteria',
  titulo: 'Seguridad y Portería',
  tituloCorto: 'Seguridad',
  icono: Shield,
  color: 'bg-violet-500',
  alias: ['seguridad', 'porteria'],
  renderizar: (contexto) => (
    <GestionPorteria
      usuario={contexto.usuario}
      onVolver={contexto.volverAlInicio}
      onCerrarSesion={contexto.cerrarSesion}
    />
  ),
}
