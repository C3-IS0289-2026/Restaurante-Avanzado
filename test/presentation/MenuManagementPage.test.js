
import test from 'node:test';
import assert from 'node:assert/strict';

import { DishForm } from '../../src/presentation/components/DishForm.js';
import { DishList } from '../../src/presentation/components/DishList.js';
import { MenuManagementPage } from '../../src/presentation/pages/MenuManagementPage.js';

test('UI - Formulario contiene las cinco categorías', () => {

  const html = new DishForm().render().innerHTML;

  const categorias = [
    ...html.matchAll(/<option>(.*?)<\/option>/g)
  ].map(m => m[1]);

  assert.deepEqual(categorias, [
    'Entradas',
    'Platos Fuertes',
    'Bebidas',
    'Postres',
    'Otros'
  ]);
});

test('UI - Lista muestra platos y acciones', () => {

  const lista = new DishList({
    dishes: [
      {
        id: 1,
        nombre: 'Bandeja Paisa',
        precio: 38000,
        categoria: 'Platos Fuertes',
        activo: true
      },
      {
        id: 2,
        nombre: 'Limonada',
        precio: 8000,
        categoria: 'Bebidas',
        activo: false
      }
    ]
  });

  const html = lista.render().innerHTML;

  for (const texto of [
    'Bandeja Paisa',
    'Limonada',
    'Editar',
    'Desactivar',
    'Reactivar',
    'Activo',
    'Inactivo'
  ]) {
   assert.ok(html.includes(texto), `Falta mostrar: ${texto}`);
  }
});

test('UI - Página de gestión renderiza sus contenedores', () => {

  const html =
    new MenuManagementPage().render().innerHTML;

  assert.ok(html.includes('Gestión de Menú'));
  assert.ok(html.includes('dishListContainer'));
  assert.ok(html.includes('dishFormContainer'));
});
