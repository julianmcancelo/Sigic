/** Datos y reglas del portal del graduado (sin React). */

export const FORMULARIO_VACIO = { nombre: '', dni: '', telefono: '', correo: '', relacion: 'Acompañante', discapacidad: false }

/** «15 de diciembre de 2026», o «Fecha a confirmar». */
export function formatearFechaCeremonia(valor) {
  if (!valor) return 'Fecha a confirmar'
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(valor)) ? new Date(`${valor}T12:00:00`) : new Date(valor)
  if (Number.isNaN(fecha.getTime())) return 'Fecha a confirmar'
  return fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** ¿El graduado ya terminó su inscripción? (decide si abre en la credencial). */
export function inscripcionTerminada(graduado) {
  return Boolean(graduado?.perfil_finalizado_en || graduado?.inscripcion_finalizada === 1 || graduado?.estado === 'CONFIRMADO')
}

/** Revisa el formulario de acompañante. Devuelve el texto del error o null. */
export function validarAcompanante(datos, invitados, editandoId) {
  if (datos.nombre.trim().length < 3) return 'El nombre debe tener al menos 3 caracteres.'
  if (!/^\d{7,10}$/.test(datos.dni)) return 'El DNI debe ser numérico (7 a 10 dígitos).'
  if (datos.telefono.trim() && datos.telefono.trim().length < 8) return 'Si cargás un contacto, ingresá un número válido.'
  if (invitados.find((i) => i.dni === datos.dni && i.id !== editandoId)) return 'Este DNI ya está registrado en tu lista.'
  return null
}

/** Los 4 pasos del portal y cuáles están listos. */
export function calcularPasos({ tieneJuramento, perfilCompleto, tienePadrinos }) {
  return [
    { etiqueta: 'Juramento', completada: tieneJuramento },
    { etiqueta: 'Acompañantes', completada: perfilCompleto },
    { etiqueta: 'Padrinos', completada: tienePadrinos },
    { etiqueta: 'Credencial', completada: perfilCompleto },
  ]
}

/** Qué conviene hacer ahora. `ir` recibe 'juramento' | 'invitados' | 'revision' | 'credencial'. */
export function calcularProximoPaso({ tieneJuramento, perfilCompleto, cantidadInvitados }) {
  if (!tieneJuramento) return {
    titulo: 'Elegí tu fórmula de juramento',
    detalle: 'Seleccioná la fórmula de juramento protocolar para el acto de colación.',
    etiqueta: 'Prestar juramento', destino: 'juramento',
  }
  if (!perfilCompleto && cantidadInvitados === 0) return {
    titulo: 'Cargá tus acompañantes',
    detalle: 'Cargá los datos de tus invitados o confirmá tu asistencia individual.',
    etiqueta: 'Gestionar acompañantes', destino: 'invitados',
  }
  if (!perfilCompleto) return {
    titulo: 'Revisá y confirmá tu selección',
    detalle: 'Verificá tu juramento, tus acompañantes e invitados antes de finalizar el registro oficial.',
    etiqueta: 'Revisar y Confirmar Selección', destino: 'revision',
  }
  return {
    titulo: '¡Inscripción confirmada!',
    detalle: 'Tus datos quedaron guardados oficialmente. Podés consultar tu credencial digital o revisar tu selección si necesitás hacer cambios.',
    etiqueta: 'Ver credencial digital', destino: 'credencial',
  }
}
