import { Sparkles } from 'lucide-react'
import { CentroOperacionesDemo } from './CentroOperacionesDemo'

/** Módulo «Operaciones demo»: definición que usa el registro de módulos. */
export const moduloOperacionesDemo = {
  id: 'operaciones-demo',
  titulo: 'Centro de Operaciones (Demostración)',
  tituloCorto: 'Operaciones demo',
  icono: Sparkles,
  color: 'bg-sky-500',
  alias: [],
  enMenu: false,
  // Sólo existe mientras el modo demostración está activo.
  disponible: (contexto) => contexto.modoDemo,
  renderizar: (contexto) => (
    <CentroOperacionesDemo onNavegar={contexto.navegar} />
  ),
}
