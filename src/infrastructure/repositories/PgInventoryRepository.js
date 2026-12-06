import { InventoryItem } from '../../domain/entities/InventoryItem.js';
import { IInventoryRepository } from '../../domain/repositories/contracts.js';
import { IngredienteService } from '../services/IngredienteService.js';

/**
 * Adapter (GoF, estructural, de objeto) para HU-011.2.
 * Target: IInventoryRepository (src/domain/repositories/contracts.js).
 * Adaptee: IngredienteService.getAll(), que devuelve filas SQL (nombre, stock_actual, punto_reorden).
 * Traduce cada fila a la entidad de dominio InventoryItem que espera CheckLowStockUseCase.
 */
export class PgInventoryRepository extends IInventoryRepository {
  constructor(ingredienteService = new IngredienteService()) {
    super();
    this.ingredienteService = ingredienteService;
  }

  async getAllItems() {
    const rows = await this.ingredienteService.getAll();

    return rows.map(row => new InventoryItem({
      id: row.id,
      name: row.nombre,
      quantity: Number(row.stock_actual),
      unit: row.unidad_medida,
      minStock: Number(row.punto_reorden),
      cost: null
    }));
  }
}