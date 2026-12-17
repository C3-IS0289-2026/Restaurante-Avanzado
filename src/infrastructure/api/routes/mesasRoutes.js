
import { defaultContainer } from '../../container.js';
import { ValidationError } from '../../../domain/exceptions/DomainErrors.js';

/**
 * Rutas HTTP para la gestión autónoma de mesas.
 * HU-C3-01 - Issue #117
 */
export async function handleMesasRoutes(
  req,
  res,
  { path, method, query = {}, body },
  container = defaultContainer
) {

  const { gestionarMesaUseCase } = container;

  // GET /api/mesas
  if (method === 'GET' && path === '/api/mesas') {

    const mesas = await gestionarMesaUseCase.consultar({
      estado: query.estado
    });

    return sendJson(res, 200, {
      success: true,
      count: mesas.length,
      data: mesas
    });
  }
  // CA-2: POST /api/mesas
  if (method === 'POST' && path === '/api/mesas') {

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new ValidationError(
        'Cuerpo de solicitud JSON inválido o ausente'
      );
    }

    const { numero, capacidad, estado } = body;

    const mesa = await gestionarMesaUseCase.crear({
      numero,
      capacidad,
      estado
    });

    return sendJson(res, 201, {
      success: true,
      data: mesa
    });
  }
  // CA-4: PATCH /api/mesas/:id/estado
const matchEstado = path.match(
  /^\/api\/mesas\/(\d+)\/estado$/
);

if (method === 'PATCH' && matchEstado) {

  const mesaId = Number(matchEstado[1]);
  const { estado } = body || {};

  const mesa = await gestionarMesaUseCase.cambiarEstado(
    mesaId,
    estado
  );

  return sendJson(res, 200, {
    success: true,
    data: mesa
  });
}
  return false;
}
/**
 * Envía una respuesta HTTP en formato JSON.
 */
function sendJson(res, statusCode, data) {

  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8'
  });

  res.end(JSON.stringify(data));

  return true;
}