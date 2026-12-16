'use client'

import { useEffect, useMemo, useState } from 'react'
import { SECCIONES, normalizar, textoDeSeccion } from '../datos/secciones'
import { fragmentoAlrededor } from '../datos/etapas'

const CLAVE_VISTOS = 'sigic_manual_vistos'
const TEXTOS = SECCIONES.map((s) => ({ id: s.id, texto: textoDeSeccion(s) }))

function leerVistos() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_VISTOS) || '[]')
    return Array.isArray(guardado) ? guardado : []
  } catch {
    return []
  }
}

/** Tema elegido (o la portada), búsqueda, temas ya leídos y dirección pública del manual (para la credencial con QR). */
export function useManual() {
  const [busqueda, setBusqueda] = useState('')
  const [activa, setActiva] = useState(null) // null = portada
  const [vistos, setVistos] = useState([])
  const [urlManual, setUrlManual] = useState('https://app.sigic.com.ar/manual')

  useEffect(() => {
    const origen = window.location.origin || ''
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sólo se conoce en el navegador
    if (origen && !origen.includes('sigic.com.ar')) setUrlManual(`${origen}/manual`)
    setVistos(leerVistos())
  }, [])

  const q = normalizar(busqueda.trim())

  const resultados = useMemo(() => {
    if (!q) return []
    return TEXTOS.filter((t) => normalizar(t.texto).includes(q)).map((t) => ({
      seccion: SECCIONES.find((s) => s.id === t.id),
      fragmento: fragmentoAlrededor(t.texto, q, normalizar),
    }))
  }, [q])

  const seccion = activa ? SECCIONES.find((s) => s.id === activa) || null : null
  const posicion = seccion ? SECCIONES.findIndex((s) => s.id === seccion.id) : -1

  const elegir = (id) => {
    setBusqueda('')
    setActiva(id)
    if (id) {
      setVistos((previos) => {
        if (previos.includes(id)) return previos
        const nuevos = [...previos, id]
        try { localStorage.setItem(CLAVE_VISTOS, JSON.stringify(nuevos)) } catch { /* sin almacenamiento */ }
        return nuevos
      })
    }
    document.getElementById('manual-contenido')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const reiniciarAvance = () => {
    setVistos([])
    try { localStorage.removeItem(CLAVE_VISTOS) } catch { /* sin almacenamiento */ }
  }

  return {
    busqueda, setBusqueda, buscando: q.length > 0, resultados, seccion, numero: posicion + 1,
    urlManual, elegir, vistos, reiniciarAvance,
    anterior: posicion > 0 ? SECCIONES[posicion - 1] : null,
    siguiente: posicion >= 0 && posicion < SECCIONES.length - 1 ? SECCIONES[posicion + 1] : null,
  }
}
