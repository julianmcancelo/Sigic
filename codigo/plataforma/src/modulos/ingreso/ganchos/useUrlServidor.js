import { useState, useEffect } from 'react'
import { obtenerRedLocal } from '@/cliente/api/ajustes'
import { reproducirSonido } from '@/modulos/ingreso/datos/sonidos'
import { urlApiParaIp } from '@/modulos/ingreso/datos/constantes'

const esLocalhost = () => typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)

/**
 * URL de la API que se pone en los QR para los celulares. Si la página se abrió
 * en localhost, propone la IP de la red local que detecta el servidor, porque
 * un celular no puede llegar a «localhost». Incluye una prueba de conexión.
 */
export function useUrlServidor() {
  const [urlServidor, setUrlServidor] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/api` : 'https://app.sigic.com.ar/api',
  )
  const [redLocal, setRedLocal] = useState(null)
  const [estadoPrueba, setEstadoPrueba] = useState('inactivo') // inactivo | probando | ok | error
  const [latencia, setLatencia] = useState(null)

  useEffect(() => {
    async function cargarRedLocal() {
      try {
        const datos = await obtenerRedLocal()
        if (!datos || !datos.ok) return
        setRedLocal(datos)
        if (esLocalhost() && datos.ipRecomendada && datos.ipRecomendada !== '127.0.0.1') {
          const puerto = window.location.port || datos.puerto || '3000'
          setUrlServidor(`http://${datos.ipRecomendada}:${puerto}/api`)
        }
      } catch (e) {
        console.warn('No se pudo detectar red local:', e)
      }
    }
    cargarRedLocal()
  }, [])

  async function probarConexion() {
    setEstadoPrueba('probando')
    const inicio = Date.now()
    try {
      const destino = urlServidor.endsWith('/api') ? `${urlServidor}/estado` : urlServidor
      const res = await fetch(destino, { method: 'GET', cache: 'no-store' })
      setLatencia(Date.now() - inicio)
      setEstadoPrueba(res.ok ? 'ok' : 'error')
      reproducirSonido(res.ok ? 'exito' : 'advertencia')
    } catch {
      setEstadoPrueba('error')
      setLatencia(null)
      reproducirSonido('advertencia')
    }
    setTimeout(() => setEstadoPrueba('inactivo'), 4500)
  }

  function usarOrigenActual() {
    const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
    setUrlServidor(`${base}/api`)
  }

  /** IPs de esta computadora que informa el servidor, ya armadas como URL de API. */
  const ipsSugeridas = (redLocal?.interfaces?.length
    ? redLocal.interfaces.map((i) => ({ ip: i.ip, recomendada: Boolean(i.recomendada) }))
    : (redLocal?.direcciones || []).map((ip) => ({ ip, recomendada: false }))
  ).map((i) => ({ ...i, url: urlApiParaIp(i.ip) }))

  return {
    urlServidor, setUrlServidor, usarOrigenActual, ipsSugeridas,
    ipRecomendada: redLocal?.ipRecomendada,
    estadoPrueba, latencia, probarConexion,
  }
}
