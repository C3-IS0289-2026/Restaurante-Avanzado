
import test from 'node:test';
import assert from 'node:assert/strict';

import { GestionarPlatoUseCase } from '../../src/application/use-cases/GestionarPlatoUseCase.js';

import {
  ValidationError,
  EntityNotFoundError
} from '../../src/domain/exceptions/DomainErrors.js';

// Datos de prueba
const datosValidos = {
  nombre: 'Bandeja Paisa',
  precio: 38000,
  descripcion: 'Plato típico colombiano',
  categoria: 'Platos Fuertes'
};

// Servicio simulado (Mock)
function crearMockPlatoService() {

  let platos = [];
  let siguienteId = 1;

  return {

    async getAll(filtros = {}) {
      return platos.filter(plato => {

        if (filtros.categoria !== undefined &&
            plato.categoria !== filtros.categoria) {
          return false;
        }

        if (filtros.activo !== undefined &&
            plato.activo !== filtros.activo) {
          return false;
        }

        return true;
      });
    },

    async getById(id) {
      return platos.find(
        plato => plato.id === Number(id)
      ) || null;
    },

    async create(datos) {

      const plato = {
        ...datos,
        id: siguienteId++
      };

      platos.push(plato);

      return plato;
    },

    async update(id, datos) {

      const indice = platos.findIndex(
        plato => plato.id === Number(id)
      );

      if (indice === -1) {
        return null;
      }

      platos[indice] = {
        ...platos[indice],
        ...datos
      };

      return platos[indice];
    },

    async desactivar(id) {
      return this.update(id, { activo: false });
    },

    async reactivar(id) {
      return this.update(id, { activo: true });
    },

    async delete() {
      throw new Error('No se permite eliminar físicamente un plato');
    }

  };
}

// Crear una instancia independiente para cada prueba
function prepararCasoUso() {

  const platoService = crearMockPlatoService();

  return new GestionarPlatoUseCase({
    platoService
  });
}

// Prueba 1: Crear plato
test('GestionarPlato - Crea un plato correctamente', async () => {

  const casoUso = prepararCasoUso();

  const plato = await casoUso.crearPlato(datosValidos);

  assert.equal(plato.id, 1);
  assert.equal(plato.nombre, 'Bandeja Paisa');
  assert.equal(plato.precio, 38000);
  assert.equal(plato.activo, true);

});

// Prueba 2: Rechazar precio inválido
test('GestionarPlato - Rechaza un precio igual a cero', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.crearPlato({
      ...datosValidos,
      precio: 0
    }),
    ValidationError
  );

});

// Prueba 3: Rechazar categoría inválida
test('GestionarPlato - Rechaza una categoría inválida', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.crearPlato({
      ...datosValidos,
      categoria: 'Inventada'
    }),
    ValidationError
  );

});

// Prueba 4: Listar platos
test('GestionarPlato - Lista todos los platos', async () => {

  const casoUso = prepararCasoUso();

  await casoUso.crearPlato(datosValidos);

  await casoUso.crearPlato({
    nombre: 'Limonada',
    precio: 8000,
    categoria: 'Bebidas'
  });

  const platos = await casoUso.listarPlatos();

  assert.equal(platos.length, 2);

});

// Prueba 5: Filtros combinados
test('GestionarPlato - Filtra por categoría, estado y nombre', async () => {

  const casoUso = prepararCasoUso();

  await casoUso.crearPlato(datosValidos);

  const otroPlato = await casoUso.crearPlato({
    ...datosValidos,
    nombre: 'Bandeja Especial'
  });

  await casoUso.desactivarPlato(otroPlato.id);

  await casoUso.crearPlato({
    nombre: 'Limonada',
    precio: 8000,
    categoria: 'Bebidas'
  });

  const resultado = await casoUso.listarPlatos({
    categoria: 'Platos Fuertes',
    activo: 'true',
    q: 'BANDEJA'
  });

  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].nombre, 'Bandeja Paisa');

});

// Prueba 6: Consultar por ID
test('GestionarPlato - Obtiene un plato por ID', async () => {

  const casoUso = prepararCasoUso();

  const creado = await casoUso.crearPlato(datosValidos);

  const encontrado = await casoUso.obtenerPlatoPorId(creado.id);

  assert.equal(encontrado.id, creado.id);
  assert.equal(encontrado.nombre, creado.nombre);

});

// Prueba 7: Plato inexistente
test('GestionarPlato - Rechaza un ID inexistente', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.obtenerPlatoPorId(999),
    EntityNotFoundError
  );

});

// Prueba 8: Actualizar plato
test('GestionarPlato - Actualiza un plato correctamente', async () => {

  const casoUso = prepararCasoUso();

  const creado = await casoUso.crearPlato(datosValidos);

  const actualizado = await casoUso.actualizarPlato(creado.id, {
    nombre: 'Bandeja Especial',
    precio: 45000
  });

  assert.equal(actualizado.id, creado.id);
  assert.equal(actualizado.nombre, 'Bandeja Especial');
  assert.equal(actualizado.precio, 45000);
  assert.equal(actualizado.categoria, 'Platos Fuertes');

});

// Prueba 9: Actualización inválida
test('GestionarPlato - Rechaza una actualización inválida', async () => {

  const casoUso = prepararCasoUso();

  const creado = await casoUso.crearPlato(datosValidos);

  await assert.rejects(
    () => casoUso.actualizarPlato(creado.id, {
      precio: -5000
    }),
    ValidationError
  );

  const plato = await casoUso.obtenerPlatoPorId(creado.id);

  assert.equal(plato.precio, 38000);

});

// Prueba 10: Actualizar plato inexistente
test('GestionarPlato - Rechaza actualizar un plato inexistente', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.actualizarPlato(999, {
      precio: 45000
    }),
    EntityNotFoundError
  );

});

// Prueba 11: Borrado lógico
test('GestionarPlato - Desactiva un plato sin eliminarlo', async () => {

  const casoUso = prepararCasoUso();

  const creado = await casoUso.crearPlato(datosValidos);

  const desactivado = await casoUso.desactivarPlato(creado.id);

  assert.equal(desactivado.activo, false);

  const todos = await casoUso.listarPlatos();
  const activos = await casoUso.listarPlatos({ activo: true });
  const inactivos = await casoUso.listarPlatos({ activo: false });

  assert.equal(todos.length, 1);
  assert.equal(activos.length, 0);
  assert.equal(inactivos.length, 1);
  assert.equal(inactivos[0].id, creado.id);

});

// Prueba 12: Reactivar plato
test('GestionarPlato - Reactiva un plato correctamente', async () => {

  const casoUso = prepararCasoUso();

  const creado = await casoUso.crearPlato(datosValidos);

  await casoUso.desactivarPlato(creado.id);

  const reactivado = await casoUso.reactivarPlato(creado.id);

  assert.equal(reactivado.activo, true);
  assert.equal(reactivado.id, creado.id);

});

// Prueba 13: Estado inválido
test('GestionarPlato - Rechaza un filtro de estado inválido', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.listarPlatos({
      activo: 'incorrecto'
    }),
    ValidationError
  );

});

// Prueba 14: Desactivar plato inexistente
test('GestionarPlato - Rechaza desactivar un plato inexistente', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.desactivarPlato(999),
    EntityNotFoundError
  );

});

// Prueba 15: Reactivar plato inexistente
test('GestionarPlato - Rechaza reactivar un plato inexistente', async () => {

  const casoUso = prepararCasoUso();

  await assert.rejects(
    () => casoUso.reactivarPlato(999),
    EntityNotFoundError
  );

});
