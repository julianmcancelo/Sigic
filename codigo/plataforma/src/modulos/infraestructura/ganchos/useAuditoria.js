import { useEffect, useMemo, useState } from 'react'
import { obtenerRegistrosAuditoria } from '@/cliente/api/sistema'
import { obtenerIntegridadAuditoriaYAlertas } from '@/cliente/api/seguridad'
import { generarNarrativaHumana, formatearTiempoRelativo } from '../datos/auditoria'

/** Movimientos de auditoría: carga (cada 15 s si está en vivo), filtros, páginas y descarga CSV. */
export function useAuditoria() {
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroAccion, setFiltroAccion] = useState('TODAS')
  const [filtroEntidad, setFiltroEntidad] = useState('TODAS')
  const [filaExpandida, setFilaExpandida] = useState(null)
  const [integridad, setIntegridad] = useState(null)
  const [autoActualizar, setAutoActualizar] = useState(true)

  // Nuevos controles de UX / IMPECCABLE
  const [modoVisualizacion, setModoVisualizacion] = useState('resumen') // 'resumen' (Humano) | 'forense' (Técnico)
  const [densidad, setDensidad] = useState('comoda') // 'comoda' | 'compacta'
  const [tipoVista, setTipoVista] = useState('tabla') // 'tabla' | 'timeline'

  // Modo Minimalista (Zen / Linear feed)
  const [modoMinimalista, setModoMinimalista] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sigic_auditoria_minimalista') === 'true'
    }
    return false
  })

  // Guardar preferencia de modo minimalista
  const toggleModoMinimalista = (valor) => {
    const nuevoValor = typeof valor === 'boolean' ? valor : !modoMinimalista
    setModoMinimalista(nuevoValor)
    if (typeof window !== 'undefined') {
      localStorage.setItem('sigic_auditoria_minimalista', String(nuevoValor))
    }
  }

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1)
  const [eventosPorPagina, setEventosPorPagina] = useState(20) // 20 | 50 | 100

  const cargarDatos = async () => {
    try {
      setCargando(true)
      setError(null)
      const [resAuditoria, resIntegridad] = await Promise.all([
        obtenerRegistrosAuditoria({
          entidad: filtroEntidad !== 'TODAS' ? filtroEntidad : undefined,
          accion: filtroAccion !== 'TODAS' ? filtroAccion : undefined,
          limite: 300,
        }),
        obtenerIntegridadAuditoriaYAlertas().catch(() => null),
      ])

      setRegistros(Array.isArray(resAuditoria) ? resAuditoria : [])
      if (resIntegridad?.cadenaAuditoria) {
        setIntegridad(resIntegridad.cadenaAuditoria)
      }
    } catch (err) {
      setError(err?.message || 'No se pudieron recuperar los eventos de auditoría inmutable.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
    setPaginaActual(1)
  }, [filtroAccion, filtroEntidad])

  useEffect(() => {
    if (!autoActualizar) return
    const intervalo = setInterval(() => {
      cargarDatos()
    }, 15000)
    return () => clearInterval(intervalo)
  }, [autoActualizar, filtroAccion, filtroEntidad])

  // Filtrado reactivo en cliente (búsqueda de texto)
  const registrosFiltrados = useMemo(() => {
    if (!busqueda.trim()) return registros
    const q = busqueda.toLowerCase().trim()
    return registros.filter((r) => {
      const correo = String(r.usuario_correo || '').toLowerCase()
      const accion = String(r.accion || '').toLowerCase()
      const entidad = String(r.entidad || '').toLowerCase()
      const entidadId = String(r.entidad_id || '').toLowerCase()
      const ip = String(r.ip || '').toLowerCase()
      const hash = String(r.hash_integridad || '').toLowerCase()
      const narrativa = generarNarrativaHumana(r.accion, r.entidad, r.detalles, r).toLowerCase()
      const detalles =
        typeof r.detalles === 'object'
          ? JSON.stringify(r.detalles).toLowerCase()
          : String(r.detalles || '').toLowerCase()

      return (
        correo.includes(q) ||
        accion.includes(q) ||
        entidad.includes(q) ||
        entidadId.includes(q) ||
        ip.includes(q) ||
        hash.includes(q) ||
        narrativa.includes(q) ||
        detalles.includes(q)
      )
    })
  }, [registros, busqueda])

  // Reset de página al buscar
  useEffect(() => {
    setPaginaActual(1)
  }, [busqueda, eventosPorPagina])

  // Cálculos de Paginación
  const totalPaginas = Math.ceil(registrosFiltrados.length / eventosPorPagina) || 1
  const indiceInicio = (paginaActual - 1) * eventosPorPagina
  const registrosPaginados = useMemo(() => {
    return registrosFiltrados.slice(indiceInicio, indiceInicio + eventosPorPagina)
  }, [registrosFiltrados, indiceInicio, eventosPorPagina])

  // Exportar a CSV limpio con codificación UTF-8 BOM
  const exportarCSV = () => {
    if (registrosFiltrados.length === 0) return
    const encabezados = [
      'ID',
      'Fecha_Hora_ISO',
      'Tiempo_Relativo',
      'Resumen_Humano',
      'Operador_Usuario',
      'Rol',
      'Accion_Codigo',
      'Entidad',
      'Entidad_ID',
      'IP_Origen',
      'Hash_Integridad_SHA256',
      'Hash_Previo',
      'Detalles_JSON',
    ]

    const filas = registrosFiltrados.map((r) => {
      const t = formatearTiempoRelativo(r.creado_en)
      const narrativa = generarNarrativaHumana(r.accion, r.entidad, r.detalles, r)
      const detStr = typeof r.detalles === 'object' ? JSON.stringify(r.detalles) : r.detalles || ''

      return [
        `"${r.id || ''}"`,
        `"${r.creado_en || ''}"`,
        `"${t.relativo || ''}"`,
        `"${narrativa.replace(/"/g, '""')}"`,
        `"${r.usuario_correo || 'Anónimo / Sistema'}"`,
        `"${r.rol || '-'}"`,
        `"${r.accion || ''}"`,
        `"${r.entidad || ''}"`,
        `"${r.entidad_id || ''}"`,
        `"${r.ip || ''}"`,
        `"${r.hash_integridad || ''}"`,
        `"${r.hash_previo || ''}"`,
        `"${detStr.replace(/"/g, '""')}"`,
      ]
    })

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [encabezados.join(','), ...filas.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `auditoria_sigic_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Configuración cromática y de icono por categoría

  return {
    autoActualizar,
    busqueda,
    cargando,
    cargarDatos,
    densidad,
    error,
    eventosPorPagina,
    exportarCSV,
    filaExpandida,
    filtroAccion,
    filtroEntidad,
    indiceInicio,
    integridad,
    modoMinimalista,
    modoVisualizacion,
    paginaActual,
    registros,
    registrosFiltrados,
    registrosPaginados,
    setAutoActualizar,
    setBusqueda,
    setCargando,
    setDensidad,
    setError,
    setEventosPorPagina,
    setFilaExpandida,
    setFiltroAccion,
    setFiltroEntidad,
    setIntegridad,
    setModoMinimalista,
    setModoVisualizacion,
    setPaginaActual,
    setRegistros,
    setTipoVista,
    tipoVista,
    toggleModoMinimalista,
    totalPaginas,
  }
}
