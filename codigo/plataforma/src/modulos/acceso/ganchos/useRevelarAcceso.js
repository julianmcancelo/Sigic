import { useEffect, useRef, useState } from 'react'
import { animarPolvo } from '@/modulos/acceso/efectos/polvoChasquido'

const CLICS_PARA_REVELAR = 5
const DURACION_CHASQUIDO = 1600 // ms, igual que la animación CSS

/**
 * Muestra el menú de acceso cuando el sistema no lo oculta, o tras 5 clics en el logo
 * (con la animación de desintegración).
 */
export function useRevelarAcceso(accesoOculto) {
  const [clics, setClics] = useState(0)
  const [chasquido, setChasquido] = useState(false)
  const [revelado, setRevelado] = useState(accesoOculto === false)
  const canvasRef = useRef(null)

  // El ajuste puede llegar después del primer render.
  const [ocultoAnterior, setOcultoAnterior] = useState(accesoOculto)
  if (ocultoAnterior !== accesoOculto) {
    setOcultoAnterior(accesoOculto)
    if (accesoOculto === false) setRevelado(true)
  }

  function tocarLogo() {
    if (revelado || chasquido) return
    const nuevos = clics + 1
    if (nuevos < CLICS_PARA_REVELAR) {
      setClics(nuevos)
      return
    }
    setChasquido(true)
    setTimeout(() => {
      setChasquido(false)
      setRevelado(true)
    }, DURACION_CHASQUIDO)
  }

  useEffect(() => {
    if (!chasquido || !canvasRef.current) return undefined
    return animarPolvo(canvasRef.current)
  }, [chasquido])

  return { clics, chasquido, revelado, canvasRef, tocarLogo, ocultar: () => setRevelado(false) }
}
