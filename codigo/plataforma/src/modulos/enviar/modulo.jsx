import { Mail } from 'lucide-react'
import { EnviarCorreo } from './EnviarCorreo'

/**
 * Módulo «Enviar un correo». Su lugar propio es /enviar; también se puede abrir
 * dentro del panel con ?modulo=enviar-correo. No aparece en el menú.
 */
export const moduloEnviarCorreo = {
  id: 'enviar-correo',
  titulo: 'Enviar un correo',
  tituloCorto: 'Enviar correo',
  sinTarjeta: true,
  enMenu: false,
  icono: Mail,
  color: 'bg-blue-500',
  alias: ['enviar'],
  renderizar: () => <EnviarCorreo />,
}
