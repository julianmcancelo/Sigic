import { useEffect, useState } from 'react'
import { obtenerCarreras, crearCarrera, obtenerMaterias, crearMateria, obtenerProfesores } from '@/cliente/api/academico'

/** Carreras, sus materias y los docentes. Se carga cuando la pestaña se abre (activo). */
export function useCarreras(activo, avisar) {
  const [carreras, setCarreras] = useState([])
  const [docentes, setDocentes] = useState([])
  const [elegida, setElegida] = useState(null)
  const [materias, setMaterias] = useState([])
  const [cargando, setCargando] = useState(false)

  async function cargarMaterias(carreraId) {
    if (!carreraId) return
    try {
      setMaterias(await obtenerMaterias(carreraId))
    } catch (e) {
      console.error('No se pudieron cargar las materias:', e)
    }
  }

  async function cargar(preferida) {
    setCargando(true)
    try {
      const [lista, profes] = await Promise.all([obtenerCarreras().catch(() => []), obtenerProfesores().catch(() => [])])
      setCarreras(lista)
      setDocentes(profes)
      const siguiente = lista.find((c) => c.id === (preferida || elegida)?.id) || lista[0] || null
      setElegida(siguiente)
      if (siguiente) await cargarMaterias(siguiente.id)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { if (activo) cargar() }, [activo]) // eslint-disable-line react-hooks/exhaustive-deps

  function elegir(carrera) {
    setElegida(carrera)
    cargarMaterias(carrera.id)
  }

  /** Devuelven true si se guardó. */
  async function agregarCarrera(formulario) {
    try {
      const nueva = await crearCarrera(formulario)
      await cargar(nueva)
      avisar('exito', `La carrera «${nueva.nombre}» quedó cargada.`)
      return true
    } catch (e) {
      avisar('error', e.message || 'No se pudo guardar la carrera.')
      return false
    }
  }

  async function agregarMateria(formulario) {
    try {
      await crearMateria({ ...formulario, carrera_id: elegida.id, anio_cursada: parseInt(formulario.anio_cursada, 10) || 1 })
      await cargarMaterias(elegida.id)
      avisar('exito', `La materia «${formulario.nombre}» quedó cargada.`)
      return true
    } catch (e) {
      avisar('error', e.message || 'No se pudo guardar la materia.')
      return false
    }
  }

  return { carreras, docentes, elegida, materias, cargando, elegir, agregarCarrera, agregarMateria }
}
