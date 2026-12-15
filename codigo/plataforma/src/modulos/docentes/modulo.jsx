import { Award } from 'lucide-react'
import { GestionProfesores } from './GestionProfesores'

/** Módulo «Docentes»: definición que usa el registro de módulos. */
export const moduloDocentes = {
  id: 'gestion-profesores',
  titulo: 'Docentes',
  tituloCorto: 'Docentes',
  sinTarjeta: true,
  icono: Award,
  color: 'bg-indigo-500',
  alias: ['profesores', 'docentes'],
  renderizar: () => <GestionProfesores />,
}
