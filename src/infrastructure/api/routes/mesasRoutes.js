
import { defaultContainer } from '../../container.js';

/**
 * Rutas HTTP para consultar mesas
 */
export async function handleMesasRoutes(
  req,
  res,
  { path, method },
  container = defaultContainer
) {

  const { mesaService } = container;

  // GET /api/mesas
  if (method === 'GET' && path === '/api/mesas') {

    const mesas = await mesaService.getAll();

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8'
    });

    res.end(JSON.stringify({
      success: true,
      count: mesas.length,
      data: mesas
    }));

    return true;
  }

  return false;
}