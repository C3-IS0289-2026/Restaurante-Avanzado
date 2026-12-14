import test from 'node:test';
import assert from 'node:assert/strict';
import { KdsPage } from '../../src/presentation/pages/KdsPage.js';
import { KdsTicket } from '../../src/presentation/components/KdsTicket.js';

const COMANDAS = [
  { id: 1, mesa_numero: 3, plato_nombre: 'Ajiaco', plato_categoria: 'Platos Fuertes', es_demorado: true },
  { id: 2, mesa_numero: 7, plato_nombre: 'Limonada', plato_categoria: 'Bebidas', es_demorado: false },
  { id: 3, mesa_numero: 12, plato_nombre: 'Bandeja paisa', plato_categoria: 'Platos Fuertes', es_demorado: false }
];

function idsFiltrados(filtros) {
  const pagina = new KdsPage();
  pagina.filtros = { soloDemorados: false, categoria: '', texto: '', ...filtros };
  return pagina.filtrarComandas(COMANDAS).map(comanda => comanda.id);
}

test('KDS filtros - Sin filtros muestra todas las comandas', () => {
  assert.deepEqual(idsFiltrados({}), [1, 2, 3]);
});

test('KDS filtros - Solo demorados', () => {
  assert.deepEqual(idsFiltrados({ soloDemorados: true }), [1]);
});

test('KDS filtros - Por categoría', () => {
  assert.deepEqual(idsFiltrados({ categoria: 'Bebidas' }), [2]);
});

test('KDS filtros - Búsqueda por plato o por mesa', () => {
  assert.deepEqual(idsFiltrados({ texto: 'bandeja' }), [3]);
  assert.deepEqual(idsFiltrados({ texto: '7' }), [2]);
});

test('KDS filtros - Varios filtros a la vez', () => {
  assert.deepEqual(idsFiltrados({ categoria: 'Platos Fuertes', soloDemorados: true }), [1]);
  assert.deepEqual(idsFiltrados({ categoria: 'Bebidas', texto: 'ajiaco' }), []);
});

test('KDS UI - La página muestra los KPIs y los filtros', () => {
  const html = new KdsPage().render().innerHTML;

  assert.ok(html.includes('kdsPromedio'));
  assert.ok(html.includes('kdsPorcentaje'));
  assert.ok(html.includes('filtroDemorados'));
  assert.ok(html.includes('filtroCategoria'));
  assert.ok(html.includes('filtroTexto'));
});

test('KDS UI - El ticket activo tiene botón de cancelar y el entregado no', () => {
  const base = { id: 9, cantidad: 1, plato_nombre: 'Ajiaco', hora_envio: new Date().toISOString() };

  const activo = new KdsTicket({ ...base, estado: 'En Preparación' }).template();
  const entregado = new KdsTicket({ ...base, estado: 'Entregado' }).template();

  assert.ok(activo.includes('kds-btn-cancelar'));
  assert.ok(!entregado.includes('kds-btn-cancelar'));
});
