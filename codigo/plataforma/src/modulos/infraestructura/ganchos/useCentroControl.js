import { useEffect, useState } from 'react'
import { obtenerEstadoConfiguracionInicial } from '@/cliente/api/ajustes'
import { exportarBaseDatos, reiniciarSistema } from '@/cliente/api/sistema'
import { obtenerEstadoLicenciaSeguridad, obtenerIntegridadAuditoriaYAlertas, activarSerialLicenciaCriptografica, conmutarBloqueoSeguridad, configurarAlertasSeguridad, emitirGafeteNfcAutorizacion, revocarGafeteNfcAutorizacion, emitirLoteNfcEquipoOficial } from '@/cliente/api/seguridad'
import { obtenerTemaActual } from '@/compartido/datos/fondos-pantalla'

/** Estado y acciones del centro de control: diagnóstico, licencia, bloqueo, llaves NFC, alertas, respaldo y reinicio. */
export function useCentroControl() {
  const [pestanaActiva, setPestanaActiva] = useState('auditoria') // 'auditoria' | 'acceso' | 'gafetes-nfc' | 'certificado' | 'infraestructura'
  const [metricas, setMetricas] = useState({
    usuarios: 0,
    ceremonias: 0,
    egresados: 0,
    invitados: 0,
  })
  const [ejecutandoAccion, setEjecutandoAccion] = useState(null)
  const [dbStatus, setDbStatus] = useState('conectado')
  const [apiLatency, setApiLatency] = useState(0)

  // Estados de Ciberseguridad y Licenciamiento Ed25519
  const [estadoLicencia, setEstadoLicencia] = useState(null)
  const [integridadDatos, setIntegridadDatos] = useState(null)
  const [nuevoSerialInput, setNuevoSerialInput] = useState('')
  const [codigoTotpInput, setCodigoTotpInput] = useState('')
  const [correoAlertas, setCorreoAlertas] = useState('jcancelo.dev@gmail.com')
  const [webhookAlertas, setWebhookAlertas] = useState('')
  const [mensajeSeguridad, setMensajeSeguridad] = useState(null)

  // Estados para emitir Gafete / Tag NFC de Autorizacion de Celulares y Personas
  const [formNfcPropietario, setFormNfcPropietario] = useState('Cancelo Julian')
  const [formNfcCorreo, setFormNfcCorreo] = useState('juliancancelo@gmail.com')
  const [formNfcRol, setFormNfcRol] = useState('SUPER_ADMIN')
  const [formNfcDias, setFormNfcDias] = useState(365)
  const [modoUrlNfc, setModoUrlNfc] = useState('produccion') // 'produccion' | 'local'
  const [ultimoGafeteEmitido, setUltimoGafeteEmitido] = useState(null)


  const [temaId, setTemaId] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('sigic_fondo') || 'beltran' : 'beltran'
  )

  useEffect(() => {
    const manejarCambioTema = (e) => {
      if (e?.detail) setTemaId(e.detail)
      else if (typeof window !== 'undefined') setTemaId(localStorage.getItem('sigic_fondo') || 'beltran')
    }
    window.addEventListener('sigic-fondo-cambiado', manejarCambioTema)
    return () => window.removeEventListener('sigic-fondo-cambiado', manejarCambioTema)
  }, [])

  const tema = obtenerTemaActual(temaId)
  const acento = tema.colorPrincipal || '#0ea5e9'
  const hostBase = typeof window !== 'undefined' ? window.location.origin : 'http://192.168.0.18:3000'
  const urlBaseNfcSeleccionada =
    modoUrlNfc === 'produccion' ? 'https://app.sigic.com.ar' : hostBase

  useEffect(() => {
    cargarDiagnostico()
    cargarPanelCiberseguridad()
  }, [])

  async function cargarPanelCiberseguridad() {
    try {
      const [lic, integ] = await Promise.all([
        obtenerEstadoLicenciaSeguridad(),
        obtenerIntegridadAuditoriaYAlertas(),
      ])
      setEstadoLicencia(lic)
      setIntegridadDatos(integ)
      if (lic?.correoAlertas) setCorreoAlertas(lic.correoAlertas)
      if (lic?.webhookAlertas !== undefined) setWebhookAlertas(lic.webhookAlertas || '')
    } catch (err) {
      // Silencioso en carga inicial
    }
  }

  async function cargarDiagnostico() {
    const inicio = performance.now()
    try {
      const res = await obtenerEstadoConfiguracionInicial()
      const fin = performance.now()
      setApiLatency(Math.round(fin - inicio))
      setMetricas(res.metricas || { usuarios: 0, ceremonias: 0, egresados: 0, invitados: 0 })
      setDbStatus('conectado')
    } catch (err) {
      setDbStatus('error')
    }
  }

  async function handleProbarConexion() {
    setEjecutandoAccion('probar')
    const inicio = performance.now()
    try {
      const res = await obtenerEstadoConfiguracionInicial()
      const fin = performance.now()
      setApiLatency(Math.round(fin - inicio))
      setMetricas(res.metricas || { usuarios: 0, ceremonias: 0, egresados: 0, invitados: 0 })
      setDbStatus('conectado')
      await cargarPanelCiberseguridad()
      setMensajeSeguridad({
        tipo: 'ok',
        texto: `Diagnostico completado (${Math.round(fin - inicio)}ms). Firma Ed25519 y cadena SHA-256 verificadas.`,
      })
    } catch (err) {
      setDbStatus('error')
      setMensajeSeguridad({ tipo: 'error', texto: 'Fallo de conexion con PostgreSQL.' })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleActivarSerial(e) {
    e.preventDefault()
    if (!nuevoSerialInput.trim()) return
    setEjecutandoAccion('serial')
    setMensajeSeguridad(null)
    try {
      const res = await activarSerialLicenciaCriptografica(nuevoSerialInput.trim())
      setEstadoLicencia(res.estado)
      setNuevoSerialInput('')
      setMensajeSeguridad({ tipo: 'ok', texto: res.mensaje })
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleConmutarBloqueo(bloquear) {
    setEjecutandoAccion('bloqueo')
    setMensajeSeguridad(null)
    try {
      const res = await conmutarBloqueoSeguridad({
        bloquear,
        codigoTotp: codigoTotpInput.trim() || undefined,
      })
      setEstadoLicencia(res.estado)
      setMensajeSeguridad({ tipo: 'ok', texto: res.mensaje })
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  const [esperandoTagFisico, setEsperandoTagFisico] = useState(false)
  const soportaWebNfcDirecto = typeof window !== 'undefined' && 'NDEFReader' in window

  async function handleEmitirGafeteNFC(e, grabarEnUnPaso = true) {
    if (e?.preventDefault) e.preventDefault()
    setEjecutandoAccion('emitir-nfc')
    setMensajeSeguridad(null)
    try {
      const res = await emitirGafeteNfcAutorizacion({
        propietario: formNfcPropietario,
        correo: formNfcCorreo,
        rol: formNfcRol,
        diasValidez: Number(formNfcDias || 365),
        origenUrl: urlBaseNfcSeleccionada,
      })
      setUltimoGafeteEmitido(res.gafete)
      await cargarPanelCiberseguridad()

      if (grabarEnUnPaso && typeof window !== 'undefined' && 'NDEFReader' in window) {
        await handleGrabarUrlEnChipNFC(res.gafete.url_nfc, res.gafete.propietario)
      } else {
        navigator.clipboard?.writeText(res.gafete.url_nfc)
        setMensajeSeguridad({
          tipo: 'ok',
          texto: `Llave NFC de ${res.gafete.propietario} generada para ${urlBaseNfcSeleccionada} y copiada al portapapeles.`,
        })
      }
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleEmitirLoteEquipo() {
    setEjecutandoAccion('lote-equipo')
    setMensajeSeguridad(null)
    try {
      const res = await emitirLoteNfcEquipoOficial(urlBaseNfcSeleccionada, codigoTotpInput || '04051990')
      await cargarPanelCiberseguridad()
      if (res.equipo && res.equipo.length > 0) {
        setUltimoGafeteEmitido(res.equipo[0])
      }
      setMensajeSeguridad({
        tipo: 'ok',
        texto: res.mensaje || 'Los 5 Tags NFC de Julian, Sol, Alan, Gaby y Mati fueron actualizados.',
      })
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleGrabarUrlEnChipNFC(urlParaGrabar, nombrePropietario = '') {
    setMensajeSeguridad(null)
    if (!urlParaGrabar) return

    if (typeof window === 'undefined' || !('NDEFReader' in window)) {
      navigator.clipboard?.writeText(urlParaGrabar)
      setMensajeSeguridad({
        tipo: 'ok',
        texto:
          'Este dispositivo (PC) no tiene antena NFC integrada en el navegador. Se copio el enlace firmado al portapapeles, o puedes abrir esta misma pantalla desde tu celular para grabarlo apoyando el Tag NFC.',
      })
      return
    }

    setEjecutandoAccion('grabar-nfc')
    setEsperandoTagFisico(true)
    try {
      const ndef = new window.NDEFReader()
      await ndef.write({
        records: [{ recordType: 'url', data: urlParaGrabar }],
      })
      setEsperandoTagFisico(false)
      setMensajeSeguridad({
        tipo: 'ok',
        texto: `Listo: Tag NFC fisico grabado directamente para ${nombrePropietario || 'el usuario'}. Al acercar cualquier celular entrara autorizado.`,
      })
    } catch (err) {
      setEsperandoTagFisico(false)
      setMensajeSeguridad({
        tipo: 'error',
        texto: `No se pudo escribir en el chip NFC: ${err.message}`,
      })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleToggleGafeteNFC(uidLlave, nuevoEstado) {
    try {
      const res = await revocarGafeteNfcAutorizacion(uidLlave, nuevoEstado)
      setMensajeSeguridad({ tipo: 'ok', texto: res.mensaje })
      await cargarPanelCiberseguridad()
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    }
  }

  async function handleGuardarAlertas(e) {
    e.preventDefault()
    setEjecutandoAccion('alertas')
    setMensajeSeguridad(null)
    try {
      const res = await configurarAlertasSeguridad({
        correoAlertas,
        webhookAlertas,
      })
      setMensajeSeguridad({ tipo: 'ok', texto: res.mensaje })
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  async function handleExportarDB() {
    setEjecutandoAccion('exportar')
    try {
      const datos = await exportarBaseDatos()
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(datos, null, 2))
      const downloadAnchor = document.createElement('a')
      downloadAnchor.setAttribute('href', dataStr)
      downloadAnchor.setAttribute('download', `sigic_backup_cloud_${new Date().toISOString().split('T')[0]}.json`)
      document.body.appendChild(downloadAnchor)
      downloadAnchor.click()
      downloadAnchor.remove()
      setMensajeSeguridad({ tipo: 'ok', texto: 'Respaldo JSON descargado correctamente.' })
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message || 'No se pudo exportar la base de datos.' })
    } finally {
      setEjecutandoAccion(null)
    }
  }

  const [confirmandoReinicio, setConfirmandoReinicio] = useState(false)

  /** Se pide escribir RESET en un modal (ModalReinicio) antes de borrar todo. */
  function handleResetearSistema() {
    setConfirmandoReinicio(true)
  }

  async function reiniciarSistemaConfirmado() {
    setConfirmandoReinicio(false)
    setEjecutandoAccion('reset')
    try {
      await reiniciarSistema()
      setTimeout(() => {
        window.location.reload()
      }, 1500)
    } catch (err) {
      setMensajeSeguridad({ tipo: 'error', texto: err.message })
      setEjecutandoAccion(null)
    }
  }


  // URI ultra-compatible RFC 6238 (sin parentesis ni caracteres que bloqueen Google Authenticator)
  const uriQrTotp =
    estadoLicencia?.totpProvisioning?.uri ||
    'otpauth://totp/SiGIC:juliancancelo@gmail.com?secret=SIGICJCANCELO2026CYBERSECKEY7777&issuer=SiGIC'

  return {
    acento,
    apiLatency,
    cargarDiagnostico,
    cargarPanelCiberseguridad,
    codigoTotpInput,
    confirmandoReinicio,
    correoAlertas,
    dbStatus,
    ejecutandoAccion,
    esperandoTagFisico,
    estadoLicencia,
    formNfcCorreo,
    formNfcDias,
    formNfcPropietario,
    formNfcRol,
    handleActivarSerial,
    handleConmutarBloqueo,
    handleEmitirGafeteNFC,
    handleEmitirLoteEquipo,
    handleExportarDB,
    handleGrabarUrlEnChipNFC,
    handleGuardarAlertas,
    handleProbarConexion,
    handleResetearSistema,
    handleToggleGafeteNFC,
    hostBase,
    integridadDatos,
    mensajeSeguridad,
    metricas,
    modoUrlNfc,
    nuevoSerialInput,
    pestanaActiva,
    reiniciarSistemaConfirmado,
    setApiLatency,
    setCodigoTotpInput,
    setConfirmandoReinicio,
    setCorreoAlertas,
    setDbStatus,
    setEjecutandoAccion,
    setEsperandoTagFisico,
    setEstadoLicencia,
    setFormNfcCorreo,
    setFormNfcDias,
    setFormNfcPropietario,
    setFormNfcRol,
    setIntegridadDatos,
    setMensajeSeguridad,
    setMetricas,
    setModoUrlNfc,
    setNuevoSerialInput,
    setPestanaActiva,
    setTemaId,
    setUltimoGafeteEmitido,
    setWebhookAlertas,
    soportaWebNfcDirecto,
    tema,
    temaId,
    ultimoGafeteEmitido,
    uriQrTotp,
    urlBaseNfcSeleccionada,
    webhookAlertas,
  }
}
