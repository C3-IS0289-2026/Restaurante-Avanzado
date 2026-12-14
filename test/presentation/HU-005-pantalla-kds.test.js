import test from 'node:test';
import assert from 'node:assert/strict';
import { ConsultarKdsSolicitudesUseCase } from '../../src/application/use-cases/ConsultarKdsSolicitudesUseCase.js';
import { KdsBoard } from '../../src/presentation/components/KdsBoard.js';
import { KdsTicket } from '../../src/presentation/components/KdsTicket.js';
import { KdsPage } from '../../src/presentation/pages/KdsPage.js';

const AHORA = Date.now();

function haceMinutos(minutos) {
  return new Date(AHORA - minutos * 60000);
}

const PEDIDOS = [
  { id: 1, cuenta_id: 1, plato_id: 1, cantidad: 2, estado: 'En Preparación', hora_envio: haceMinutos(5), plato_nombre: 'Ajiaco', mesa_numero: 3 },
  { id: 2, cuenta_id: 1, plato_id: 2, cantidad: 1, estado: 'Enviado a Cocina', hora_envio: haceMinutos(20), plato_nombre: 'Bandeja paisa', mesa_numero: 7 },
  { id: 3, cuenta_id: 2, plato_id: 3, cantidad: 3, estado: 'Enviado a Cocina', hora_envio: haceMinutos(2), plato_nombre: 'Limonada', mesa_numero: 12 },
  { id: 4, cuenta_id: 2, plato_id: 4, cantidad: 1, estado: 'Listo para Servir', hora_envio: haceMinutos(8), plato_nombre: 'Postre', mesa_numero: 12 }
];

async function consultarTablero() {
  const detalleCuentaService = {
    async getKdsItems() {
      return PEDIDOS;
    }
  };
  const casoDeUso = new ConsultarKdsSolicitudesUseCase({ detalleCuentaService });
  const tablero = await casoDeUso.execute({ agruparPorColumnas: true });
  return JSON.parse(JSON.stringify(tablero));
}

function crearElementoFalso() {
  const partes = {};
  return {
    isConnected: true,
    innerHTML: '',
    addEventListener() {},
    querySelector(selector) {
      if (!partes[selector]) {
        partes[selector] = { innerHTML: '', textContent: '' };
      }
      return partes[selector];
    }
  };
}

test('HU-005.1 - El tablero separa los pedidos en tres columnas por estado', async () => {
  const tablero = await consultarTablero();

  assert.deepEqual(tablero.recibidos.map(pedido => pedido.id), [2, 3]);
  assert.deepEqual(tablero.preparacion.map(pedido => pedido.id), [1]);
  assert.deepEqual(tablero.listos.map(pedido => pedido.id), [4]);

  const html = new KdsBoard(tablero).template();
  assert.ok(html.includes('Recibidos'));
  assert.ok(html.includes('En Preparación'));
  assert.ok(html.includes('Listos'));
});

test('HU-005.2 - La pantalla pide los pedidos nuevos cada 5 segundos sin recargar', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });

  let consultas = 0;
  const api = {
    async obtenerTablero() {
      consultas += 1;
      return { recibidos: [], preparacion: [], listos: [], totalActivas: 0, demoradasCount: 0 };
    }
  };

  const pagina = new KdsPage(api);
  pagina.element = crearElementoFalso();
  pagina.render();
  assert.equal(consultas, 1);

  t.mock.timers.tick(5000);
  assert.equal(consultas, 2);

  t.mock.timers.tick(5000);
  assert.equal(consultas, 3);
});

test('HU-005.3 - El ticket muestra mesa, plato, cantidad, notas y mesero', () => {
  const html = new KdsTicket({
    id: 8,
    estado: 'Enviado a Cocina',
    mesa_numero: 3,
    cantidad: 2,
    plato_nombre: 'Ajiaco',
    notas: 'Sin alcaparras',
    mesero_nombre: 'Ana',
    tiempo_espera_minutos: 4,
    hora_envio: new Date().toISOString()
  }).template();

  assert.ok(html.includes('Mesa 3'));
  assert.ok(html.includes('2x'));
  assert.ok(html.includes('Ajiaco'));
  assert.ok(html.includes('Sin alcaparras'));
  assert.ok(html.includes('Ana'));
  assert.ok(html.includes('4 min'));
});

test('HU-005.3 - Las notas con etiquetas HTML se muestran como texto', () => {
  const html = new KdsTicket({
    id: 9,
    estado: 'Enviado a Cocina',
    cantidad: 1,
    plato_nombre: 'Sopa',
    notas: '<b>sin sal</b>',
    hora_envio: new Date().toISOString()
  }).template();

  assert.ok(html.includes('&lt;b&gt;sin sal&lt;/b&gt;'));
  assert.ok(!html.includes('<b>sin sal</b>'));
});

test('HU-005.4 - Los pedidos salen ordenados del que más lleva esperando al más nuevo', async () => {
  const tablero = await consultarTablero();

  assert.deepEqual(tablero.recibidos.map(pedido => pedido.id), [2, 3]);
  assert.ok(tablero.recibidos[0].tiempo_espera_minutos > tablero.recibidos[1].tiempo_espera_minutos);
});
