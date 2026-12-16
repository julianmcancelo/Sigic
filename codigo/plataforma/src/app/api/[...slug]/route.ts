// Punto de entrada de la API que no tiene ruta dedicada en app/api/.
// Toda la lógica vive en servidor/api/rutas/<recurso>.ts y la recorre
// servidor/api/enrutador.ts. Este archivo sólo prepara el pedido.
import { NextRequest, NextResponse } from 'next/server';
import { cabecerasCors } from '@/servidor/api/ayudantes';
import { asegurarInicializacion } from '@/servidor/api/inicializacion';
import { despachar } from '@/servidor/api/enrutador';

type ParametrosRuta = { params: Promise<{ slug: string[] }> };

async function leerCuerpoJson(req: NextRequest) {
  try {
    return await req.json();
  } catch {
    // Cuerpo vacío o que no es JSON: algunas operaciones no llevan cuerpo.
    return {};
  }
}

// Tauri y los navegadores externos requieren responder el preflight antes de
// realizar solicitudes autenticadas a la API.
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cabecerasCors(req) });
}

export async function GET(req: NextRequest, { params }: ParametrosRuta) {
  const headers = cabecerasCors(req);
  try {
    await asegurarInicializacion();
  } catch (error: any) {
    console.error('Error al inicializar la base de datos:', error);
    return NextResponse.json({ error: 'No se pudo inicializar la base de datos' }, { status: 500, headers });
  }
  const { slug } = await params;
  return despachar('GET', { req, slug, path: slug.join('/'), headers, body: {} });
}

export async function POST(req: NextRequest, { params }: ParametrosRuta) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  const body = await leerCuerpoJson(req);
  return despachar('POST', { req, slug, path: slug.join('/'), headers, body });
}

export async function PUT(req: NextRequest, { params }: ParametrosRuta) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  const body = await leerCuerpoJson(req);
  return despachar('PUT', { req, slug, path: slug.join('/'), headers, body });
}

export async function DELETE(req: NextRequest, { params }: ParametrosRuta) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  return despachar('DELETE', { req, slug, path: slug.join('/'), headers, body: {} });
}
