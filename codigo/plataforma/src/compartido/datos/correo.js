/** Pasa los correos del dominio viejo (@beltran.edu.ar) al actual (@ibeltran.com.ar). */
export function normalizarCorreoInstitucional(correo) {
  return typeof correo === 'string'
    ? correo.replace(/@beltran\.edu\.ar$/i, '@ibeltran.com.ar')
    : correo
}
