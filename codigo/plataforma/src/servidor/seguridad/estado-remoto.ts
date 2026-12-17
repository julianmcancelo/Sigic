// Consulta el estado remoto centralizado en https://sigic.com.ar/estado.json.
// Política fail-open: ante falta de conexión, timeout o JSON inválido no bloquea.

export interface ResultadoEstadoRemoto {
  bloqueado: boolean;
  titulo: string;
  mensaje: string;
  consultadoEn: number;
}

const URL_POR_DEFECTO = 'https://sigic.com.ar/estado.json';
const TTL_CACHE_MS = 60_000;
const TIMEOUT_MS = 3_000;

let cacheEstado: { canal: string; expiraEn: number; valor: ResultadoEstadoRemoto } | null = null;

export function limpiarCacheEstadoRemoto() {
  cacheEstado = null;
}

export async function consultarEstadoRemoto(
  canal: 'web' | 'movil' = 'web',
  forzarSinCache = false
): Promise<ResultadoEstadoRemoto> {
  const ahora = Date.now();
  if (!forzarSinCache && cacheEstado && cacheEstado.canal === canal && cacheEstado.expiraEn > ahora) {
    return cacheEstado.valor;
  }

  const url = (process.env.SIGIC_ESTADO_REMOTO_URL || URL_POR_DEFECTO).trim();
  const vacio: ResultadoEstadoRemoto = {
    bloqueado: false,
    titulo: '',
    mensaje: '',
    consultadoEn: ahora,
  };

  if (!url) return vacio;

  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return vacio;

    const datos = await res.json();
    const global = datos?.global || {};
    const especifico = datos?.[canal] || {};

    const bloqueado = Boolean(global.bloqueado) || Boolean(especifico.bloqueado);
    const titulo = String(especifico.titulo || global.titulo || 'Sistema en pausa').trim();
    const mensaje = String(
      especifico.mensaje ||
        global.mensaje ||
        'Esta instalación fue deshabilitada temporalmente por el administrador.'
    ).trim();

    const resultado: ResultadoEstadoRemoto = {
      bloqueado,
      titulo,
      mensaje,
      consultadoEn: ahora,
    };
    cacheEstado = { canal, expiraEn: ahora + TTL_CACHE_MS, valor: resultado };
    return resultado;
  } catch {
    // Fail-open: en entornos offline o sin acceso a sigic.com.ar nunca interrumpe la operación.
    return vacio;
  }
}
