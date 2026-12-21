import { useEffect, useState } from 'react'
import { DURACION_PASO } from '@/modulos/acceso/datos/guiasAcceso'

const TIC = 100

function prefiereQuieto() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * Reloj de la guía animada: qué paso se ve y cuánto avanzó (0 a 1).
 * Con el mouse encima no pasa al paso siguiente y no avanza sola si la persona pidió «reducir movimiento».
 */
export function useGuiaAnimada(cantidad) {
  const [reloj, setReloj] = useState({ escena: 0, transcurrido: 0 })
  const { escena, transcurrido } = reloj
  const [pausada, setPausada] = useState(false)
  const [quieta, setQuieta] = useState(prefiereQuieto)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
    const alCambiar = () => setQuieta(consulta.matches)
    consulta.addEventListener?.('change', alCambiar)
    return () => consulta.removeEventListener?.('change', alCambiar)
  }, [])

  useEffect(() => {
    if (quieta) return undefined
    // En pausa la escena termina de animarse, pero no pasa a la siguiente.
    const intervalo = window.setInterval(() => {
      setReloj((r) => {
        if (r.transcurrido + TIC < DURACION_PASO) return { escena: r.escena, transcurrido: r.transcurrido + TIC }
        if (pausada) return r
        return { escena: (r.escena + 1) % cantidad, transcurrido: 0 }
      })
    }, TIC)
    return () => window.clearInterval(intervalo)
  }, [pausada, quieta, cantidad])

  return {
    escena,
    // Con «reducir movimiento» cada escena se muestra completa.
    progreso: quieta ? 1 : Math.min(1, transcurrido / DURACION_PASO),
    pausada,
    quieta,
    pausar: () => setPausada(true),
    seguir: () => setPausada(false),
    ir: (indice) => setReloj({ escena: indice, transcurrido: 0 }),
  }
}
