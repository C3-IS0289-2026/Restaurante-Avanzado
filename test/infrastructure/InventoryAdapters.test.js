import test from 'node:test';
import assert from 'node:assert/strict';

import { InventoryItem } from '../../src/domain/entities/InventoryItem.js';
import { IInventoryRepository } from '../../src/domain/repositories/contracts.js';
import { PgInventoryRepository } from '../../src/infrastructure/repositories/PgInventoryRepository.js';
import { StockNotificationService } from '../../src/infrastructure/services/StockNotificationService.js';
import { createContainer } from '../../src/infrastructure/container.js';
import { LowStockAlertPublisher } from '../../src/application/events/LowStockAlertPublisher.js';

/**
 * Pruebas de los adapters reales de HU-011.2 (patrón Adapter, GoF estructural).
 * Los adaptados (IngredienteService y NotificacionService) se reemplazan por objetos
 * falsos inyectados por constructor, por lo que no se requiere base de datos.
 */

// Filas como las devuelve pg: los NUMERIC llegan como texto.
const filasIngrediente = [
  { id: 1, nombre: 'Harina', stock_actual: '5', unidad_medida: 'kg', punto_reorden: '10' },
  { id: 2, nombre: 'Aceite', stock_actual: '20', unidad_medida: 'lt', punto_reorden: '5' }
];

function crearIngredienteServiceFalso(filas = filasIngrediente) {
  return {
    async getAll() {
      return filas;
    }
  };
}

function crearNotificacionServiceFalso() {
  const llamadas = [];
  return {
    llamadas,
    async crearAlertaStockMinimo(nombre, stockActual, puntoReorden) {
      llamadas.push({ nombre, stockActual, puntoReorden });
      return { id: llamadas.length };
    }
  };
}

test('Adapter - PgInventoryRepository traduce filas SQL a InventoryItem y cumple IInventoryRepository', async () => {
  const repo = new PgInventoryRepository(crearIngredienteServiceFalso());

  assert.ok(repo instanceof IInventoryRepository);

  const items = await repo.getAllItems();

  assert.equal(items.length, 2);
  assert.ok(items[0] instanceof InventoryItem);
  assert.equal(items[0].id, 1);
  assert.equal(items[0].name, 'Harina');
  assert.equal(items[0].quantity, 5);
  assert.equal(items[0].unit, 'kg');
  assert.equal(items[0].minStock, 10);
  assert.equal(items[0].isLowStock(), true);
  assert.equal(items[1].isLowStock(), false);
});

test('Adapter - StockNotificationService traduce InventoryItem a crearAlertaStockMinimo', async () => {
  const notificacionFalsa = crearNotificacionServiceFalso();
  const adapter = new StockNotificationService(notificacionFalsa);

  await adapter.notifyLowStock([
    new InventoryItem({ id: 1, name: 'Harina', quantity: 5, unit: 'kg', minStock: 10 }),
    new InventoryItem({ id: 3, name: 'Sal', quantity: 1, unit: 'kg', minStock: 2 })
  ]);

  assert.deepEqual(notificacionFalsa.llamadas, [
    { nombre: 'Harina', stockActual: 5, puntoReorden: 10 },
    { nombre: 'Sal', stockActual: 1, puntoReorden: 2 }
  ]);
});

test('Adapter - container.js arma CheckLowStockUseCase con los adapters y alerta solo el stock bajo', async () => {
  const notificacionFalsa = crearNotificacionServiceFalso();
  const container = createContainer({
    ingredienteService: crearIngredienteServiceFalso(),
    notificacionService: notificacionFalsa,
    usuarioService: { async getAll() { return []; } }
  });

  const useCase = container.checkLowStockUseCase;
  assert.ok(useCase.inventoryRepository instanceof PgInventoryRepository);
  // El adapter de notificación llega como observador del publicador.
  assert.ok(useCase.notificationService instanceof LowStockAlertPublisher);
  assert.ok(useCase.notificationService.observers.some(o => o instanceof StockNotificationService));

  const lowStock = await useCase.execute();

  assert.equal(lowStock.length, 1);
  assert.equal(lowStock[0].name, 'Harina');
  assert.deepEqual(notificacionFalsa.llamadas, [
    { nombre: 'Harina', stockActual: 5, puntoReorden: 10 }
  ]);
});
