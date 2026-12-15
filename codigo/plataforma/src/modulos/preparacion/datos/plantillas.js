/** Plano por defecto cuando la ceremonia todavía no guardó el suyo. */
export const ESTRUCTURA_INICIAL = { baja: { filas: 7, asientos: 20 }, alta: { filas: 5, asientos: 22 } }

/** Auditorio Beltrán: 3 bloques con 2 pasillos (columnas 5 y 16). */
function auditorioBeltran() {
  const mapaRoles = {}
  ;['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach((letra, fila) => {
    mapaRoles[`baja-${letra}-5`] = 'bloqueado'
    mapaRoles[`baja-${letra}-16`] = 'bloqueado'
    if (fila <= 1) for (let col = 6; col <= 15; col++) mapaRoles[`baja-${letra}-${col}`] = 'egresado'
    if (fila === 2) for (let col = 6; col <= 15; col++) mapaRoles[`baja-${letra}-${col}`] = 'padrino'
    if (fila === 0) {
      mapaRoles['baja-A-4'] = 'discapacitado'
      mapaRoles['baja-A-17'] = 'discapacitado'
      mapaRoles['baja-A-1'] = 'autoridad'
      mapaRoles['baja-A-2'] = 'autoridad'
    }
  })
  return { estructura: { baja: { filas: 7, asientos: 20 }, alta: { filas: 5, asientos: 22 } }, mapaRoles }
}

/** Aula Magna: 2 bloques con pasillo central (columna 9). */
function aulaMagna() {
  const mapaRoles = {}
  ;['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach((letra, fila) => {
    mapaRoles[`baja-${letra}-9`] = 'bloqueado'
    if (fila < 2) {
      for (let col = 1; col <= 8; col++) mapaRoles[`baja-${letra}-${col}`] = 'egresado'
      for (let col = 10; col <= 17; col++) mapaRoles[`baja-${letra}-${col}`] = 'egresado'
    }
  })
  return { estructura: { baja: { filas: 8, asientos: 17 }, alta: { filas: 6, asientos: 17 } }, mapaRoles }
}

/**
 * Plantillas de sala. crear() devuelve { estructura?, mapaRoles }; sin
 * estructura se conserva la actual.
 */
export const PLANTILLAS = [
  { id: 'beltran', titulo: '★ Auditorio Beltrán (3 bloques y 2 pasillos)', descripcion: '7 filas en platea baja y 5 en pullman, con pasillos a los costados.', aviso: 'Plantilla Auditorio Beltrán (3 Bloques) aplicada.', crear: auditorioBeltran, destacada: true },
  { id: 'pasillo-central', titulo: 'Aula Magna (2 bloques con pasillo central)', descripcion: '8 filas en platea baja con un pasillo en el medio.', aviso: 'Plantilla de Pasillo Central aplicada.', crear: aulaMagna },
  { id: 'limpiar', titulo: 'Dejar todas las butacas libres', aviso: 'Todas las butacas quedaron libres. Guardá para confirmar.', crear: () => ({ mapaRoles: {} }), peligro: true },
]
