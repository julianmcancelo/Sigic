import { useEffect, useMemo, useRef, useState } from 'react'
import { Accessibility, Armchair, Award, GraduationCap, Layers, Lock, ShieldCheck, Users } from 'lucide-react'
import { calcularPlano } from '@/compartido/plano/geometriaPlano'
import { NOMBRES_PLANTA } from '@/compartido/plano/formaSala'
import './plano-sala.css'

/** Ícono y nombre de cada sector, para la butaca y su cartel. */
const SECTORES = {
  disponible: { icono: Armchair, nombre: 'Libre' },
  egresado: { icono: GraduationCap, nombre: 'Graduados' },
  jura_dios: { icono: GraduationCap, nombre: 'Jura por Dios y la Patria' },
  jura_patria: { icono: GraduationCap, nombre: 'Jura por la Patria' },
  acompanante: { icono: Users, nombre: 'Acompañantes' },
  invitado: { icono: Users, nombre: 'Acompañantes' },
  ocupado: { icono: Armchair, nombre: 'Reservada' },
  bloqueado: { icono: Lock, nombre: 'Bloqueada' },
  autoridad: { icono: ShieldCheck, nombre: 'Autoridades' },
  protocolo: { icono: ShieldCheck, nombre: 'Protocolo' },
  reservado: { icono: Lock, nombre: 'Reservada' },
  discapacitado: { icono: Accessibility, nombre: 'Preferencial' },
  preferencial: { icono: Accessibility, nombre: 'Preferencial' },
  padrino: { icono: Award, nombre: 'Padrinos de diploma' },
}
const NO_SE_TOCA = ['bloqueado']

/**
 * Plano de la sala con su forma real (filas de distinto largo, pasillos y
 * curva). Usa las clases `sigic-seat` y `data-rol`, así los colores son los
 * mismos de siempre (mapa-asientos.css) en claro y en oscuro.
 */
export function PlanoSala({
  estructura,
  mapaRoles = {},
  seleccionados = [],
  alTocar,
  nivel,
  alCambiarNivel,
  mostrarNiveles = false,
  zoom = 1,
  limite,
  datosPorAsiento = {},
  soloLectura = false,
  ajustarAlAncho = true,
}) {
  const plantas = Object.keys(estructura || {})
  const planta = estructura?.[nivel] ? nivel : plantas[0]
  const caja = useRef(null)
  const [anchoDisponible, setAnchoDisponible] = useState(0)

  // Si la sala no entra a este tamaño, se achica hasta entrar (nunca menos de la mitad).
  useEffect(() => {
    if (!ajustarAlAncho || !caja.current || typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => setAnchoDisponible(Math.floor(entrada.contentRect.width)))
    observador.observe(caja.current)
    return () => observador.disconnect()
  }, [ajustarAlAncho, planta])

  const { plano, medidas, escala } = useMemo(() => {
    if (!planta) return { plano: null, medidas: null, escala: zoom }
    const medir = (z) => ({
      butaca: Math.round(38 * z),
      alto: Math.round(44 * z),
      separacion: Math.max(2, Math.round(6 * z)),
      entreFilas: Math.max(4, Math.round(10 * z)),
    })
    let z = zoom
    let resultado = calcularPlano(planta, estructura[planta], medir(z))
    if (anchoDisponible > 0 && resultado.ancho > anchoDisponible) {
      z = Math.max(zoom * 0.5, Math.floor(((zoom * anchoDisponible * 0.97) / resultado.ancho) * 100) / 100)
      resultado = calcularPlano(planta, estructura[planta], medir(z))
    }
    return { plano: resultado, medidas: medir(z), escala: z }
  }, [planta, estructura, zoom, anchoDisponible])
  const [cartel, setCartel] = useState(null)
  const grilla = useRef(null)
  const lleno = limite != null && seleccionados.length >= limite

  if (!plano) return null

  function mostrarCartel(evento, butaca, rol) {
    const caja = evento.currentTarget.getBoundingClientRect()
    const nombre = datosPorAsiento[butaca.id]?.nombre
    setCartel({ x: caja.left + caja.width / 2, y: caja.top - 8, texto: `${nombre ? `${nombre} · ` : ''}${SECTORES[rol]?.nombre || 'Butaca'} · ${butaca.id}` })
  }

  /** Flechas: moverse a la butaca más cercana en esa dirección. */
  function moverConFlechas(evento) {
    const direcciones = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const dir = direcciones[evento.key]
    const actual = evento.target.closest?.('[data-id]')
    if (!dir || !actual) return
    evento.preventDefault()
    const [ax, ay] = [Number(actual.dataset.x), Number(actual.dataset.y)]
    let mejor = null
    grilla.current.querySelectorAll('button[data-id]:not(:disabled)').forEach((b) => {
      const dx = Number(b.dataset.x) - ax, dy = Number(b.dataset.y) - ay
      const avance = dx * dir[0] + dy * dir[1]
      if (avance <= 1) return
      const costo = avance + Math.abs(dir[0] ? dy : dx) * 3
      if (!mejor || costo < mejor.costo) mejor = { b, costo }
    })
    mejor?.b.focus()
  }

  return (
    <div className="plano-sala" style={{ '--sigic-seat-w': `${medidas.butaca}px`, '--sigic-seat-h': `${medidas.alto}px` }}>
      {mostrarNiveles && plantas.length > 1 && (
        <div role="tablist" aria-label="Planta de la sala" className="plano-sala__plantas">
          <Layers size={13} aria-hidden="true" />
          {plantas.map((clave) => (
            <button key={clave} type="button" role="tab" aria-selected={clave === planta} onClick={() => alCambiarNivel?.(clave)}
              className={`plano-sala__planta ${clave === planta ? 'plano-sala__planta--activa' : ''}`}>
              {NOMBRES_PLANTA[clave] || clave}
            </button>
          ))}
        </div>
      )}

      <div ref={caja} className="plano-sala__desplazable">
        <div ref={grilla} role="group" aria-label={`Plano de ${NOMBRES_PLANTA[planta] || planta}`} onKeyDown={moverConFlechas}
          className="plano-sala__lienzo" style={{ width: plano.ancho, height: plano.alto }}>
          <div className="plano-sala__escenario" aria-hidden="true"
            style={{ left: plano.escenario.x, top: plano.escenario.y, width: plano.escenario.ancho, height: plano.escenario.alto, borderBottomLeftRadius: plano.curva ? '50% 100%' : undefined, borderBottomRightRadius: plano.curva ? '50% 100%' : undefined }}>
            Escenario
          </div>

          {plano.filas.map((fila) => (
            <div key={fila.letra} role="group" aria-label={`Fila ${fila.letra}`}>
              {[fila.izquierda, fila.derecha].map((p, i) => (
                <span key={i} aria-hidden="true" className="plano-sala__letra" style={{ left: p.x, top: p.y, transform: `translate(-50%, -50%) rotate(${p.giro}deg)` }}>{fila.letra}</span>
              ))}
              {fila.butacas.map((butaca) => {
                const rol = mapaRoles[butaca.id] || 'disponible'
                const { icono: Icono } = SECTORES[rol] || SECTORES.disponible
                const elegida = seleccionados.includes(butaca.id)
                const bloqueada = NO_SE_TOCA.includes(rol)
                const limitada = lleno && !elegida && !bloqueada
                const nombre = datosPorAsiento[butaca.id]?.nombre
                return (
                  <span key={butaca.id} className="plano-sala__lugar" style={{ left: butaca.x, top: butaca.y, transform: `translate(-50%, -50%) rotate(${butaca.giro}deg)` }}>
                    <button type="button"
                      className={`sigic-seat ${elegida ? 'sigic-seat--seleccionado' : ''} ${limitada ? 'sigic-seat--limitado' : ''}`}
                      data-rol={rol} data-id={butaca.id} data-x={Math.round(butaca.x)} data-y={Math.round(butaca.y)}
                      disabled={bloqueada || limitada}
                      aria-pressed={elegida}
                      aria-label={`Butaca ${butaca.id}${nombre ? `, ${nombre}` : ''}, ${SECTORES[rol]?.nombre || rol}`}
                      onClick={soloLectura ? undefined : () => alTocar?.(butaca.id)}
                      onMouseEnter={(e) => mostrarCartel(e, butaca, rol)} onFocus={(e) => mostrarCartel(e, butaca, rol)}
                      onMouseLeave={() => setCartel(null)} onBlur={() => setCartel(null)}>
                      <Icono size={bloqueada ? 9 : Math.max(9, Math.round(13 * escala))} strokeWidth={2} aria-hidden="true" />
                      <span className="sigic-seat__numero" aria-hidden="true">{butaca.numero}</span>
                    </button>
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {cartel && (
        <div role="tooltip" className="sigic-tooltip plano-sala__cartel" style={{ left: cartel.x, top: cartel.y }}>{cartel.texto}</div>
      )}
    </div>
  )
}
