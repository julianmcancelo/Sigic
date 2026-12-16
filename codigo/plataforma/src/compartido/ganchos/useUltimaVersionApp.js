import { useEffect, useState } from 'react'
import { REPOSITORIO_APP, URL_APK_OFICIAL } from '@/compartido/datos/app-porteria'

const CLAVE_CACHE = 'sigic_ultima_version_app'
const DURACION_CACHE_MS = 60 * 60 * 1000 // 1 hora

const RESPALDO = { url: URL_APK_OFICIAL, version: null, tamano: null, fecha: null }

/** Del listado de releases de GitHub, el último publicado que trae un .apk. */
function elegirUltimoApk(releases) {
  for (const release of releases) {
    if (release.draft || release.prerelease) continue
    const apk = (release.assets || []).find((a) => a.name?.toLowerCase().endsWith('.apk'))
    if (!apk) continue
    return {
      url: apk.browser_download_url,
      version: String(release.tag_name || '').replace(/^apk-v?/i, '').replace(/^v/i, '') || null,
      tamano: apk.size ? `${(apk.size / 1024 / 1024).toFixed(1)} MB` : null,
      fecha: release.published_at || null,
    }
  }
  return null
}

function leerCache() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE_CACHE) || 'null')
    if (guardado && Date.now() - guardado.cuando < DURACION_CACHE_MS) return guardado.datos
  } catch { /* sin cache */ }
  return null
}

/**
 * Última versión publicada de la app de portería: { url, version, tamano, fecha }.
 * Pregunta a GitHub al abrir la pantalla (con 1 h de cache). Mientras tanto, o si
 * GitHub no responde, url es el enlace «latest» de respaldo, que también sirve.
 */
export function useUltimaVersionApp() {
  const [datos, setDatos] = useState(RESPALDO)

  useEffect(() => {
    let cancelado = false
    async function averiguar() {
      const enCache = leerCache()
      if (enCache) {
        if (!cancelado) setDatos(enCache)
        return
      }
      try {
        const res = await fetch(`https://api.github.com/repos/${REPOSITORIO_APP}/releases?per_page=15`, {
          headers: { Accept: 'application/vnd.github+json' },
        })
        if (!res.ok) return
        const ultimo = elegirUltimoApk(await res.json())
        if (!ultimo || cancelado) return
        setDatos(ultimo)
        sessionStorage.setItem(CLAVE_CACHE, JSON.stringify({ cuando: Date.now(), datos: ultimo }))
      } catch {
        // Sin internet o GitHub no responde: queda el enlace de respaldo.
      }
    }
    averiguar()
    return () => { cancelado = true }
  }, [])

  return datos
}
