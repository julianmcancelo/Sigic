import { Armchair } from 'lucide-react'
import { PreparacionCeremonia } from './PreparacionCeremonia'

/** Módulo «Preparación»: definición que usa el registro de módulos. */
export const moduloPreparacion = {
  id: 'preparacion-ceremonia',
  titulo: 'Preparación de Ceremonia',
  tituloCorto: 'Preparación',
  icono: Armchair,
  color: 'bg-cyan-600',
  alias: ['preparacion', 'butacas'],
  sinTarjeta: true,
  renderizar: (contexto) => (
    <PreparacionCeremonia onNavegar={contexto.navegar} ceremoniaActiva={contexto.ceremoniaActiva} />
  ),
}
