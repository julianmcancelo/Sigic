/**
 * Lecturas iniciales de la URL y del almacenamiento del navegador que usa App.jsx
 * para arrancar. Cada una devuelve un valor por defecto cuando se ejecuta en el servidor.
 */
import { guardarTokenSesion } from '@/cliente/api/base'
import { normalizarCorreoInstitucional } from '@/compartido/datos/correo'

const enNavegador = () => typeof window !== 'undefined'
const parametros = () => new URLSearchParams(window.location.search)

/** Token de invitación que llega en el enlace (`?token=`). */
export function leerTokenInvitacion() {
  return enNavegador() ? parametros().get('token') : null
}

/** Desafío para iniciar sesión con QR/NFC desde el celular. */
export function leerDesafioQrNfc() {
  if (!enNavegador()) return null
  const params = parametros()
  return params.get('qr_nfc') || params.get('challenge') || null
}

/** Vista previa del administrador (no entra como graduado real). */
export function leerModoPreview() {
  if (!enNavegador()) return false
  const params = parametros()
  return params.get('vista') === 'preview' ||
    params.get('admin_preview') === '1' ||
    Boolean(sessionStorage.getItem('sigic_admin_preview'))
}

/** ¿Hay sesión de personal? También acepta `?admin_token=` y lo guarda. */
export function leerSesionAdminInicial() {
  if (!enNavegador()) return false
  const adminToken = parametros().get('admin_token')
  if (adminToken) {
    guardarTokenSesion(adminToken)
    localStorage.setItem('sesion_admin', 'true')
    return true
  }
  return localStorage.getItem('sesion_admin') === 'true'
}

/** Usuario del personal guardado, con el correo pasado al dominio actual. */
export function leerUsuarioAdminInicial() {
  if (!enNavegador()) return { nombre: '', correo: '' }
  const usuario = JSON.parse(localStorage.getItem('admin_user') || 'null')
  if (usuario?.correo) {
    const actualizado = { ...usuario, correo: normalizarCorreoInstitucional(usuario.correo) }
    localStorage.setItem('admin_user', JSON.stringify(actualizado))
    return actualizado
  }
  return usuario ?? { nombre: '', correo: '' }
}

/** ¿Hay sesión de graduado (o una vista previa del administrador)? */
export function leerSesionGraduadoInicial() {
  if (!enNavegador()) return false
  return localStorage.getItem('sesion_graduado') === 'true' || Boolean(sessionStorage.getItem('preview_graduado_usuario'))
}

/** Graduado guardado, o el de la vista previa si existe. */
export function leerUsuarioGraduadoInicial() {
  if (!enNavegador()) return null
  const preview = sessionStorage.getItem('preview_graduado_usuario')
  if (preview) {
    try { return JSON.parse(preview) } catch (_) { /* se ignora y se usa el guardado */ }
  }
  return JSON.parse(localStorage.getItem('graduado_usuario') || 'null')
}

/** Sección que se abre al entrar: `?modulo=`, o el control de ingreso para portería y seguridad. */
export function leerPantallaAdminInicial() {
  if (enNavegador()) {
    const moduloSolicitado = parametros().get('modulo')
    if (moduloSolicitado && /^[a-z-]+$/.test(moduloSolicitado)) {
      return moduloSolicitado
    }
    try {
      const usuario = JSON.parse(localStorage.getItem('admin_user') || 'null')
      if (usuario && (usuario.rol === 'PORTERIA' || usuario.rol === 'SEGURIDAD')) {
        return 'control-ingreso'
      }
    } catch {
      // Dato guardado ilegible: se abre la pantalla de bienvenida.
    }
  }
  return 'bienvenida'
}

/** Pantalla de acceso que pide la dirección (`/admin`, `/graduado`, `/manual`, `/landing`…). */
export function leerVistaLoginInicial() {
  if (!enNavegador()) return null
  const ruta = window.location.pathname
  if (ruta === '/landing' || ruta === '/evento' || ruta === '/nerd' || parametros().get('vista') === 'landing') return 'landing'
  if (ruta === '/manual') return 'manual'
  if (ruta === '/admin') {
    return localStorage.getItem('acceso_directo_admin') === 'false' ? null : 'admin'
  }
  if (ruta === '/egresado' || ruta === '/graduado' || ruta === '/carga') return 'graduado'
  return null
}

