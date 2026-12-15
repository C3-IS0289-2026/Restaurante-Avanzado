
import test from 'node:test';
import assert from 'node:assert/strict';

import { createServer } from '../../src/infrastructure/api/server.js';
import { createContainer } from '../../src/infrastructure/container.js';

const datosValidos = {
  nombre: 'Bandeja Paisa',
  precio: 38000,
  descripcion: 'Plato típico',
  categoria: 'Platos Fuertes'
};

// Servicio simulado
function crearMock() {
  let platos = [];
  let siguienteId = 1;

  return {
    async getAll(filtros = {}) {
      return platos.filter(plato =>
        Object.entries(filtros).every(
          ([campo, valor]) => plato[campo] === valor
        )
      );
    },

    async getById(id) {
      return platos.find(p => p.id === Number(id)) || null;
    },

    async create(datos) {
      const plato = {
        ...datos,
        id: siguienteId++
      };

      platos.push(plato);
      return plato;
    },

    async update(id, datos) {
      const indice = platos.findIndex(
        p => p.id === Number(id)
      );

      if (indice === -1) return null;

      platos[indice] = {
        ...platos[indice],
        ...datos
      };

      return platos[indice];
    },

    async desactivar(id) {
      return this.update(id, { activo: false });
    },

    async reactivar(id) {
      return this.update(id, { activo: true });
    },

    async delete() {
      throw new Error('No se permite el borrado físico');
    }
  };
}

// Servidor independiente para cada prueba
async function prepararServidor(t) {

  const container = createContainer({
    platoService: crearMock()
  });

  const server = createServer({ container });

  await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
  });

  t.after(async () => {
    await new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
  });

  const url =
    `http://127.0.0.1:${server.address().port}`;

  return async function peticion(
    ruta,
    method = 'GET',
    datos
  ) {

    const respuesta = await fetch(url + ruta, {
      method,
      headers: {
        'Content-Type': 'application/json'
      },
      body: datos === undefined
        ? undefined
        : JSON.stringify(datos)
    });

    return {
      status: respuesta.status,
      json: await respuesta.json()
    };
  };
}

// Prueba 1: Crear plato
test('API - POST crea un plato con estado 201', async t => {

  const pedir = await prepararServidor(t);

  const r = await pedir(
    '/api/platos', 'POST', datosValidos
  );

  assert.equal(r.status, 201);
  assert.equal(r.json.data.nombre, 'Bandeja Paisa');
  assert.equal(r.json.data.activo, true);
});

// Prueba 2: Rechazar datos inválidos
test('API - POST rechaza precio cero con 400', async t => {

  const pedir = await prepararServidor(t);

  const r = await pedir('/api/platos', 'POST', {
    ...datosValidos,
    precio: 0
  });

  assert.equal(r.status, 400);
  assert.equal(r.json.code, 'VALIDATION_ERROR');
});

// Prueba 3: Consultar y filtrar
test('API - GET aplica filtros combinados', async t => {

  const pedir = await prepararServidor(t);

  await pedir('/api/platos', 'POST', datosValidos);

  const segundo = await pedir('/api/platos', 'POST', {
    ...datosValidos,
    nombre: 'Bandeja Especial'
  });

  await pedir(
    `/api/platos/${segundo.json.data.id}/desactivar`,
    'PATCH'
  );

  await pedir('/api/platos', 'POST', {
    nombre: 'Limonada',
    precio: 8000,
    categoria: 'Bebidas'
  });

  const r = await pedir(
    '/api/platos?categoria=Platos%20Fuertes&activo=true&q=BANDEJA'
  );

  assert.equal(r.status, 200);
  assert.equal(r.json.data.length, 1);
  assert.equal(r.json.data[0].nombre, 'Bandeja Paisa');
});

// Prueba 4: Consultar por ID
test('API - GET consulta un plato por ID', async t => {

  const pedir = await prepararServidor(t);

  const creado = await pedir(
    '/api/platos', 'POST', datosValidos
  );

  const r = await pedir(
    `/api/platos/${creado.json.data.id}`
  );

  assert.equal(r.status, 200);
  assert.equal(r.json.data.nombre, 'Bandeja Paisa');
});

// Prueba 5: Editar plato
test('API - PUT actualiza un plato con 200', async t => {

  const pedir = await prepararServidor(t);

  const creado = await pedir(
    '/api/platos', 'POST', datosValidos
  );

  const r = await pedir(
    `/api/platos/${creado.json.data.id}`,
    'PUT',
    {
      nombre: 'Bandeja Especial',
      precio: 45000
    }
  );

  assert.equal(r.status, 200);
  assert.equal(r.json.data.precio, 45000);
  assert.equal(r.json.data.nombre, 'Bandeja Especial');
});

// Prueba 6: Rechazar edición inválida
test('API - PUT rechaza datos inválidos con 400', async t => {

  const pedir = await prepararServidor(t);

  const creado = await pedir(
    '/api/platos', 'POST', datosValidos
  );

  const ruta = `/api/platos/${creado.json.data.id}`;

  for (const datos of [
    { precio: -5000 },
    { categoria: 'Inventada' }
  ]) {

    const r = await pedir(ruta, 'PUT', datos);

    assert.equal(r.status, 400);
    assert.equal(r.json.code, 'VALIDATION_ERROR');
  }
});

// Prueba 7: Plato inexistente
test('API - PUT devuelve 404 si no existe', async t => {

  const pedir = await prepararServidor(t);

  const r = await pedir(
    '/api/platos/999',
    'PUT',
    { precio: 45000 }
  );

  assert.equal(r.status, 404);
  assert.equal(r.json.code, 'ENTITY_NOT_FOUND');
});

// Prueba 8: Borrado lógico y reactivación
test('API - Desactiva y reactiva sin eliminar', async t => {

  const pedir = await prepararServidor(t);

  const creado = await pedir(
    '/api/platos', 'POST', datosValidos
  );

  const id = creado.json.data.id;

  const desactivado = await pedir(
    `/api/platos/${id}/desactivar`, 'PATCH'
  );

  assert.equal(desactivado.status, 200);
  assert.equal(desactivado.json.data.activo, false);

  const activos = await pedir('/api/platos?activo=true');

  assert.equal(activos.json.data.length, 0);

  const todos = await pedir('/api/platos');

  assert.equal(todos.json.data.length, 1);

  const reactivado = await pedir(
    `/api/platos/${id}/reactivar`, 'PATCH'
  );

  assert.equal(reactivado.status, 200);
  assert.equal(reactivado.json.data.activo, true);
  assert.equal(reactivado.json.data.id, id);
});

// Prueba 9: Validación de filtros
test('API - Rechaza estado inválido con 400', async t => {

  const pedir = await prepararServidor(t);

  const r = await pedir('/api/platos?activo=invalido');

  assert.equal(r.status, 400);
  assert.equal(r.json.code, 'VALIDATION_ERROR');
});
