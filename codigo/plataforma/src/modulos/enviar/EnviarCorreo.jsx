'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft, FlaskConical, Mail, Send } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { VistaCorreo } from '@/compartido/componentes/VistaCorreo'
import { generarPlantillaComunicado } from '@/compartido/correo'
import { enviarPruebaComunicado } from '@/cliente/api/comunicados'
import { useEnviarCorreo } from './ganchos/useEnviarCorreo'
import { useEnvioEnTandas } from './ganchos/useEnvioEnTandas'
import { personas, tituloGrupo } from './datos/enviar'
import { ElegirDestinatarios } from './componentes/ElegirDestinatarios'
import { EscribirMensaje } from './componentes/EscribirMensaje'
import { ModalEnvio } from './componentes/ModalEnvio'
import { SinAcceso } from './componentes/SinAcceso'

/**
 * «Enviar un correo»: el organizador elige a quién, escribe el mensaje, lo ve
 * como va a llegar y lo manda. Se abre en /enviar (independiente) o dentro del panel.
 */
export function EnviarCorreo({ independiente = false }) {
  const datos = useEnviarCorreo()
  const envio = useEnvioEnTandas()
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const [aviso, setAviso] = useState(null)
  const [probando, setProbando] = useState(false)
  const { permiso, destinatarios, asunto, mensaje, grupo, ceremonia } = datos

  const lista = destinatarios.lista
  const ejemplo = lista[0]?.nombre || permiso.nombre || 'Sofía'
  const html = useMemo(() => generarPlantillaComunicado({
    nombre: ejemplo,
    asunto: asunto.trim() || 'Acá va el asunto',
    mensaje: mensaje.trim() || 'Acá va tu mensaje.',
  }), [ejemplo, asunto, mensaje])

  const falta = !lista.length ? 'Elegí a quién se lo mandás.' : !asunto.trim() ? 'Escribí el asunto.' : !mensaje.trim() ? 'Escribí el mensaje.' : null

  async function mandar() {
    if (falta) return
    const ok = await confirmar({
      titulo: '¿Mandamos el correo?',
      descripcion: `Le va a llegar a ${personas(lista.length)} (${tituloGrupo(grupo).toLowerCase()}${ceremonia ? `, ${ceremonia.nombre}` : ''}). Una vez enviado no se puede deshacer.`,
      textoConfirmar: `Sí, mandar a ${lista.length}`,
      tipo: 'info',
    })
    if (ok) envio.empezar(lista, { ceremoniaId: datos.ceremoniaId, asunto: asunto.trim(), mensaje: mensaje.trim() })
  }

  async function probar() {
    setProbando(true)
    setAviso(null)
    try {
      const r = await enviarPruebaComunicado({ asunto, mensaje })
      setAviso(r.simulado
        ? { tipo: 'advertencia', texto: 'No hay un servicio de correo configurado: la prueba quedó guardada sin enviar.' }
        : { tipo: 'exito', texto: `Te mandamos una prueba a ${r.correo}. Revisá tu bandeja.` })
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setProbando(false)
    }
  }

  const contenido = permiso.estado === 'cargando'
    ? <Cargando texto="Abriendo…" className="py-24" />
    : permiso.estado !== 'ok'
      ? <SinAcceso estado={permiso.estado} />
      : (
        <div className="space-y-5">
          <header>
            <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-texto"><Mail size={24} className="text-acento" /> Enviar un correo</h1>
            <p className="mt-1 text-sm text-apagado">Mandale un mensaje a los graduados o a sus acompañantes. Antes de enviarlo vas a ver cómo les llega.</p>
          </header>
          {!datos.ceremoniaId && <p role="alert" className="rounded-xl bg-alerta-suave p-3 text-sm font-bold text-alerta">No hay ceremonias cargadas todavía.</p>}
          <Aviso mensaje={aviso} alCerrar={() => setAviso(null)} />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="space-y-5">
              <ElegirDestinatarios datos={datos} />
              <EscribirMensaje asunto={asunto} setAsunto={datos.setAsunto} mensaje={mensaje} setMensaje={datos.setMensaje} />
            </div>
            <section aria-labelledby="titulo-vista" className="space-y-4 rounded-tarjeta border border-borde bg-superficie p-5 sm:p-6 lg:sticky lg:top-4 lg:self-start">
              <h2 id="titulo-vista" className="flex items-center gap-2 text-base font-black text-texto">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-suave text-sm text-acento">3</span> Así les va a llegar
              </h2>
              <VistaCorreo html={html} titulo={`Ejemplo: el correo de ${ejemplo}`} alto={520} />
              <div className="flex flex-col gap-2 border-t border-borde pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Boton icono={FlaskConical} onClick={probar} cargando={probando} disabled={!asunto.trim() || !mensaje.trim()}>Mandarme una prueba</Boton>
                <Boton variante="primario" tamano="grande" icono={Send} onClick={mandar} disabled={Boolean(falta) || destinatarios.cargando}>
                  {lista.length ? `Enviar a ${personas(lista.length)}` : 'Enviar'}
                </Boton>
              </div>
              {falta && <p className="text-right text-xs text-apagado">{falta}</p>}
            </section>
          </div>
        </div>
      )

  return (
    <div className={independiente ? 'min-h-dvh bg-fondo text-texto' : 'text-texto'}>
      {independiente && (
        <div className="border-b border-borde bg-superficie">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-black text-texto">
              <img src="/logo-oficial.png" alt="" width={28} height={28} className="rounded-md" /> SiGIC
            </span>
            <Boton tamano="chico" variante="fantasma" icono={ArrowLeft} onClick={() => { window.location.href = '/' }}>Volver al panel</Boton>
          </div>
        </div>
      )}
      <main className={independiente ? 'mx-auto max-w-6xl px-4 py-6 sm:py-8' : ''}>{contenido}</main>
      <ModalEnvio envio={envio} />
      {dialogoConfirmacion}
    </div>
  )
}
