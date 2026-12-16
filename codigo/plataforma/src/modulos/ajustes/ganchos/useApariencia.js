import { useState } from 'react'
import { actualizarAjuste } from '@/cliente/api/ajustes'
import { FONDO_POR_DEFECTO } from '@/compartido/datos/fondos-pantalla'

const leer = (clave, defecto) => (typeof window !== 'undefined' ? localStorage.getItem(clave) ?? defecto : defecto)

/** Fondo de pantalla, cuadrícula y marca de agua. Se guardan en este equipo y avisan al marco con eventos. */
export function useApariencia(avisar) {
  const [fondoId, setFondoId] = useState(() => leer('sigic_fondo', FONDO_POR_DEFECTO))
  const [cuadricula, setCuadricula] = useState(() => leer('sigic_cuadricula', 'true') !== 'false')
  const [marcaAgua, setMarcaAgua] = useState(() => leer('sigic_marca_agua', 'true') !== 'false')

  function cambiarFondo(id) {
    setFondoId(id)
    localStorage.setItem('sigic_fondo', id)
    window.dispatchEvent(new CustomEvent('sigic-fondo-cambiado', { detail: id }))
    localStorage.setItem('sigic_tema', id === 'alabaster' ? 'claro' : 'oscuro')
    actualizarAjuste('fondo_pantalla', id).catch(() => {})
    avisar('exito', 'Fondo cambiado.')
  }

  function alternarCuadricula() {
    const nuevo = !cuadricula
    setCuadricula(nuevo)
    localStorage.setItem('sigic_cuadricula', String(nuevo))
    window.dispatchEvent(new CustomEvent('sigic-cuadricula-cambiada', { detail: nuevo }))
  }

  function alternarMarcaAgua() {
    const nuevo = !marcaAgua
    setMarcaAgua(nuevo)
    localStorage.setItem('sigic_marca_agua', String(nuevo))
    window.dispatchEvent(new CustomEvent('sigic-marca-agua-cambiada', { detail: nuevo }))
  }

  return { fondoId, cuadricula, marcaAgua, cambiarFondo, alternarCuadricula, alternarMarcaAgua }
}
