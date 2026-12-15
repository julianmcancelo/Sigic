/**
 * Modo «escritorio» del panel administrativo: ventanas, barra de tareas, menú de inicio y fondos.
 * Salió de App.jsx sin cambios (BITACORA 27).
 */
import React, { useState, useEffect, useRef } from 'react'
import { Home, ScanLine, Users, GraduationCap, MapPin, BarChart3, Settings, Calendar, CalendarPlus, RefreshCw, Shield, Search, Bell, Wifi, Volume2, ChevronRight, ChevronUp, LayoutGrid, LayoutDashboard, X, Minus, Square, Copy, Sun, Moon, MousePointer2, Activity, Send, Armchair, Award, QrCode, Palette, ExternalLink, Info, BookOpen, ArrowUpCircle } from 'lucide-react'

import { ModalPersonalizarFondo } from '@/compartido/componentes/ModalPersonalizarFondo'
import { ModalAcercaDe } from '@/compartido/componentes/ModalAcercaDe'
import { ModalActualizarSigic } from '@/compartido/componentes/ModalActualizarSigic'
import { SelectorTemaAnimado } from '@/compartido/componentes/SelectorTemaAnimado'

import { MenuInicio } from '@/compartido/componentes/MenuInicio'

// Servicios
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { normalizarCorreoInstitucional } from '@/compartido/datos/correo'

export function EscritorioSigic({ children, pantallaActual, onNavegar, usuario, onCerrarSesion, onCambiarEstiloInterfaz }) {
  // La versión instalada ya tiene ventana y controles nativos: no replicamos un navegador dentro de ella.
  const esAplicacionNativa = typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__)
  const [inicioAbierto, setInicioAbierto] = useState(false)
  const [hora, setHora] = useState(new Date())
  const [tema, setTema] = useState(() => localStorage.getItem('sigic_tema') || 'oscuro')
  const [fondoId, setFondoId] = useState(() => localStorage.getItem('sigic_fondo') || 'beltran')
  const [cuadriculaActiva, setCuadriculaActiva] = useState(() => localStorage.getItem('sigic_cuadricula') !== 'false')
  const [marcaAguaActiva, setMarcaAguaActiva] = useState(() => localStorage.getItem('sigic_marca_agua') !== 'false')
  const [mostrarModalFondo, setMostrarModalFondo] = useState(false)
  const [mostrarModalAcercaDe, setMostrarModalAcercaDe] = useState(false)
  const [mostrarModalActualizarLocal, setMostrarModalActualizarLocal] = useState(false)

  const cambiarFondo = (nuevoFondo) => {
    setFondoId(nuevoFondo)
    localStorage.setItem('sigic_fondo', nuevoFondo)
    window.dispatchEvent(new CustomEvent('sigic-fondo-cambiado', { detail: nuevoFondo }))
    if (nuevoFondo === 'alabaster') {
      setTema('claro')
      localStorage.setItem('sigic_tema', 'claro')
    } else {
      setTema('oscuro')
      localStorage.setItem('sigic_tema', 'oscuro')
    }
  }

  const cambiarCuadricula = (valor) => {
    setCuadriculaActiva(valor)
    localStorage.setItem('sigic_cuadricula', String(valor))
    window.dispatchEvent(new CustomEvent('sigic-cuadricula-cambiada', { detail: valor }))
  }

  const cambiarMarcaAgua = (valor) => {
    setMarcaAguaActiva(valor)
    localStorage.setItem('sigic_marca_agua', String(valor))
    window.dispatchEvent(new CustomEvent('sigic-marca-agua-cambiada', { detail: valor }))
  }

  useEffect(() => {
    const handleFondoEvento = (e) => {
      if (e.detail) setFondoId(e.detail)
    }
    const handleCuadriculaEvento = (e) => {
      if (typeof e.detail === 'boolean') setCuadriculaActiva(e.detail)
    }
    const handleMarcaAguaEvento = (e) => {
      if (typeof e.detail === 'boolean') setMarcaAguaActiva(e.detail)
    }
    window.addEventListener('sigic-fondo-cambiado', handleFondoEvento)
    window.addEventListener('sigic-cuadricula-cambiada', handleCuadriculaEvento)
    window.addEventListener('sigic-marca-agua-cambiada', handleMarcaAguaEvento)
    return () => {
      window.removeEventListener('sigic-fondo-cambiado', handleFondoEvento)
      window.removeEventListener('sigic-cuadricula-cambiada', handleCuadriculaEvento)
      window.removeEventListener('sigic-marca-agua-cambiada', handleMarcaAguaEvento)
    }
  }, [])

  const [menuContextual, setMenuContextual] = useState(null)
  const [mostrarEquipo, setMostrarEquipo] = useState(false)
  const [ceremoniaActiva, setCeremoniaActiva] = useState(null)

  const [ventanasAbiertas, setVentanasAbiertas] = useState(() => {
    return (!pantallaActual || pantallaActual === 'bienvenida') ? [] : [pantallaActual]
  })
  const [contenidoVentanas, setContenidoVentanas] = useState({})
  const [ventanasMinimizadas, setVentanasMinimizadas] = useState([])
  const [ventanasCerrandose, setVentanasCerrandose] = useState([])
  const [disenoVentanas, setDisenoVentanas] = useState({})
  const [arrastrandoVentana, setArrastrandoVentana] = useState(false)
  const [redimensionandoVentana, setRedimensionandoVentana] = useState(false)
  const [zonaAjuste, setZonaAjuste] = useState(null)
  const arrastreRef = useRef(null)
  const redimensionRef = useRef(null)
  const ventanaRef = useRef(null)
  const inicioRef = useRef(null)
  const inicioBotonRef = useRef(null)
  const pantallaAnteriorRef = useRef(null)
  const esAdministrativo = usuario?.rol === 'ADMINISTRATIVO'
  const aplicaciones = [
    { id: 'bienvenida', titulo: 'Inicio', icono: Home, color: 'bg-sky-500', escritorio: true },
    { id: 'gestion-ceremonias', titulo: 'Ceremonias', icono: CalendarPlus, color: 'bg-indigo-500', escritorio: true },
    { id: 'gestion-graduados', titulo: 'Graduados', icono: GraduationCap, color: 'bg-emerald-500', escritorio: true },
    { id: 'convocatoria', titulo: 'Convocatoria', icono: Send, color: 'bg-blue-500', escritorio: true },
    { id: 'preparacion-ceremonia', titulo: 'Preparación', icono: Armchair, color: 'bg-cyan-600', escritorio: true },
    { id: 'despacho-credenciales', titulo: 'Credenciales', icono: QrCode, color: 'bg-blue-600', escritorio: false },
    { id: 'control-ingreso', titulo: 'Acreditación', icono: ScanLine, color: 'bg-amber-500', escritorio: true },
    { id: 'estado-ceremonia', titulo: 'En vivo', icono: Activity, color: 'bg-teal-500', escritorio: true },
    { id: 'panel-reportes', titulo: 'Reportes', icono: BarChart3, color: 'bg-purple-500', escritorio: true },
    { id: 'gestion-profesores', titulo: 'Docentes', icono: Award, color: 'bg-indigo-500', escritorio: false },
    { id: 'gestion-porteria', titulo: 'Portería', icono: Shield, color: 'bg-violet-500', escritorio: false },
    { id: 'ajustes', titulo: 'Ajustes', icono: Settings, color: 'bg-slate-500', escritorio: esAdministrativo },
    { id: 'seleccion-asientos', titulo: 'Anfiteatro', icono: MapPin, color: 'bg-orange-500', escritorio: false },
    { id: 'manual-usuario', titulo: 'Manual de uso', icono: BookOpen, color: 'bg-sky-600', escritorio: true },
    { id: 'actualizar-sigic', titulo: 'Actualizar SiGIC', icono: ArrowUpCircle, color: 'bg-emerald-600', escritorio: true },
    
    { id: 'acerca-de', titulo: 'Acerca de SiGIC', icono: Info, color: 'bg-indigo-600', escritorio: true },
    { id: 'cambiar-dashboard', titulo: 'Dashboard Web', icono: LayoutDashboard, color: 'bg-sky-600', escritorio: true },
  ]
  const accesos = aplicaciones.filter(app => app.escritorio)
  const disenoInicial = (indice = 0) => {
    const anchoDefecto = typeof window !== 'undefined'
      ? Math.min(1040, Math.max(680, window.innerWidth - 180))
      : 980
    const altoDefecto = typeof window !== 'undefined'
      ? Math.min(660, Math.max(460, window.innerHeight - 150))
      : 620
    const baseX = 110 + (indice % 5) * 32
    const baseY = 24 + (indice % 5) * 26
    return {
      posicion: { x: Math.max(96, baseX), y: Math.max(10, baseY) },
      tamano: { ancho: anchoDefecto, alto: altoDefecto },
      maximizada: false,
      ajuste: null
    }
  }
  const obtenerDiseno = (id, indice = 0) => disenoVentanas[id] || disenoInicial(indice)
  const actualizarDiseno = (id, cambios) => setDisenoVentanas(ventanas => ({ ...ventanas, [id]: { ...disenoInicial(), ...ventanas[id], ...cambios } }))
  const enfocarVentana = (id) => {
    setVentanasAbiertas(ventanas => [...ventanas.filter(item => item !== id), id])
    setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== id))
    onNavegar(id)
  }

  useEffect(() => {
    const intervalo = setInterval(() => setHora(new Date()), 1000)
    return () => clearInterval(intervalo)
  }, [])

  useEffect(() => {
    let vigente = true
    const cargarCeremonia = async () => {
      try {
        const ceremonia = await obtenerCeremoniaActiva()
        if (vigente) setCeremoniaActiva(ceremonia)
      } catch {
        if (vigente) setCeremoniaActiva(null)
      }
    }
    cargarCeremonia()
    return () => { vigente = false }
  }, [pantallaActual])

  useEffect(() => {
    const actualizarEntorno = evento => setCeremoniaActiva(evento.detail || null)
    window.addEventListener('sigic-ceremonia-cambiada', actualizarEntorno)
    return () => window.removeEventListener('sigic-ceremonia-cambiada', actualizarEntorno)
  }, [])

  useEffect(() => {
    localStorage.setItem('sigic_tema', tema)
  }, [tema])

  useEffect(() => {
    const anterior = pantallaAnteriorRef.current
    pantallaAnteriorRef.current = pantallaActual
    if (!pantallaActual || pantallaActual === 'bienvenida') return
    setVentanasAbiertas(ventanas => ventanas.includes(pantallaActual) ? ventanas : [...ventanas, pantallaActual])
    setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== pantallaActual))
    setVentanasCerrandose(ventanas => ventanas.filter(item => item !== pantallaActual))
    setDisenoVentanas(ventanas => {
      if (ventanas[pantallaActual]) return ventanas
      return { ...ventanas, [pantallaActual]: disenoInicial(ventanasAbiertas.length) }
    })
  }, [pantallaActual, esAplicacionNativa])

  const ultimoChildrenRef = useRef(children)
  useEffect(() => {
    ultimoChildrenRef.current = children
  })

  useEffect(() => {
    if (!pantallaActual || pantallaActual === 'bienvenida') return
    // Conserva cada módulo montado al abrir otra ventana para no perder su estado.
    setContenidoVentanas(contenidos => ({ ...contenidos, [pantallaActual]: ultimoChildrenRef.current }))
  }, [pantallaActual])

  useEffect(() => {
    const abrirBusqueda = evento => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        setInicioAbierto(abierto => !abierto)
      }
    }
    const manejarAbrirMenu = () => setInicioAbierto(abierto => !abierto)
    window.addEventListener('keydown', abrirBusqueda)
    window.addEventListener('sigic-abrir-menu', manejarAbrirMenu)
    return () => {
      window.removeEventListener('keydown', abrirBusqueda)
      window.removeEventListener('sigic-abrir-menu', manejarAbrirMenu)
    }
  }, [])

  useEffect(() => {
    const mover = evento => {
      // 1. Redimensionamiento
      if (redimensionRef.current) {
        const { id, inicioX, inicioY, anchoInicial, altoInicial } = redimensionRef.current
        const deltaX = evento.clientX - inicioX
        const deltaY = evento.clientY - inicioY
        const nuevoAncho = Math.max(480, Math.min(window.innerWidth - 40, anchoInicial + deltaX))
        const nuevoAlto = Math.max(340, Math.min(window.innerHeight - 70, altoInicial + deltaY))
        actualizarDiseno(id, { tamano: { ancho: nuevoAncho, alto: nuevoAlto } })
        return
      }

      // 2. Arrastre de ventana
      if (arrastreRef.current) {
        const { id, inicioX, inicioY, posicionInicial } = arrastreRef.current
        const diseno = obtenerDiseno(id)
        const anchoVentana = diseno.tamano?.ancho || 980
        const minimoX = -(anchoVentana - 120)
        const maximoX = window.innerWidth - 120
        const minimoY = 0
        const maximoY = window.innerHeight - 80
        actualizarDiseno(id, {
          posicion: {
            x: Math.max(minimoX, Math.min(maximoX, posicionInicial.x + evento.clientX - inicioX)),
            y: Math.max(minimoY, Math.min(maximoY, posicionInicial.y + evento.clientY - inicioY)),
          }
        })
        if (evento.clientY <= 16) setZonaAjuste('maximizada')
        else if (evento.clientX <= 20) setZonaAjuste('izquierda')
        else if (evento.clientX >= window.innerWidth - 20) setZonaAjuste('derecha')
        else setZonaAjuste(null)
      }
    }

    const terminar = evento => {
      if (redimensionRef.current) {
        redimensionRef.current = null
        setRedimensionandoVentana(false)
      }
      if (arrastreRef.current) {
        const { id } = arrastreRef.current
        if (evento.clientY <= 16) {
          actualizarDiseno(id, { maximizada: true, ajuste: null })
        } else if (evento.clientX <= 20) {
          actualizarDiseno(id, { maximizada: false, ajuste: 'izquierda' })
        } else if (evento.clientX >= window.innerWidth - 20) {
          actualizarDiseno(id, { maximizada: false, ajuste: 'derecha' })
        }
        arrastreRef.current = null
        setArrastrandoVentana(false)
        setZonaAjuste(null)
      }
    }

    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', terminar)
    return () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', terminar)
    }
  }, [])

  useEffect(() => {
    const manejarClickGlobal = evento => {
      if (!inicioAbierto) return
      if (inicioRef.current?.contains(evento.target)) return
      if (inicioBotonRef.current?.contains(evento.target)) return
      setInicioAbierto(false)
    }

    const manejarEscape = evento => {
      if (evento.key !== 'Escape') return
      if (menuContextual) {
        setMenuContextual(null)
        return
      }
      if (mostrarEquipo) {
        setMostrarEquipo(false)
        return
      }
      if (inicioAbierto) {
        setInicioAbierto(false)
        inicioBotonRef.current?.focus()
        return
      }
      if (pantallaActual && ventanasAbiertas.includes(pantallaActual) && !ventanasMinimizadas.includes(pantallaActual)) {
        alternarMinimizada(pantallaActual)
      }
    }

    document.addEventListener('pointerdown', manejarClickGlobal)
    window.addEventListener('keydown', manejarEscape)
    return () => {
      document.removeEventListener('pointerdown', manejarClickGlobal)
      window.removeEventListener('keydown', manejarEscape)
    }
  }, [inicioAbierto, menuContextual, mostrarEquipo, pantallaActual, ventanasAbiertas, ventanasMinimizadas])

  const abrirVentana = (id) => {
    const app = aplicaciones.find(item => item.id === id)
    if (id === 'bienvenida') {
      setVentanasMinimizadas(ventanasAbiertas)
      onNavegar('bienvenida')
      setInicioAbierto(true)
      setMenuContextual(null)
      return
    }
    if (id === 'acerca-de') {
      setMostrarModalAcercaDe(true)
      setInicioAbierto(false)
      setMenuContextual(null)
      return
    }
    if (id === 'actualizar-sigic') {
      setMostrarModalActualizarLocal(true)
      setInicioAbierto(false)
      setMenuContextual(null)
      return
    }
    if (id === 'cambiar-dashboard') {
      setInicioAbierto(false)
      setMenuContextual(null)
      onCambiarEstiloInterfaz?.('dashboard')
      return
    }
    const yaEstabaAbierta = ventanasAbiertas.includes(id)
    setVentanasAbiertas(ventanas => [...ventanas.filter(item => item !== id), id])
    setVentanasCerrandose(ventanas => ventanas.filter(item => item !== id))
    setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== id))
    onNavegar(id)
    if (!yaEstabaAbierta) {
      actualizarDiseno(id, { ...disenoInicial(ventanasAbiertas.length), maximizada: id === 'estado-ceremonia' })
    }
    setInicioAbierto(false)
    setMenuContextual(null)
  }

  const iniciarArrastre = (evento, id) => {
    if (evento.button !== 0) return
    const diseno = obtenerDiseno(id)
    let pos = diseno.posicion
    if (diseno.maximizada || diseno.ajuste) {
      const ancho = diseno.tamano?.ancho || 980
      const nuevaX = Math.max(96, Math.min(window.innerWidth - ancho - 20, evento.clientX - Math.round(ancho / 2)))
      const nuevaY = Math.max(10, evento.clientY - 16)
      pos = { x: nuevaX, y: nuevaY }
      actualizarDiseno(id, { maximizada: false, ajuste: null, posicion: pos })
    }
    arrastreRef.current = {
      id,
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      posicionInicial: pos
    }
    setArrastrandoVentana(true)
  }

  const iniciarRedimension = (evento, id) => {
    evento.preventDefault()
    evento.stopPropagation()
    if (evento.button !== 0) return
    const diseno = obtenerDiseno(id)
    if (diseno.maximizada || diseno.ajuste) return
    if (id !== pantallaActual) enfocarVentana(id)
    redimensionRef.current = {
      id,
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      anchoInicial: diseno.tamano?.ancho || 980,
      altoInicial: diseno.tamano?.alto || 620
    }
    setRedimensionandoVentana(true)
  }

  const cerrarVentana = (id) => {
    if (!ventanasAbiertas.includes(id) || ventanasCerrandose.includes(id)) return
    const restantes = ventanasAbiertas.filter(item => item !== id)
    const siguiente = restantes.at(-1) || 'bienvenida'

    if (id === pantallaActual) {
      pantallaAnteriorRef.current = siguiente
      onNavegar(siguiente)
    }

    setVentanasAbiertas(ventanas => ventanas.filter(item => item !== id))
    setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== id))
    setVentanasCerrandose(ventanas => [...ventanas, id])

    window.setTimeout(() => {
      setVentanasCerrandose(ventanas => ventanas.filter(item => item !== id))
      setDisenoVentanas(ventanas => { const { [id]: cerrada, ...restantesDisenos } = ventanas; return restantesDisenos })
      setContenidoVentanas(contenidos => { const { [id]: cerrada, ...restantesContenidos } = contenidos; return restantesContenidos })
    }, 180)
  }

  const desacoplarModuloNativo = async (id, titulo) => {
    try {
      if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
        const { invoke } = await import('@tauri-apps/api/core')
        await invoke('abrir_modulo', {
          ruta: `?modulo=${id}`,
          titulo: `${titulo} · SiGIC Escritorio`,
          baseUrl: window.location.origin
        })
        cerrarVentana(id)
        return
      }
    } catch (e) {
      console.warn('No se pudo abrir ventana nativa de Tauri:', e)
    }
    // Fallback estándar en navegador
    window.open(`${window.location.origin}/?modulo=${id}`, `sigic_${id}`, 'width=1280,height=820')
  }

  const alternarMinimizada = (id) => {
    const estaMinimizada = ventanasMinimizadas.includes(id)
    if (estaMinimizada) {
      setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== id))
      enfocarVentana(id)
      return
    }
    setVentanasMinimizadas(ventanas => [...ventanas, id])
    const siguiente = [...ventanasAbiertas].reverse().find(item => item !== id && !ventanasMinimizadas.includes(item))
    if (siguiente) onNavegar(siguiente)
    else onNavegar('bienvenida')
  }

  const manejarClickTarea = (id) => {
    const estaMinimizada = ventanasMinimizadas.includes(id)
    const estaActiva = id === pantallaActual && !estaMinimizada
    if (estaActiva) {
      alternarMinimizada(id)
      return
    }
    if (estaMinimizada) {
      setVentanasMinimizadas(ventanas => ventanas.filter(item => item !== id))
    }
    enfocarVentana(id)
  }

  const alternarMaximizada = (id) => {
    const diseno = obtenerDiseno(id)
    if (id !== pantallaActual) enfocarVentana(id)
    actualizarDiseno(id, { maximizada: !diseno.maximizada, ajuste: null })
  }

  const alternarMostrarEscritorio = () => {
    const ventanasVisibles = ventanasAbiertas.filter(id => !ventanasMinimizadas.includes(id))
    if (ventanasVisibles.length > 0) {
      setVentanasMinimizadas([...ventanasAbiertas])
      onNavegar('bienvenida')
    } else {
      setVentanasMinimizadas([])
      const ultima = ventanasAbiertas[ventanasAbiertas.length - 1]
      if (ultima) onNavegar(ultima)
    }
  }

  const tipoDeVentana = (id) => esAplicacionNativa
    ? 'sigic-window-native'
    : ['control-ingreso', 'panel-reportes', 'estado-ceremonia'].includes(id) ? 'sigic-window-browser' : ['gestion-graduados', 'convocatoria', 'preparacion-ceremonia', 'gestion-profesores', 'gestion-ceremonias'].includes(id) ? 'sigic-window-explorer' : id === 'gestion-porteria' ? 'sigic-window-secure' : 'sigic-window-default'
  const cambiarTema = () => setTema(actual => actual === 'oscuro' ? 'claro' : 'oscuro')
  const abrirMenuContextual = (evento) => {
    evento.preventDefault()
    setInicioAbierto(false)
    setMenuContextual({ x: Math.min(evento.clientX, window.innerWidth - 230), y: Math.min(evento.clientY, window.innerHeight - 245) })
  }

  return (
    <main className={`sigic-os-shell ${esAplicacionNativa ? 'sigic-native-host' : ''} sigic-theme-${tema} sigic-wallpaper-${fondoId}`} onContextMenu={abrirMenuContextual} onClick={() => menuContextual && setMenuContextual(null)}>
      {cuadriculaActiva && <div className="sigic-os-grid" />}
      {marcaAguaActiva && (
        <div className="sigic-watermark" aria-hidden="true">
          <img src="/logo-oficial.png" alt="" />
          <span>SIGIC</span>
          <small>Sistema Integral de Gestión Institucional</small>
        </div>
      )}
      <header className="sigic-os-topbar">
        <div className="flex items-center gap-3">
          <img src="/logo-oficial.png" alt="Logo de SIGIC" className="sigic-real-logo" />
          <div><p className="sigic-brand">SIGIC</p><p className="sigic-subbrand">Sistema Integral de Gestión Institucional</p></div>
        </div>
        <div className="sigic-active-ceremony" title={ceremoniaActiva ? `Entorno activo: ${ceremoniaActiva.nombre}` : 'No hay una ceremonia activa'}><Calendar size={13} /><div><span>Entorno activo</span><strong>{ceremoniaActiva?.nombre || 'Sin ceremonia activa'}</strong></div>{ceremoniaActiva?.fecha && <small>{new Date(`${ceremoniaActiva.fecha}T12:00:00`).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}</small>}</div>
        <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
          {onCambiarEstiloInterfaz && (
            <button
              onClick={() => onCambiarEstiloInterfaz('dashboard')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 border border-sky-400/40 text-xs font-bold transition-all shadow-sm hover:shadow-sky-500/20 cursor-pointer active:scale-95"
              title="Cambiar a la interfaz web con barra lateral"
            >
              <LayoutDashboard size={14} className="text-sky-300" />
              <span>Volver a Dashboard Web</span>
            </button>
          )}
          <div className="hidden items-center gap-2 text-white/60 md:flex pl-2 border-l border-white/10">
            <span className="text-[10px] uppercase tracking-[.24em]">Sesión segura</span>
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
          </div>
        </div>
      </header>
      <section className="sigic-os-workspace">
        <div className="sigic-os-shortcuts">
          {accesos.map(({ id, titulo, icono: Icono, color }) => <button key={id} onClick={() => abrirVentana(id)} className="sigic-desktop-icon"><span className={`${color} sigic-desktop-icon-art`}><Icono size={22} /></span><span>{titulo}</span></button>)}
        </div>
        {ventanasAbiertas.filter(id => !ventanasMinimizadas.includes(id)).map((id, indice) => {
          const app = aplicaciones.find(item => item.id === id)
          const activa = id === pantallaActual
          const diseno = obtenerDiseno(id, indice)
          const maximizada = diseno.maximizada
          const ajuste = diseno.ajuste
          const contenidoVentana = activa ? children : contenidoVentanas[id]
          const posicion = diseno.posicion
          const tamano = diseno.tamano || { ancho: 980, alto: 620 }
          const titulo = app?.titulo || 'SIGIC'

          const estiloVentana = maximizada || ajuste
            ? { zIndex: activa ? 60 : 20 + indice }
            : {
                transform: `translate3d(${posicion.x}px, ${posicion.y}px, 0)`,
                width: `${tamano.ancho}px`,
                height: `${tamano.alto}px`,
                zIndex: activa ? 60 : 20 + indice
              }

          return (
            <div
              key={id}
              ref={activa ? ventanaRef : undefined}
              onPointerDown={() => !activa && enfocarVentana(id)}
              style={estiloVentana}
              className={`sigic-window ${tipoDeVentana(id)} ${activa ? 'sigic-window-active' : 'sigic-window-inactive'} ${maximizada ? 'sigic-window-maximized' : ''} ${ajuste ? `sigic-window-snapped sigic-window-snapped-${ajuste}` : ''} ${activa && arrastrandoVentana ? 'sigic-window-dragging' : ''} ${activa && redimensionandoVentana ? 'sigic-window-resizing' : ''} ${ventanasCerrandose.includes(id) ? 'sigic-window-closing' : ''}`}
            >
              <div
                className="sigic-window-bar"
                onDoubleClick={() => alternarMaximizada(id)}
              >
                <div
                  className="sigic-window-heading"
                  onPointerDown={evento => {
                    if (!activa) enfocarVentana(id)
                    iniciarArrastre(evento, id)
                  }}
                >
                  <div className="sigic-window-app-icon">
                    <span className="sigic-window-app-dot" />
                  </div>
                  <span className="sigic-window-title">{titulo}</span>
                </div>
                <div
                  className="sigic-window-controls"
                  onPointerDown={evento => evento.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={evento => {
                      evento.stopPropagation()
                      desacoplarModuloNativo(id, titulo)
                    }}
                    aria-label="Abrir en ventana nativa independiente"
                    title="Desacoplar en ventana independiente (Multi-pantalla)"
                  >
                    <ExternalLink size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={evento => {
                      evento.stopPropagation()
                      alternarMinimizada(id)
                    }}
                    aria-label="Minimizar ventana"
                    title="Minimizar"
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={evento => {
                      evento.stopPropagation()
                      alternarMaximizada(id)
                    }}
                    aria-label={maximizada ? 'Restaurar ventana' : 'Maximizar ventana'}
                    title={maximizada ? 'Restaurar' : 'Maximizar'}
                  >
                    {maximizada ? <Copy size={12} /> : <Square size={12} />}
                  </button>
                  <button
                    type="button"
                    className="sigic-btn-close"
                    onClick={evento => {
                      evento.stopPropagation()
                      cerrarVentana(id)
                    }}
                    aria-label="Cerrar ventana"
                    title="Cerrar"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              {!esAplicacionNativa && (
                <div className="sigic-explorer-toolbar">
                  <button onClick={() => window.history.back()} aria-label="Atrás" title="Atrás">
                    <ChevronRight size={14} className="rotate-180" />
                  </button>
                  <button onClick={() => window.history.forward()} aria-label="Adelante" title="Adelante">
                    <ChevronRight size={14} />
                  </button>
                  <button onClick={() => abrirVentana('bienvenida')} aria-label="Inicio" title="Inicio">
                    <Home size={13} />
                  </button>
                  <div className="sigic-explorer-address">
                    <span>SiGIC</span><b>›</b><span>{titulo}</span>
                  </div>
                  <button onClick={() => window.location.reload()} aria-label="Actualizar" title="Actualizar">
                    <RefreshCw size={13} />
                  </button>
                </div>
              )}
              <div className="sigic-window-body">{contenidoVentana}</div>
              {!maximizada && !ajuste && (
                <div
                  className="sigic-window-resize-handle"
                  onPointerDown={evento => iniciarRedimension(evento, id)}
                  title="Redimensionar tamaño"
                />
              )}
            </div>
          )
        })}
        {zonaAjuste && <div className={`sigic-snap-preview sigic-snap-preview-${zonaAjuste}`} aria-hidden="true" />}
        <aside className="sigic-session-card"><div className="sigic-session-avatar">{(usuario?.nombre || 'A').slice(0, 1).toUpperCase()}</div><div><strong>{usuario?.nombre || 'Administrador'}</strong><span>{normalizarCorreoInstitucional(usuario?.correo) || 'Sesión administrativa'}</span></div><span className="sigic-session-state">En línea</span></aside>
      </section>
      {inicioAbierto && (
        <MenuInicio
          ref={inicioRef}
          aplicaciones={aplicaciones}
          usuario={usuario}
          ceremonia={ceremoniaActiva}
          ventanas={ventanasAbiertas}
          onAbrir={abrirVentana}
          onCerrar={() => { setInicioAbierto(false); inicioBotonRef.current?.focus() }}
          onCerrarSesion={onCerrarSesion}
          onCambiarEstiloInterfaz={onCambiarEstiloInterfaz}
        />
      )}
      <footer className="sigic-taskbar">
        <button ref={inicioBotonRef} onClick={() => setInicioAbierto(value => !value)} className={`sigic-start-button ${inicioAbierto ? 'is-active' : ''}`} aria-label="Abrir menú principal" aria-expanded={inicioAbierto} aria-controls="sigic-menu-inicio" title="Menú principal · Ctrl K"><img src="/logo-oficial.png" alt="" className="sigic-task-logo" /></button>
        <div className="sigic-task-divider" />
        <button onClick={() => abrirVentana('bienvenida')} className="sigic-task-app" title="Escritorio SIGIC"><Home size={15} /><span>Escritorio SIGIC</span></button>
        <div className="sigic-open-tasks">{ventanasAbiertas.map(id => { const app = aplicaciones.find(item => item.id === id); const IconoTarea = app?.icono || LayoutGrid; return <button key={id} onClick={() => manejarClickTarea(id)} className={`sigic-open-task ${id === pantallaActual && !ventanasMinimizadas.includes(id) ? 'is-current' : ''} ${ventanasMinimizadas.includes(id) ? 'is-minimized' : ''}`} title={`${app?.titulo || 'SIGIC'}${ventanasMinimizadas.includes(id) ? ' (minimizada)' : ''}`}><IconoTarea size={13} />{app?.titulo || 'SIGIC'}</button> })}</div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3 text-white/65">
          {onCambiarEstiloInterfaz && (
            <button
              type="button"
              onClick={() => onCambiarEstiloInterfaz('dashboard')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/40 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
              title="Volver a Modo Dashboard Web"
              aria-label="Modo Dashboard"
            >
              <LayoutDashboard size={13} className="text-sky-300" />
              <span className="hidden sm:inline">Dashboard Web</span>
            </button>
          )}
          <button onClick={() => setMostrarModalFondo(true)} className="sigic-theme-button" title="Personalizar fondo de pantalla y estilos" aria-label="Personalizar fondo"><Palette size={15} /></button>
          <div className="flex items-center px-1">
            <SelectorTemaAnimado size="sm" />
          </div>
          <Bell size={15} />
          <Wifi size={15} />
          <Volume2 size={15} />
          <div className="sigic-clock"><strong>{hora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</strong><span>{hora.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span></div>
          <ChevronUp size={15} />
        </div>
        <button
          type="button"
          onClick={alternarMostrarEscritorio}
          className="sigic-show-desktop-button"
          title="Mostrar escritorio"
          aria-label="Mostrar escritorio"
        />
      </footer>
      {menuContextual && (
        <div className="sigic-context-menu" style={{ left: menuContextual.x, top: menuContextual.y }} onClick={evento => evento.stopPropagation()}>
          <p className="sigic-context-title"><MousePointer2 size={13} /> Acciones del escritorio</p>
          <button onClick={() => abrirVentana('bienvenida')}><LayoutGrid size={14} /> Abrir escritorio SIGIC</button>
          {onCambiarEstiloInterfaz && (
            <button onClick={() => { setMenuContextual(null); onCambiarEstiloInterfaz('dashboard') }}><LayoutDashboard size={14} /> Volver a Modo Dashboard Web</button>
          )}
          <button onClick={() => { setMenuContextual(null); setMostrarModalFondo(true) }}><Palette size={14} /> Cambiar fondo de pantalla...</button>
          <button onClick={cambiarTema}>{tema === 'oscuro' ? <Sun size={14} /> : <Moon size={14} />} Cambiar a modo {tema === 'oscuro' ? 'claro' : 'oscuro'}</button>
          <button onClick={() => setInicioAbierto(true)}><Search size={14} /> Buscar una aplicación</button>
          <button onClick={() => setMostrarEquipo(true)}><Users size={14} /> Conocer al equipo</button>
          <button onClick={() => { setMenuContextual(null); setMostrarModalAcercaDe(true) }}><Info size={14} /> Acerca de SiGIC...</button>
          <button onClick={() => { setMenuContextual(null); abrirVentana('manual-usuario') }}><BookOpen size={14} /> Manual de uso</button>
          <div className="sigic-context-separator" />
          <button onClick={() => window.location.reload()}><RefreshCw size={14} /> Actualizar escritorio</button>
        </div>
      )}
      {mostrarEquipo && <div className="sigic-team-overlay" onClick={() => setMostrarEquipo(false)}><section className="sigic-team-card" onClick={evento => evento.stopPropagation()}><button className="sigic-team-close" onClick={() => setMostrarEquipo(false)} aria-label="Cerrar"><X size={16} /></button><img src="/logo-oficial.png" alt="Logo de SIGIC" className="sigic-team-logo" /><p className="sigic-team-kicker">Easter egg de SIGIC</p><h2>El equipo detrás del sistema</h2><p className="sigic-team-copy">Desarrollado en el marco de las Prácticas Profesionalizantes del Instituto Tecnológico Beltrán.</p><div className="sigic-team-grid">{['Cancelo Julian', 'Alfonso Alan Alexis', 'Contreras V. Sol', 'Frassia Matias', 'Santillan Luis G.'].map((nombre, indice) => <div key={nombre} className="sigic-team-person"><span>{String(indice + 1).padStart(2, '0')}</span><strong>{nombre}</strong></div>)}</div><a className="sigic-team-contact" href="mailto:soporte@ibeltran.com.ar">soporte@ibeltran.com.ar</a><small>Proyecto SIGIC · 2026</small></section></div>}
      {mostrarModalFondo && (
        <ModalPersonalizarFondo
          fondoActual={fondoId}
          alCambiarFondo={cambiarFondo}
          cuadriculaActiva={cuadriculaActiva}
          alCambiarCuadricula={cambiarCuadricula}
          marcaAguaActiva={marcaAguaActiva}
          alCambiarMarcaAgua={cambiarMarcaAgua}
          onCerrar={() => setMostrarModalFondo(false)}
        />
      )}
      {mostrarModalAcercaDe && (
        <ModalAcercaDe
          abierto={mostrarModalAcercaDe}
          onCerrar={() => setMostrarModalAcercaDe(false)}
          onAbrirManual={() => {
            setMostrarModalAcercaDe(false)
            abrirVentana('manual-usuario')
          }}
        />
      )}
      {mostrarModalActualizarLocal && (
        <ModalActualizarSigic
          abierto={mostrarModalActualizarLocal}
          onCerrar={() => setMostrarModalActualizarLocal(false)}
        />
      )}
    </main>
  )
}

// ─── COMPONENTE NAV DOCKER ADMINISTRATIVO PERSISTENTE ───