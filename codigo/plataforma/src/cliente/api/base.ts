// Base común del cliente HTTP: token de sesión, cabeceras y pedidos sin duplicar.

/** Prefijo de todas las rutas de la API (mismo origen). */
export const BASE_API = '/api';

const CLAVE_TOKEN = 'sigic_token';

export function guardarTokenSesion(token: string) {
  if (token && typeof window !== 'undefined') {
    sessionStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_TOKEN, token);
  }
}

export function limpiarTokenSesion() {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_TOKEN);
  }
}

export function obtenerTokenSesion() {
  if (typeof window === 'undefined') return '';
  const tokenSesion = sessionStorage.getItem(CLAVE_TOKEN) || '';
  if (tokenSesion) return tokenSesion;

  // Si no está en sessionStorage (nueva pestaña o reinicio de navegador), recuperar de localStorage
  const tokenLocal = localStorage.getItem(CLAVE_TOKEN) || '';
  if (tokenLocal) {
    sessionStorage.setItem(CLAVE_TOKEN, tokenLocal);
    return tokenLocal;
  }
  return '';
}

const peticionesEnVuelo = new Map<string, Promise<Response>>();

/**
 * Realiza peticiones HTTP deduplicando llamadas GET concurrentes
 * hacia la misma URL y con el mismo token.
 */
export async function pedidoSinDuplicar(url: string, opciones?: RequestInit): Promise<Response> {
  const metodo = opciones?.method ? opciones.method.toUpperCase() : 'GET';
  if (metodo !== 'GET') {
    return fetch(url, opciones);
  }

  const clave = `${url}_${obtenerTokenSesion()}`;
  if (peticionesEnVuelo.has(clave)) {
    return peticionesEnVuelo.get(clave)!.then(res => res.clone());
  }

  const promesa = fetch(url, opciones).finally(() => {
    peticionesEnVuelo.delete(clave);
  });

  peticionesEnVuelo.set(clave, promesa);
  return promesa.then(res => res.clone());
}

export function cabeceras() {
  const token = obtenerTokenSesion();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}
