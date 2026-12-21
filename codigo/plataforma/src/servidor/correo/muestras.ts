import {
  generarPlantillaCierreInscripcion,
  generarPlantillaCredencialCeremonia,
  generarPlantillaInvitacion,
  generarPlantillaInvitacionEquipo,
  generarPlantillaOTP,
  generarPlantillaPrueba,
  generarPlantillaRecuperacionContrasena,
} from '@/servidor/correo/plantillas';

/** Correos que se pueden mandar de muestra desde el panel, con datos de ejemplo (de nadie real). */
export const MUESTRAS_CORREO = ['prueba', 'invitacion', 'codigo', 'inscripcion', 'credencial', 'contrasena', 'equipo'] as const;
export type MuestraCorreo = typeof MUESTRAS_CORREO[number];

export function esMuestraCorreo(valor: unknown): valor is MuestraCorreo {
  return typeof valor === 'string' && (MUESTRAS_CORREO as readonly string[]).includes(valor);
}

/** Asunto y HTML de la muestra pedida. Los enlaces llevan a la plataforma pero con un token de ejemplo. */
export function armarMuestraCorreo(id: MuestraCorreo, origen: string, fechaTexto: string) {
  const enlace = `${origen}/?token=MUESTRA`;
  const fecha = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const prefijo = '[Muestra] ';
  switch (id) {
    case 'invitacion':
      return { asunto: `${prefijo}Invitación a Ceremonia de Colación - SiGIC`, html: generarPlantillaInvitacion('Martina López', enlace, origen) };
    case 'codigo':
      return { asunto: `${prefijo}Tu código de acceso - SiGIC`, html: generarPlantillaOTP('482913', origen) };
    case 'inscripcion':
      return {
        asunto: `${prefijo}Inscripción confirmada - SiGIC`,
        html: generarPlantillaCierreInscripcion('Martina López', origen, {
          formulaJuramento: 'PATRIA', ceremonia: 'Colación de ejemplo', fecha, lugar: 'Auditorio Central · Instituto Tecnológico Beltrán',
          acompanantes: [{ nombre: 'Ana López', relacion: 'Madre' }, { nombre: 'Juan Pérez', relacion: 'Padre' }],
          padrinos: [{ nombre: 'Ana López', tipo: 'FAMILIAR', orden: 1 }],
        }),
      };
    case 'credencial':
      return {
        asunto: `${prefijo}Tu credencial y butacas - SiGIC`,
        html: generarPlantillaCredencialCeremonia({
          nombre: 'Martina López', ceremonia: 'Colación de ejemplo', fecha, hora: '19:00', lugar: 'Auditorio Central · Instituto Tecnológico Beltrán',
          asiento: 'B-14', acceso: enlace,
          acompanantes: [{ nombre: 'Ana López', relacion: 'Madre', asiento: 'B-15', esPadrino: true, ordenPadrino: 1 }, { nombre: 'Juan Pérez', relacion: 'Padre', asiento: 'B-16' }],
        }),
      };
    case 'contrasena':
      return { asunto: `${prefijo}Restablecer contraseña - SiGIC`, html: generarPlantillaRecuperacionContrasena('Carla Gómez', `${origen}/restablecer-contrasena?token=MUESTRA`, origen) };
    case 'equipo':
      return {
        asunto: `${prefijo}Bienvenido/a al equipo de SiGIC`,
        html: generarPlantillaInvitacionEquipo({ nombre: 'Carla Gómez', email: 'carla.gomez@ejemplo.com', rol: 'PORTERIA', enlace: `${origen}/activar?token=MUESTRA` }),
      };
    default:
      return { asunto: 'Prueba de correo · SiGIC', html: generarPlantillaPrueba(fechaTexto) };
  }
}
