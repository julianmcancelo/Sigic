import { useState, useEffect } from 'react'
import { buscarHistorialGraduados } from '@/cliente/api/graduados'
import { sinAsiento } from '@/modulos/graduados/datos/estados'

const coincideTexto = (termino, ...valores) => valores.some((v) => v?.toLowerCase().includes(termino))

/**
 * Búsqueda y filtros del padrón. Con 2 letras o más también busca a la persona
 * en ceremonias anteriores (historial institucional), con una pausa de 280 ms.
 */
export function useFiltrosPadron(graduados, padronGeneral) {
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [historialGlobal, setHistorialGlobal] = useState([])
  const [buscandoHistorial, setBuscandoHistorial] = useState(false)

  useEffect(() => {
    const termino = busqueda.trim()
    if (termino.length < 2) {
      setHistorialGlobal([])
      setBuscandoHistorial(false)
      return undefined
    }
    let vigente = true
    const temporizador = window.setTimeout(async () => {
      setBuscandoHistorial(true)
      try {
        const resultado = await buscarHistorialGraduados(termino)
        if (vigente) setHistorialGlobal(Array.isArray(resultado) ? resultado : [])
      } catch {
        if (vigente) setHistorialGlobal([])
      } finally {
        if (vigente) setBuscandoHistorial(false)
      }
    }, 280)
    return () => {
      vigente = false
      window.clearTimeout(temporizador)
    }
  }, [busqueda])

  const termino = busqueda.toLowerCase().trim()

  const padronGeneralFiltrado = padronGeneral.filter((g) =>
    !termino || g.dni?.includes(termino) || coincideTexto(termino, g.nombre, g.legajo, g.correo, g.carrera, g.ceremoniaNombre))

  const graduadosFiltrados = graduados.filter((g) => {
    const coincideBusqueda = !termino || g.dni?.includes(termino) || coincideTexto(termino, g.nombre, g.legajo, g.correo, g.carrera)
    const coincideEstado = filtroEstado === 'TODOS'
      ? true
      : filtroEstado === 'SIN_ASIENTO' ? sinAsiento(g) : g.estado_flujo === filtroEstado
    return coincideBusqueda && coincideEstado
  })

  // Una fila por persona (DNI, correo o nombre) con todas sus ceremonias.
  const historialAgrupado = historialGlobal.reduce((grupos, registro) => {
    const clave = String(registro.dni || registro.correo || registro.nombre || registro.id).toLowerCase()
    const existente = grupos.find((grupo) => grupo.clave === clave)
    if (existente) existente.participaciones.push(registro)
    else grupos.push({ clave, nombre: registro.nombre, dni: registro.dni, correo: registro.correo, participaciones: [registro] })
    return grupos
  }, [])

  const contarEstado = (estado) => graduados.filter((g) => g.estado_flujo === estado).length
  const contadores = {
    TODOS: graduados.length,
    SIN_INVITAR: contarEstado('SIN_INVITAR'),
    PENDIENTE: contarEstado('PENDIENTE'),
    CARGA_INCOMPLETA: contarEstado('CARGA_INCOMPLETA'),
    COMPLETO: contarEstado('COMPLETO'),
    SIN_ASIENTO: graduados.filter(sinAsiento).length,
    RECHAZADO: contarEstado('RECHAZADO'),
  }

  return {
    busqueda, setBusqueda, filtroEstado, setFiltroEstado,
    graduadosFiltrados, padronGeneralFiltrado, historialAgrupado, buscandoHistorial, contadores,
    sinCorreo: graduados.filter((g) => !g.correo && g.estado_flujo !== 'RECHAZADO').length,
    verificados: graduados.filter((g) => g.identidad_corrobada_en).length,
  }
}
