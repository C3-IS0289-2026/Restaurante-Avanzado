import { defaultContainer } from '../../container.js';

function datosIngrediente(item) {
  return {
    id: Number(item.id),
    nombre: item.name,
    unidad_medida: item.unit,
    stock_actual: Number(item.quantity),
    punto_reorden: Number(item.minStock)
  };
}

function toIngredienteDto(item) {
  return {
    ...datosIngrediente(item),
    en_alerta: item.isLowStock(),
    deficit: Number(item.deficit()),
    nivel_alerta: item.alertLevel()
  };
}

function toMovimientoDto(row) {
  return {
    id: Number(row.id),
    ingrediente_id: Number(row.ingrediente_id),
    tipo_movimiento: row.tipo_movimiento,
    cantidad: Number(row.cantidad),
    cuenta_id: row.cuenta_id == null ? null : Number(row.cuenta_id),
    fecha_movimiento: row.fecha_movimiento
  };
}

export async function handleInventarioRoutes(
  req,
  res,
  { path, method, query, body },
  container = defaultContainer
) {
  if (!path.startsWith('/api/inventario')) return null;
  const {
    registrarMovimientoInventarioUseCase,
    registrarIngredienteUseCase,
    consultarInventarioUseCase
  } = container;
  if (!registrarMovimientoInventarioUseCase || !registrarIngredienteUseCase || !consultarInventarioUseCase) {
    return null;
  }

  if (method === 'GET' && (path === '/api/inventario' || path === '/api/inventario/alertas')) {
    const items = path === '/api/inventario'
      ? await consultarInventarioUseCase.listar()
      : await consultarInventarioUseCase.alertas();
    return sendJson(res, 200, { success: true, count: items.length, data: items.map(toIngredienteDto) });
  }

  if (method === 'POST' && path === '/api/inventario') {
    const item = await registrarIngredienteUseCase.execute(body || {});
    return sendJson(res, 201, {
      success: true,
      message: 'Ingrediente registrado',
      data: datosIngrediente(item)
    });
  }

  const match = path.match(/^\/api\/inventario\/(\d+)\/movimientos$/);
  if (!match) return null;
  const ingredienteId = Number(match[1]);

  if (method === 'POST') {
    const { movimiento, ingrediente, alertaStockMinimo, notificacion } =
      await registrarMovimientoInventarioUseCase.execute({
        ingredienteId,
        tipoMovimiento: body?.tipo_movimiento,
        cantidad: body?.cantidad
      });
    return sendJson(res, 201, {
      success: true,
      message: 'Movimiento registrado',
      alertaStockMinimo,
      data: {
        movimiento: toMovimientoDto(movimiento),
        ingrediente: toIngredienteDto(ingrediente),
        alertaStockMinimo,
        notificacion
      }
    });
  }

  if (method === 'GET') {
    const { ingrediente, movimientos } = await consultarInventarioUseCase.historial(ingredienteId);
    return sendJson(res, 200, {
      success: true,
      count: movimientos.length,
      ingrediente: toIngredienteDto(ingrediente),
      data: movimientos.map(toMovimientoDto)
    });
  }
  return null;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
  return true;
}

export default handleInventarioRoutes;
