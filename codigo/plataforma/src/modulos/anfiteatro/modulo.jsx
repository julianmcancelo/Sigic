import { MapPin } from 'lucide-react'
import { EditorAnfiteatro } from './EditorAnfiteatro'

/** Módulo «Anfiteatro»: definición que usa el registro de módulos. */
export const moduloAnfiteatro = {
  id: 'seleccion-asientos',
  titulo: 'Editor de Anfiteatro',
  tituloCorto: 'Anfiteatro',
  icono: MapPin,
  color: 'bg-orange-500',
  alias: ['diseno-anfiteatro', 'anfiteatro'],
  sinTarjeta: true,
  renderizar: (contexto) => (
    <EditorAnfiteatro onVolver={contexto.volverAlInicio} ceremoniaId={contexto.ceremoniaActiva?.id} />
  ),
}
