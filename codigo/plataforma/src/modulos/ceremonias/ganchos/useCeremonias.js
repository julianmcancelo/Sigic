import { useEffect, useRef, useState } from 'react'
import { obtenerCeremonias, crearCeremonia, activarCeremonia, actualizarCeremonia, eliminarCeremonia, actualizarEstadoCeremonia } from '@/cliente/api/ceremonias'
import { ETAPAS, indiceEtapa } from '../datos/ceremonias'

/**
 * Ceremonias y sus acciones. mensaje: { tipo: 'error' | 'exito', texto } o null.
 * alCambiar: avisa al marco que cambió la ceremonia en curso.
 */
export function useCeremonias(alCambiar) {
  const [ceremonias, setCeremonias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [ocupadoId, setOcupadoId] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const avisoCambio = useRef(alCambiar)
  useEffect(() => { avisoCambio.current = alCambiar })

  async function cargar() {
    setCargando(true)
    try {
      setCeremonias(await obtenerCeremonias())
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  /** Corre la acción marcando la ceremonia como ocupada. Devuelve true si salió bien. */
  async function ejecutar(id, accion, textoExito, textoError) {
    setOcupadoId(id)
    setMensaje(null)
    try {
      await accion()
      if (textoExito) setMensaje({ tipo: 'exito', texto: textoExito })
      return true
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || textoError })
      return false
    } finally {
      setOcupadoId(null)
    }
  }

  /** Crea la ceremonia y la deja en curso. Lanza el error para que lo muestre el formulario. */
  async function crear(datos) {
    const res = await crearCeremonia(datos)
    if (res?.id) {
      await activarCeremonia(res.id)
      avisoCambio.current?.()
    }
    setMensaje({ tipo: 'exito', texto: 'Ceremonia creada. Ahora cargá los graduados.' })
    await cargar()
  }

  /** Guarda los cambios. Lanza el error para que lo muestre el formulario. */
  async function editar(datos) {
    await actualizarCeremonia(datos.id, {
      nombre: datos.nombre,
      fecha: datos.fecha,
      lugar: datos.lugar,
      max_invitados: Number(datos.max_invitados),
      fecha_limite_confirmacion: datos.fecha_limite_confirmacion || null,
    })
    setMensaje({ tipo: 'exito', texto: 'Cambios guardados.' })
    await cargar()
    avisoCambio.current?.()
  }

  const activar = (c) => ejecutar(c.id, async () => {
    await activarCeremonia(c.id)
    await cargar()
    avisoCambio.current?.()
  }, `Ahora estás trabajando con «${c.nombre}».`, 'No se pudo cambiar de ceremonia.')

  const avanzar = (c) => {
    const siguiente = ETAPAS[indiceEtapa(c) + 1]
    if (!siguiente) return false
    return ejecutar(c.id, async () => {
      await actualizarEstadoCeremonia(c.id, siguiente.id)
      await cargar()
      avisoCambio.current?.()
    }, `«${c.nombre}» pasó a: ${siguiente.nombre}.`, 'No se pudo pasar a la siguiente etapa.')
  }

  const terminar = (c) => ejecutar(c.id, async () => {
    await actualizarEstadoCeremonia(c.id, 'FINALIZADA')
    await cargar()
    avisoCambio.current?.()
  }, `«${c.nombre}» quedó terminada y guardada en el archivo.`, 'No se pudo terminar la ceremonia.')

  const eliminar = (c) => ejecutar(c.id, async () => {
    await eliminarCeremonia(c.id)
    await cargar()
  }, `Se eliminó «${c.nombre}».`, 'No se pudo eliminar la ceremonia.')

  return { ceremonias, cargando, ocupadoId, mensaje, cerrarMensaje: () => setMensaje(null), crear, editar, activar, avanzar, terminar, eliminar }
}
