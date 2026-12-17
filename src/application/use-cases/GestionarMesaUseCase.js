import { Mesa } from '../../domain/entities/Mesa.js';
import { EstadoMesa } from '../../domain/value-objects/EstadoMesa.js';

import {
  DomainError,
  ValidationError,
  EntityNotFoundError
} from '../../domain/exceptions/DomainErrors.js';

/**
 * Caso de uso: Gestión Autónoma de Mesas (HU-C3-01).
 * Coordina la creación, consulta y cambio de estado.
 */
export class GestionarMesaUseCase {

  constructor({ mesaService } = {}) {

    if (!mesaService) {
      throw new ValidationError(
        'GestionarMesaUseCase requiere mesaService'
      );
    }

    this.mesaService = mesaService;
  }

  /**
   * Crear una mesa y evitar duplicados.
   */
  async crear({ numero, capacidad, estado } = {}) {

    const mesa = new Mesa({
      numero,
      capacidad,
      estado
    });

    const existente = await this.mesaService.getByNumero(
      mesa.numero
    );

    if (existente) {
      throw new DomainError(
        `La mesa "${mesa.numero}" ya existe`,
        'CONFLICT_ERROR',
        409
      );
    }

    return this.mesaService.create({
      numero: mesa.numero,
      capacidad: mesa.capacidad,
      estado: mesa.estado
    });
  }

  /**
   * Consultar mesas con filtro opcional.
   */
  async consultar({ estado } = {}) {

    if (estado === undefined) {
      return this.mesaService.getAll();
    }

    const estadoValidado = new EstadoMesa(estado);

    return this.mesaService.getAll({
      estado: estadoValidado.value
    });
  }

  /**
   * Cambiar el estado de una mesa existente.
   */
  async cambiarEstado(id, estado) {

    const mesaId = Number(id);

    if (!Number.isInteger(mesaId) || mesaId <= 0) {
      throw new ValidationError('ID de mesa inválido');
    }

    const estadoValidado = new EstadoMesa(estado);

    const existente = await this.mesaService.getById(mesaId);

    if (!existente) {
      throw new EntityNotFoundError('Mesa', mesaId);
    }

    const mesa = new Mesa(existente);

    mesa.cambiarEstado(estadoValidado.value);

    const actualizada = await this.mesaService.updateEstado(
      mesaId,
      mesa.estado
    );

    if (!actualizada) {
      throw new EntityNotFoundError('Mesa', mesaId);
    }

    return actualizada;
  }
}

export default GestionarMesaUseCase;