import { Activity } from 'lucide-react'
import { EstadoCeremonia } from './EstadoCeremonia'

/** Módulo «En vivo»: definición que usa el registro de módulos. */
export const moduloEnVivo = {
  id: 'estado-ceremonia',
  titulo: 'Ceremonia en Vivo',
  tituloCorto: 'En vivo',
  icono: Activity,
  color: 'bg-teal-500',
  alias: ['envivo'],
  renderizar: (contexto) => (
    <EstadoCeremonia onVolver={contexto.volverAlInicio} onNavegar={contexto.navegar} />
  ),
}
