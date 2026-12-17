import test from 'node:test';
import assert from 'node:assert/strict';
import { RegistrarMovimientoInventarioUseCase } from '../../src/application/use-cases/RegistrarMovimientoInventarioUseCase.js';
import { InventoryItem } from '../../src/domain/entities/InventoryItem.js';
import { BusinessRuleError, EntityNotFoundError, ValidationError } from '../../src/domain/exceptions/DomainErrors.js';

const entrada = { ingredienteId: '1', tipoMovimiento: 'Ingreso', cantidad: '2.50' };
const merma = { ingredienteId: 1, tipoMovimiento: 'Merma/Ajuste', cantidad: 8 };

function preparar({ ajuste = {}, fallaNotificacion = false } = {}) {
  const consultas = [];
  const registros = [];
  const avisos = [];
  const caso = new RegistrarMovimientoInventarioUseCase({
    ingredienteService: {
      async getById(id) {
        consultas.push(id);
        if (id !== 1) return null;
        return { id, nombre: 'Arroz', unidad_medida: 'kg', stock_actual: '10.00', punto_reorden: '3.00' };
      }
    },
    movimientoInventarioService: {
      async registrarMovimientoConAjusteStock(datos) {
        registros.push(datos);
        const delta = datos.tipo_movimiento === 'Ingreso' ? datos.cantidad : -datos.cantidad;
        return {
          movimiento: { id: 5, ...datos },
          stock_actual: (10 + delta).toFixed(2),
          punto_reorden: '3.00',
          alertaStockMinimo: false,
          ...ajuste
        };
      }
    },
    notificacionService: {
      async crearAlertaStockMinimo(...args) {
        avisos.push(args);
        if (fallaNotificacion) throw new Error('Servicio no disponible');
        return { id: 7 };
      }
    }
  });
  return { caso, consultas, registros, avisos };
}

test('Ingreso suma al stock y registra el identificador y la cantidad como números', async () => {
  const { caso, registros, avisos } = preparar({ ajuste: { alertaStockMinimo: true } });
  const resultado = await caso.execute(entrada);
  assert.deepEqual(registros, [{ ingrediente_id: 1, tipo_movimiento: 'Ingreso', cantidad: 2.5 }]);
  assert.ok(resultado.ingrediente instanceof InventoryItem);
  assert.equal(resultado.ingrediente.quantity, 12.5);
  assert.equal(resultado.alertaStockMinimo, false);
  assert.equal(resultado.notificacion, null);
  assert.deepEqual(avisos, []);
});

test('Merma/Ajuste deja 2 de 10 y genera una sola alerta con mínimo 3', async () => {
  const { caso, avisos } = preparar();
  const resultado = await caso.execute(merma);
  assert.equal(resultado.ingrediente.quantity, 2);
  assert.equal(resultado.alertaStockMinimo, true);
  assert.deepEqual(avisos, [['Arroz', 2, 3]]);
  assert.deepEqual(resultado.notificacion, { id: 7 });
});

test('Deducción por Venta descuenta sin alertar por encima del mínimo', async () => {
  const { caso, avisos } = preparar();
  const resultado = await caso.execute({ ...merma, tipoMovimiento: 'Deducción por Venta', cantidad: 4 });
  assert.equal(resultado.ingrediente.quantity, 6);
  assert.equal(resultado.alertaStockMinimo, false);
  assert.deepEqual(avisos, []);
});

for (const tipoMovimiento of ['Merma/Ajuste', 'Deducción por Venta']) {
  test(`${tipoMovimiento} rechaza stock insuficiente antes de registrar`, async () => {
    const { caso, registros } = preparar();
    await assert.rejects(caso.execute({ ...merma, tipoMovimiento, cantidad: 50 }), BusinessRuleError);
    assert.deepEqual(registros, []);
  });
}

test('La alerta utiliza el saldo y el punto de reorden devueltos por la transacción', async () => {
  const { caso, avisos } = preparar({ ajuste: { stock_actual: '5.00', punto_reorden: '5.00' } });
  const resultado = await caso.execute(entrada);
  assert.equal(resultado.alertaStockMinimo, true);
  assert.deepEqual(avisos, [['Arroz', 5, 5]]);
});

test('Un fallo de notificación conserva el movimiento registrado', async () => {
  const { caso, avisos } = preparar({ fallaNotificacion: true });
  const resultado = await caso.execute(merma);
  assert.equal(avisos.length, 1);
  assert.equal(resultado.movimiento.id, 5);
  assert.equal(resultado.alertaStockMinimo, true);
  assert.equal(resultado.notificacion, null);
});

test('Los datos inválidos se rechazan antes de consultar el ingrediente', async () => {
  const { caso, consultas } = preparar();
  for (const ingredienteId of [0, -1, 1.5, 'abc', true]) {
    await assert.rejects(caso.execute({ ...entrada, ingredienteId }), ValidationError);
  }
  for (const cantidad of [0, -1, 'abc']) {
    await assert.rejects(caso.execute({ ...entrada, cantidad }), ValidationError);
  }
  await assert.rejects(caso.execute({ ...entrada, tipoMovimiento: 'Otro' }), {
    name: 'ValidationError', message: /Ingreso.*Deducción por Venta.*Merma\/Ajuste/
  });
  assert.deepEqual(consultas, []);
});

test('Un ingrediente inexistente impide registrar el movimiento', async () => {
  const { caso, registros } = preparar();
  await assert.rejects(caso.execute({ ...entrada, ingredienteId: 99 }), error =>
    error instanceof EntityNotFoundError && error.message === 'Ingrediente con ID 99 no encontrado.'
  );
  assert.deepEqual(registros, []);
});
