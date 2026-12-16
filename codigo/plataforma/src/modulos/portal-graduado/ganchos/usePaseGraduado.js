import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { origenPortalGraduados } from '@/servidor/origen/origen-graduados'
import { obtenerGraduadoPorId } from '@/cliente/api/graduados'
import { obtenerInvitadosDeEgresado } from '@/cliente/api/invitados'
import { FORMULAS_JURAMENTO } from '@/compartido/componentes/SeccionJuramento'
import {
  datosCalendario, enlaceParaCompartir, enlacesMensajeria, fechaDeCeremonia,
  lugarDeCeremonia, nombreDeCeremonia, textoFechaCeremonia, valorQr,
} from '@/modulos/portal-graduado/datos/paseGraduado'

/** Datos y acciones del pase confirmado: copiar enlace, agendar e imprimir con butacas al día. */
export function usePaseGraduado({ graduadoBase, invitadosBase }) {
  const [copiado, setCopiado] = useState(false)
  const [datosImpresion, setDatosImpresion] = useState(null)
  const [errorImpresion, setErrorImpresion] = useState('')
  const [preparandoImpresion, setPreparandoImpresion] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- descarta lo impreso si cambian los datos de origen
  useEffect(() => { setDatosImpresion(null) }, [graduadoBase, invitadosBase])

  const vigente = datosImpresion?.id === graduadoBase?.id
  const graduado = vigente ? { ...graduadoBase, ...datosImpresion.graduado } : graduadoBase
  const invitados = vigente ? datosImpresion.invitados : invitadosBase

  const asientos = graduado?.asientos || (graduado?.asiento_id ? [graduado.asiento_id] : [])
  const faltanButacas = !graduado?.asiento_id || invitados.some((inv) => !inv.asiento_id && !inv.menor_en_brazos)
  const fecha = fechaDeCeremonia(graduado)
  const lugar = lugarDeCeremonia(graduado)
  const enlace = enlaceParaCompartir(origenPortalGraduados(), graduado)
  const calendario = datosCalendario({ fecha, graduado, lugar, enlace })

  const copiarEnlace = () => {
    if (!navigator.clipboard) return
    navigator.clipboard.writeText(enlace)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 3000)
  }

  const descargarICal = () => {
    if (!calendario) return
    const url = URL.createObjectURL(new Blob([calendario.ics], { type: 'text/calendar;charset=utf-8' }))
    const enlaceDescarga = document.createElement('a')
    enlaceDescarga.href = url
    enlaceDescarga.setAttribute('download', calendario.nombreArchivo)
    document.body.appendChild(enlaceDescarga)
    enlaceDescarga.click()
    document.body.removeChild(enlaceDescarga)
    URL.revokeObjectURL(url)
  }

  // Antes de imprimir, trae butacas y acompañantes actualizados.
  const imprimirPase = async () => {
    if (preparandoImpresion) return
    setPreparandoImpresion(true)
    setErrorImpresion('')
    try {
      const [actualizado, grupo] = await Promise.all([obtenerGraduadoPorId(graduadoBase.id), obtenerInvitadosDeEgresado(graduadoBase.id)])
      if (!actualizado || !Array.isArray(grupo)) throw new Error('Datos incompletos')
      flushSync(() => setDatosImpresion({ id: graduadoBase.id, graduado: actualizado, invitados: grupo }))
    } catch {
      setErrorImpresion('No pudimos actualizar las butacas. Volvé a intentar la impresión para usar los datos vigentes.')
      setPreparandoImpresion(false)
      return
    }
    setPreparandoImpresion(false)
    const tituloAnterior = document.title
    document.title = `Pase_Oficial_Beltran_${String(graduado?.nombre || 'Graduado').replace(/\s+/g, '_')}`
    document.body.classList.add('imprimiendo-pase-oficial-beltran')
    const restaurar = () => {
      document.title = tituloAnterior
      document.body.classList.remove('imprimiendo-pase-oficial-beltran')
      window.removeEventListener('afterprint', restaurar)
    }
    window.addEventListener('afterprint', restaurar)
    window.print()
    setTimeout(restaurar, 2000)
  }

  return {
    graduado,
    invitados,
    asientos,
    faltanButacas,
    textoFecha: textoFechaCeremonia(fecha),
    lugar,
    nombreCeremonia: nombreDeCeremonia(graduado),
    formulaJuramento: FORMULAS_JURAMENTO[graduado?.formula_juramento] || FORMULAS_JURAMENTO.PATRIA,
    enlace,
    mensajeria: enlacesMensajeria(enlace),
    calendario,
    qr: valorQr(graduado, asientos),
    copiado,
    copiarEnlace,
    descargarICal,
    imprimirPase,
    errorImpresion,
  }
}
