import { useEffect, useState } from 'react'
import { BASE_API, cabeceras } from '@/cliente/api/base'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { obtenerGraduados } from '@/cliente/api/graduados'
import { obtenerInvitados } from '@/cliente/api/invitados'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'

async function pedirEnvio(id) {
  const res = await fetch(`${BASE_API}/egresados/${id}/enviar-credencial`, { method: 'POST', headers: cabeceras() })
  const datos = await res.json()
  if (!res.ok || !datos.ok) throw new Error(datos.error || 'No se pudo enviar la credencial.')
}

const marcarEnviado = (g) => ({ ...g, credencial_enviada_en: new Date().toISOString(), credencial_envios_count: (g.credencial_envios_count || 0) + 1 })

/** Graduados e invitados de la ceremonia, y el envío de credenciales (de a uno o varios). */
export function useCredenciales(ceremoniaInicial) {
  const [ceremonia, setCeremonia] = useState(ceremoniaInicial || null)
  const [graduados, setGraduados] = useState([])
  const [invitados, setInvitados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [enviandoId, setEnviandoId] = useState(null)
  const [progreso, setProgreso] = useState(null) // { actual, total, nombre }
  const [mensaje, setMensaje] = useState(null)

  async function cargar() {
    setCargando(true)
    try {
      const activa = ceremoniaInicial || await obtenerCeremoniaActiva().catch(() => null)
      setCeremonia(activa)
      const [g, i] = await Promise.all([obtenerGraduados(activa?.id).catch(() => []), obtenerInvitados(activa?.id).catch(() => [])])
      setGraduados(g)
      setInvitados(i)
    } catch (e) {
      console.warn('No se pudieron cargar las credenciales:', e)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [ceremoniaInicial]) // eslint-disable-line react-hooks/exhaustive-deps
  useSincronizacion(['EGRESADOS', 'INVITADOS', 'CEREMONIAS'], () => cargar())

  const actualizar = (id) => setGraduados((lista) => lista.map((g) => (g.id === id ? marcarEnviado(g) : g)))

  async function enviar(g) {
    setEnviandoId(g.id)
    try {
      await pedirEnvio(g.id)
      actualizar(g.id)
      emitirCambioSincronizacion('EGRESADOS', { id: g.id })
      setMensaje({ tipo: 'exito', texto: `Credencial enviada a ${g.nombre} (${g.correo}).` })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.message || 'No se pudo enviar. Revisá la conexión y probá de nuevo.' })
    } finally {
      setEnviandoId(null)
    }
  }

  async function enviarVarios(lista) {
    let bien = 0
    for (let n = 0; n < lista.length; n++) {
      const g = lista[n]
      setProgreso({ actual: n + 1, total: lista.length, nombre: g.nombre })
      try {
        await pedirEnvio(g.id)
        actualizar(g.id)
        bien++
      } catch {
        // se cuenta abajo como no enviado
      }
      await new Promise((r) => setTimeout(r, 180))
    }
    setProgreso(null)
    emitirCambioSincronizacion('EGRESADOS', { masivo: true })
    const mal = lista.length - bien
    setMensaje(mal
      ? { tipo: 'advertencia', texto: `Se enviaron ${bien} credenciales. ${mal} no salieron: buscalas en «Sin credencial» y probá de nuevo.` }
      : { tipo: 'exito', texto: `Listo: se enviaron las ${bien} credenciales.` })
  }

  return { ceremonia, graduados, invitados, cargando, enviandoId, progreso, mensaje, cerrarMensaje: () => setMensaje(null), enviar, enviarVarios }
}
