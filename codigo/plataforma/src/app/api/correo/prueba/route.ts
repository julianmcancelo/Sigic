import { NextRequest, NextResponse } from 'next/server';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { enviarCorreo } from '@/servidor/correo/correo';
import { armarMuestraCorreo, esMuestraCorreo } from '@/servidor/correo/muestras';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
  if (!auth.valido) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode });
  }

  const { destinatario, plantilla } = await req.json().catch(() => ({ destinatario: '', plantilla: '' }));
  const correo = String(destinatario || '').trim().toLowerCase();

  if (!EMAIL_VALIDO.test(correo)) {
    return NextResponse.json({ error: 'Ingresá un correo electrónico válido.' }, { status: 400 });
  }

  try {
    // Sin plantilla (o una desconocida) se manda la prueba simple de siempre.
    const muestra = armarMuestraCorreo(
      esMuestraCorreo(plantilla) ? plantilla : 'prueba',
      new URL(req.url).origin,
      new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }),
    );
    const resultado = await enviarCorreo(correo, muestra.asunto, muestra.html);

    return NextResponse.json({
      ok: true,
      mensaje: 'Resend aceptó el correo para su entrega.',
      proveedor: resultado.proveedor || 'smtp',
      id: resultado.id,
    });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo enviar el correo.';
    return NextResponse.json({ error: mensaje }, { status: 502 });
  }
}
