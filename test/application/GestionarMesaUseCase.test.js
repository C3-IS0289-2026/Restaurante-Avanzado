import test from 'node:test';
import assert from 'node:assert/strict';

import { Entity } from '../../src/domain/entities/Entity.js';
import { Mesa } from '../../src/domain/entities/Mesa.js';
import { EstadoMesa } from '../../src/domain/value-objects/EstadoMesa.js';
import { ValidationError } from '../../src/domain/exceptions/DomainErrors.js';

test('CA-1 - EstadoMesa es inmutable y compara por valor', () => {
  const estado = new EstadoMesa('Libre');

  assert.ok(Object.isFrozen(estado));
  assert.ok(estado.equals(new EstadoMesa('Libre')));
  assert.equal(estado.equals('Ocupada'), false);
});

test('CA-1 - EstadoMesa rechaza estados invalidos', () => {
  assert.throws(
    () => new EstadoMesa('Inexistente'),
    ValidationError
  );
});

test('CA-1 - Mesa valida hereda de Entity', () => {
  const mesa = new Mesa({
    numero: 'Mesa 10',
    capacidad: 4
  });

  assert.ok(mesa instanceof Entity);
  assert.equal(mesa.numero, 'Mesa 10');
  assert.equal(mesa.capacidad, 4);
  assert.equal(mesa.estado, 'Libre');
});

test('CA-1 - Mesa rechaza numeros vacios', () => {
  for (const numero of ['', '   ']) {
    assert.throws(
      () => new Mesa({ numero, capacidad: 4 }),
      ValidationError
    );
  }
});

test('CA-1 - Mesa rechaza capacidades invalidas', () => {
  for (const capacidad of [0, -1, 2.5, '4']) {
    assert.throws(
      () => new Mesa({ numero: 'Mesa 10', capacidad }),
      ValidationError
    );
  }
});

test('CA-1 - Mesa rechaza estados invalidos', () => {
  assert.throws(
    () => new Mesa({
      numero: 'Mesa 10',
      capacidad: 4,
      estado: 'Inexistente'
    }),
    error => error instanceof ValidationError
      && error.httpStatus === 400
  );
});

test('CA-1 - Mesa permite cambiar a un estado valido', () => {
  const mesa = new Mesa({
    numero: 'Mesa 10',
    capacidad: 4
  });

  mesa.cambiarEstado('Reservada');

  assert.equal(mesa.estado, 'Reservada');

  assert.throws(
    () => mesa.cambiarEstado('Inexistente'),
    ValidationError
  );

  assert.equal(mesa.estado, 'Reservada');
});