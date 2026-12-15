/** Frases que aparecen al pasar el mouse por el logo de la portada (una al azar). */
export const FRASES_LOGO = [
  'Perfectamente equilibrado, como todo debe estar...',
  'I love you 3000',
  '¿De verdad creíste que era solo un logo?',
  'El fin está cerca...',
  'Iniciativa Vengadores activa.',
]

export const fraseAlAzar = () => FRASES_LOGO[Math.floor(Math.random() * FRASES_LOGO.length)]
