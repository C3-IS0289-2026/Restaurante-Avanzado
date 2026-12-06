import test from 'node:test';
import assert from 'node:assert/strict';

import { InventoryItem } from '../../src/domain/entities/InventoryItem.js';
import { ValidationError } from '../../src/domain/exceptions/DomainErrors.js';
import { LowStockAlertPublisher } from '../../src/application/events/LowStockAlertPublisher.js';
import { AdminStockAlertNotifier } from '../../src/infrastructure/services/AdminStockAlertNotifier.js';
import { StockNotificationService } from '../../src/infrastructure/services/StockNotificationService.js';
import { createContainer } from '../../src/infrastructure/container.js';

/**
 * Pruebas del patrón Observer de HU-011.4: el sujeto LowStockAlertPublisher y sus
 * observadores (StockNotificationService y AdminStockAlertNotifier).
 * Los servicios de base de datos se reemplazan por objetos falsos; no se requiere PostgreSQL.
 */

const harina = () => new InventoryItem({ id: 1, name: 'Harina', quantity: 5, unit: 'kg', minStock: 10 });

function crearObservador(nombre, registro) {
  return {
    async notifyLowStock(items) {
      registro.push({ nombre, items: items.map(i => i.name) });
    }
  };
}

function crearNotificacionServiceFalso() {
  const llamadas = [];
  return {
    llamadas,
    async crearAlertaStockMinimo(nombre, stockActual, puntoReorden, usuarioDestinoId = null) {
      llamadas.push({ nombre, stockActual, puntoReorden, usuarioDestinoId });
      return { id: llamadas.length };
    }
  };
}

function crearUsuarioServiceFalso(usuarios) {
  const consultas = [];
  return {
    consultas,
    async getAll(options) {
      consultas.push(options);
      return usuarios.filter(u => u.rol === options.rol && u.activo === options.activo);
    }
  };
}

test('Observer - LowStockAlertPublisher avisa en orden a los suscritos y permite retirarlos', async () => {
  const registro = [];
  const a = crearObservador('A', registro);
  const b = crearObservador('B', registro);
  const publisher = new LowStockAlertPublisher();

  publisher.subscribe(a);
  const retirarB = publisher.subscribe(b);
  publisher.subscribe(a); // una segunda suscripción del mismo observador no duplica el aviso

  await publisher.notifyLowStock([harina()]);
  assert.deepEqual(registro, [
    { nombre: 'A', items: ['Harina'] },
    { nombre: 'B', items: ['Harina'] }
  ]);

  retirarB();
  registro.length = 0;
  await publisher.notifyLowStock([harina()]);
  assert.deepEqual(registro, [{ nombre: 'A', items: ['Harina'] }]);

  assert.equal(publisher.unsubscribe(b), false);
  assert.throws(() => publisher.subscribe({}), ValidationError);
});

test('Observer - el fallo de un observador no impide avisar a los demás', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const registro = [];
  const falla = { async notifyLowStock() { throw new Error('servicio caído'); } };
  const publisher = new LowStockAlertPublisher([falla, crearObservador('B', registro)]);

  const resultado = await publisher.notifyLowStock([harina()]);

  assert.deepEqual(registro, [{ nombre: 'B', items: ['Harina'] }]);
  assert.equal(resultado.notificados, 1);
  assert.equal(resultado.fallidos.length, 1);
  assert.equal(resultado.fallidos[0].observer, falla);
  assert.equal(resultado.fallidos[0].error.message, 'servicio caído');
});

test('Observer - AdminStockAlertNotifier alerta a cada Administrador activo', async () => {
  const usuarioFalso = crearUsuarioServiceFalso([
    { id: 7, rol: 'Administrador', activo: true },
    { id: 8, rol: 'Administrador', activo: false },
    { id: 9, rol: 'Mesero', activo: true }
  ]);
  const notificacionFalsa = crearNotificacionServiceFalso();
  const notifier = new AdminStockAlertNotifier(usuarioFalso, notificacionFalsa);

  await notifier.notifyLowStock([harina()]);

  assert.deepEqual(usuarioFalso.consultas, [{ rol: 'Administrador', activo: true }]);
  assert.deepEqual(notificacionFalsa.llamadas, [
    { nombre: 'Harina', stockActual: 5, puntoReorden: 10, usuarioDestinoId: 7 }
  ]);

  await notifier.notifyLowStock([]);
  assert.equal(usuarioFalso.consultas.length, 1, 'sin insumos no se consulta a los usuarios');
});

test('Observer - container.js conecta el publicador y un observador nuevo se agrega sin modificar el caso de uso', async () => {
  const notificacionFalsa = crearNotificacionServiceFalso();
  const container = createContainer({
    ingredienteService: {
      async getAll() {
        return [
          { id: 1, nombre: 'Harina', stock_actual: '5', unidad_medida: 'kg', punto_reorden: '10' },
          { id: 2, nombre: 'Aceite', stock_actual: '20', unidad_medida: 'lt', punto_reorden: '5' }
        ];
      }
    },
    notificacionService: notificacionFalsa,
    usuarioService: crearUsuarioServiceFalso([{ id: 7, rol: 'Administrador', activo: true }])
  });

  const publisher = container.lowStockAlertPublisher;
  assert.equal(container.checkLowStockUseCase.notificationService, publisher);
  assert.ok(publisher.observers[0] instanceof StockNotificationService);
  assert.ok(publisher.observers[1] instanceof AdminStockAlertNotifier);

  const registro = [];
  publisher.subscribe(crearObservador('Extra', registro));

  const lowStock = await container.checkLowStockUseCase.execute();

  assert.deepEqual(lowStock.map(i => i.name), ['Harina']);
  assert.deepEqual(notificacionFalsa.llamadas, [
    { nombre: 'Harina', stockActual: 5, puntoReorden: 10, usuarioDestinoId: null },
    { nombre: 'Harina', stockActual: 5, puntoReorden: 10, usuarioDestinoId: 7 }
  ]);
  assert.deepEqual(registro, [{ nombre: 'Extra', items: ['Harina'] }]);
});
