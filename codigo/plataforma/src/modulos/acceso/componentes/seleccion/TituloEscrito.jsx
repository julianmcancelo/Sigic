'use client'

import { useEffect, useRef } from 'react'
import './titulo-escrito.css'

const INICIO = 'El día de tu graduación, '
const CON_ERROR = `${INICIO}sin complicasiones`
const A_CORREGIR = `${INICIO}sin complica`
const CORRECTO = `${INICIO}sin complicaciones.`

/** Los pasos de la animación: escribir con una falta, corregirla, esperar y borrar con la goma. */
function armarPasos() {
  const pasos = [{ espera: 700 }]
  const escribir = (texto, desde) => {
    for (let i = desde + 1; i <= texto.length; i++) pasos.push({ texto: texto.slice(0, i), espera: 50 + Math.random() * 70 })
  }
  escribir(CON_ERROR, 0)
  pasos.push({ espera: 550 })
  for (let i = CON_ERROR.length - 1; i >= A_CORREGIR.length; i--) pasos.push({ texto: CON_ERROR.slice(0, i), espera: 55 })
  pasos.push({ espera: 250 })
  escribir(CORRECTO, A_CORREGIR.length)
  pasos.push({ espera: 2800 })
  pasos.push({ goma: true, x: 100, espera: 300 })
  for (let k = 1; k <= 45; k++) pasos.push({ x: 100 - k * (104 / 45), espera: 32 })
  pasos.push({ goma: false, espera: 250 })
  pasos.push({ texto: '', x: 100, espera: 700 })
  return pasos
}

/**
 * Título «El día de tu graduación, sin complicaciones.» con el efecto de la landing:
 * se escribe con una falta, se corrige y una goma lo borra. Se actualiza el DOM directo
 * (sin estado de React) porque cambia unas 20 veces por segundo.
 * Si recibe `alTerminar`, lo llama cuando la goma termina en lugar de volver a empezar.
 */
export function TituloEscrito({ className = '', alTerminar }) {
  const alTerminarRef = useRef(alTerminar)
  useEffect(() => { alTerminarRef.current = alTerminar }, [alTerminar])
  const capa = useRef(null)
  const parteA = useRef(null)
  const parteB = useRef(null)
  const cursor = useRef(null)
  const goma = useRef(null)

  useEffect(() => {
    let texto = ''
    let x = 100
    let conGoma = false
    let pasos = []
    let indice = 0
    let temporizador

    const dibujar = () => {
      if (!capa.current) return
      const borrando = conGoma || x < 100
      const xLimitada = Math.max(x, -4).toFixed(1)
      const x0 = (borrando ? x - 4 : x).toFixed(1)
      const mascara = `linear-gradient(90deg, #000 ${x0}%, transparent ${xLimitada}%)`
      parteA.current.textContent = texto.slice(0, INICIO.length)
      parteB.current.textContent = texto.length > INICIO.length ? texto.slice(INICIO.length) : ''
      capa.current.style.webkitMaskImage = mascara
      capa.current.style.maskImage = mascara
      cursor.current.style.opacity = borrando ? '0' : '1'
      goma.current.style.left = `${xLimitada}%`
      goma.current.style.opacity = conGoma ? '1' : '0'
    }

    const siguiente = () => {
      if (indice >= pasos.length) {
        if (alTerminarRef.current) { alTerminarRef.current(); return }
        pasos = armarPasos()
        indice = 0
      }
      const paso = pasos[indice++]
      if ('texto' in paso) texto = paso.texto
      if ('x' in paso) x = paso.x
      if ('goma' in paso) conGoma = paso.goma
      dibujar()
      temporizador = setTimeout(siguiente, paso.espera || 0)
    }

    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (sinMovimiento) {
      texto = CORRECTO
      dibujar()
    } else {
      pasos = armarPasos()
      siguiente()
    }
    return () => clearTimeout(temporizador)
  }, [])

  return (
    <h1 aria-label="El día de tu graduación, sin complicaciones." className={`sg-titulo-escrito ${className}`}>
      <span className="sg-titulo-fantasma" aria-hidden="true">El día de tu graduación, sin complicaciones.|</span>
      <span ref={capa} className="sg-titulo-capa" aria-hidden="true">
        <span ref={parteA} />
        <span ref={parteB} className="sg-titulo-acento" />
        <span ref={cursor} className="sg-titulo-cursor" />
      </span>
      <span className="sg-titulo-goma-capa" aria-hidden="true">
        <span ref={goma} className="sg-titulo-goma">
          <span className="sg-titulo-goma-cuerpo">
            <span className="sg-titulo-goma-rosa" />
            <span className="sg-titulo-goma-azul" />
          </span>
        </span>
      </span>
    </h1>
  )
}
