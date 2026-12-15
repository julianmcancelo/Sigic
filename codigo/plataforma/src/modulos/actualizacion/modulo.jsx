import { ArrowUpCircle } from 'lucide-react'
import { PaginaActualizadorSistema } from './PaginaActualizadorSistema'

/** Módulo «Actualizar SiGIC»: definición que usa el registro de módulos. */
export const moduloActualizacion = {
  id: 'actualizar-sigic',
  titulo: 'Actualizar SiGIC',
  tituloCorto: 'Actualizar SiGIC',
  icono: ArrowUpCircle,
  color: 'bg-emerald-600',
  alias: ['actualizacion'],
  renderizar: (contexto) => (
    <PaginaActualizadorSistema onVolver={contexto.volverAlInicio} usuario={contexto.usuario} />
  ),
}
