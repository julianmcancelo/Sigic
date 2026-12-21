/** Textos de la presentación y de la guía animada de cada pantalla de acceso. */

export const PRESENTACION = {
  personal: {
    titulo: 'Bienvenido de nuevo',
    bajada: 'Ceremonias, egresados, butacas y control de ingreso, todo en un solo lugar.',
  },
  graduado: {
    titulo: 'Tu colación, a un código',
    bajada: 'Confirmá tu lugar, sumá a tu familia y bajá tu pase con QR. Sin contraseñas.',
  },
  restablecer: {
    titulo: 'Una contraseña nueva',
    bajada: 'Elegí una que sólo sepas vos. Te mostramos al toque si es segura.',
  },
}

/** Cada guía tiene 4 pasos: nombre corto (pestaña), título y explicación. */
export const GUIAS = {
  personal: [
    { corto: 'Correo', titulo: 'Tu correo', bajada: 'El del Instituto, el mismo de siempre.' },
    { corto: 'Contraseña', titulo: 'Tu contraseña', bajada: 'Si tenés Bloq Mayús activado, te avisa.' },
    { corto: 'Ingresar', titulo: 'Un toque y listo', bajada: 'Si algo no está bien, te dice qué revisar.' },
    { corto: 'Tu panel', titulo: 'Tu panel te espera', bajada: 'Los 5 pasos de la colación, a la vista.' },
  ],
  graduado: [
    { corto: 'Tu correo', titulo: 'Escribís tu correo', bajada: 'Sin usuario ni contraseña: sólo tu correo o tu DNI.' },
    { corto: 'El correo', titulo: 'Te llega el código', bajada: 'En segundos, un código de 6 números a tu correo.' },
    { corto: 'El código', titulo: 'Lo escribís', bajada: 'Las casillas avanzan solas, o lo pegás entero.' },
    { corto: 'Tu panel', titulo: '¡Adentro!', bajada: 'Tu ceremonia, tus invitados y tu pase con QR.' },
  ],
  restablecer: [
    { corto: 'Olvidé', titulo: '¿Olvidaste tu contraseña?', bajada: 'Lo tocás desde la pantalla de ingreso.' },
    { corto: 'El enlace', titulo: 'Te llega un enlace', bajada: 'A tu correo, para crear una contraseña nueva.' },
    { corto: 'La nueva', titulo: 'Elegís una nueva', bajada: 'Te marcamos al toque si es segura.' },
    { corto: 'Listo', titulo: '¡Listo!', bajada: 'Ya podés ingresar con la contraseña nueva.' },
  ],
}

/** Datos de ejemplo que se ven dentro de las escenas (no son de nadie real). */
export const EJEMPLO = {
  correoPersonal: 'tu.nombre@ibeltran.com.ar',
  correoGraduado: 'martina@correo.com',
  nombreGraduado: 'Martina',
  codigo: '482913',
  pasosColacion: ['Ceremonia', 'Graduados', 'Invitaciones', 'Asientos', 'Acreditación'],
  extrasGraduado: ['Butaca B-14', '+3 invitados', 'Pase con QR'],
}

/** Cuánto dura cada paso de la guía, en milisegundos. */
export const DURACION_PASO = 3400
