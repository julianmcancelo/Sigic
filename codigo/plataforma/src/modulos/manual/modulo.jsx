import { BookOpen } from 'lucide-react'
import { ManualUsuarioWeb } from './ManualUsuarioWeb'

/** Módulo «Manual de uso»: definición que usa el registro de módulos. */
export const moduloManual = {
  id: 'manual-usuario',
  titulo: 'Manual de uso',
  tituloCorto: 'Manual',
  icono: BookOpen,
  color: 'bg-sky-600',
  alias: ['manual'],
  sinTarjeta: true,
  renderizar: (contexto) => (
    <ManualUsuarioWeb onVolver={contexto.volverAlInicio} enPanel />
  ),
}
