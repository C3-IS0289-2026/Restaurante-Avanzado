
import { Plato } from '../../domain/entities/Plato.js';

import {
  ValidationError,
  EntityNotFoundError
} from '../../domain/exceptions/DomainErrors.js';

export class GestionarPlatoUseCase {

  constructor({ platoService }) {
    this.platoService = platoService;
  }

  // 1. Listar platos y aplicar filtros
  async listarPlatos({ categoria, activo, q } = {}) {

    const filtros = {};

    if (categoria !== undefined && categoria !== '') {
      filtros.categoria = Plato.validarCategoria(categoria);
    }

    if (activo !== undefined && activo !== '') {

      if (activo === true || activo === 'true') {
        filtros.activo = true;
      } else if (activo === false || activo === 'false') {
        filtros.activo = false;
      } else {
        throw new ValidationError('El estado activo es inválido');
      }

    }

    let platos = await this.platoService.getAll(filtros);

    if (q !== undefined) {

      if (typeof q !== 'string') {
        throw new ValidationError('La búsqueda debe ser texto');
      }

      const busqueda = q.trim().toLowerCase();

      platos = platos.filter(plato =>
        plato.nombre.toLowerCase().includes(busqueda)
      );

    }

    return platos.map(plato => new Plato(plato).toJSON());
  }

  // 2. Buscar un plato por su ID
  async obtenerPlatoPorId(id) {

    const plato = await this.platoService.getById(id);

    if (!plato) {
      throw new EntityNotFoundError('Plato', id);
    }

    return new Plato(plato).toJSON();
  }

  // 3. Crear un plato
  async crearPlato(datos) {

    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      throw new ValidationError('Los datos del plato son obligatorios');
    }

    const plato = new Plato({
      ...datos,
      activo: true
    });

    const resultado = await this.platoService.create(
      plato.toPersistence()
    );

    return new Plato(resultado).toJSON();
  }

  // 4. Actualizar un plato existente
  async actualizarPlato(id, datos) {

    const platoActual = await this.obtenerPlatoPorId(id);

    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      throw new ValidationError('Los datos del plato son obligatorios');
    }

    const platoActualizado = new Plato({
      ...platoActual,
      ...datos,
      id: platoActual.id,
      activo: platoActual.activo
    });

    const resultado = await this.platoService.update(
      id,
      platoActualizado.toPersistence()
    );

    if (!resultado) {
      throw new EntityNotFoundError('Plato', id);
    }

    return new Plato(resultado).toJSON();
  }

  // 5. Desactivar un plato (borrado lógico)
  async desactivarPlato(id) {

    const resultado = await this.platoService.desactivar(id);

    if (!resultado) {
      throw new EntityNotFoundError('Plato', id);
    }

    return new Plato(resultado).toJSON();
  }

  // 6. Reactivar un plato
  async reactivarPlato(id) {

    const resultado = await this.platoService.reactivar(id);

    if (!resultado) {
      throw new EntityNotFoundError('Plato', id);
    }

    return new Plato(resultado).toJSON();
  }

}
