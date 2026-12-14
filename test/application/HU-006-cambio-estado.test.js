import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../src/infrastructure/api/server.js';
import { createContainer } from '../../src/infrastructure/container.js';
import { KdsTicket } from '../../src/presentation/components/KdsTicket.js';
import { KdsPage } from '../../src/presentation/pages/KdsPage.js';

function crearElementoFalso() {
  const partes = {};
  return {
    isConnected: true,
    innerHTML: '',
    addEventListener() {},
    querySelector(selector) {
      if (!partes[selector]) {
        partes[selector] = { innerHTML: '', textContent: '', className: '', hidden: true };
      }
      return partes[selector];
    }
  };
}

async function iniciarServidor(t, estadoInicial) {
  const pedido = { id: 1, cuenta_id: 1, plato_id: 1, estado: estadoInicial, hora_envio: new Date(), notas: null };

  const detalleCuentaService = {
    async getKdsItems() {
      return [pedido];
    },
    async getById() {
      return pedido;
    },
    async update(id, datos) {
      Object.assign(pedido, datos);
      return pedido;
    }
  };

  const cuentaService = {
    async getById() {
      return { id: 1, mesa_id: 1, mesa_numero: 3, mesero_id: 2 };
    }
  };

  const container = createContainer({ detalleCuentaService, cuentaService });
  const server = createServer({ container });
  await new Promise(resolve => server.listen(0, resolve));
  t.after(() => server.close());

  return {
    url: `http://127.0.0.1:${server.address().port}/api/solicitudes`,
    pedido
  };
}

test('HU-006.1 - Cada ticket muestra el botón que corresponde a su estado', () => {
  const base = { id: 1, cantidad: 1, plato_nombre: 'Ajiaco', hora_envio: new Date().toISOString() };

  const recibido = new KdsTicket({ ...base, estado: 'Enviado a Cocina' }).template();
  const enPreparacion = new KdsTicket({ ...base, estado: 'En Preparación' }).template();
  const listo = new KdsTicket({ ...base, estado: 'Listo para Servir' }).template();

  assert.ok(recibido.includes('Iniciar preparación'));
  assert.ok(enPreparacion.includes('Marcar como listo'));
  assert.ok(!listo.includes('kds-btn'));
  assert.ok(listo.includes('Esperando al mesero'));
});

test('HU-006.2 - El backend avanza el pedido al siguiente estado y lo guarda', async (t) => {
  const { url, pedido } = await iniciarServidor(t, 'Enviado a Cocina');

  const respuesta = await fetch(`${url}/1/avanzar`, { method: 'PATCH' });
  const json = await respuesta.json();

  assert.equal(respuesta.status, 200);
  assert.equal(json.data.estadoAnterior, 'Enviado a Cocina');
  assert.equal(json.data.nuevoEstado, 'En Preparación');
  assert.equal(pedido.estado, 'En Preparación');
});

test('HU-006.3 - Al dar clic, la pantalla cambia el estado y vuelve a cargar el tablero', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });

  const llamadas = [];
  const api = {
    async obtenerTablero() {
      llamadas.push('obtenerTablero');
      return { recibidos: [], preparacion: [], listos: [], totalActivas: 0, demoradasCount: 0 };
    },
    async avanzarComanda(id) {
      llamadas.push(`avanzarComanda ${id}`);
      return { estadoAnterior: 'Enviado a Cocina', nuevoEstado: 'En Preparación' };
    }
  };

  const pagina = new KdsPage(api);
  pagina.element = crearElementoFalso();
  pagina.render();
  await pagina.avanzar('1', { disabled: false });

  assert.deepEqual(llamadas, ['obtenerTablero', 'avanzarComanda 1', 'obtenerTablero']);
  assert.ok(pagina.element.querySelector('#kdsMensaje').textContent.includes('En Preparación'));
});

test('HU-006.4 - No deja saltarse estados ni cambiar un pedido ya entregado', async (t) => {
  const recibido = await iniciarServidor(t, 'Enviado a Cocina');
  const saltoDeEstado = await fetch(`${recibido.url}/1/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nuevoEstado: 'Entregado' })
  });
  assert.equal(saltoDeEstado.status, 400);
  assert.equal((await saltoDeEstado.json()).code, 'INVALID_STATE_TRANSITION');
  assert.equal(recibido.pedido.estado, 'Enviado a Cocina');

  const entregado = await iniciarServidor(t, 'Entregado');
  const avanzarEntregado = await fetch(`${entregado.url}/1/avanzar`, { method: 'PATCH' });
  assert.equal(avanzarEntregado.status, 400);
  assert.equal((await avanzarEntregado.json()).code, 'INVALID_STATE_TRANSITION');
});
