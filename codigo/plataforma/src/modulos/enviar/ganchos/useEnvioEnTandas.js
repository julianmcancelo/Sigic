import { useRef, useState } from 'react'
import { enviarTanda } from '@/cliente/api/comunicados'
import { enTandas } from '../datos/enviar'

/**
 * Manda el correo a una lista, de a pocos, y lleva la cuenta.
 * estado: null (sin empezar) | 'enviando' | 'frenado' | 'terminado'.
 */
export function useEnvioEnTandas() {
  const [estado, setEstado] = useState(null)
  const [total, setTotal] = useState(0)
  const [enviados, setEnviados] = useState(0)
  const [fallidos, setFallidos] = useState([])
  const frenar = useRef(false)
  const ultimo = useRef(null)

  async function mandar(lista, { ceremoniaId, asunto, mensaje }) {
    frenar.current = false
    ultimo.current = { ceremoniaId, asunto, mensaje }
    setEstado('enviando')
    const porClave = new Map(lista.map((d) => [`${d.tipo}:${d.id}`, d]))
    for (const tanda of enTandas(lista)) {
      if (frenar.current) { setEstado('frenado'); return }
      try {
        const { resultados = [] } = await enviarTanda({ ceremoniaId, asunto, mensaje, destinatarios: tanda.map(({ tipo, id }) => ({ tipo, id })) })
        const mal = resultados.filter((r) => !r.ok).map((r) => ({ ...porClave.get(`${r.tipo}:${r.id}`), motivo: r.error }))
        setEnviados((n) => n + resultados.filter((r) => r.ok).length)
        setFallidos((f) => [...f, ...mal])
      } catch (e) {
        setFallidos((f) => [...f, ...tanda.map((d) => ({ ...d, motivo: e.message || 'No se pudo mandar.' }))])
      }
    }
    setEstado('terminado')
  }

  function empezar(lista, datos) {
    setTotal(lista.length)
    setEnviados(0)
    setFallidos([])
    return mandar(lista, datos)
  }

  function reintentar() {
    const otraVez = fallidos.filter((f) => f.id)
    setFallidos([])
    return mandar(otraVez, ultimo.current)
  }

  function cerrar() {
    setEstado(null)
  }

  return { estado, total, enviados, fallidos, empezar, reintentar, frenar: () => { frenar.current = true }, cerrar }
}
