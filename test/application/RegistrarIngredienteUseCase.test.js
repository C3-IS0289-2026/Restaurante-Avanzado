import test from 'node:test';
import assert from 'node:assert/strict';
import { RegistrarIngredienteUseCase } from '../../src/application/use-cases/RegistrarIngredienteUseCase.js';
import { InventoryItem } from '../../src/domain/entities/InventoryItem.js';
import { ValidationError } from '../../src/domain/exceptions/DomainErrors.js';

const datos = { nombre: ' Sal ', unidad_medida: ' kg ', stock_actual: 5.5, punto_reorden: 2 };

function preparar() {
  const registros = [];
  const caso = new RegistrarIngredienteUseCase({
    ingredienteService: {
      async create(fila) {
        registros.push(fila);
        return {
          id: 8,
          ...fila,
          stock_actual: fila.stock_actual.toFixed(2),
          punto_reorden: fila.punto_reorden.toFixed(2)
        };
      }
    }
  });
  return { caso, registros };
}

test('RegistrarIngrediente recorta los textos y convierte los decimales de la fila creada', async () => {
  const { caso, registros } = preparar();
  const item = await caso.execute(datos);
  assert.deepEqual(registros, [{ ...datos, nombre: 'Sal', unidad_medida: 'kg' }]);
  assert.ok(item instanceof InventoryItem);
  assert.equal(item.id, 8);
  assert.equal(item.quantity, 5.5);
  assert.equal(item.minStock, 2);
});

test('RegistrarIngrediente asigna cero a valores nulos u omitidos', async () => {
  const { caso, registros } = preparar();
  await caso.execute({ nombre: 'Sal', unidad_medida: 'kg', punto_reorden: null });
  assert.equal(registros[0].stock_actual, 0);
  assert.equal(registros[0].punto_reorden, 0);
});

test('RegistrarIngrediente identifica el campo con cantidad negativa', async () => {
  const { caso, registros } = preparar();
  for (const campo of ['stock_actual', 'punto_reorden']) {
    await assert.rejects(caso.execute({ ...datos, [campo]: -1 }), error =>
      error instanceof ValidationError && error.message === `${campo} debe ser un número mayor o igual a 0`
    );
  }
  assert.deepEqual(registros, []);
});

test('RegistrarIngrediente rechaza campos vacíos, negativos o no numéricos antes de crear', async () => {
  const { caso, registros } = preparar();
  for (const cambio of [
    { nombre: ' ' }, { unidad_medida: '' },
    { stock_actual: -1 }, { punto_reorden: -2 },
    { stock_actual: ' ' }, { punto_reorden: false },
    { stock_actual: 'abc' }, { punto_reorden: 'abc' }
  ]) {
    await assert.rejects(caso.execute({ ...datos, ...cambio }), ValidationError);
  }
  assert.deepEqual(registros, []);
});
