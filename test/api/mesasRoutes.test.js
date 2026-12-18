import test from 'node:test';
import assert from 'node:assert/strict';

import { createServer } from '../../src/infrastructure/api/server.js';
import { createContainer } from '../../src/infrastructure/container.js';

function crearMockMesaService() {

 const mesas = [
  {
   id: 1,
   numero: 'Mesa 1',
   capacidad: 4,
   estado: 'Libre'
  },
  {
   id: 2,
   numero: 'Mesa 2',
   capacidad: 6,
   estado: 'Ocupada'
  }
 ];

 return {

  async getAll({ estado } = {}) {
   return estado
    ? mesas.filter(mesa => mesa.estado === estado)
    : mesas;
  },

  async getByNumero(numero) {
   return mesas.find(mesa =>
    mesa.numero.toLowerCase() === numero.toLowerCase()
   ) || null;
  },

  async getById(id) {
   return mesas.find(mesa => mesa.id === id) || null;
  },

  async create(data) {
   const mesa = {
    id: mesas.length + 1,
    ...data
   };

   mesas.push(mesa);

   return mesa;
  },

  async updateEstado(id, estado) {
   const mesa = mesas.find(mesa => mesa.id === id);

   if (!mesa) {
    return null;
   }

   mesa.estado = estado;

   return mesa;
  }
 };
}

async function iniciarServidor(t) {

 const mockMesaService = crearMockMesaService();

 const container = createContainer({
  mesaService: mockMesaService
 });

 const server = createServer({ container });

 await new Promise(resolve => {
  server.listen(0, '127.0.0.1', resolve);
 });

 t.after(() => {
  return new Promise(resolve => {
   server.close(resolve);
  });
 });

 return `http://127.0.0.1:${server.address().port}`;
}

test('CA-2 - POST /api/mesas devuelve 201', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas`, {
  method: 'POST',

  headers: {
   'Content-Type': 'application/json'
  },

  body: JSON.stringify({
   numero: 'Mesa 10',
   capacidad: 4
  })
 });

 assert.equal(response.status, 201);

 const resultado = await response.json();

 assert.equal(resultado.success, true);
 assert.equal(resultado.data.numero, 'Mesa 10');
 assert.equal(resultado.data.capacidad, 4);
 assert.equal(resultado.data.estado, 'Libre');
 assert.ok(resultado.data.id);
});
test('CA-2 - POST /api/mesas rechaza duplicados con 409', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas`, {
  method: 'POST',

  headers: {
   'Content-Type': 'application/json'
  },

  body: JSON.stringify({
   numero: 'Mesa 1',
   capacidad: 4
  })
 });

 assert.equal(response.status, 409);

 const resultado = await response.json();

 assert.equal(resultado.success, false);
 assert.equal(resultado.code, 'CONFLICT_ERROR');
});
test('CA-3 - GET /api/mesas devuelve todas las mesas', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas`);

 assert.equal(response.status, 200);

 const resultado = await response.json();

 assert.equal(resultado.success, true);
 assert.equal(resultado.count, 2);
 assert.equal(resultado.data.length, 2);
});

test('CA-3 - GET /api/mesas filtra por estado', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(
  `${baseUrl}/api/mesas?estado=Libre`
 );

 assert.equal(response.status, 200);

 const resultado = await response.json();

 assert.equal(resultado.success, true);
 assert.equal(resultado.count, 1);
 assert.equal(resultado.data.length, 1);
 assert.equal(resultado.data[0].estado, 'Libre');
});
test('CA-3 - GET /api/mesas rechaza filtro invalido con 400', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(
  `${baseUrl}/api/mesas?estado=Inexistente`
 );

 assert.equal(response.status, 400);

 const resultado = await response.json();

 assert.equal(resultado.success, false);
 assert.equal(resultado.code, 'VALIDATION_ERROR');
});
test('CA-4 - PATCH cambia el estado de una mesa', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas/1/estado`, {
   method: 'PATCH',

   headers: {
     'Content-Type': 'application/json'
   },

   body: JSON.stringify({
     estado: 'Reservada'
   })
 });

 assert.equal(response.status, 200);

 const resultado = await response.json();

 assert.equal(resultado.success, true);
 assert.equal(resultado.data.id, 1);
 assert.equal(resultado.data.estado, 'Reservada');
});

test('CA-4 - PATCH rechaza mesa inexistente con 404', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas/999/estado`, {
   method: 'PATCH',

   headers: {
     'Content-Type': 'application/json'
   },

   body: JSON.stringify({
     estado: 'Ocupada'
   })
 });

 assert.equal(response.status, 404);

 const resultado = await response.json();

 assert.equal(resultado.success, false);
 assert.equal(resultado.code, 'ENTITY_NOT_FOUND');
});
test('CA-4 - PATCH rechaza estado invalido con 400', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas/1/estado`, {
   method: 'PATCH',

   headers: {
     'Content-Type': 'application/json'
   },

   body: JSON.stringify({
     estado: 'Inexistente'
   })
 });

 assert.equal(response.status, 400);

 const resultado = await response.json();

 assert.equal(resultado.success, false);
 assert.equal(resultado.code, 'VALIDATION_ERROR');
});test('CA-4 - PATCH rechaza estado ausente con 400', async (t) => {

 const baseUrl = await iniciarServidor(t);

 const response = await fetch(`${baseUrl}/api/mesas/1/estado`, {
   method: 'PATCH',

   headers: {
     'Content-Type': 'application/json'
   },

   body: JSON.stringify({})
 });

 assert.equal(response.status, 400);

 const resultado = await response.json();

 assert.equal(resultado.success, false);
 assert.equal(resultado.code, 'VALIDATION_ERROR');
});