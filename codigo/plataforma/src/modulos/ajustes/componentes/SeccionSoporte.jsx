import { useState } from 'react'
import { Mail, Save, Wrench } from 'lucide-react'
import { enviarCorreoPrueba } from '@/cliente/api/ajustes'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { CAMPOS_SOPORTE, INTERRUPTORES, interruptorActivo } from '../datos/ajustes'
import { FilaInterruptor } from './FilaInterruptor'

const CLAVES_SOPORTE = CAMPOS_SOPORTE.map((c) => c.clave)

/** Opciones técnicas, separadas para que el uso diario no las toque por error. */
export function SeccionSoporte({ datos, correoInicial }) {
  const [correo, setCorreo] = useState(correoInicial || '')
  const [enviando, setEnviando] = useState(false)
  const { confirmar, dialogoConfirmacion } = useConfirmacion()

  /** Pausar el portal deja afuera a todos los graduados: se pide confirmación antes. */
  async function alternar(clave) {
    if (clave === 'modo_mantenimiento' && !interruptorActivo(datos.ajustes, clave)) {
      const ok = await confirmar({
        titulo: 'Pausar el portal de graduados',
        descripcion: 'Mientras esté en pausa, ningún graduado va a poder entrar a su portal para confirmar ni cargar acompañantes.',
        textoConfirmar: 'Pausar',
        tipo: 'advertencia',
      })
      if (!ok) return
    }
    datos.alternar(clave)
  }

  async function probarCorreo(e) {
    e.preventDefault()
    if (!correo.trim()) return
    setEnviando(true)
    try {
      await enviarCorreoPrueba(correo)
      datos.avisar('exito', `Listo, mandamos un correo de prueba a ${correo}. Revisá la bandeja de entrada.`)
    } catch (err) {
      datos.avisar('error', err.message || 'El correo de prueba no salió. Avisale al equipo técnico.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-6">
      <p className="flex items-start gap-2 rounded-xl bg-alerta-suave p-3.5 text-sm font-semibold text-alerta">
        <Wrench size={16} className="mt-0.5 shrink-0" /> Estas opciones las maneja el equipo técnico. Si no estás seguro de qué hace una, no la cambies.
      </p>

      <section className="space-y-3">
        <h2 className="text-sm font-black text-texto">Probar el envío de correos</h2>
        <form onSubmit={probarCorreo} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <CampoTexto etiqueta="Mandar un correo de prueba a" type="email" placeholder="nombre@correo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} className="flex-1" />
          <Boton type="submit" icono={Mail} cargando={enviando} disabled={!correo.trim()}>Mandar prueba</Boton>
        </form>
      </section>

      <section className="space-y-3 border-t border-borde pt-5">
        <h2 className="text-sm font-black text-texto">Ingreso al sistema</h2>
        <div className="grid gap-2">
          {INTERRUPTORES.map((i) => (
            <FilaInterruptor key={i.clave} etiqueta={i.etiqueta} ayuda={i.ayuda} activo={interruptorActivo(datos.ajustes, i.clave)}
              ocupado={datos.ocupado === i.clave} alCambiar={() => alternar(i.clave)} />
          ))}
        </div>
      </section>

      <form className="space-y-3 border-t border-borde pt-5" onSubmit={(e) => { e.preventDefault(); datos.guardar(CLAVES_SOPORTE, 'soporte') }}>
        <h2 className="text-sm font-black text-texto">Identificador de los graduados</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {CAMPOS_SOPORTE.map(({ clave, etiqueta, ayuda }) => (
            <CampoTexto key={clave} etiqueta={etiqueta} ayuda={ayuda} value={datos.ajustes[clave] || ''} onChange={(e) => datos.cambiar(clave, e.target.value)} />
          ))}
        </div>
        <div className="flex justify-end">
          <Boton type="submit" icono={Save} disabled={!datos.cambiados(CLAVES_SOPORTE).length} cargando={datos.ocupado === 'soporte'}>Guardar</Boton>
        </div>
      </form>
      {dialogoConfirmacion}
    </div>
  )
}
