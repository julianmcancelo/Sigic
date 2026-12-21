import { useCallback, useState } from 'react'

/**
 * Decide si se muestra la animación de entrada encima de todo.
 * Se muestra sólo si la app arranca cargando y todavía no se vio en esta sesión del navegador.
 * Cuando termina de cargar sigue visible hasta que la animación de salida avisa.
 */
export function useCapaCargaInicial(cargando, yaMostroSplash) {
  const [visible, setVisible] = useState(() => cargando && !yaMostroSplash)
  const alSalir = useCallback(() => setVisible(false), [])
  return { visible, terminado: !cargando, alSalir }
}
