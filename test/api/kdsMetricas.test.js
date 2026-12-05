import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../src/infrastructure/api/server.js';
import { createContainer } from '../../src/infrastructure/container.js';

function crearServidorDePrueba() {
  const pedidos = {
    1: { id: 1, cuenta_id: 1, plato_id: 1, estado: 'Enviado a Cocina', hora_envio: new Date(), notas: null },
    2: { id: 2, cuenta_id: 1, plato_id: 2, estado: 'Entregado', hora_envio: new Date(), notas: null }
  };

  const detalleCuentaService = {
    async getKdsItems() {
      return [pedidos[1]];
    },
    async getById(id) {
      return pedidos[id] ?? null;
    },
    async update(id, datos) {
      pedidos[id] = { ...pedidos[id], ...datos };
      return pedidos[id];
    }
  };

  const cuentaService = {
    async getById() {
      return { id: 1, mesa_id: 1, mesa_numero: 5 };
    },
    async recalcularTotales() {
      return {};
    }
  };

  const container = createContainer({ detalleCuentaService, cuentaService });
  return createServer({ container });
}

async function iniciar(t) {
  const server = crearServidorDePrueba();
  await new Promise(resolve => server.listen(0, resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}/api/solicitudes`;
}

function cancelar(url, id, motivo) {
  return fetch(`${url}/${id}/cancelar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ motivo })
  });
}

test('API métricas KDS - Responde 200 con todas las métricas', async (t) => {
  const url = await iniciar(t);

  const respuesta = await fetch(`${url}/kds/metricas?umbral=15`);
  const json = await respuesta.json();

  assert.equal(respuesta.status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.totalActivas, 1);
  assert.deepEqual(json.data.porEstado, { recibidos: 1, preparacion: 0, listos: 0 });
  assert.equal(json.data.porcentajeDemoradas, 0);
});

test('API métricas KDS - Umbral inválido responde 400 VALIDATION_ERROR', async (t) => {
  const url = await iniciar(t);

  for (const umbral of ['0', '-10', 'abc']) {
    const respuesta = await fetch(`${url}/kds/metricas?umbral=${umbral}`);
    const json = await respuesta.json();
    assert.equal(respuesta.status, 400);
    assert.equal(json.success, false);
    assert.equal(json.code, 'VALIDATION_ERROR');
  }
});

test('API cancelar - Con motivo cancela y guarda el motivo en las notas', async (t) => {
  const url = await iniciar(t);

  const respuesta = await cancelar(url, 1, 'Cliente cambió el pedido');
  const json = await respuesta.json();

  assert.equal(respuesta.status, 200);
  assert.equal(json.data.nuevoEstado, 'Cancelado');
  assert.ok(json.data.solicitud.notas.includes('[Cancelado: Cliente cambió el pedido]'));
});

test('API cancelar - Sin motivo o muy corto responde 400 VALIDATION_ERROR', async (t) => {
  const url = await iniciar(t);

  for (const motivo of [undefined, '', '  ', 'no']) {
    const respuesta = await cancelar(url, 1, motivo);
    const json = await respuesta.json();
    assert.equal(respuesta.status, 400);
    assert.equal(json.code, 'VALIDATION_ERROR');
  }
});

test('API cancelar - Un pedido ya entregado responde 400 INVALID_STATE_TRANSITION', async (t) => {
  const url = await iniciar(t);

  const respuesta = await cancelar(url, 2, 'Cliente cambió el pedido');
  const json = await respuesta.json();

  assert.equal(respuesta.status, 400);
  assert.equal(json.code, 'INVALID_STATE_TRANSITION');
});
