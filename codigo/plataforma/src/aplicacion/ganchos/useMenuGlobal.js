'use client'
import { useState, useEffect } from 'react'

/**
 * Menú de SiGIC (Ctrl K) y modal «Acerca de», disponibles en cualquier pantalla.
 * El menú también se abre con el evento `sigic-abrir-menu`.
 */
export function useMenuGlobal() {
  const [menuInicioGlobalAbierto, setMenuInicioGlobalAbierto] = useState(false)
  const [mostrarModalAcercaDeGlobal, setMostrarModalAcercaDeGlobal] = useState(false)

  useEffect(() => {
    const alPulsarTecla = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenuInicioGlobalAbierto(abierto => !abierto)
      }
    }
    const alPedirMenu = () => setMenuInicioGlobalAbierto(abierto => !abierto)
    window.addEventListener('keydown', alPulsarTecla)
    window.addEventListener('sigic-abrir-menu', alPedirMenu)
    return () => {
      window.removeEventListener('keydown', alPulsarTecla)
      window.removeEventListener('sigic-abrir-menu', alPedirMenu)
    }
  }, [])

  return {
    menuInicioGlobalAbierto, setMenuInicioGlobalAbierto,
    mostrarModalAcercaDeGlobal, setMostrarModalAcercaDeGlobal,
  }
}
