'use client'

import { useState } from 'react'
import { Calendar, GraduationCap, Moon, Plus, Search, Sun, Trash2, Users } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { Selector } from '@/compartido/diseno/componentes/Selector'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { Tabla } from '@/compartido/diseno/componentes/Tabla'
import { EncabezadoModulo } from '@/compartido/diseno/componentes/EncabezadoModulo'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { useModoOscuro } from '@/compartido/ganchos/useModoOscuro'

const TOKENS = [
  'fondo', 'superficie', 'borde', 'texto', 'texto-secundario', 'apagado', 'tenue', 'suave', 'entrada', 'pista',
  'acento', 'primario', 'marca', 'exito', 'exito-suave', 'alerta', 'alerta-suave', 'peligro', 'peligro-suave',
]

// Filas de muestra para ver la tabla (no son datos reales).
const FILAS_MUESTRA = [
  { id: 1, nombre: 'Persona de ejemplo 1', carrera: 'Analista de Sistemas', estado: 'ACEPTADO', invitados: 3 },
  { id: 2, nombre: 'Persona de ejemplo 2', carrera: 'Desarrollo de Software', estado: 'PENDIENTE', invitados: 0 },
]

/** Catálogo del sistema de diseño: referencia visual para rehacer pantallas. */
export function CatalogoDiseno() {
  const oscuro = useModoOscuro()
  const [pestana, setPestana] = useState('tarjetas')
  const [modalAbierto, setModalAbierto] = useState(false)
  const alternarTema = () => document.documentElement.classList.toggle('dark')

  return (
    <main className="min-h-screen bg-fondo text-texto">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-8">
        <EncabezadoModulo
          icono={GraduationCap}
          titulo="Sistema de diseño de SiGIC"
          descripcion="Componentes de src/compartido/diseno. Usá sólo estos al rehacer una pantalla."
          acciones={
            <Boton icono={oscuro ? Sun : Moon} onClick={alternarTema}>
              {oscuro ? 'Ver en claro' : 'Ver en oscuro'}
            </Boton>
          }
        />

        <Tarjeta titulo="Colores" descripcion="Clases bg-*, text-* y border-* con estos nombres. Cambian solas con el tema.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {TOKENS.map((t) => (
              <div key={t} className="overflow-hidden rounded-control border border-borde">
                <div className="h-12" style={{ background: `var(--sg-${t})` }} />
                <p className="px-2 py-1.5 font-mono text-[11px] text-apagado">{t}</p>
              </div>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Botones" descripcion="Boton: variante y tamaño.">
          <div className="flex flex-wrap items-center gap-3">
            <Boton variante="primario" icono={Plus}>Primario</Boton>
            <Boton variante="secundario">Secundario</Boton>
            <Boton variante="suave">Suave</Boton>
            <Boton variante="fantasma">Fantasma</Boton>
            <Boton variante="peligro" icono={Trash2}>Peligro</Boton>
            <Boton variante="primario" cargando>Guardando</Boton>
            <Boton tamano="chico">Chico</Boton>
            <Boton tamano="grande" variante="primario">Grande</Boton>
          </div>
        </Tarjeta>

        <div className="grid gap-6 lg:grid-cols-2">
          <Tarjeta titulo="Insignias">
            <div className="flex flex-wrap gap-2">
              <Insignia>Neutro</Insignia>
              <Insignia tono="info">Info</Insignia>
              <Insignia tono="exito">Listo</Insignia>
              <Insignia tono="alerta">Pendiente</Insignia>
              <Insignia tono="peligro">Rechazado</Insignia>
            </div>
          </Tarjeta>
          <Tarjeta titulo="Pestañas">
            <Pestanas
              activa={pestana}
              alCambiar={setPestana}
              pestanas={[
                { id: 'tarjetas', texto: 'Tarjetas' },
                { id: 'lista', texto: 'Lista', contador: 12 },
                { id: 'personas', texto: 'Personas', icono: Users },
              ]}
            />
          </Tarjeta>
        </div>

        <Tarjeta titulo="Formularios" descripcion="CampoTexto y Selector, con etiqueta, ayuda y error.">
          <div className="grid gap-4 sm:grid-cols-3">
            <CampoTexto etiqueta="Buscar" placeholder="Nombre o DNI" icono={Search} />
            <CampoTexto etiqueta="Correo" placeholder="nombre@ejemplo.com" error="El correo no es válido." />
            <Selector etiqueta="Carrera" placeholder="Elegí una carrera" opciones={['Analista de Sistemas', 'Desarrollo de Software']} ayuda="Se usa para el padrón." />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Tabla" relleno={false} className="p-5 sm:p-6">
          <Tabla
            filas={FILAS_MUESTRA}
            columnas={[
              { clave: 'nombre', titulo: 'Nombre' },
              { clave: 'carrera', titulo: 'Carrera' },
              { clave: 'estado', titulo: 'Estado', celda: (f) => <Insignia tono={f.estado === 'ACEPTADO' ? 'exito' : 'alerta'}>{f.estado}</Insignia> },
              { clave: 'invitados', titulo: 'Invitados', alinear: 'derecha' },
            ]}
          />
        </Tarjeta>

        <div className="grid gap-6 lg:grid-cols-2">
          <EstadoVacio titulo="Todavía no hay ceremonias." descripcion="Creá la primera para empezar a cargar el padrón." icono={Calendar} accion={<Boton variante="primario" icono={Plus}>Nueva ceremonia</Boton>} />
          <Tarjeta titulo="Cargando y modal">
            <Cargando />
            <Boton onClick={() => setModalAbierto(true)}>Abrir modal</Boton>
          </Tarjeta>
        </div>
      </div>

      <Modal
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        titulo="Título del modal"
        descripcion="Se cierra con Escape o tocando afuera."
        acciones={
          <>
            <Boton onClick={() => setModalAbierto(false)}>Cancelar</Boton>
            <Boton variante="primario" onClick={() => setModalAbierto(false)}>Confirmar</Boton>
          </>
        }
      >
        <CampoTexto etiqueta="Nombre" placeholder="Escribí algo" />
      </Modal>
    </main>
  )
}
