
import test from 'node:test';
import assert from 'node:assert/strict';

import { Plato, CATEGORIAS_PLATO } from '../../src/domain/entities/Plato.js';
import { ValidationError } from '../../src/domain/exceptions/DomainErrors.js';
import { Entity } from '../../src/domain/entities/Entity.js';
import { Money } from '../../src/domain/value-objects/Money.js';

const datosValidos = {
  nombre: '   bandeja  ',
  precio: '35000.456',
  descripcion: '  Plato típico  ',
  categoria: CATEGORIAS_PLATO.PLATOS_FUERTES
};

// Prueba 1: Creación válida
test('Entidad Plato - Creación válida normaliza nombre, precio y descripción', () => {

  const plato = new Plato(datosValidos);

  assert.equal(plato.id, null);
  assert.equal(plato.nombre, 'bandeja');
  assert.equal(plato.precio.amount, 35000.46);
  assert.equal(plato.descripcion, 'Plato típico');
  assert.equal(plato.categoria, 'Platos Fuertes');
  assert.equal(plato.activo, true);

});

// Prueba 2: Descripción vacía
test('Entidad Plato - Descripción vacía se guarda como null', () => {

  assert.equal(
    new Plato({ ...datosValidos, descripcion: '   ' }).descripcion,
    null
  );

  assert.equal(
    new Plato({ ...datosValidos, descripcion: undefined }).descripcion,
    null
  );

});

// Prueba 3: Validación del nombre
test('Entidad Plato - Rechaza nombre inválido', () => {

  assert.throws(() => new Plato({ ...datosValidos, nombre: '' }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, nombre: '   ' }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, nombre: 123 }), ValidationError);

  assert.throws(
    () => new Plato({ ...datosValidos, nombre: 'a'.repeat(101) }),
    { message: /no puede superar 100/ }
  );

});

// Prueba 4: Validación del precio
test('Entidad Plato - Rechaza precio inválido', () => {

  assert.throws(() => new Plato({ ...datosValidos, precio: '' }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: null }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: -1 }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: 0 }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: 'abc' }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: Infinity }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: 100000000 }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: true }), ValidationError);
  assert.throws(() => new Plato({ ...datosValidos, precio: 0.001 }), ValidationError);

});

// Prueba 5: Categoría inválida
test('Entidad Plato - Rechaza categoría fuera del catálogo', () => {

  assert.throws(
    () => new Plato({ ...datosValidos, categoria: 'Parrilla' }),
    { message: /Categoría inválida: Parrilla/ }
  );

});

// Prueba 6: Persistencia
test('Entidad Plato - toPersistence no incluye id y respeta activo', () => {

  const datos = new Plato({
    ...datosValidos,
    activo: false
  }).toPersistence();

  assert.deepEqual(
    Object.keys(datos),
    ['nombre', 'precio', 'descripcion', 'categoria', 'activo']
  );

  assert.equal(datos.activo, false);
  assert.equal(datos.precio, 35000.46);

});

// Prueba 7: Herencia de Entity
test('Entidad Plato - Hereda correctamente de Entity', () => {

  const plato = new Plato(datosValidos);

  assert.ok(plato instanceof Entity);

});

// Prueba 8: Uso de Money
test('Entidad Plato - Utiliza el objeto de valor Money', () => {

  const plato = new Plato(datosValidos);

  assert.ok(plato.precio instanceof Money);
  assert.equal(plato.precio.amount, 35000.46);
  assert.equal(plato.precio.currency, 'COP');

});

// Prueba 9: Categorías oficiales
test('Entidad Plato - Acepta las cinco categorías oficiales', () => {

  const categorias = [
    'Entradas',
    'Platos Fuertes',
    'Bebidas',
    'Postres',
    'Otros'
  ];

  assert.deepEqual(
    Object.values(CATEGORIAS_PLATO).sort(),
    [...categorias].sort()
  );

  for (const categoria of categorias) {

    const plato = new Plato({
      ...datosValidos,
      categoria
    });

    assert.equal(plato.categoria, categoria);

  }

});

// Prueba 10: Validación del estado activo
test('Entidad Plato - Valida correctamente el estado activo', () => {

  assert.throws(
    () => new Plato({ ...datosValidos, activo: 'false' }),
    ValidationError
  );

  assert.throws(
    () => new Plato({ ...datosValidos, activo: 1 }),
    ValidationError
  );

  assert.equal(
    new Plato({ ...datosValidos, activo: false }).activo,
    false
  );

});

// Prueba 11: Serialización JSON
test('Entidad Plato - Serializa correctamente con toJSON', () => {

  const plato = new Plato({
    ...datosValidos,
    id: 1
  });

  assert.deepEqual(plato.toJSON(), {
    id: 1,
    nombre: 'bandeja',
    precio: 35000.46,
    descripcion: 'Plato típico',
    categoria: 'Platos Fuertes',
    activo: true
  });

});
