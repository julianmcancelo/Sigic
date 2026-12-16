import { Home } from 'lucide-react'
import { PanelInicioAdministrativo } from './PanelInicioAdministrativo'

/** Módulo «Inicio»: definición que usa el registro de módulos. */
export const moduloInicio = {
  id: 'bienvenida',
  titulo: 'Panel de Control',
  tituloCorto: 'Inicio',
  icono: Home,
  color: 'bg-sky-500',
  alias: ['dashboard', 'inicio'],
  esInicio: true,
  sinTarjeta: true,
  renderizar: (contexto) => (
    <PanelInicioAdministrativo
      usuario={contexto.usuario}
      ceremoniaActiva={contexto.ceremoniaActiva}
      onNavegar={contexto.navegar}
      onCerrarSesion={contexto.cerrarSesion}
    />
  ),
}
