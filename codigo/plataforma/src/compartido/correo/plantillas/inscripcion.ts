import { marcoCorreo, parrafo, datos, subtitulo, aviso, boton, escaparHTML, primerNombre, fechaLegible } from '../base';

export type DetalleCierreInscripcion = {
  formulaJuramento?: string;
  acompanantes?: Array<{ nombre: string; relacion?: string; discapacidad?: boolean | number }>;
  padrinos?: Array<{ nombre: string; tipo?: string; orden?: number }>;
  ceremonia?: string;
  fecha?: string;
  lugar?: string;
  fechaLimite?: string;
};

export function asuntoInscripcion(ceremonia?: string) {
  return `Tu inscripción quedó guardada${ceremonia ? ` · ${ceremonia}` : ''}`;
}

const FORMULAS: Record<string, string> = { DIOS_Y_PATRIA: 'Por Dios y por la Patria', PATRIA: 'Por la Patria' };

/** Resumen que le llega al graduado cuando termina de cargar todo en el portal. */
export function generarPlantillaCierreInscripcion(nombre: string, hostBase: string, detalle: DetalleCierreInscripcion = {}) {
  const enlace = `${hostBase}/`;
  const acompanantes = detalle.acompanantes || [];
  const padrinos = detalle.padrinos || [];
  const textoAcompanantes = acompanantes.length
    ? acompanantes.map((a) => `${a.nombre}${a.relacion ? ` (${a.relacion})` : ''}${a.discapacidad ? ', butaca accesible' : ''}`).join(', ')
    : 'Vas sin acompañantes';
  const textoPadrinos = padrinos.length
    ? padrinos.map((p) => `${p.nombre}${p.tipo === 'PROFESOR' ? ' (docente)' : ''}`).join(', ')
    : '';
  const limite = detalle.fechaLimite ? fechaLegible(detalle.fechaLimite) : '';
  return marcoCorreo({
    tituloDocumento: asuntoInscripcion(detalle.ceremonia),
    vistaPrevia: 'Te dejamos el resumen de lo que elegiste.',
    titulo: `¡Listo, ${primerNombre(nombre)}! Ya está todo guardado`,
    contenido: [
      parrafo(`Te dejamos el resumen de lo que elegiste para ${escaparHTML(detalle.ceremonia || 'la ceremonia')}. Guardá este correo por si lo necesitás.`),
      datos([
        ['Fecha', fechaLegible(detalle.fecha)],
        ['Lugar', detalle.lugar],
      ]),
      subtitulo('Lo que elegiste'),
      datos([
        ['Juramento', FORMULAS[detalle.formulaJuramento || 'PATRIA'] || detalle.formulaJuramento || 'Por la Patria'],
        [`Te acompañan (${acompanantes.length})`, textoAcompanantes],
        ['Te entrega el diploma', textoPadrinos],
      ]),
      aviso(`<strong>¿Cambió algo?</strong> Podés entrar al portal y cambiarlo${limite ? ` hasta el ${escaparHTML(limite)}` : ' mientras siga abierta la inscripción'}. Si alguien no puede ir, sacalo de la lista así le damos el lugar a otra persona.`),
      boton('Abrir mi portal', enlace),
    ].join(''),
  });
}
