import test from 'node:test';
import assert from 'node:assert/strict';
import { BaseComponent } from '../../src/presentation/components/BaseComponent.js';
import { InventoryApiClient } from '../../src/presentation/components/InventoryApiClient.js';
import { InventoryDashboardPage } from '../../src/presentation/pages/InventoryDashboardPage.js';

const ingrediente = { id: 7, nombre: 'Harina', unidad_medida: 'kg', stock_actual: 0, punto_reorden: 12 };
const movimiento = { tipo_movimiento: 'Ingreso', cantidad: 2 };

test('El panel de inventario se renderiza sin navegador', () => {
  const pagina = new InventoryDashboardPage();
  assert.ok(pagina instanceof BaseComponent);
  const elemento = pagina.render();
  assert.equal(elemento.className, 'inventory-dashboard');
  assert.match(elemento.innerHTML, /Alertas de Stock Crítico/);
  for (const id of ['inv-alertas', 'inv-form-crear', 'inv-tabla', 'inv-historial', 'inv-feedback']) {
    assert.ok(elemento.innerHTML.includes(`id="${id}"`));
  }
});

test('Las alertas distinguen los niveles, muestran los déficits y escapan los nombres', () => {
  const pagina = new InventoryDashboardPage();
  const html = pagina.renderAlertas([
    { ...ingrediente, nivel_alerta: 'AGOTADO', deficit: 12 },
    { ...ingrediente, nombre: 'Arroz<script>', stock_actual: 5, nivel_alerta: 'CRITICO', deficit: 7 }
  ]);
  assert.match(html, /Harina.*inv-nivel-agotado">AGOTADO.*Déficit: 12/s);
  assert.match(html, /Arroz&lt;script&gt;.*inv-nivel-critico">CRITICO.*Déficit: 7/s);
  assert.doesNotMatch(html, /<script>/);
  assert.match(pagina.renderAlertas([]), /No hay alertas/);
});

test('La tabla incluye los controles por ingrediente y escapa atributos y texto', () => {
  const pagina = new InventoryDashboardPage();
  const html = pagina.renderTabla([{ ...ingrediente, id: '7" onclick="x', unidad_medida: '<kg>' }]);
  assert.match(html, /Ingreso.*Merma\/Ajuste.*cantidad.*Registrar.*Ver historial/s);
  assert.match(html, /&lt;kg&gt;/);
  assert.doesNotMatch(html, /" onclick="/);
  assert.match(pagina.renderTabla([]), /No hay ingredientes/);
});

test('El historial conserva el orden recibido y escapa los datos de los movimientos', () => {
  const pagina = new InventoryDashboardPage();
  const html = pagina.renderHistorial(ingrediente, [
    { tipo_movimiento: 'Merma/Ajuste', cantidad: 1, fecha_movimiento: '<fecha>' },
    movimiento
  ]);
  assert.match(html, /&lt;fecha&gt;.*Merma\/Ajuste.*Ingreso/s);
  assert.match(pagina.renderHistorial(ingrediente, []), /No hay movimientos/);
});

test('El historial muestra la fecha ISO en hora local con formato colombiano', () => {
  const pagina = new InventoryDashboardPage();
  const iso = '2026-12-17T04:23:15.237Z';
  const html = pagina.renderHistorial(ingrediente, [{ ...movimiento, fecha_movimiento: iso }]);
  const local = new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'medium' });
  assert.ok(html.includes(local));
  assert.ok(!html.includes(iso));
});

test('El historial conserva y escapa el texto de una fecha inválida', () => {
  const pagina = new InventoryDashboardPage();
  const html = pagina.renderHistorial(ingrediente, [{ ...movimiento, fecha_movimiento: '<fecha> & hora' }]);
  assert.match(html, /&lt;fecha&gt; &amp; hora/);
  assert.doesNotMatch(html, /<fecha>/);
});

test('El cliente de inventario usa las rutas, métodos y cuerpos JSON del API', async () => {
  const base = 'http://localhost:3001/api/inventario';
  const ruta = base + '/7/movimientos';
  const llamadas = [];
  const registro = { ingrediente, movimiento };
  const respuestas = [
    { data: [ingrediente] }, { data: [] }, { data: ingrediente },
    { data: registro }, { ingrediente, data: [movimiento] }
  ];
  const cliente = new InventoryApiClient(undefined, async (url, opciones) => {
    llamadas.push([url, opciones]);
    return { ok: true, json: async () => ({ success: true, ...respuestas.shift() }) };
  });
  const datos = { nombre: 'Harina', unidad_medida: 'kg', stock_actual: 0, punto_reorden: 12 };
  assert.deepEqual(await cliente.listar(), [ingrediente]);
  assert.deepEqual(await cliente.alertas(), []);
  assert.deepEqual(await cliente.crearIngrediente(datos), ingrediente);
  assert.deepEqual(await cliente.registrarMovimiento(7, movimiento), registro);
  assert.deepEqual(await cliente.historial(7), { ingrediente, movimientos: [movimiento] });

  const get = { method: 'GET' };
  const post = { method: 'POST', headers: { 'Content-Type': 'application/json' } };
  assert.deepEqual(llamadas, [
    [base, get], [base + '/alertas', get],
    [base, { ...post, body: JSON.stringify(datos) }],
    [ruta, { ...post, body: JSON.stringify(movimiento) }],
    [ruta, get]
  ]);
});

test('El cliente conserva el mensaje y el código ante errores HTTP o del API', async () => {
  const code = 'BUSINESS_RULE_VIOLATION';
  const message = 'Stock insuficiente';
  for (const [status, success] of [[400, false], [200, false], [400, true]]) {
    const cliente = new InventoryApiClient('/inventario', async () => ({
      status, ok: status === 200, json: async () => ({ success, code, error: message })
    }));
    await assert.rejects(
      cliente.registrarMovimiento(7, { tipo_movimiento: 'Merma/Ajuste', cantidad: 50 }),
      { message, code }
    );
  }
});
