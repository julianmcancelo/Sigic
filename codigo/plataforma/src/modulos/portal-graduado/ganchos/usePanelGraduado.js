'use client'

import { useEffect, useState } from 'react'
import { obtenerInvitadosDeEgresado, eliminarInvitado, actualizarInvitado, cargarInvitados } from '@/cliente/api/invitados'
import { obtenerProfesores } from '@/cliente/api/academico'
import { obtenerEntregadoresDeGraduado, asignarEntregador, eliminarEntregador, finalizarInscripcionGraduado, obtenerGraduadoPorId } from '@/cliente/api/graduados'
import { obtenerAjustes } from '@/cliente/api/ajustes'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'
import {
  FORMULARIO_VACIO, calcularPasos, calcularProximoPaso, formatearFechaCeremonia,
  inscripcionTerminada, validarAcompanante,
} from '../datos/portalGraduado'

/**
 * Estado y acciones del panel del graduado: su grupo de acompañantes,
 * los padrinos que entregan el título y la confirmación final.
 */
export function usePanelGraduado({ graduadoSesion, pestanaForzada, confirmar }) {
  const [graduado, setGraduado] = useState(graduadoSesion)
  const [invitados, setInvitados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [pestana, setPestana] = useState(pestanaForzada || (inscripcionTerminada(graduadoSesion) ? 'credencial' : 'juramento'))
  const [maxInvitados, setMaxInvitados] = useState(4)

  const [mostrarForm, setMostrarForm] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [datosForm, setDatosForm] = useState(FORMULARIO_VACIO)
  const [procesando, setProcesando] = useState(false)
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' })
  const [finalizandoInscripcion, setFinalizandoInscripcion] = useState(false)
  const [mostrarModalRevision, setMostrarModalRevision] = useState(false)

  const [profesores, setProfesores] = useState([])
  const [entregadores, setEntregadores] = useState([])
  const [mostrarSelectorEntregador, setMostrarSelectorEntregador] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la pestaña la puede fijar quien abre el panel
    if (pestanaForzada) setPestana(pestanaForzada)
  }, [pestanaForzada])

  async function cargarDatos(mostrarSpinner = true) {
    try {
      if (mostrarSpinner) setCargando(true)
      const [resInvitados, resProfesores, resEntregadores, resGraduado] = await Promise.allSettled([
        obtenerInvitadosDeEgresado(graduadoSesion.id),
        obtenerProfesores(),
        obtenerEntregadoresDeGraduado(graduadoSesion.id),
        obtenerGraduadoPorId(graduadoSesion.id),
      ])
      if (resInvitados.status === 'fulfilled') setInvitados(resInvitados.value)
      if (resProfesores.status === 'fulfilled') setProfesores(resProfesores.value)
      if (resEntregadores.status === 'fulfilled') setEntregadores(resEntregadores.value)
      if (resGraduado.status === 'fulfilled' && resGraduado.value) setGraduado((prev) => ({ ...prev, ...resGraduado.value }))

      try {
        const config = await obtenerAjustes()
        const valorAjuste = config?.max_invitados?.valor || config?.max_invitados_por_egresado?.valor
        if (valorAjuste) setMaxInvitados(parseInt(valorAjuste, 10))
        else if (resGraduado.status === 'fulfilled' && resGraduado.value?.ceremonia_max_invitados) {
          setMaxInvitados(parseInt(resGraduado.value.ceremonia_max_invitados, 10))
        }
      } catch {}
    } catch (err) {
      console.error('Error al cargar datos del panel:', err)
      if (mostrarSpinner) setMensaje({ tipo: 'error', texto: 'No pudimos cargar tu grupo. Actualizá la página para volver a intentar.' })
    } finally {
      if (mostrarSpinner) setCargando(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde el servidor
    cargarDatos(true)
  }, [graduadoSesion.id]) // eslint-disable-line react-hooks/exhaustive-deps -- recarga sólo al cambiar de graduado

  // Cambios en vivo desde administración u otras pestañas.
  useSincronizacion(['BUTACAS', 'EGRESADOS', 'INVITADOS', 'ENTREGADORES'], () => cargarDatos(false))

  // ─── Acompañantes ───
  function limpiarForm() {
    setDatosForm(FORMULARIO_VACIO)
    setEditandoId(null)
    setMostrarForm(false)
    setMensaje({ tipo: '', texto: '' })
  }

  function iniciarEdicion(inv) {
    setDatosForm({
      nombre: inv.nombre, dni: inv.dni, telefono: inv.telefono || '',
      correo: inv.correo || '', relacion: inv.relacion || 'Acompañante',
      discapacidad: inv.discapacidad === 1 || inv.discapacidad === true,
    })
    setEditandoId(inv.id)
    setMostrarForm(true)
  }

  function nuevoAcompanante() {
    limpiarForm()
    setMostrarForm(true)
  }

  async function guardarInvitado(e) {
    e.preventDefault()
    const error = validarAcompanante(datosForm, invitados, editandoId)
    if (error) return setMensaje({ tipo: 'error', texto: error })

    setProcesando(true)
    try {
      if (editandoId) {
        const actualizado = await actualizarInvitado(editandoId, datosForm)
        setInvitados((prev) => prev.map((i) => (i.id === editandoId ? actualizado : i)))
        setEntregadores((prev) => prev.map((x) => (x.invitado_id === editandoId ? { ...x, nombre: actualizado.nombre } : x)))
        setMensaje({ tipo: 'exito', texto: 'Acompañante actualizado correctamente.' })
        emitirCambioSincronizacion('INVITADOS', { egresadoId: graduadoSesion.id })
      } else {
        const [creado] = await cargarInvitados(null, [datosForm], graduadoSesion.id)
        setInvitados((prev) => [...prev, creado])
        if (graduado.estado_asignacion_butacas === 'CONFIRMADA') {
          setGraduado((prev) => ({ ...prev, estado_asignacion_butacas: 'PENDIENTE_REVISION' }))
          setMensaje({ tipo: 'info', texto: `${creado.nombre} agregado. Al cambiar tu grupo, podés asignarle una butaca para enviar la propuesta a administración.` })
        } else {
          setMensaje({ tipo: 'exito', texto: 'Acompañante añadido con éxito.' })
        }
        emitirCambioSincronizacion('INVITADOS', { egresadoId: graduadoSesion.id })
        emitirCambioSincronizacion('EGRESADOS', { egresadoId: graduadoSesion.id })
      }
      setTimeout(limpiarForm, 1000)
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setProcesando(false)
    }
  }

  async function eliminarAcompanante(id) {
    const inv = invitados.find((i) => i.id === id)
    const tieneButaca = Boolean(inv?.asiento_id || inv?.asiento_solicitado_id)
    const ok = await confirmar({
      titulo: 'Eliminar acompañante',
      descripcion: `Vas a quitar a ${inv?.nombre || 'este acompañante'} de tu lista.${tieneButaca ? ' Su butaca queda libre.' : ''}`,
      textoConfirmar: 'Eliminar',
      tipo: 'peligro',
    })
    if (!ok) return
    try {
      await eliminarInvitado(id)
      setInvitados((prev) => prev.filter((i) => i.id !== id))
      setEntregadores((prev) => prev.filter((x) => x.invitado_id !== id))
      if (graduado.estado_asignacion_butacas === 'CONFIRMADA' || tieneButaca) {
        setGraduado((prev) => ({ ...prev, estado_asignacion_butacas: 'PENDIENTE_REVISION' }))
      }
      emitirCambioSincronizacion('INVITADOS', { egresadoId: graduadoSesion.id })
      emitirCambioSincronizacion('EGRESADOS', { egresadoId: graduadoSesion.id })
      emitirCambioSincronizacion('BUTACAS', { egresadoId: graduadoSesion.id })
      setMensaje({ tipo: 'exito', texto: `Acompañante eliminado${tieneButaca ? ' y su butaca fue liberada.' : '.'}` })
      setTimeout(() => setMensaje({ tipo: '', texto: '' }), 4000)
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error al eliminar acompañante' })
    }
  }

  // ─── Confirmación final ───
  async function confirmarInscripcion() {
    setFinalizandoInscripcion(true)
    try {
      const resultado = await finalizarInscripcionGraduado(graduado.id)
      setGraduado((v) => ({ ...v, ...resultado.graduado }))
      emitirCambioSincronizacion('EGRESADOS', { egresadoId: graduado.id })
      setMostrarModalRevision(false)
      setPestana('credencial')
      setMensaje({ tipo: 'exito', texto: resultado.mensaje })
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message || 'No se pudo finalizar la inscripción.' })
    } finally {
      setFinalizandoInscripcion(false)
    }
  }

  // ─── Padrinos ───
  async function agregarPadrino(tipo, referencia) {
    setProcesando(true)
    try {
      const ordenLibre = [1, 2, 3].find((o) => !entregadores.some((x) => Number(x.orden) === Number(o))) || (entregadores.length + 1)
      const datos = { egresado_id: graduadoSesion.id, tipo, nombre: referencia.nombre, orden: ordenLibre }
      if (tipo === 'PROFESOR') datos.profesor_id = referencia.id
      if (tipo === 'FAMILIAR') datos.invitado_id = referencia.id

      const creado = await asignarEntregador(datos)
      setEntregadores((prev) => [...prev, creado])
      setMostrarSelectorEntregador(false)
      emitirCambioSincronizacion('ENTREGADORES', { egresadoId: graduadoSesion.id })
      setMensaje({ tipo: 'exito', texto: `${referencia.nombre} agregado como padrino` })
      setTimeout(() => setMensaje({ tipo: '', texto: '' }), 2000)
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setProcesando(false)
    }
  }

  async function quitarPadrino(id) {
    const padrino = entregadores.find((x) => x.id === id)
    const ok = await confirmar({
      titulo: 'Quitar padrino',
      descripcion: `Se quitará a ${padrino?.nombre || 'esta persona'} de la entrega del diploma.`,
      textoConfirmar: 'Quitar padrino',
      tipo: 'peligro',
    })
    if (!ok) return
    try {
      await eliminarEntregador(id)
      setEntregadores((prev) => prev.filter((x) => x.id !== id))
      emitirCambioSincronizacion('ENTREGADORES', { egresadoId: graduadoSesion.id })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo quitar al padrino. Probá de nuevo.' })
    }
  }

  // ─── Resumen ───
  const todosLosAsientos = [
    graduado.asiento_id || graduado.asiento_solicitado_id,
    graduado.entregador_asiento_id,
    ...invitados.map((i) => i.asiento_id || i.asiento_solicitado_id),
  ].filter(Boolean)
  const perfilCompleto = Boolean(graduado.perfil_finalizado_en)
  const tieneJuramento = Boolean(graduado.formula_juramento)
  const tienePadrinos = entregadores.length > 0
  const pasos = calcularPasos({ tieneJuramento, perfilCompleto, tienePadrinos })
  const todoCompleto = pasos.every((p) => p.completada)
  const proximo = calcularProximoPaso({ tieneJuramento, perfilCompleto, cantidadInvitados: invitados.length })

  // Al terminar todo, abre la credencial (salvo que el graduado haya pedido editar).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende de los datos ya cargados
    if (!cargando && todoCompleto && !editandoPerfil && !pestanaForzada) setPestana('credencial')
  }, [cargando, todoCompleto, editandoPerfil, pestanaForzada])

  /** Cambia de pestaña; 'revision' abre la confirmación final. */
  function ir(destino) {
    if (destino === 'revision') return setMostrarModalRevision(true)
    if (destino === 'juramento' || destino === 'invitados') limpiarForm()
    setPestana(destino)
  }

  function editarDatos() {
    setEditandoPerfil(true)
    setPestana('juramento')
  }

  return {
    graduado, setGraduado, invitados, profesores, entregadores, cargando, pestana, ir, editarDatos,
    maxInvitados, cuposRestantes: Math.max(maxInvitados - invitados.length, 0),
    mostrarForm, datosForm, setDatosForm, editandoId, procesando, limpiarForm, iniciarEdicion, nuevoAcompanante, guardarInvitado, eliminarAcompanante,
    mostrarSelectorEntregador, setMostrarSelectorEntregador, agregarPadrino, quitarPadrino,
    mensaje, setMensaje, finalizandoInscripcion, mostrarModalRevision, setMostrarModalRevision, confirmarInscripcion,
    todosLosAsientos, perfilCompleto, pasos, proximo,
    fechaCeremonia: formatearFechaCeremonia(graduado.ceremonia_fecha),
    lugarCeremonia: graduado.ceremonia_lugar || 'Sede Beltrán',
    nombreCeremonia: graduado.ceremonia_nombre || 'Ceremonia de colación',
  }
}
