import { useState, useEffect } from 'react'
import { Users, BadgeCheck, GraduationCap, Phone, Mail, Award, Calendar } from 'lucide-react'
import { obtenerCarreras } from '@/cliente/api/academico'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { Selector } from '@/compartido/diseno/componentes/Selector'
import { CARRERAS_PREDETERMINADAS } from '@/modulos/graduados/datos/carreras'

const OTRA_CARRERA = '__OTRA__'

function formularioInicial(graduado) {
  return {
    nombre: graduado.nombre || '',
    dni: graduado.dni || '',
    legajo: graduado.legajo || '',
    correo: graduado.correo || '',
    correo_personal: graduado.correo_personal || '',
    telefono: graduado.telefono || '',
    carrera: graduado.carrera || '',
    anio_inscripcion: graduado.anio_inscripcion || '',
    promedio: graduado.promedio !== null && graduado.promedio !== undefined ? graduado.promedio : '',
  }
}

const existeCarrera = (lista, nombre) => lista.some((c) => c.nombre.toLowerCase() === (nombre || '').toLowerCase())

/**
 * Edición de los datos académicos y de contacto de un graduado.
 * alGuardar(datos) debe lanzar un error si no se pudo guardar.
 */
export function ModalEditarGraduado({ graduado, alCerrar, alGuardar }) {
  const [form, setForm] = useState(() => formularioInicial(graduado))
  const [carreras, setCarreras] = useState(CARRERAS_PREDETERMINADAS)
  const [esOtraCarrera, setEsOtraCarrera] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cambiar = (campo) => (e) => setForm((p) => ({ ...p, [campo]: e.target.value }))

  useEffect(() => {
    async function cargarCarreras() {
      try {
        const lista = await obtenerCarreras().catch(() => [])
        if (Array.isArray(lista) && lista.length > 0) {
          const mapeadas = lista.map((c) => ({ id: c.id, nombre: c.nombre, iniciales: c.sigla || '' }))
          setCarreras(mapeadas)
          if (graduado.carrera && !existeCarrera(mapeadas, graduado.carrera)) setEsOtraCarrera(true)
        } else if (graduado.carrera && !existeCarrera(CARRERAS_PREDETERMINADAS, graduado.carrera)) {
          setEsOtraCarrera(true)
        }
      } catch (err) {
        console.error('Error al cargar carreras en modal de edición:', err)
      }
    }
    cargarCarreras()
  }, [graduado])

  function elegirCarrera(e) {
    const valor = e.target.value
    setEsOtraCarrera(valor === OTRA_CARRERA)
    setForm((p) => ({ ...p, carrera: valor === OTRA_CARRERA ? '' : valor }))
  }

  function sugerirCorreoInstitucional() {
    const dni = form.dni.replace(/\D/g, '')
    if (dni) setForm((p) => ({ ...p, correo: `${dni}@itbeltran.com.ar` }))
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (!form.nombre.trim()) return setError('El nombre completo es requerido.')
    if (!form.dni.trim()) return setError('El DNI es requerido.')
    setError('')
    setGuardando(true)
    try {
      await alGuardar({
        ...form,
        dni: form.dni.replace(/\D/g, ''),
        promedio: form.promedio === '' ? null : form.promedio,
        anio_inscripcion: form.anio_inscripcion === '' ? null : Number(form.anio_inscripcion),
      })
    } catch (err) {
      setError(err.message || 'Error al actualizar graduado')
    } finally {
      setGuardando(false)
    }
  }

  // Sin repetidos: dos carreras con el mismo nombre serían la misma opción.
  const nombresCarrera = [...new Map(carreras.map((c) => [c.nombre, c])).values()]
  const opcionesCarrera = [
    ...nombresCarrera.map((c) => ({ valor: c.nombre, texto: `${c.nombre}${c.iniciales ? ` (${c.iniciales})` : ''}` })),
    { valor: OTRA_CARRERA, texto: '+ Otra carrera (personalizada)...' },
  ]

  return (
    <Modal
      abierto
      alCerrar={alCerrar}
      titulo="Actualizar graduado"
      descripcion="Modificá los datos académicos o de contacto del egresado."
      acciones={(
        <>
          <Boton variante="fantasma" onClick={alCerrar}>Cancelar</Boton>
          <Boton variante="primario" type="submit" form="form-editar-graduado" cargando={guardando}>
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </Boton>
        </>
      )}
    >
      <form id="form-editar-graduado" onSubmit={enviar} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {error && (
          <div role="alert" className="rounded-control bg-peligro-suave px-3.5 py-2 text-xs font-semibold text-peligro sm:col-span-2">{error}</div>
        )}

        <CampoTexto etiqueta="Nombre completo *" value={form.nombre} onChange={cambiar('nombre')} placeholder="Ej. Cancelo Julian" icono={Users} />
        <CampoTexto etiqueta="DNI *" value={form.dni} onChange={cambiar('dni')} placeholder="Ej. 40123456" icono={BadgeCheck} />
        <CampoTexto etiqueta="Legajo" value={form.legajo} onChange={cambiar('legajo')} placeholder="Ej. TSAS-2025-0100" icono={GraduationCap} />
        <CampoTexto etiqueta="Teléfono / WhatsApp" type="tel" value={form.telefono} onChange={cambiar('telefono')} placeholder="Ej. 11 3456-7890" icono={Phone} />

        <div className="relative sm:col-span-2">
          {form.dni && !form.correo && (
            <button type="button" onClick={sugerirCorreoInstitucional} className="absolute right-0 top-0 text-[11px] font-bold text-acento hover:underline cursor-pointer">
              + Beltrán (@itbeltran.com.ar)
            </button>
          )}
          <CampoTexto etiqueta="Correo institucional" type="email" value={form.correo} onChange={cambiar('correo')} placeholder="40123456@itbeltran.com.ar" icono={Mail} />
        </div>

        <CampoTexto className="sm:col-span-2" etiqueta="Correo personal (opcional)" type="email" value={form.correo_personal} onChange={cambiar('correo_personal')} placeholder="nombre@correo.com" icono={Mail} />

        <div className="space-y-2 sm:col-span-2">
          <Selector
            etiqueta="Carrera de graduación"
            placeholder="-- Seleccionar Carrera --"
            opciones={opcionesCarrera}
            value={esOtraCarrera ? OTRA_CARRERA : form.carrera}
            onChange={elegirCarrera}
          />
          {esOtraCarrera && (
            <CampoTexto etiqueta="Nombre de la carrera" value={form.carrera} onChange={cambiar('carrera')} placeholder="Ej. Tecnicatura Superior en Logística" icono={GraduationCap} />
          )}
        </div>

        <CampoTexto etiqueta="Promedio general" value={form.promedio} onChange={cambiar('promedio')} placeholder="Ej. 9.00" icono={Award} />
        <CampoTexto etiqueta="Año de inscripción" value={form.anio_inscripcion} onChange={cambiar('anio_inscripcion')} placeholder="Ej. 2022" icono={Calendar} />
      </form>
    </Modal>
  )
}
