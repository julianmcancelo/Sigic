import { marcoCorreo, parrafo, boton, enlaceRespaldo, notaChica, escaparHTML, primerNombre } from '../base';

export const ASUNTO_RECUPERAR = 'Cambiá tu contraseña de SiGIC';

/** Enlace para elegir una contraseña nueva. Vence a los 30 minutos. */
export function generarPlantillaRecuperacionContrasena(nombre: string, enlace: string, _hostBase?: string) {
  return marcoCorreo({
    tituloDocumento: ASUNTO_RECUPERAR,
    vistaPrevia: 'Tocá el botón para elegir una contraseña nueva.',
    titulo: 'Elegí una contraseña nueva',
    contenido: [
      parrafo(`Hola, ${escaparHTML(primerNombre(nombre))}. Nos pediste cambiar tu contraseña de SiGIC. Tocá el botón y elegí una nueva.`),
      boton('Elegir contraseña nueva', enlace),
      enlaceRespaldo(enlace),
      notaChica('El enlace sirve una sola vez y vence en 30 minutos. Si no lo pediste vos, ignorá este correo: tu contraseña sigue igual.'),
    ].join(''),
    pie: 'Te llega este correo porque alguien pidió cambiar la contraseña de tu cuenta de SiGIC.',
  });
}
