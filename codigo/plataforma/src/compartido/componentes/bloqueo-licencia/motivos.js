/** Textos en lenguaje simple para cada motivo por el que la plataforma puede estar bloqueada. */
export const MOTIVOS = {
  BLOQUEO_REMOTO_SEGURIDAD: {
    titulo: 'La plataforma está bloqueada a propósito',
    texto: 'Usá tu código del celular o tu tarjeta para desbloquearla.',
  },
  LICENCIA_EXPIRADA: {
    titulo: 'La licencia venció',
    texto: 'Hay que cargar una licencia nueva. Pegala en la pestaña «Licencia».',
  },
  DOMINIO_NO_AUTORIZADO: {
    titulo: 'Esta dirección no está autorizada',
    texto: 'La licencia no incluye este sitio. Hay que emitir una que lo incluya y pegarla en «Licencia».',
  },
  FIRMA_CRIPTOGRAFICA_INVALIDA: {
    titulo: 'La licencia no coincide con las llaves actuales',
    texto: 'El código es correcto, pero la licencia guardada se firmó con otras llaves. Emití una licencia nueva con las llaves actuales y pegala en «Licencia».',
  },
  FORMATO_SERIAL_CORRUPTO: {
    titulo: 'No hay una licencia válida cargada',
    texto: 'Pegá la licencia en la pestaña «Licencia» (o cargala como SIGIC_LICENCIA en Vercel).',
  },
}

export function motivoDe(estado) {
  return MOTIVOS[estado?.motivo] || {
    titulo: 'La licencia no es válida',
    texto: estado?.mensaje || 'Pegá una licencia válida en la pestaña «Licencia».',
  }
}
