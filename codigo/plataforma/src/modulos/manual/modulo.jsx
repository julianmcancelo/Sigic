import { BookOpen } from 'lucide-react'
import { ManualUsuarioWeb } from './ManualUsuarioWeb'

/** Módulo «Manual Oficial»: definición que usa el registro de módulos. */
export const moduloManual = {
  id: 'manual-usuario',
  titulo: 'Manual de Usuario',
  tituloCorto: 'Manual Oficial',
  icono: BookOpen,
  color: 'bg-sky-600',
  alias: ['manual'],
  renderizar: (contexto) => (
    <ManualUsuarioWeb onVolver={contexto.volverAlInicio} />
  ),
}
