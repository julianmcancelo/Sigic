import {
  generarPlantillaCierreInscripcion,
  generarPlantillaCredencialCeremonia,
  generarPlantillaInvitacion,
  generarPlantillaOTP,
} from '@/servidor/correo/plantillas'

/** Correos que se pueden mirar en la vista previa de Convocatoria. */
export const CORREOS_VISTA_PREVIA = [
  { id: 'invitacion', etiqueta: 'Invitación' },
  { id: 'codigo', etiqueta: 'Código de acceso' },
  { id: 'inscripcion', etiqueta: 'Inscripción confirmada' },
  { id: 'credencial', etiqueta: 'Credencial y butacas' },
]

/**
 * Arma el HTML real del correo elegido con el graduado y la ceremonia de ejemplo.
 * Usa las mismas plantillas que el servidor, así la vista previa es igual al correo que llega.
 */
export function htmlVistaPrevia(id, { graduado, ceremonia, origen }) {
  const nombre = graduado?.nombre || 'García, Sofía Milagros'
  const enlace = `${origen}/?token=${graduado?.token || 'TOKEN-DE-EJEMPLO'}`
  const nombreCeremonia = ceremonia?.nombre || 'Ceremonia de colación'
  const fecha = ceremonia?.fecha || ''
  const lugar = ceremonia?.lugar || 'Auditorio Central · Instituto Tecnológico Beltrán'

  if (id === 'codigo') return generarPlantillaOTP('482913', origen)
  if (id === 'inscripcion') {
    return generarPlantillaCierreInscripcion(nombre, origen, {
      formulaJuramento: 'PATRIA',
      ceremonia: nombreCeremonia,
      fecha,
      lugar,
      acompanantes: [{ nombre: 'Acompañante de ejemplo', relacion: 'Familiar' }],
    })
  }
  if (id === 'credencial') {
    return generarPlantillaCredencialCeremonia({
      nombre,
      ceremonia: nombreCeremonia,
      fecha,
      hora: ceremonia?.hora || undefined,
      lugar,
      asiento: 'B-14',
      acceso: enlace,
      acompanantes: [{ nombre: 'Acompañante de ejemplo', relacion: 'Familiar', asiento: 'B-15' }],
    })
  }
  return generarPlantillaInvitacion(nombre, enlace, origen)
}
