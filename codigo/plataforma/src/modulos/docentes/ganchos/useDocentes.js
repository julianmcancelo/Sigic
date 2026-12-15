import { useEffect, useState } from 'react'
import { obtenerProfesores, crearProfesor, editarProfesor, eliminarProfesor, obtenerCarreras, obtenerMaterias } from '@/cliente/api/academico'
import { paraGuardar } from '../datos/docentes'

/** Docentes, carreras y materias, con las acciones de alta, edición y baja. */
export function useDocentes() {
  const [docentes, setDocentes] = useState([])
  const [carreras, setCarreras] = useState([])
  const [materias, setMaterias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    let activo = true
    Promise.all([obtenerProfesores(), obtenerCarreras().catch(() => []), obtenerMaterias().catch(() => [])])
      .then(([d, c, m]) => {
        if (!activo) return
        setDocentes(d || [])
        setCarreras(c || [])
        setMaterias(m || [])
      })
      .catch((e) => activo && setMensaje({ tipo: 'error', texto: e.message || 'No pudimos cargar los docentes. Probá de nuevo en un momento.' }))
      .finally(() => activo && setCargando(false))
    return () => { activo = false }
  }, [])

  async function recargar() {
    try {
      const [d, m] = await Promise.all([obtenerProfesores(), obtenerMaterias().catch(() => [])])
      setDocentes(d || [])
      setMaterias(m || [])
    } catch (e) {
      console.error('No se pudo actualizar la lista de docentes:', e)
    }
  }

  /** Devuelve true si se guardó. */
  async function guardar(formulario, id) {
    try {
      const datos = paraGuardar(formulario, materias)
      if (id) await editarProfesor(id, datos)
      else await crearProfesor(datos)
      setMensaje({ tipo: 'exito', texto: id ? 'Cambios guardados.' : `${datos.nombre} quedó cargado.` })
      await recargar()
      return true
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.message || 'No se pudo guardar. Probá de nuevo.' })
      return false
    }
  }

  async function quitar(docente) {
    try {
      await eliminarProfesor(docente.id)
      setMensaje({ tipo: 'exito', texto: `${docente.nombre} ya no figura en la lista.` })
      await recargar()
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.message || 'No se pudo quitar. Probá de nuevo.' })
    }
  }

  return { docentes, carreras, materias, cargando, mensaje, cerrarMensaje: () => setMensaje(null), recargar, guardar, quitar }
}
