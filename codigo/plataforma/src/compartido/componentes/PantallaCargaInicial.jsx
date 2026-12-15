import React, { useState, useEffect } from 'react'
import '@/compartido/componentes/pantalla-carga.css'

const PASOS = [
  {
    label: 'Conexión',
    color: '#1BA1E2',
    mensaje: 'Conectando con la base institucional…',
  },
  {
    label: 'Padrón',
    color: '#1786D6',
    mensaje: 'Verificando certificados y padrón…',
  },
  {
    label: 'Auditorio',
    color: '#1662D6',
    mensaje: 'Sincronizando auditorio y butacas…',
  },
  {
    label: 'Listo',
    color: '#0E1E45',
    mensaje: 'Sistema listo para comenzar',
  },
]

export function PantallaCargaInicial({ saliendo = false }) {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let actual = 0
    const interval = setInterval(() => {
      actual = Math.min(100, actual + 3)
      setPct(actual)
      if (actual >= 100) clearInterval(interval)
    }, 50)
    return () => clearInterval(interval)
  }, [])

  const pasoActivo = Math.min(3, Math.floor(pct / 25))
  const mensajeActual = PASOS[pasoActivo].mensaje

  // Cada arco tiene un máximo de 130.5 de dasharray (25% cada uno)
  const arcos = PASOS.map((_, idx) => {
    const inicio = idx * 25
    const progresoPaso = Math.max(0, Math.min(1, (pct - inicio) / 25))
    return (progresoPaso * 130.5).toFixed(1)
  })

  return (
    <div
      className={`sigic-boot-screen${saliendo ? ' is-leaving' : ''}`}
      style={{
        minHeight: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#FAFBFD',
        color: '#0E1E45',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: '"Nunito", "Plus Jakarta Sans", system-ui, sans-serif',
        opacity: saliendo ? 0 : 1,
        transition: 'opacity 0.35s ease',
      }}
    >
      <style>{`
        @keyframes sigicFloatA { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(60px,40px) scale(1.08)} }
        @keyframes sigicFloatB { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-50px,-30px) scale(1.06)} }
        @keyframes sigicBreathe { 0%,100%{transform:scale(1)} 50%{transform:scale(1.035)} }
        @keyframes sigicSpin { to{transform:rotate(360deg)} }
        @keyframes sigicFade { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:none} }
        .sigic-fa { animation: sigicFloatA 16s ease-in-out infinite; }
        .sigic-fb { animation: sigicFloatB 18s ease-in-out infinite; }
        .sigic-breathe { animation: sigicBreathe 4s ease-in-out infinite; }
        .sigic-spin { animation: sigicSpin 9s linear infinite; }
        .sigic-msg { animation: sigicFade 0.35s ease-out; }
      `}</style>

      {/* Orbes suaves de fondo */}
      <div
        className="sigic-fa"
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          left: -220,
          top: -300,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(27,161,226,.16) 0%, rgba(27,161,226,0) 62%)',
          pointerEvents: 'none',
        }}
      />
      <div
        className="sigic-fb"
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 820,
          height: 820,
          right: -260,
          bottom: -360,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,30,69,.10) 0%, rgba(14,30,69,0) 62%)',
          pointerEvents: 'none',
        }}
      />

      {/* Encabezado */}
      <header
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          padding: '24px 36px',
        }}
      >
        <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.03em', color: '#0E1E45' }}>
          SiGIC
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#5A6680' }}>
          Instituto Tecnológico Beltrán
        </span>
      </header>

      {/* Centro */}
      <main
        style={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px 24px 48px',
        }}
      >
        <div
          role="status"
          aria-live="polite"
          aria-label={mensajeActual}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            width: '100%',
            maxWidth: 520,
          }}
        >
          {/* Anillo de 4 arcos + Logo central */}
          <div
            style={{
              position: 'relative',
              width: 216,
              height: 216,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              className="sigic-spin"
              width="216"
              height="216"
              viewBox="0 0 216 216"
              aria-hidden="true"
              style={{ position: 'absolute', inset: 0 }}
            >
              <circle
                cx="108"
                cy="108"
                r="106"
                fill="none"
                stroke="#DCE3EE"
                strokeWidth="1"
                strokeDasharray="1 7"
              />
            </svg>

            <svg
              width="216"
              height="216"
              viewBox="0 0 216 216"
              aria-hidden="true"
              style={{ position: 'absolute', inset: 0 }}
            >
              {[-85.65, 4.35, 94.35, 184.35].map((rot, i) => (
                <g key={i} transform={`rotate(${rot} 108 108)`}>
                  <circle
                    cx="108"
                    cy="108"
                    r="92"
                    fill="none"
                    stroke="#E8EDF4"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="130.5 600"
                  />
                  <circle
                    cx="108"
                    cy="108"
                    r="92"
                    fill="none"
                    stroke={PASOS[i].color}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={`${arcos[i]} 600`}
                    style={{ transition: 'stroke-dasharray 0.15s linear' }}
                  />
                </g>
              ))}
            </svg>

            <div
              className="sigic-breathe"
              style={{
                width: 132,
                height: 132,
                borderRadius: '50%',
                background: '#FFFFFF',
                boxShadow: '0 1px 0 #E8EDF4, 0 24px 48px rgba(14,30,69,.10)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src="/logo.png"
                alt="SiGIC"
                style={{ width: 68, height: 68, objectFit: 'contain' }}
              />
            </div>
          </div>

          {/* Porcentaje */}
          <div
            style={{
              marginTop: 34,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'center',
              fontVariantNumeric: 'tabular-nums',
              color: '#0E1E45',
            }}
          >
            <span style={{ fontSize: 68, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em' }}>
              {pct}
            </span>
            <span style={{ fontSize: 24, lineHeight: 1, fontWeight: 700, margin: '8px 0 0 4px', color: '#5A6680' }}>
              %
            </span>
          </div>

          {/* Mensaje */}
          <div style={{ marginTop: 12, minHeight: 26 }}>
            <p key={pasoActivo} className="sigic-msg" style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#2A3756' }}>
              {mensajeActual}
            </p>
          </div>

          {/* 4 barras de paso */}
          <ol
            style={{
              listStyle: 'none',
              margin: '38px 0 0',
              padding: 0,
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 14,
            }}
          >
            {PASOS.map((paso, idx) => {
              const inicio = idx * 25
              const fill = Math.max(0, Math.min(100, ((pct - inicio) / 25) * 100))
              const activo = pct >= inicio
              return (
                <li key={paso.label} style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
                  <div
                    style={{ height: 3, borderRadius: 999, background: '#E8EDF4', overflow: 'hidden' }}
                    aria-hidden="true"
                  >
                    <div
                      style={{
                        width: `${fill}%`,
                        height: '100%',
                        background: paso.color,
                        borderRadius: 999,
                        transition: 'width 0.15s linear',
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: activo ? 700 : 500,
                      color: activo ? '#0E1E45' : '#8A95A8',
                    }}
                  >
                    {paso.label}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </main>

      {/* Pie */}
      <footer
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          padding: '20px 36px',
          fontSize: 13,
          color: '#5A6680',
        }}
      >
        <span>Sistema de Gestión Institucional de Colaciones</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16A34A' }} />
          Conexión segura
        </span>
      </footer>
    </div>
  )
}
