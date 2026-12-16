import { CalendarPlus } from 'lucide-react'
import { GestionCeremonias } from './GestionCeremonias'

/** Módulo «Ceremonias»: definición que usa el registro de módulos. */
export const moduloCeremonias = {
  id: 'gestion-ceremonias',
  titulo: 'Ceremonias',
  tituloCorto: 'Ceremonias',
  icono: CalendarPlus,
  color: 'bg-indigo-500',
  alias: ['ceremonias'],
  sinTarjeta: true,
  renderizar: (contexto) => (
    <GestionCeremonias
      onNavegar={contexto.navegar}
      onCambioCeremonia={contexto.sincronizarCeremonia}
    />
  ),
}
