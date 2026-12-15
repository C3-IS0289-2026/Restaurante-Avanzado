
import { defaultContainer } from '../../container.js';
import { ValidationError } from '../../../domain/exceptions/DomainErrors.js';

// Función para enviar respuestas JSON
function responder(res, status, data) {

  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8'
  });

  res.end(JSON.stringify(data));
}

// Validar el ID recibido
function validarId(valor) {

  const id = Number(valor);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new ValidationError('El ID del plato es inválido');
  }

  return id;
}

// Rutas HTTP para la gestión de platos
export async function handlePlatosRoutes(
  req,
  res,
  { path, method, query, body },
  container = defaultContainer
) {

  const { gestionarPlatoUseCase } = container;

  // 1. GET - Listar platos
  if (method === 'GET' && path === '/api/platos') {

    const platos = await gestionarPlatoUseCase.listarPlatos({
      categoria: query?.categoria,
      activo: query?.activo,
      q: query?.q
    });

    responder(res, 200, {
      success: true,
      count: platos.length,
      data: platos
    });

    return true;
  }

  // 2. POST - Crear plato
  if (method === 'POST' && path === '/api/platos') {

    const plato = await gestionarPlatoUseCase.crearPlato(body);

    responder(res, 201, {
      success: true,
      data: plato
    });

    return true;
  }

  // Identificar rutas con ID
  const coincidencia = path.match(
    /^\/api\/platos\/([^/]+)(?:\/(desactivar|reactivar))?$/
  );

  if (!coincidencia) {
    return false;
  }

  const id = validarId(coincidencia[1]);
  const accion = coincidencia[2];

  // 3. GET - Consultar plato por ID
  if (method === 'GET' && !accion) {

    const plato = await gestionarPlatoUseCase.obtenerPlatoPorId(id);

    responder(res, 200, {
      success: true,
      data: plato
    });

    return true;
  }

  // 4. PUT - Actualizar plato
  if (method === 'PUT' && !accion) {

    const plato = await gestionarPlatoUseCase.actualizarPlato(
      id,
      body
    );

    responder(res, 200, {
      success: true,
      data: plato
    });

    return true;
  }

  // 5. PATCH - Desactivar plato
  if (method === 'PATCH' && accion === 'desactivar') {

    const plato = await gestionarPlatoUseCase.desactivarPlato(id);

    responder(res, 200, {
      success: true,
      data: plato
    });

    return true;
  }

  // 6. PATCH - Reactivar plato
  if (method === 'PATCH' && accion === 'reactivar') {

    const plato = await gestionarPlatoUseCase.reactivarPlato(id);

    responder(res, 200, {
      success: true,
      data: plato
    });

    return true;
  }

  return false;
}
