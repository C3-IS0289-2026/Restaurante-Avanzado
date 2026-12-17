import test from 'node:test';
import assert from 'node:assert/strict';
import { createContainer } from '../../src/infrastructure/container.js';
import { createServer } from '../../src/infrastructure/api/server.js';

const harina = { nombre: 'Harina de Trigo', unidad_medida: 'kg', stock_actual: 5, punto_reorden: 2 };
const merma = { tipo_movimiento: 'Merma/Ajuste', cantidad: 8 };

async function iniciarApi(t) {
  const ingredientes = new Map();
  const movimientos = [];
  const avisos = [];
  const ingredienteService = {
    async getAll() { return [...ingredientes.values()]; },
    async getAllItems() { return this.getAll(); },
    async getById(id) { return ingredientes.get(id); },
    async create(datos) {
      const fila = {
        ...datos,
        id: ingredientes.size + 1,
        stock_actual: datos.stock_actual.toFixed(2),
        punto_reorden: datos.punto_reorden.toFixed(2)
      };
      ingredientes.set(fila.id, fila);
      return fila;
    }
  };
  const movimientoInventarioService = {
    async registrarMovimientoConAjusteStock({ ingrediente_id, tipo_movimiento, cantidad }) {
      const fila = ingredientes.get(ingrediente_id);
      const ajuste = tipo_movimiento === 'Ingreso' ? cantidad : -cantidad;
      fila.stock_actual = (Number(fila.stock_actual) + ajuste).toFixed(2);
      const movimiento = {
        id: movimientos.length + 1,
        ingrediente_id,
        tipo_movimiento,
        cantidad: cantidad.toFixed(2),
        cuenta_id: null,
        fecha_movimiento: new Date(Date.UTC(2026, 0, 1, 0, 0, movimientos.length)).toISOString()
      };
      movimientos.push(movimiento);
      return {
        movimiento,
        stock_actual: fila.stock_actual,
        punto_reorden: fila.punto_reorden,
        alertaStockMinimo: Number(fila.stock_actual) <= Number(fila.punto_reorden)
      };
    },
    async getByIngredienteId(id) {
      return movimientos.filter(m => m.ingrediente_id === id).reverse();
    }
  };
  const notificacionService = {
    async crearAlertaStockMinimo(nombre, stock, minimo) {
      avisos.push({ nombre, stock, minimo });
      return { id: avisos.length };
    }
  };
  const container = createContainer({ ingredienteService, movimientoInventarioService, notificacionService });
  const server = createServer({ container });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/inventario';

  async function solicitar(ruta, estado, cuerpo) {
    const respuesta = await fetch(url + ruta, cuerpo === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo)
    });
    const resultado = await respuesta.json();
    assert.equal(respuesta.status, estado, resultado.error);
    assert.equal(resultado.success, estado < 400);
    return resultado;
  }
  return { solicitar, avisos };
}

test('El registro devuelve cantidades numéricas y rechaza datos inválidos', async t => {
  const { solicitar } = await iniciarApi(t);
  const alta = await solicitar('', 201, harina);
  assert.deepEqual(alta.data, { id: 1, ...harina });
  assert.ok(alta.message);
  for (const campo of ['stock_actual', 'punto_reorden']) {
    const error = await solicitar('', 400, { ...harina, [campo]: -1 });
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.equal(error.error, `${campo} debe ser un número mayor o igual a 0`);
  }
  for (const cambio of [{ nombre: undefined }, { unidad_medida: undefined }]) {
    const error = await solicitar('', 400, { ...harina, ...cambio });
    assert.equal(error.code, 'VALIDATION_ERROR');
  }
  const lista = await solicitar('', 200);
  assert.equal(lista.count, 1);
  assert.deepEqual(lista.data, [{ ...alta.data, en_alerta: false, deficit: 0, nivel_alerta: null }]);
});

test('Las alertas excluyen ingredientes sanos y priorizan agotados y mayor déficit', async t => {
  const { solicitar } = await iniciarApi(t);
  await solicitar('', 201, harina);
  await solicitar('', 201, { ...harina, nombre: 'Sal', stock_actual: 1 });
  await solicitar('', 201, { ...harina, nombre: 'Arroz', stock_actual: 1, punto_reorden: 6 });
  await solicitar('', 201, { ...harina, nombre: 'Azúcar', stock_actual: 0 });
  const alertas = await solicitar('/alertas', 200);
  assert.equal(alertas.count, 3);
  assert.deepEqual(alertas.data.map(i => [i.nombre, i.en_alerta, i.deficit, i.nivel_alerta]), [
    ['Azúcar', true, 2, 'AGOTADO'],
    ['Arroz', true, 5, 'CRITICO'],
    ['Sal', true, 1, 'CRITICO']
  ]);
});

test('La merma genera una alerta y el ingreso recupera el stock con historial cronológico', async t => {
  const { solicitar, avisos } = await iniciarApi(t);
  await solicitar('', 201, { ...harina, stock_actual: 10, punto_reorden: 3 });
  const ruta = '/1/movimientos';
  const salida = await solicitar(ruta, 201, merma);
  assert.ok(salida.message);
  assert.equal(salida.alertaStockMinimo, true);
  assert.equal(salida.data.alertaStockMinimo, true);
  assert.deepEqual(salida.data.notificacion, { id: 1 });
  assert.deepEqual(avisos, [{ nombre: harina.nombre, stock: 2, minimo: 3 }]);
  const bajo = {
    ...harina, id: 1, stock_actual: 2, punto_reorden: 3, en_alerta: true, deficit: 1, nivel_alerta: 'CRITICO'
  };
  assert.deepEqual(salida.data.ingrediente, bajo);
  assert.deepEqual((await solicitar('/alertas', 200)).data, [bajo]);

  const exceso = await solicitar(ruta, 400, { ...merma, cantidad: 50 });
  assert.equal(exceso.code, 'BUSINESS_RULE_VIOLATION');
  assert.deepEqual((await solicitar('', 200)).data, [bajo]);

  const ingreso = await solicitar(ruta, 201, { tipo_movimiento: 'Ingreso', cantidad: 10 });
  assert.equal(ingreso.alertaStockMinimo, false);
  assert.equal(ingreso.data.notificacion, null);
  assert.equal(avisos.length, 1);
  assert.deepEqual((await solicitar('/alertas', 200)).data, []);
  const historial = await solicitar(ruta, 200);
  assert.equal(historial.count, 2);
  assert.equal(historial.ingrediente.stock_actual, 12);
  assert.deepEqual(historial.data, [salida.data.movimiento, ingreso.data.movimiento]);
  assert.deepEqual(historial.data[0], {
    id: 1, ingrediente_id: 1, ...merma, cuenta_id: null, fecha_movimiento: '2026-01-01T00:00:00.000Z'
  });
  assert.equal(historial.data[1].cantidad, 10);
  assert.ok(historial.data[0].fecha_movimiento < historial.data[1].fecha_movimiento);
});

test('Los movimientos distinguen ingrediente inexistente y tipo inválido', async t => {
  const { solicitar } = await iniciarApi(t);
  const ruta = '/99/movimientos';
  for (const cuerpo of [undefined, merma]) {
    const respuesta = await solicitar(ruta, 404, cuerpo);
    assert.equal(respuesta.code, 'ENTITY_NOT_FOUND');
    assert.equal(respuesta.error, 'Ingrediente con ID 99 no encontrado.');
  }
  await solicitar('', 201, harina);
  const error = await solicitar('/1/movimientos', 400, { tipo_movimiento: 'Otro', cantidad: 1 });
  assert.equal(error.code, 'VALIDATION_ERROR');
});
