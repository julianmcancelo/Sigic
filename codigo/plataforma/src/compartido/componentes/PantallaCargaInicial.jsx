import { useEffect, useState } from 'react'
import { Check, Lightbulb } from 'lucide-react'
import '@/compartido/componentes/pantalla-carga.css'

const ETAPAS = [
  { nombre: 'Conexión', mensaje: 'Conectando con la base institucional…' },
  { nombre: 'Padrón', mensaje: 'Verificando certificados y padrón…' },
  { nombre: 'Auditorio', mensaje: 'Sincronizando auditorio y butacas…' },
  { nombre: 'Listo', mensaje: 'Todo listo, ¡bienvenido!' },
]

const CONSEJOS = [
  'Los graduados entran con un código que les llega al correo, sin contraseña.',
  'Una sola credencial con QR sirve para todo el grupo del graduado.',
  'Desde Convocatoria podés ver cómo le llega cada correo al graduado.',
  'En Portería se escanea el QR desde el celular, sin instalar nada.',
  'Las butacas se asignan desde el plano del auditorio.',
]

const TIC = 50
// Mientras espera, el anillo se acerca a este tope cada vez más despacio y nunca se queda quieto.
const TOPE_ESPERANDO = 92
const RITMO_ESPERA = 2600
const MOSTRAR_CONSEJOS_DESDE = 2500
const CAMBIO_CONSEJO = 4000
const PAUSA_TILDE = 380
const DURACION_SALIDA = 600
const RADIO = 92
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

function prefiereQuieto() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Animación de entrada a la plataforma: anillo con porcentaje, etapas y consejos si tarda.
 * Cuando `terminado` pasa a true completa el anillo, muestra el tilde, se agranda
 * y se desvanece dejando ver la pantalla de abajo; al final llama a `alSalir`.
 */
export function PantallaCargaInicial({ terminado = false, alSalir }) {
  const [inicio] = useState(() => Date.now())
  const [transcurrido, setTranscurrido] = useState(0)
  const [porcentaje, setPorcentaje] = useState(0)
  const [saliendo, setSaliendo] = useState(false)

  // Reloj: avance según el tiempo mientras espera; al terminar completa rápido.
  useEffect(() => {
    if (porcentaje >= 100) return undefined
    const reloj = window.setTimeout(() => {
      const ahora = Date.now() - inicio
      setTranscurrido(ahora)
      setPorcentaje((p) => (terminado
        ? Math.min(100, p + 7)
        : Math.max(p, TOPE_ESPERANDO * (1 - Math.exp(-ahora / RITMO_ESPERA)))))
    }, TIC)
    return () => window.clearTimeout(reloj)
  }, [porcentaje, terminado, inicio, transcurrido])

  const completo = porcentaje >= 100

  useEffect(() => {
    if (!completo) return undefined
    const aSalir = window.setTimeout(() => setSaliendo(true), PAUSA_TILDE)
    const aCerrar = window.setTimeout(() => alSalir?.(), PAUSA_TILDE + DURACION_SALIDA)
    return () => { window.clearTimeout(aSalir); window.clearTimeout(aCerrar) }
  }, [completo, alSalir])

  const etapaActiva = completo ? 3 : porcentaje < 30 ? 0 : porcentaje < 62 ? 1 : 2
  const tarda = !completo && transcurrido > MOSTRAR_CONSEJOS_DESDE
  const mensaje = tarda && etapaActiva === 2 ? 'Ya casi está…' : ETAPAS[etapaActiva].mensaje
  const consejo = CONSEJOS[Math.floor(Math.max(0, transcurrido - MOSTRAR_CONSEJOS_DESDE) / CAMBIO_CONSEJO) % CONSEJOS.length]
  const quieto = prefiereQuieto()

  return (
    <div className={`carga-inicial${saliendo ? ' carga-inicial-saliendo' : ''}`} aria-busy={!completo}>
      <header className="carga-inicial-encabezado">
        <span className="carga-inicial-marca">
          <span className="carga-inicial-marca-logo"><img src="/logo.png" alt="" /></span>
          <span>
            <b>SiGIC</b>
            <small>Instituto Tecnológico Beltrán</small>
          </span>
        </span>
      </header>

      <main className="carga-inicial-centro" role="status" aria-live="polite" aria-label={mensaje}>
        <div className="carga-inicial-anillo">
          <svg width="216" height="216" viewBox="0 0 216 216" aria-hidden="true">
            <circle cx="108" cy="108" r={RADIO} className="carga-inicial-pista" />
            <circle
              cx="108"
              cy="108"
              r={RADIO}
              className={`carga-inicial-avance${completo ? ' carga-inicial-avance-completo' : ''}`}
              strokeDasharray={CIRCUNFERENCIA}
              strokeDashoffset={CIRCUNFERENCIA * (1 - porcentaje / 100)}
            />
          </svg>
          {!completo && !quieto && <span className="carga-inicial-cometa" aria-hidden="true" />}
          <div className="carga-inicial-medio">
            {completo ? (
              <span className="carga-inicial-tilde"><Check size={44} strokeWidth={3} aria-hidden="true" /></span>
            ) : (
              <>
                <img src="/logo.png" alt="" className="carga-inicial-logo" />
                <span className="carga-inicial-porcentaje">{Math.floor(porcentaje)}%</span>
              </>
            )}
          </div>
        </div>

        <p key={mensaje} className="carga-inicial-mensaje">{mensaje}</p>

        <ol className="carga-inicial-etapas" aria-hidden="true">
          {ETAPAS.map((item, i) => {
            const estado = i < etapaActiva || completo ? 'hecha' : i === etapaActiva ? 'activa' : 'pendiente'
            return (
              <li key={item.nombre} className={`carga-inicial-etapa carga-inicial-etapa-${estado}`}>
                <span className="carga-inicial-punto">{estado === 'hecha' && <Check size={9} strokeWidth={4} />}</span>
                {item.nombre}
              </li>
            )
          })}
        </ol>

        <div className={`carga-inicial-consejo${tarda ? ' carga-inicial-consejo-visible' : ''}`} aria-hidden={!tarda}>
          <span className="carga-inicial-consejo-icono"><Lightbulb size={15} aria-hidden="true" /></span>
          <p key={consejo} className="carga-inicial-consejo-texto">{consejo}</p>
        </div>
      </main>

      <footer className="carga-inicial-pie">Sistema de Gestión Institucional de Colaciones · v1.0</footer>
    </div>
  )
}
