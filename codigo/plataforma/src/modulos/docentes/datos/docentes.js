/** Reglas de la pantalla de docentes: filtro, orden y descarga de la lista. */

export const FORMULARIO_VACIO = { nombre: '', dni: '', materias: [] }

export const materiasDe = (docente) => docente.materias_asignadas || []
export const tieneMaterias = (docente) => materiasDe(docente).length > 0

export const ORDENES = [
  { valor: 'nombre_asc', texto: 'Nombre (A a Z)' },
  { valor: 'nombre_desc', texto: 'Nombre (Z a A)' },
  { valor: 'materias_desc', texto: 'Con más materias primero' },
]

/** Sigla con la que se filtra cada carrera (la misma que traen las materias del docente). */
export const siglaDe = (carrera) => carrera.sigla || carrera.nombre.slice(0, 6)

const dictaEn = (docente, sigla) => materiasDe(docente).some((m) => m.carrera_sigla === sigla || m.carrera === sigla)

/** carrera: 'TODAS', 'SIN_MATERIAS' o la sigla de una carrera. */
export function filtrarDocentes(docentes, { busqueda, carrera, orden }) {
  const q = busqueda.toLowerCase().trim()
  const lista = docentes.filter((d) => {
    const coincide = !q || d.nombre?.toLowerCase().includes(q) || d.dni?.includes(q) || d.materia?.toLowerCase().includes(q)
      || materiasDe(d).some((m) => m.nombre?.toLowerCase().includes(q) || m.carrera?.toLowerCase().includes(q) || m.carrera_sigla?.toLowerCase().includes(q))
    if (!coincide) return false
    if (carrera === 'TODAS') return true
    if (carrera === 'SIN_MATERIAS') return !tieneMaterias(d)
    return dictaEn(d, carrera)
  })
  return lista.sort((a, b) => {
    if (orden === 'nombre_desc') return (b.nombre || '').localeCompare(a.nombre || '')
    if (orden === 'materias_desc') return materiasDe(b).length - materiasDe(a).length
    return (a.nombre || '').localeCompare(b.nombre || '')
  })
}

/** Carreras con la cantidad de docentes que dictan en cada una. */
export function carrerasConCantidad(carreras, docentes) {
  return carreras.map((c) => ({ valor: siglaDe(c), texto: c.nombre, cantidad: docentes.filter((d) => dictaEn(d, siglaDe(c))).length }))
}

/** Datos que espera la API: `materia` es el texto con los nombres (lo usan los diplomas). */
export function paraGuardar(formulario, catalogo) {
  const elegidas = catalogo.filter((m) => formulario.materias.includes(m.id))
  return {
    nombre: formulario.nombre.trim(),
    dni: formulario.dni ? formulario.dni.trim() : null,
    materia: elegidas.map((m) => m.nombre).join(', ') || 'Cátedra Beltrán',
    materias_ids: formulario.materias,
  }
}

export function descargarCsv(docentes) {
  if (!docentes.length) return
  const cabeceras = ['Docente', 'DNI', 'Cantidad Catedras', 'Catedras Asignadas', 'Carreras']
  const filas = docentes.map((d) => {
    const mats = materiasDe(d).map((m) => `${m.nombre} (${m.carrera_sigla || ''})`).join('; ')
    const cars = [...new Set(materiasDe(d).map((m) => m.carrera_sigla).filter(Boolean))].join(', ')
    return [`"${d.nombre || ''}"`, `"${d.dni || ''}"`, materiasDe(d).length, `"${mats}"`, `"${cars}"`]
  })
  const csv = 'data:text/csv;charset=utf-8,﻿' + [cabeceras.join(','), ...filas.map((f) => f.join(','))].join('\n')
  const enlace = document.createElement('a')
  enlace.setAttribute('href', encodeURI(csv))
  enlace.setAttribute('download', `Plantel_Docentes_SiGIC_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
}
