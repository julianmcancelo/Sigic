import { marcoCorreo, parrafo, datos, boton, enlaceRespaldo, notaChica, escaparHTML, primerNombre } from '../base';

export const ASUNTO_EQUIPO = 'Ya tenés tu cuenta en SiGIC';

const QUE_HACE: Record<string, string> = {
  ADMINISTRATIVO: 'Organizar las ceremonias: graduados, invitaciones, butacas y credenciales.',
  PORTERIA: 'Recibir a la gente en la puerta y escanear las credenciales el día de la ceremonia.',
  SEGURIDAD: 'Recibir a la gente en la puerta y escanear las credenciales el día de la ceremonia.',
};

/** Alta de alguien del equipo: tiene que crear su contraseña. El enlace vence en 48 horas. */
export function generarPlantillaInvitacionEquipo({ nombre, email, rol, enlace }: { nombre: string; email: string; rol: string; enlace: string; hostBase?: string }) {
  const quien = primerNombre(nombre);
  return marcoCorreo({
    tituloDocumento: ASUNTO_EQUIPO,
    vistaPrevia: 'Creá tu contraseña para empezar a usar SiGIC.',
    titulo: `${quien}, ya tenés tu cuenta`,
    contenido: [
      parrafo(`Hola, ${escaparHTML(quien)}. Te sumaron al equipo que organiza las ceremonias de graduación del Beltrán. Para empezar, sólo falta que crees tu contraseña.`),
      datos([
        ['Tu usuario', email],
        ['Vas a poder', QUE_HACE[String(rol || '').toUpperCase()] || 'Usar SiGIC con los permisos que te dieron.'],
      ]),
      boton('Crear mi contraseña', enlace),
      enlaceRespaldo(enlace),
      notaChica('El enlace sirve una sola vez y vence en 48 horas. Si se vence, pedile a quien te sumó que te lo vuelva a mandar.'),
    ].join(''),
    pie: 'Te llega este correo porque te sumaron al equipo de SiGIC.',
  });
}
