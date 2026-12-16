import { marcoCorreo, parrafo, textoAParrafos, escaparHTML, primerNombre } from '../base';

export type DatosComunicado = {
  /** Nombre de quien lo recibe (se saluda con el primer nombre). */
  nombre?: string | null;
  asunto: string;
  /** Texto escrito por el organizador. Se respetan los renglones y los enlaces. */
  mensaje: string;
};

export const LARGO_MAXIMO_ASUNTO = 150;
export const LARGO_MAXIMO_MENSAJE = 5000;

/** Correo libre que el organizador manda a varios desde «Enviar un correo». */
export function generarPlantillaComunicado({ nombre, asunto, mensaje }: DatosComunicado) {
  const quien = primerNombre(nombre);
  const primeraLinea = String(mensaje || '').trim().split('\n')[0].slice(0, 120);
  return marcoCorreo({
    tituloDocumento: asunto,
    vistaPrevia: primeraLinea,
    titulo: asunto,
    contenido: [
      parrafo(quien ? `Hola, ${escaparHTML(quien)}:` : 'Hola:'),
      textoAParrafos(mensaje),
      parrafo('Saludos,<br><strong>Equipo de colaciones del Beltrán</strong>', 'margin-top:24px;'),
    ].join(''),
  });
}
