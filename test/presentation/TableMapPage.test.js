import test from 'node:test';
import assert from 'node:assert/strict';

import { TableMapPage } from '../../src/presentation/pages/TableMapPage.js';
import { TableItem } from '../../src/presentation/components/TableItem.js';
import { BaseComponent } from '../../src/presentation/components/BaseComponent.js';

const mockApi = {
 async obtenerMesas() {
   return [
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
     },
     {
       id: 3,
       numero: 'Mesa 3',
       capacidad: 8,
       estado: 'Reservada'
     }
   ];
 }
};
test('CA-5 - Renderizar TableMapPage con mockApi', () => {

 const pagina = new TableMapPage(mockApi);

 const resultado = pagina.render();

 assert.ok(pagina instanceof BaseComponent);

 assert.equal(pagina.api, mockApi);

 assert.ok(resultado.innerHTML.includes('Mapa de Mesas'));

 assert.ok(resultado.innerHTML.includes('mapaMesas'));

 assert.ok(resultado.innerHTML.includes('formCrearMesa'));

});
test('CA-5 - Mostrar contadores y filtros por estado', () => {

 const pagina = new TableMapPage(mockApi);

 const resultado = pagina.render();

 // Verificar los contadores
 assert.ok(resultado.innerHTML.includes('id="totalMesas"'));

 assert.ok(resultado.innerHTML.includes('id="totalLibres"'));

 assert.ok(resultado.innerHTML.includes('id="totalOcupadas"'));

 assert.ok(resultado.innerHTML.includes('id="totalReservadas"'));

 // Verificar las opciones de filtrado
 assert.ok(resultado.innerHTML.includes('data-estado=""'));

 assert.ok(resultado.innerHTML.includes('data-estado="Libre"'));

 assert.ok(resultado.innerHTML.includes('data-estado="Ocupada"'));

 assert.ok(resultado.innerHTML.includes('data-estado="Reservada"'));

});
test('CA-5 - Asignar clases visuales según el estado', async () => {

 const mesas = await mockApi.obtenerMesas();

 mesas.forEach(mesa => {

   const componente = new TableItem(mesa);

   const resultado = componente.render();

   assert.ok(componente instanceof BaseComponent);

   assert.equal(
     resultado.className,
     `mesas mesas${mesa.estado}`
   );

 });

});

test('CA-5 - Calcular correctamente los contadores de mesas', async () => {

 const pagina = new TableMapPage(mockApi);

 const mesas = await mockApi.obtenerMesas();

 // Simular los elementos HTML de los contadores
 const contadores = {
   '#totalMesas': { textContent: '' },
   '#totalLibres': { textContent: '' },
   '#totalOcupadas': { textContent: '' },
   '#totalReservadas': { textContent: '' }
 };

 pagina.element.querySelector = (selector) => {
   return contadores[selector];
 };

 // Ejecutar el método real
 pagina.actualizarContadores(mesas);

 // Verificar los resultados
 assert.equal(contadores['#totalMesas'].textContent, 3);

 assert.equal(contadores['#totalLibres'].textContent, 1);

 assert.equal(contadores['#totalOcupadas'].textContent, 1);

 assert.equal(contadores['#totalReservadas'].textContent, 1);

});
test('CA-5 - Filtrar mesas correctamente según su estado', async () => {

 const pagina = new TableMapPage(mockApi);

 const mesas = await mockApi.obtenerMesas();

 // Simular los botones de las mesas
 const botones = mesas.map(mesa => ({
   dataset: {
     estado: mesa.estado
   },
   style: {
     display: ''
   },
   classList: {
     contains: () => false
   }
 }));

 // Simular la consulta de elementos HTML
 pagina.element.querySelectorAll = () => botones;

 // Probar filtro de mesas libres
 pagina.estadoFiltro = 'Libre';
 pagina.aplicarFiltro();

 assert.equal(botones[0].style.display, '');
 assert.equal(botones[1].style.display, 'none');
 assert.equal(botones[2].style.display, 'none');

 // Probar filtro de mesas ocupadas
 pagina.estadoFiltro = 'Ocupada';
 pagina.aplicarFiltro();

 assert.equal(botones[0].style.display, 'none');
 assert.equal(botones[1].style.display, '');
 assert.equal(botones[2].style.display, 'none');

 // Probar filtro de mesas reservadas
 pagina.estadoFiltro = 'Reservada';
 pagina.aplicarFiltro();

 assert.equal(botones[0].style.display, 'none');
 assert.equal(botones[1].style.display, 'none');
 assert.equal(botones[2].style.display, '');

 // Probar filtro de todas las mesas
 pagina.estadoFiltro = '';
 pagina.aplicarFiltro();

 botones.forEach(boton => {
   assert.equal(boton.style.display, '');
 });

});

