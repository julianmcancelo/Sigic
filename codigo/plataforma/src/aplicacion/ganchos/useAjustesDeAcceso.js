'use client'
import { useState } from 'react'

const hayVentana = () => typeof window !== 'undefined'

/**
 * Ajustes de acceso que se recuerdan en el navegador: si ya se vio la pantalla
 * de carga en esta sesión, si se muestra la presentación inicial, si el ingreso
 * del graduado está oculto y si el acceso directo del personal está habilitado.
 */
export function useAjustesDeAcceso() {
  const [yaMostroSplashSesion, setYaMostroSplashSesion] = useState(
    () => (hayVentana() ? sessionStorage.getItem('sigic_splash_mostrado') === 'true' : false),
  )
  const [mostrarPresentacionInicial, setMostrarPresentacionInicial] = useState(
    () => (hayVentana() ? localStorage.getItem('mostrar_presentacion_inicial') !== 'false' : true),
  )
  const [accesoOculto, setAccesoOculto] = useState(
    () => (hayVentana() ? localStorage.getItem('acceso_oculto_egresado') !== 'false' : true),
  )
  const [accesoDirectoAdmin, setAccesoDirectoAdmin] = useState(
    () => (hayVentana() ? localStorage.getItem('acceso_directo_admin') !== 'false' : true),
  )

  return {
    yaMostroSplashSesion, setYaMostroSplashSesion,
    mostrarPresentacionInicial, setMostrarPresentacionInicial,
    accesoOculto, setAccesoOculto,
    accesoDirectoAdmin, setAccesoDirectoAdmin,
  }
}
