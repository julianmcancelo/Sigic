import { ListChecks } from 'lucide-react'
import { AsistenteOperativoCeremonia } from './AsistenteOperativoCeremonia'

/** Módulo «Asistente operativo»: definición que usa el registro de módulos. */
export const moduloAsistenteOperativo = {
  id: 'asistente-operativo',
  titulo: 'Asistente Operativo de Ceremonia',
  tituloCorto: 'Asistente operativo',
  icono: ListChecks,
  color: 'bg-sky-500',
  alias: [],
  enMenu: false,
  renderizar: (contexto) => (
    <AsistenteOperativoCeremonia onNavegar={contexto.navegar} />
  ),
}
