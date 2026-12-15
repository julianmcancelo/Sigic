/**
 * Sonidos cortos con Web Audio, sin archivos de audio.
 * tipo: 'exito' | 'advertencia' | cualquier otro valor = error.
 */
export function reproducirSonido(tipo = 'exito') {
  if (typeof window === 'undefined') return
  try {
    const ContextoAudio = window.AudioContext || window.webkitAudioContext
    if (!ContextoAudio) return
    const ctx = new ContextoAudio()
    const volumen = ctx.createGain()
    volumen.connect(ctx.destination)

    const tono = (forma, desde, hasta, duracion) => {
      const osc = ctx.createOscillator()
      osc.type = forma
      osc.frequency.setValueAtTime(desde, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(hasta, ctx.currentTime + duracion)
      osc.connect(volumen)
      osc.start()
      osc.stop(ctx.currentTime + 0.3)
    }

    if (tipo === 'exito') {
      volumen.gain.setValueAtTime(0.15, ctx.currentTime)
      volumen.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      tono('sine', 587.33, 880, 0.15) // re5 → la5
      tono('triangle', 880, 1174.66, 0.15) // la5 → re6
    } else if (tipo === 'advertencia') {
      volumen.gain.setValueAtTime(0.15, ctx.currentTime)
      volumen.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
      tono('sawtooth', 440, 330, 0.25)
    } else {
      volumen.gain.setValueAtTime(0.2, ctx.currentTime)
      volumen.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      tono('square', 220, 150, 0.3)
    }
  } catch (err) {
    console.warn('Audio Context no permitido o bloqueado:', err)
  }
}
