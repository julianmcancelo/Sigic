import { Award } from 'lucide-react'
import { GestionProfesores } from './GestionProfesores'

/** Módulo «Docentes»: definición que usa el registro de módulos. */
export const moduloDocentes = {
  id: 'gestion-profesores',
  titulo: 'Cuerpo Docente y Autoridades',
  tituloCorto: 'Docentes',
  icono: Award,
  color: 'bg-indigo-500',
  alias: ['profesores', 'docentes'],
  renderizar: (contexto) => (
    <GestionProfesores
      usuario={contexto.usuario}
      onVolver={contexto.volverAlInicio}
      onCerrarSesion={contexto.cerrarSesion}
    />
  ),
}
