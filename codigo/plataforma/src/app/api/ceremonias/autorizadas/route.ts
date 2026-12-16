import { NextRequest, NextResponse } from 'next/server';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { consultar } from '@/servidor/base-datos/conexion';

export async function GET(req: NextRequest) {
  const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
  if (!auth.valido) {
    return NextResponse.json(
      { error: auth.error || 'Sesión requerida' },
      { status: auth.statusCode || 401 }
    );
  }

  const usuario = auth.datos!;
  const esGestion = Boolean(usuario.rol && ROLES_GESTION.includes(usuario.rol));
  
  if (esGestion) {
    const result = await consultar(`
      SELECT c.*, TRUE AS habilitado, TRUE AS autorizado
      FROM ceremonias c
      ORDER BY c.activa DESC, c.fecha DESC
    `);
    return NextResponse.json(result.rows);
  }

  const result = await consultar(`
        SELECT c.*, TRUE AS habilitado, TRUE AS autorizado
        FROM ceremonias c
        INNER JOIN ceremonias_usuarios_autorizados cua ON cua.ceremonia_id = c.id
        WHERE cua.usuario_id = $1
        ORDER BY c.activa DESC, c.fecha DESC
      `, [usuario.id]);

  return NextResponse.json(result.rows);
}
