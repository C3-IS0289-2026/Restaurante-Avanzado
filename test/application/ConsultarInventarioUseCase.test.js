import test from 'node:test';
import assert from 'node:assert/strict';
import { ConsultarInventarioUseCase } from '../../src/application/use-cases/ConsultarInventarioUseCase.js';
import { InventoryItem } from '../../src/domain/entities/InventoryItem.js';
import { EntityNotFoundError, ValidationError } from '../../src/domain/exceptions/DomainErrors.js';

function fila(id, nombre, stock, minimo) {
  return { id, nombre, unidad_medida: 'kg', stock_actual: stock.toFixed(2), punto_reorden: minimo.toFixed(2) };
}

const ingredientes = [
  fila(1, 'Sal', 5, 2),
  fila(2, 'Pimienta', 1, 3),
  fila(3, 'Ajo', 0, 1),
  fila(4, 'Tomate', 1, 6),
  fila(5, 'Ñame', 2, 4),
  fila(6, 'Arroz', 3, 3),
  fila(7, 'Zanahoria', 0, 4)
];

function preparar(movimientos = []) {
  return new ConsultarInventarioUseCase({
    ingredienteService: {
      async getAll() { return ingredientes; },
      async getById(id) { return ingredientes.find(item => item.id === id) ?? null; }
    },
    movimientoInventarioService: {
      async getByIngredienteId(id) {
        assert.equal(id, 1);
        return movimientos;
      }
    }
  });
}

test('listar conserva el orden y devuelve entidades con déficit y nivel de alerta', async () => {
  const items = await preparar().listar();
  assert.ok(items.every(item => item instanceof InventoryItem));
  assert.deepEqual(items.map(item => item.id), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(items.map(item => [item.deficit(), item.alertLevel()]), [
    [0, null], [2, 'CRITICO'], [1, 'AGOTADO'], [5, 'CRITICO'],
    [2, 'CRITICO'], [0, 'CRITICO'], [4, 'AGOTADO']
  ]);
});

test('alertas excluye el stock sano y ordena por nivel, déficit y nombre en español', async () => {
  const alertas = await preparar().alertas();
  assert.deepEqual(alertas.map(item => item.name), [
    'Zanahoria', 'Ajo', 'Tomate', 'Ñame', 'Pimienta', 'Arroz'
  ]);
});

test('historial ordena por fecha e identificador sin modificar el arreglo original', async () => {
  const filas = Object.freeze([
    { id: 1, fecha_movimiento: '2026-02-02' },
    { id: 10, fecha_movimiento: '2026-02-01' },
    { id: 2, fecha_movimiento: '2026-02-01' }
  ]);
  const { ingrediente, movimientos } = await preparar(filas).historial('1');
  assert.ok(ingrediente instanceof InventoryItem);
  assert.equal(ingrediente.id, 1);
  assert.deepEqual(movimientos.map(m => m.id), [2, 10, 1]);
  assert.deepEqual(filas.map(m => m.id), [1, 10, 2]);
});

test('historial rechaza identificadores inválidos y devuelve 404 para un ingrediente inexistente', async () => {
  const caso = preparar();
  for (const id of [0, -1, 'abc', 1.5, true]) {
    await assert.rejects(caso.historial(id), ValidationError);
  }
  await assert.rejects(caso.historial(99), error =>
    error instanceof EntityNotFoundError && error.httpStatus === 404 &&
    error.message === 'Ingrediente con ID 99 no encontrado.'
  );
});
