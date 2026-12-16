import { marcoCorreo, parrafo, datos } from '../base';

export const ASUNTO_PRUEBA = 'Prueba de correo de SiGIC';

/** Correo de prueba que se manda desde Ajustes o desde la vista previa. */
export function generarPlantillaPrueba(fecha = new Date()) {
  const cuando = fecha.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'long', timeStyle: 'short' });
  return marcoCorreo({
    tituloDocumento: ASUNTO_PRUEBA,
    vistaPrevia: 'Si te llegó este correo, todo funciona.',
    titulo: '¡El correo funciona!',
    contenido: [
      parrafo('Si estás leyendo esto, SiGIC puede mandar correos sin problema. No hace falta hacer nada más.'),
      datos([['Enviado', cuando]]),
    ].join(''),
    pie: 'Correo de prueba enviado desde SiGIC.',
  });
}
