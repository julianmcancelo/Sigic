import { ScanLine } from 'lucide-react'
import { ControlIngreso } from './ControlIngreso'

/** Módulo «Acreditación»: definición que usa el registro de módulos. */
export const moduloIngreso = {
  id: 'control-ingreso',
  titulo: 'Control de Ingreso y Acreditación',
  tituloCorto: 'Acreditación',
  icono: ScanLine,
  color: 'bg-amber-500',
  alias: ['acreditacion'],
  // La pantalla dibuja su propia tarjeta con los tokens del sistema de diseño.
  sinTarjeta: true,
  renderizar: (contexto) => (
    <ControlIngreso
      onVolver={contexto.esRolPorteria ? null : contexto.volverAlInicio}
      onCerrarSesion={contexto.cerrarSesion}
    />
  ),
}
