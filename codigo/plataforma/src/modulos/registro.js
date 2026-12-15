/**
 * Registro central de módulos del área administrativa.
 *
 * Cada sección del sistema vive en su propia carpeta dentro de `src/modulos/`
 * y expone un archivo `modulo.jsx` con su definición: identificador, título,
 * ícono, alias y cómo se dibuja. Para sumar un módulo nuevo alcanza con crear
 * su carpeta y agregarlo a la lista de abajo.
 */
import { moduloInicio } from './inicio/modulo'
import { moduloCeremonias } from './ceremonias/modulo'
import { moduloGraduados } from './graduados/modulo'
import { moduloConvocatoria } from './convocatoria/modulo'
import { moduloPreparacion } from './preparacion/modulo'
import { moduloCredenciales } from './credenciales/modulo'
import { moduloIngreso } from './ingreso/modulo'
import { moduloEnVivo } from './en-vivo/modulo'
import { moduloReportes } from './reportes/modulo'
import { moduloDocentes } from './docentes/modulo'
import { moduloPorteria } from './porteria/modulo'
import { moduloAjustes } from './ajustes/modulo'
import { moduloAnfiteatro } from './anfiteatro/modulo'
import { moduloManual } from './manual/modulo'
import { moduloActualizacion } from './actualizacion/modulo'
import { moduloInfraestructura } from './infraestructura/modulo'
import { moduloAsistenteOperativo } from './asistente-operativo/modulo'
import { moduloOperacionesDemo } from './operaciones-demo/modulo'
import { moduloPortalInstitucional } from './portal-institucional/modulo'

/** Todos los módulos, en el orden en que aparecen en el menú. */
export const MODULOS = [
  moduloInicio,
  moduloCeremonias,
  moduloGraduados,
  moduloConvocatoria,
  moduloPreparacion,
  moduloCredenciales,
  moduloIngreso,
  moduloEnVivo,
  moduloReportes,
  moduloDocentes,
  moduloPorteria,
  moduloAjustes,
  moduloAnfiteatro,
  moduloManual,
  moduloActualizacion,
  moduloInfraestructura,
  moduloAsistenteOperativo,
  moduloOperacionesDemo,
  moduloPortalInstitucional,
]

export const ID_MODULO_INICIO = moduloInicio.id

const MODULOS_POR_ID = new Map()
for (const modulo of MODULOS) {
  MODULOS_POR_ID.set(modulo.id, modulo)
  for (const alias of modulo.alias || []) {
    if (!MODULOS_POR_ID.has(alias)) MODULOS_POR_ID.set(alias, modulo)
  }
}

/** Devuelve el módulo por su identificador o alias; si no existe, el inicio. */
export function obtenerModulo(id) {
  return MODULOS_POR_ID.get(id) || moduloInicio
}

/** Títulos por identificador (los usan el buscador y otros componentes). */
export const TITULOS_MODULOS = Object.fromEntries(MODULOS.map((modulo) => [modulo.id, modulo.titulo]))

/** Módulos que se muestran en el menú de inicio (Ctrl K). */
export const MODULOS_DEL_MENU = MODULOS.filter((modulo) => modulo.enMenu !== false)
