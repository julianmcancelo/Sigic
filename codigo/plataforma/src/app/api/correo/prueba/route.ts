import { NextRequest, NextResponse } from 'next/server';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { enviarCorreo, generarPlantillaPrueba, ASUNTO_PRUEBA } from '@/servidor/correo/correo';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
  if (!auth.valido) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode });
  }

  const { destinatario } = await req.json().catch(() => ({ destinatario: '' }));
  const correo = String(destinatario || '').trim().toLowerCase();

  if (!EMAIL_VALIDO.test(correo)) {
    return NextResponse.json({ error: 'Ingresá un correo electrónico válido.' }, { status: 400 });
  }

  try {
    const resultado = await enviarCorreo(correo, ASUNTO_PRUEBA, generarPlantillaPrueba());

    return NextResponse.json({
      ok: true,
      mensaje: resultado.simulado ? 'No hay un servicio de correo configurado: el correo quedó guardado sin enviar.' : 'Listo, el correo salió. Revisá la bandeja de entrada.',
      proveedor: resultado.proveedor || 'smtp',
      id: resultado.id,
    });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo enviar el correo.';
    return NextResponse.json({ error: mensaje }, { status: 502 });
  }
}
