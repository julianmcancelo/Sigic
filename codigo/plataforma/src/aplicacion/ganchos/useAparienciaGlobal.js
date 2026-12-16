'use client'
import { useState, useEffect } from 'react'
import { aplicarTemaGlobal, obtenerTemaActual, FONDO_POR_DEFECTO } from '@/compartido/datos/fondos-pantalla'

const hayVentana = () => typeof window !== 'undefined'

/**
 * Apariencia global de la aplicación: fondo, cuadrícula y marca de agua.
 * Se mantiene al día escuchando los eventos que disparan los Ajustes.
 */
export function useAparienciaGlobal() {
  const [fondoIdGlobal, setFondoIdGlobal] = useState(() => (hayVentana() ? localStorage.getItem('sigic_fondo') || FONDO_POR_DEFECTO : FONDO_POR_DEFECTO))
  const [cuadriculaActivaGlobal, setCuadriculaActivaGlobal] = useState(() => (hayVentana() ? localStorage.getItem('sigic_cuadricula') !== 'false' : true))
  const [marcaAguaActivaGlobal, setMarcaAguaActivaGlobal] = useState(() => (hayVentana() ? localStorage.getItem('sigic_marca_agua') !== 'false' : true))

  useEffect(() => {
    aplicarTemaGlobal(fondoIdGlobal)

    const alCambiarFondo = (e) => {
      if (e.detail) {
        setFondoIdGlobal(e.detail)
        aplicarTemaGlobal(e.detail)
      }
    }
    const alCambiarCuadricula = (e) => {
      if (typeof e.detail === 'boolean') setCuadriculaActivaGlobal(e.detail)
    }
    const alCambiarMarcaAgua = (e) => {
      if (typeof e.detail === 'boolean') setMarcaAguaActivaGlobal(e.detail)
    }

    window.addEventListener('sigic-fondo-cambiado', alCambiarFondo)
    window.addEventListener('sigic-cuadricula-cambiada', alCambiarCuadricula)
    window.addEventListener('sigic-marca-agua-cambiada', alCambiarMarcaAgua)
    return () => {
      window.removeEventListener('sigic-fondo-cambiado', alCambiarFondo)
      window.removeEventListener('sigic-cuadricula-cambiada', alCambiarCuadricula)
      window.removeEventListener('sigic-marca-agua-cambiada', alCambiarMarcaAgua)
    }
  }, [fondoIdGlobal])

  const temaConfigGlobal = obtenerTemaActual(fondoIdGlobal)

  return { fondoIdGlobal, cuadriculaActivaGlobal, marcaAguaActivaGlobal, temaConfigGlobal }
}
