/**
 * App de portería (Flutter): enlaces de descarga. La usan Ingreso y Portería.
 * Los releases de la app se publican en GitHub con la etiqueta «apk-v…» y el
 * archivo «SiGIC-Porteria.apk». La versión exacta la averigua en vivo
 * useUltimaVersionApp (compartido/ganchos); estos son los valores de respaldo.
 */
export const REPOSITORIO_APP = 'julianmcancelo/Sigic'
export const NOMBRE_ARCHIVO_APK = 'SiGIC-Porteria.apk'
export const URL_GITHUB_RELEASES = `https://github.com/${REPOSITORIO_APP}/releases`
/** GitHub redirige este enlace al último release publicado: nunca queda viejo. */
export const URL_APK_OFICIAL = `https://github.com/${REPOSITORIO_APP}/releases/latest/download/${NOMBRE_ARCHIVO_APK}`
