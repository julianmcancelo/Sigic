import { QrCode } from 'lucide-react'
import { DespachoCredenciales } from './DespachoCredenciales'

/** Módulo «Credenciales»: definición que usa el registro de módulos. */
export const moduloCredenciales = {
  id: 'despacho-credenciales',
  titulo: 'Despacho de Credenciales',
  tituloCorto: 'Credenciales',
  icono: QrCode,
  color: 'bg-blue-600',
  alias: ['credenciales'],
  renderizar: (contexto) => (
    <DespachoCredenciales
      onNavegar={contexto.navegar}
      ceremoniaActiva={contexto.ceremoniaActiva}
      usuario={contexto.usuario}
    />
  ),
}
