const NIVELES = [
  { texto: 'Muy débil', tono: 'peligro', ancho: '25%' },
  { texto: 'Regular', tono: 'alerta', ancho: '50%' },
  { texto: 'Buena', tono: 'acento', ancho: '75%' },
  { texto: 'Muy buena', tono: 'exito', ancho: '100%' },
]

/** Evalúa una contraseña nueva y su confirmación. */
export function evaluarContrasena(clave, confirmacion) {
  const largo = clave.length >= 8
  const numero = /\d/.test(clave)
  const simbolo = /[!@#$%^&*(),.?":{}|<>]/.test(clave)
  const mayusMinus = /[A-Z]/.test(clave) && /[a-z]/.test(clave)
  const coinciden = clave.length > 0 && confirmacion.length > 0 && clave === confirmacion
  const noCoinciden = confirmacion.length > 0 && clave !== confirmacion
  const puntaje = [largo, numero, simbolo, mayusMinus].filter(Boolean).length

  return {
    requisitos: [
      { id: 'largo', texto: 'Al menos 8 caracteres', cumple: largo },
      { id: 'numero', texto: 'Un número o un símbolo', cumple: numero || simbolo },
      { id: 'mayus', texto: 'Mayúsculas y minúsculas (recomendado)', cumple: mayusMinus },
      { id: 'iguales', texto: noCoinciden ? 'Las dos no coinciden' : 'Las dos coinciden', cumple: coinciden, falla: noCoinciden },
    ],
    nivel: clave.length > 0 ? NIVELES[Math.max(0, puntaje - 1)] : null,
    noCoinciden,
    valida: largo && (numero || simbolo) && coinciden,
  }
}
