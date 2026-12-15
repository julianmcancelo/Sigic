import * as XLSX from 'xlsx'

const FILAS_EJEMPLO = [
  { 'Nombre Completo': 'García Juan Manuel', 'DNI': '40123456', 'Legajo': 'LEG-2024-001', 'Correo': 'juan.garcia@gmail.com', 'Carrera': 'Desarrollo de Software', 'Año': 2024 },
  { 'Nombre Completo': 'Martínez Lucía Belén', 'DNI': '41234567', 'Legajo': 'LEG-2024-002', 'Correo': 'lucia.martinez@gmail.com', 'Carrera': 'Automatización y Robótica', 'Año': 2024 },
  { 'Nombre Completo': 'Rodríguez Matías', 'DNI': '39987654', 'Legajo': 'LEG-2024-003', 'Correo': 'matias.rodriguez@gmail.com', 'Carrera': 'Redes e Infraestructura', 'Año': 2024 },
]

/** Descarga el Excel modelo con las columnas que entiende el importador. */
export function descargarPlantillaExcel() {
  const hoja = XLSX.utils.json_to_sheet(FILAS_EJEMPLO)
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, 'Graduados')
  XLSX.writeFile(libro, 'Plantilla_Padron_SiGIC.xlsx')
}
