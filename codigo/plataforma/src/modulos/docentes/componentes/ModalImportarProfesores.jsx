import { useState } from 'react'
import { CheckCircle2, Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import * as XLSX from 'xlsx'
import { importarProfesoresMasivo } from '@/cliente/api/academico'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'

const soloDigitos = (dni) => String(dni || '').replace(/\D/g, '')
const VISIBLES = 8

/** Columnas aceptadas: se reconocen varias formas de escribir cada encabezado. */
function leerFila(fila) {
  const nombre = fila.nombre || fila.Nombre || fila.NOMBRE || fila['Nombre Completo'] || fila.profesor || fila.Docente || ''
  const dni = String(fila.dni || fila.DNI || fila.documento || fila.Documento || '').trim()
  const carrera = fila.carrera || fila.Carrera || fila.CARRERA || fila.Departamento || ''
  const materia = fila.materia || fila.Materia || fila.MATERIA || fila.Asignatura || ''
  return { nombre: String(nombre).trim(), dni, carrera: String(carrera).trim(), materia: String(materia).trim() }
}

function descargarPlantilla() {
  const ejemplo = [
    { 'Nombre Completo': 'Lic. Mariano Benítez', 'DNI': '28456123', 'Carrera': 'Desarrollo de Software', 'Materia': 'Programación III' },
    { 'Nombre Completo': 'Ing. Valeria Rossi', 'DNI': '31987654', 'Carrera': 'Desarrollo de Software', 'Materia': 'Bases de Datos' },
    { 'Nombre Completo': 'Prof. Carlos Méndez', 'DNI': '25678912', 'Carrera': 'Análisis de Sistemas', 'Materia': 'Análisis de Sistemas II' },
    { 'Nombre Completo': 'Ing. Laura Gómez', 'DNI': '33456789', 'Carrera': 'Redes y Telecomunicaciones', 'Materia': 'Seguridad de la Información' },
  ]
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(ejemplo), 'Docentes')
  XLSX.writeFile(libro, 'Plantilla_Docentes_SiGIC.xlsx')
}

/** Cargar muchos docentes de una vez desde un Excel o CSV. */
export function ModalImportarProfesores({ onCerrar, onCompletado, profesoresExistentes = [] }) {
  const [archivo, setArchivo] = useState(null)
  const [filas, setFilas] = useState([])
  const [procesando, setProcesando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [error, setError] = useState(null)

  const dnisExistentes = new Set(profesoresExistentes.map((p) => soloDigitos(p.dni)).filter(Boolean))
  const yaExiste = (f) => Boolean(soloDigitos(f.dni) && dnisExistentes.has(soloDigitos(f.dni)))
  const existentes = filas.filter(yaExiste).length

  function elegirArchivo(e) {
    const elegido = e.target.files[0]
    if (!elegido) return
    setArchivo(elegido)
    setError(null)
    const esCsv = elegido.name.toLowerCase().endsWith('.csv')
    const lector = new FileReader()
    lector.onload = (evt) => {
      try {
        const libro = XLSX.read(evt.target.result, { type: esCsv ? 'string' : 'binary' })
        const hoja = libro.Sheets[libro.SheetNames[0]]
        setFilas(XLSX.utils.sheet_to_json(hoja).map(leerFila).filter((f) => f.nombre))
      } catch {
        setFilas([])
        setError({ tipo: 'error', texto: 'No pudimos leer el archivo. Fijate que sea un Excel o CSV.' })
      }
    }
    // Un CSV se lee como texto para que los acentos lleguen bien.
    if (esCsv) lector.readAsText(elegido, 'UTF-8')
    else lector.readAsBinaryString(elegido)
  }

  async function importar() {
    if (!filas.length) return
    setProcesando(true)
    setError(null)
    try {
      setResultado(await importarProfesoresMasivo(filas))
    } catch (err) {
      setError({ tipo: 'error', texto: err.message || 'No se pudo cargar la lista. Probá de nuevo.' })
    } finally {
      setProcesando(false)
    }
  }

  const cerrar = () => (resultado?.ok ? onCompletado() : onCerrar())

  return (
    <Modal abierto alCerrar={cerrar} ancho="grande" titulo="Importar docentes desde Excel"
      descripcion="Una fila por docente con las columnas Nombre, DNI, Carrera y Materia."
      acciones={resultado ? (
        <Boton id="btn-finalizar-importacion-docentes" variante="primario" onClick={onCompletado}>Listo, ver docentes</Boton>
      ) : (
        <>
          <Boton id="btn-cerrar-modal-importar-docentes" onClick={onCerrar}>Cancelar</Boton>
          <Boton id="btn-confirmar-importacion-docentes" variante="primario" cargando={procesando} disabled={!filas.length} onClick={importar}>
            {filas.length ? `Cargar ${filas.length} ${filas.length === 1 ? 'docente' : 'docentes'}` : 'Cargar'}
          </Boton>
        </>
      )}>
      {resultado ? (
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-exito-suave text-exito"><CheckCircle2 size={28} /></div>
          <div>
            <h3 className="text-base font-black text-texto">Listo, la lista quedó cargada</h3>
            <p className="mt-1 max-w-sm text-sm text-apagado">{resultado.mensaje || `Se cargaron ${resultado.total || filas.length} docentes.`}</p>
          </div>
          <div className="grid w-full max-w-xs grid-cols-2 gap-3">
            <div className="rounded-xl bg-exito-suave p-3"><p className="text-xs font-bold text-exito">Nuevos</p><p className="text-xl font-black text-texto">{resultado.agregados ?? filas.length}</p></div>
            <div className="rounded-xl bg-fondo p-3"><p className="text-xs font-bold text-apagado">Actualizados</p><p className="text-xl font-black text-texto">{resultado.actualizados ?? 0}</p></div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Aviso mensaje={error} alCerrar={() => setError(null)} />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-suave p-3">
            <p className="text-sm text-texto-secundario">¿No tenés la planilla? Bajá un modelo y completalo.</p>
            <Boton tamano="chico" icono={Download} onClick={descargarPlantilla}>Bajar modelo</Boton>
          </div>

          {!archivo ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-borde bg-fondo p-8 text-center transition hover:border-acento">
              <Upload size={24} className="text-acento" />
              <span className="text-sm font-bold text-texto">Elegí el archivo de Excel o CSV</span>
              <span className="text-xs text-apagado">Antes de cargar vas a ver quiénes son nuevos y a quiénes se les actualizan los datos.</span>
              <input type="file" accept=".csv, .xlsx, .xls" onChange={elegirArchivo} className="hidden" />
            </label>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-borde bg-fondo p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileSpreadsheet size={22} className="shrink-0 text-exito" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-texto">{archivo.name}</p>
                  <p className="text-xs text-apagado">{filas.length} docentes encontrados · {filas.length - existentes} nuevos{existentes ? ` · ${existentes} ya estaban (se actualizan)` : ''}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <label className="inline-flex h-8 cursor-pointer items-center rounded-control border border-borde px-3 text-xs font-bold text-texto-secundario hover:bg-entrada">
                  Cambiar<input type="file" accept=".csv, .xlsx, .xls" onChange={elegirArchivo} className="hidden" />
                </label>
                <Boton tamano="chico" variante="fantasma" icono={Trash2} aria-label="Quitar archivo" onClick={() => { setArchivo(null); setFilas([]) }} />
              </div>
            </div>
          )}

          {filas.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-borde">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-borde bg-fondo text-apagado">
                  <tr>{['', 'Nombre', 'DNI', 'Carrera', 'Materia'].map((t) => <th key={t} className="px-3 py-2 font-bold">{t}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {filas.slice(0, VISIBLES).map((f, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap px-3 py-2">{yaExiste(f) ? <Insignia tono="alerta">Ya estaba</Insignia> : <Insignia tono="exito">Nuevo</Insignia>}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-bold text-texto">{f.nombre}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-texto-secundario">{f.dni || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-texto-secundario">{f.carrera || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-texto-secundario">{f.materia || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filas.length > VISIBLES && <p className="border-t border-borde py-2 text-center text-xs text-apagado">y {filas.length - VISIBLES} más</p>}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
