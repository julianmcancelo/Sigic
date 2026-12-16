import { useEffect, useMemo, useState } from 'react'
import { obtenerPermisoEnvio, obtenerDestinatarios } from '@/cliente/api/comunicados'
import { obtenerCeremonias, obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { obtenerGraduados } from '@/cliente/api/graduados'
import { carrerasDe } from '../datos/enviar'

/**
 * Estado de la pantalla «Enviar un correo»: permiso, ceremonia, a quién y qué.
 * permiso.estado: cargando | ok | sin-sesion | sin-permiso | error.
 */
export function useEnviarCorreo() {
  const [permiso, setPermiso] = useState({ estado: 'cargando' })
  const [ceremonias, setCeremonias] = useState([])
  const [ceremoniaId, setCeremoniaId] = useState('')
  const [graduadosDe, setGraduadosDe] = useState({ ceremoniaId: null, lista: [] })
  const [grupo, setGrupo] = useState('TODOS')
  const [carrera, setCarrera] = useState('TODAS')
  const [elegidos, setElegidos] = useState([])
  const [resultado, setResultado] = useState({ clave: null, lista: [], sinCorreo: 0, error: null })
  const [asunto, setAsunto] = useState('')
  const [mensaje, setMensaje] = useState('')

  // 1. ¿Puede entrar?
  useEffect(() => {
    let vivo = true
    obtenerPermisoEnvio()
      .then((p) => vivo && setPermiso({ estado: 'ok', nombre: p.nombre, correo: p.correo }))
      .catch((e) => vivo && setPermiso({ estado: e.status === 401 ? 'sin-sesion' : e.status === 403 ? 'sin-permiso' : 'error', error: e.message }))
    return () => { vivo = false }
  }, [])

  // 2. Ceremonias (arranca con la que está en curso).
  useEffect(() => {
    if (permiso.estado !== 'ok') return
    Promise.all([obtenerCeremonias().catch(() => []), obtenerCeremoniaActiva().catch(() => null)]).then(([lista, activa]) => {
      setCeremonias(lista || [])
      setCeremoniaId(String(activa?.id || lista?.[0]?.id || ''))
    })
  }, [permiso.estado])

  // 3. Graduados de la ceremonia (para las carreras y para elegir a mano).
  useEffect(() => {
    if (!ceremoniaId) return
    let vivo = true
    obtenerGraduados(ceremoniaId)
      .then((lista) => (lista || []).filter((g) => String(g.ceremonia_id) === String(ceremoniaId)))
      .catch(() => [])
      .then((lista) => vivo && setGraduadosDe({ ceremoniaId, lista }))
    return () => { vivo = false }
  }, [ceremoniaId])
  const graduados = useMemo(() => (graduadosDe.ceremoniaId === ceremoniaId ? graduadosDe.lista : []), [graduadosDe, ceremoniaId])
  const cargandoGraduados = Boolean(ceremoniaId) && graduadosDe.ceremoniaId !== ceremoniaId

  // 4. Lista final: la arma el servidor (incluye acompañantes y saca correos repetidos).
  const sinElegir = grupo === 'ELEGIDOS' && !elegidos.length
  const clave = ceremoniaId && !sinElegir ? JSON.stringify([ceremoniaId, grupo, carrera, grupo === 'ELEGIDOS' ? elegidos : null]) : null
  useEffect(() => {
    if (!clave) return
    let vivo = true
    const [id, g, c, ids] = JSON.parse(clave)
    const espera = setTimeout(() => {
      obtenerDestinatarios({ ceremoniaId: id, grupo: g, carrera: c, ids: ids || undefined })
        .then((r) => vivo && setResultado({ clave, lista: r.destinatarios || [], sinCorreo: r.sinCorreo || 0, error: null }))
        .catch((e) => vivo && setResultado({ clave, lista: [], sinCorreo: 0, error: e.message }))
    }, g === 'ELEGIDOS' ? 300 : 0)
    return () => { vivo = false; clearTimeout(espera) }
  }, [clave])
  const destinatarios = !clave
    ? { lista: [], sinCorreo: 0, cargando: false, error: null }
    : resultado.clave === clave ? { ...resultado, cargando: false } : { lista: [], sinCorreo: 0, cargando: true, error: null }

  function cambiarCeremonia(id) {
    setCeremoniaId(id)
    setElegidos([])
  }

  const carreras = useMemo(() => carrerasDe(graduados), [graduados])
  const ceremonia = ceremonias.find((c) => String(c.id) === String(ceremoniaId)) || null
  const alternarElegido = (id) => setElegidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  return {
    permiso, ceremonias, ceremonia, ceremoniaId, setCeremoniaId: cambiarCeremonia,
    graduados, cargandoGraduados, carreras,
    grupo, setGrupo, carrera, setCarrera, elegidos, setElegidos, alternarElegido,
    destinatarios, asunto, setAsunto, mensaje, setMensaje,
  }
}
