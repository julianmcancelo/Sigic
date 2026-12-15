import { GraduationCap } from 'lucide-react'
import { GestionGraduados } from './GestionGraduados'

/** Módulo «Graduados»: definición que usa el registro de módulos. */
export const moduloGraduados = {
  id: 'gestion-graduados',
  titulo: 'Padrón de Graduados',
  tituloCorto: 'Graduados',
  icono: GraduationCap,
  color: 'bg-emerald-500',
  alias: ['estudiantes', 'graduados'],
  // La pantalla dibuja su propia tarjeta con los tokens del sistema de diseño.
  sinTarjeta: true,
  renderizar: (contexto) => (
    <GestionGraduados
      ceremoniaActiva={contexto.ceremoniaActiva}
      onNavegar={contexto.navegar}
      formato={contexto.estiloInterfaz}
    />
  ),
}
