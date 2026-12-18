import test from 'node:test';
import assert from 'node:assert/strict';
import { GestionarMesaUseCase } from '../../src/application/use-cases/GestionarMesaUseCase.js';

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
  test('CA-2 - Creacion exitosa de una mesa', async () => {

   const mockMesaService = {
     async getByNumero(numero) {
       assert.equal(numero, 'Mesa 10');
       return null;
     },
 
     async create(data) {
       assert.deepEqual(data, {
         numero: 'Mesa 10',
         capacidad: 4,
         estado: 'Libre'
       });
 
       return { id: 10, ...data };
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   const resultado = await useCase.crear({
     numero: 'Mesa 10',
     capacidad: 4
   });
 
   assert.equal(resultado.id, 10);
   assert.equal(resultado.estado, 'Libre');
 });
 
 
 test('CA-2 - Rechazo de mesas duplicadas', async () => {
 
   const mockMesaService = {
     async getByNumero() {
       return {
         id: 10,
         numero: 'Mesa 10',
         capacidad: 4,
         estado: 'Libre'
       };
     },
 
     async create() {
       assert.fail('No debe crear una mesa duplicada');
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   await assert.rejects(
     () => useCase.crear({
       numero: 'Mesa 10',
       capacidad: 4
     }),
     {
       code: 'CONFLICT_ERROR',
       httpStatus: 409
     }
   );
 });
 
 
 test('CA-2 - Rechazo de datos invalidos', async () => {
 
   const useCase = new GestionarMesaUseCase({
     mesaService: {}
   });
 
   await assert.rejects(
     () => useCase.crear({
       numero: '',
       capacidad: 0
     }),
     ValidationError
   );
 });
 
 
 test('CA-3 - Consultar todas las mesas', async () => {
 
   const mesas = [
     { id: 1, numero: 'Mesa 1', estado: 'Libre' },
     { id: 2, numero: 'Mesa 2', estado: 'Ocupada' }
   ];
 
   const mockMesaService = {
     async getAll() {
       return mesas;
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   const resultado = await useCase.consultar();
 
   assert.deepEqual(resultado, mesas);
   assert.equal(resultado.length, 2);
 });
 
 
 test('CA-3 - Filtrar mesas por estado', async () => {
 
   const mockMesaService = {
     async getAll(filtro) {
 
       assert.deepEqual(filtro, {
         estado: 'Libre'
       });
 
       return [
         { id: 1, numero: 'Mesa 1', estado: 'Libre' }
       ];
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   const resultado = await useCase.consultar({
     estado: 'Libre'
   });
 
   assert.equal(resultado.length, 1);
   assert.equal(resultado[0].estado, 'Libre');
 });
 
 
 test('CA-3 - Rechazo de filtro invalido', async () => {
 
   const useCase = new GestionarMesaUseCase({
     mesaService: {}
   });
 
   await assert.rejects(
     () => useCase.consultar({
       estado: 'Inexistente'
     }),
     ValidationError
   );
 });
 
 
 test('CA-4 - Cambio exitoso de estado', async () => {
 
   const mesa = {
     id: 1,
     numero: 'Mesa 1',
     capacidad: 4,
     estado: 'Libre'
   };
 
   const mockMesaService = {
     async getById(id) {
       assert.equal(id, 1);
       return mesa;
     },
 
     async updateEstado(id, estado) {
       assert.equal(id, 1);
       assert.equal(estado, 'Reservada');
 
       return { ...mesa, estado };
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   const resultado = await useCase.cambiarEstado(
     1,
     'Reservada'
   );
 
   assert.equal(resultado.estado, 'Reservada');
 });
 
 
 test('CA-4 - Rechazo de mesa inexistente', async () => {
 
   const mockMesaService = {
     async getById() {
       return null;
     }
   };
 
   const useCase = new GestionarMesaUseCase({
     mesaService: mockMesaService
   });
 
   await assert.rejects(
     () => useCase.cambiarEstado(999, 'Ocupada'),
     {
       code: 'ENTITY_NOT_FOUND',
       httpStatus: 404
     }
   );
 });
 
 
 test('CA-4 - Rechazo de estados invalidos o ausentes', async () => {
 
   const useCase = new GestionarMesaUseCase({
     mesaService: {}
   });
 
   await assert.rejects(
     () => useCase.cambiarEstado(1, 'Inexistente'),
     ValidationError
   );
 
   await assert.rejects(
     () => useCase.cambiarEstado(1),
     ValidationError
   );
 
});