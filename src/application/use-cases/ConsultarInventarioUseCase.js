import { EntityNotFoundError, ValidationError } from '../../domain/exceptions/DomainErrors.js';
import { toIngredienteId, toInventoryItem } from '../mappers/IngredienteMapper.js';

export class ConsultarInventarioUseCase {
  constructor({ ingredienteService, movimientoInventarioService } = {}) {
    if (typeof ingredienteService?.getAll !== 'function' || typeof ingredienteService?.getById !== 'function') {
      throw new ValidationError('Se requieren ingredienteService.getAll y getById');
    }
    if (typeof movimientoInventarioService?.getByIngredienteId !== 'function') {
      throw new ValidationError('Se requiere movimientoInventarioService.getByIngredienteId');
    }
    this.ingredienteService = ingredienteService;
    this.movimientoInventarioService = movimientoInventarioService;
  }

  /** Conserva el orden del catálogo de ingredientes. */
  async listar() {
    const filas = await this.ingredienteService.getAll();
    return filas.map(toInventoryItem);
  }

  /** Prioriza los agotados y luego el mayor déficit dentro de cada nivel. */
  async alertas() {
    const ingredientes = await this.listar();
    return ingredientes.filter(item => item.isLowStock()).sort((a, b) => {
      if (a.alertLevel() !== b.alertLevel()) return a.alertLevel() === 'AGOTADO' ? -1 : 1;
      return b.deficit() - a.deficit() || a.name.localeCompare(b.name, 'es');
    });
  }

  /** Devuelve los movimientos del ingrediente en orden cronológico. */
  async historial(ingredienteId) {
    const id = toIngredienteId(ingredienteId);
    const fila = await this.ingredienteService.getById(id);
    if (!fila) {
      throw new EntityNotFoundError('Ingrediente', id, `Ingrediente con ID ${id} no encontrado.`);
    }
    const filas = await this.movimientoInventarioService.getByIngredienteId(id);
    const movimientos = filas.toSorted((a, b) =>
      new Date(a.fecha_movimiento) - new Date(b.fecha_movimiento) || a.id - b.id
    );
    return { ingrediente: toInventoryItem(fila), movimientos };
  }
}

export default ConsultarInventarioUseCase;
