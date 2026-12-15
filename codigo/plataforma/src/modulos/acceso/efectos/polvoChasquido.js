/**
 * Animación de partículas que se lleva la portada como polvo (el «chasquido»).
 * Dibuja en el canvas que recibe y devuelve una función para cortarla.
 */
const COLORES = ['#cbd5e1', '#0ea5e9', '#6366f1', '#ffffff']

function colorAlAzar() {
  const azar = Math.random()
  if (azar < 0.4) return COLORES[0]
  if (azar < 0.6) return COLORES[1]
  if (azar < 0.7) return COLORES[2]
  return COLORES[3]
}

export function animarPolvo(canvas) {
  const contexto = canvas.getContext('2d')
  const ancho = window.innerWidth
  const alto = window.innerHeight
  canvas.width = ancho
  canvas.height = alto

  // Zona de la tarjeta central que se desintegra
  const anchoTarjeta = Math.min(384, ancho - 32)
  const altoTarjeta = Math.min(350, alto - 32)
  const x0 = ancho / 2 - anchoTarjeta / 2
  const y0 = alto / 2 - altoTarjeta / 2

  const particulas = Array.from({ length: 1200 }, () => ({
    x: x0 + Math.random() * anchoTarjeta,
    y: y0 + Math.random() * altoTarjeta,
    vx: (Math.random() - 0.2) * 1.8, // mayormente hacia la derecha
    vy: -0.8 - Math.random() * 2.5, // hacia arriba
    tamano: 0.8 + Math.random() * 2.2,
    alfa: 1,
    caida: 0.004 + Math.random() * 0.012,
    color: colorAlAzar(),
  }))

  let radioOnda = 10
  const radioMaximo = Math.max(ancho, alto) * 0.8
  let cuadro

  const dibujar = () => {
    contexto.clearRect(0, 0, canvas.width, canvas.height)

    if (radioOnda < radioMaximo) {
      contexto.save()
      contexto.strokeStyle = `rgba(14, 165, 233, ${1 - radioOnda / radioMaximo})`
      contexto.lineWidth = 3
      contexto.beginPath()
      contexto.arc(ancho / 2, alto / 2, radioOnda, 0, Math.PI * 2)
      contexto.stroke()
      contexto.restore()
      radioOnda += 16
    }

    let activas = 0
    for (const p of particulas) {
      if (p.alfa <= 0) continue
      activas++
      p.x += p.vx
      p.y += p.vy
      p.alfa -= p.caida
      contexto.save()
      contexto.globalAlpha = Math.max(0, p.alfa)
      contexto.fillStyle = p.color
      contexto.beginPath()
      contexto.arc(p.x, p.y, p.tamano, 0, Math.PI * 2)
      contexto.fill()
      contexto.restore()
    }

    if (activas > 0 || radioOnda < radioMaximo) cuadro = requestAnimationFrame(dibujar)
  }

  dibujar()
  return () => cancelAnimationFrame(cuadro)
}
