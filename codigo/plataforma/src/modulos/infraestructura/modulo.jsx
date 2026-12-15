import { Server } from 'lucide-react'
import { CentroControl } from './CentroControl'
import { esAdministrativo } from '@/compartido/permisos'

/** Módulo «Infraestructura»: definición que usa el registro de módulos. */
export const moduloInfraestructura = {
  id: 'centro-control',
  titulo: 'Centro de control',
  tituloCorto: 'Centro de control',
  sinTarjeta: true,
  icono: Server,
  color: 'bg-slate-700',
  alias: ['infraestructura'],
  enMenu: false,
  // Sólo el personal de soporte técnico puede entrar.
  permitido: (usuario) => esAdministrativo(usuario),
  renderizar: () => <CentroControl />,
}
