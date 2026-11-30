import React, { useState, useEffect } from 'react'
import { ShieldCheck, Sparkles, GraduationCap } from 'lucide-react'

export function PantallaCargaInicial({ saliendo = false }) {
  const [paso, setPaso] = useState(0)

  const estadosCarga = [
    'Conectando con la base institucional...',
    'Verificando certificados y padrón de graduados...',
    'Sincronizando auditorio y protocolo de colación...',
    'Sistema listo'
  ]

  useEffect(() => {
    const timer1 = setTimeout(() => setPaso(1), 600)
    const timer2 = setTimeout(() => setPaso(2), 1200)
    const timer3 = setTimeout(() => setPaso(3), 1800)
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [])

  return (
    <main className={`sigic-boot-screen sigic-boot-console sigic-welcome${saliendo ? ' is-leaving' : ''}`} style={{
      position: 'relative',
      minHeight: '100vh',
      width: '100vw',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at 50% 40%, #0c2038 0%, #061120 50%, #02070f 100%)',
      color: '#ffffff',
      fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif'
    }}>
      {/* Resplandor ambiental dinámico Beltrán */}
      <div style={{
        position: 'absolute',
        top: '30%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '560px',
        height: '560px',
        background: 'radial-gradient(circle, rgba(2, 132, 199, 0.22) 0%, rgba(8, 127, 189, 0.08) 50%, transparent 70%)',
        filter: 'blur(60px)',
        pointerEvents: 'none',
        zIndex: 0
      }} aria-hidden="true" />

      {/* Trama sutil geométrica institucional de fondo */}
      <div style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.04,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        maskImage: 'radial-gradient(circle at center, black 30%, transparent 80%)',
        pointerEvents: 'none',
        zIndex: 0
      }} aria-hidden="true" />

      {/* Contenido Central */}
      <section style={{
        position: 'relative',
        zIndex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '0 24px',
        maxWidth: '520px',
        width: '100%'
      }} aria-live="polite" aria-label="Iniciando SiGIC">
        
        {/* Isotipo con aura de carga Beltrán */}
        <div style={{
          position: 'relative',
          width: '108px',
          height: '108px',
          display: 'grid',
          placeItems: 'center',
          marginBottom: '26px'
        }}>
          {/* Anillo de pulso rotativo */}
          <div style={{
            position: 'absolute',
            inset: '-6px',
            borderRadius: '34px',
            border: '2px dashed rgba(56, 189, 248, 0.45)',
            animation: 'sigic-boot-spin 12s linear infinite',
            transform: 'rotate(45deg)'
          }} aria-hidden="true" />

          {/* Halo sutil de fondo */}
          <div style={{
            position: 'absolute',
            inset: '2px',
            borderRadius: '26px',
            background: 'rgba(2, 132, 199, 0.2)',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 0 35px rgba(2, 132, 199, 0.35)',
            transform: 'rotate(45deg)'
          }} aria-hidden="true" />

          {/* Logo Oficial SiGIC */}
          <div style={{
            position: 'relative',
            zIndex: 2,
            width: '74px',
            height: '74px',
            borderRadius: '20px',
            background: '#ffffff',
            padding: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4), inset 0 1px rgba(255,255,255,0.8)'
          }}>
            <img src="/logo-oficial.png" alt="SiGIC" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
        </div>

        {/* Badge Institucional Superior */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '4px 14px',
          borderRadius: '999px',
          background: 'rgba(56, 189, 248, 0.1)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          marginBottom: '14px'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8', boxShadow: '0 0 8px #38bdf8' }} />
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Instituto Tecnológico Beltrán
          </span>
        </div>

        {/* Título Principal */}
        <h1 style={{
          fontSize: 'clamp(2.4rem, 5vw, 3.2rem)',
          fontWeight: 900,
          letterSpacing: '-0.03em',
          lineHeight: 1.05,
          margin: '0 0 8px',
          background: 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
        }}>
          SiGIC
        </h1>

        {/* Subtítulo Oficial Institucional */}
        <p style={{
          fontSize: '0.96rem',
          color: '#94a3b8',
          margin: '0 0 28px',
          fontWeight: 500,
          letterSpacing: '-0.01em'
        }}>
          Sistema de Gestión Institucional de Colaciones
        </p>

        {/* Línea de Carga Fina y Elegante */}
        <div style={{
          width: '260px',
          height: '3px',
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '999px',
          overflow: 'hidden',
          position: 'relative',
          marginBottom: '16px'
        }} aria-hidden="true">
          <div style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: paso === 0 ? '25%' : paso === 1 ? '55%' : paso === 2 ? '85%' : '100%',
            background: 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)',
            borderRadius: '999px',
            boxShadow: '0 0 12px rgba(56, 189, 248, 0.8)',
            transition: 'width 0.45s cubic-bezier(0.16, 1, 0.3, 1)'
          }} />
        </div>

        {/* Estado Dinámico Humano */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '12px',
          color: '#cbd5e1',
          fontWeight: 600,
          minHeight: '20px'
        }}>
          <span style={{
            display: 'inline-block',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: paso === 3 ? '#34d399' : '#38bdf8',
            boxShadow: `0 0 8px ${paso === 3 ? '#34d399' : '#38bdf8'}`
          }} />
          <span>{estadosCarga[paso]}</span>
        </div>
      </section>

      {/* Pie Institucional Oficial */}
      <footer style={{
        position: 'absolute',
        bottom: '24px',
        left: '32px',
        right: '32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '11px',
        color: '#64748b',
        fontWeight: 600,
        letterSpacing: '0.02em',
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        paddingTop: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <GraduationCap size={14} style={{ color: '#38bdf8' }} />
          <span>Tecnicatura Superior en Analista de Sistemas</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={14} style={{ color: '#34d399' }} />
          <span>Conexión institucional segura</span>
        </div>
      </footer>
    </main>
  )
}
