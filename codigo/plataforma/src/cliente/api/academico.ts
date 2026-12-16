// Profesores, carreras, materias y estudiantes habilitados.

import { BASE_API, cabeceras, pedidoSinDuplicar } from './base';

export async function obtenerProfesores() {
  const res = await pedidoSinDuplicar(`${BASE_API}/profesores`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo cargar la lista de profesores');
  return res.json();
}

export async function crearProfesor(datos: any) {
  const res = await fetch(`${BASE_API}/profesores`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo crear el profesor');
  return json;
}

export async function importarProfesoresMasivo(profesores: any[]) {
  const res = await fetch(`${BASE_API}/profesores/importar`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ profesores })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron importar los profesores');
  return json;
}

export async function editarProfesor(id: string | number, datos: any) {
  const res = await fetch(`${BASE_API}/profesores/${id}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el profesor');
  return json;
}

export async function eliminarProfesor(id: string | number) {
  const res = await fetch(`${BASE_API}/profesores/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo eliminar el profesor');
  return true;
}

export async function obtenerCarreras() {
  const res = await pedidoSinDuplicar(`${BASE_API}/carreras`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo cargar la lista de carreras');
  return res.json();
}

export async function crearCarrera(datos: { nombre: string; sigla?: string; duracion_anios?: number }) {
  const res = await fetch(`${BASE_API}/carreras`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo guardar la carrera');
  return json;
}

export async function obtenerMaterias(carreraId?: string) {
  const param = carreraId ? `?carrera_id=${encodeURIComponent(carreraId)}` : '';
  const res = await pedidoSinDuplicar(`${BASE_API}/materias${param}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudieron cargar las materias');
  return res.json();
}

export async function crearMateria(datos: { carrera_id: string; nombre: string; anio_cursada: number; profesor_titular_id?: string | null }) {
  const res = await fetch(`${BASE_API}/materias`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo guardar la materia');
  return json;
}

export async function obtenerEstudiantesHabilitados(carreras?: string[], busqueda?: string) {
  const params = new URLSearchParams();
  if (carreras && carreras.length > 0) {
    params.set('carreras', carreras.join(','));
  }
  if (busqueda && busqueda.trim()) {
    params.set('q', busqueda.trim());
  }
  const queryStr = params.toString() ? `?${params.toString()}` : '';
  const res = await pedidoSinDuplicar(`${BASE_API}/estudiantes-habilitados${queryStr}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo cargar la nómina de estudiantes habilitados');
  return res.json();
}
