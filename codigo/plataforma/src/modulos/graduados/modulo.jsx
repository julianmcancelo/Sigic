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
  renderizar: (contexto) => (
    <GestionGraduados
      usuario={contexto.usuario}
      ceremoniaActiva={contexto.ceremoniaActiva}
      onVolver={contexto.volverAlInicio}
      onCerrarSesion={contexto.cerrarSesion}
      onNavegar={contexto.navegar}
      formato={contexto.estiloInterfaz}
    />
  ),
}
