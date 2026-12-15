'use client'

import { useEffect, useMemo, useState } from 'react'
import { SECCIONES, normalizar, textoDeSeccion } from '../datos/secciones'

const INDICE_BUSQUEDA = SECCIONES.map((s) => ({ id: s.id, texto: normalizar(textoDeSeccion(s)) }))

/** Tema elegido, búsqueda y dirección pública del manual (para la credencial con QR). */
export function useManual() {
  const [busqueda, setBusqueda] = useState('')
  const [activa, setActiva] = useState(SECCIONES[0].id)
  const [urlManual, setUrlManual] = useState('https://app.sigic.com.ar/manual')

  useEffect(() => {
    const origen = window.location.origin || ''
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sólo se conoce en el navegador
    if (origen && !origen.includes('sigic.com.ar')) setUrlManual(`${origen}/manual`)
  }, [])

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim())
    if (!q) return SECCIONES
    const ids = new Set(INDICE_BUSQUEDA.filter((s) => s.texto.includes(q)).map((s) => s.id))
    return SECCIONES.filter((s) => ids.has(s.id))
  }, [busqueda])

  const seccion = visibles.find((s) => s.id === activa) || visibles[0] || null
  const posicion = seccion ? SECCIONES.findIndex((s) => s.id === seccion.id) : -1
  const iVisible = seccion ? visibles.findIndex((s) => s.id === seccion.id) : -1

  const elegir = (id) => {
    setActiva(id)
    document.getElementById('manual-contenido')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return {
    busqueda, setBusqueda, visibles, seccion, numero: posicion + 1, urlManual, elegir,
    anterior: iVisible > 0 ? visibles[iVisible - 1] : null,
    siguiente: iVisible >= 0 && iVisible < visibles.length - 1 ? visibles[iVisible + 1] : null,
  }
}
