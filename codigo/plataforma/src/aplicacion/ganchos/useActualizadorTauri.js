import { useEffect } from 'react'

/**
 * Sólo en la app instalada (Tauri): busca una actualización al abrir, pregunta si se
 * instala y, si se acepta, la descarga. En el navegador no hace nada.
 */
export function useActualizadorTauri() {
  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return
    import('@tauri-apps/plugin-updater').then(async ({ check }) => {
      const actualizacion = await check()
      if (!actualizacion || !window.confirm(`Hay una actualización de SiGIC Escritorio disponible (${actualizacion.version}).\n\n¿Deseás descargarla e instalarla ahora?`)) return
      await actualizacion.downloadAndInstall()
    }).catch(() => {})
  }, [])
}
