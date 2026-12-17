import { EntityNotFoundError, ValidationError } from '../../domain/exceptions/DomainErrors.js';
import { Cantidad } from '../../domain/value-objects/Cantidad.js';
import {
  TIPOS_MOVIMIENTO_INVENTARIO, esTipoMovimientoValido, esSalida
} from '../../domain/value-objects/TipoMovimientoInventario.js';
import { toIngredienteId, toInventoryItem } from '../mappers/IngredienteMapper.js';

export class RegistrarMovimientoInventarioUseCase {
  constructor({ ingredienteService, movimientoInventarioService, notificacionService } = {}) {
    if (typeof ingredienteService?.getById !== 'function') {
      throw new ValidationError('Se requiere ingredienteService.getById');
    }
    if (typeof movimientoInventarioService?.registrarMovimientoConAjusteStock !== 'function') {
      throw new ValidationError('Se requiere movimientoInventarioService.registrarMovimientoConAjusteStock');
    }
    if (typeof notificacionService?.crearAlertaStockMinimo !== 'function') {
      throw new ValidationError('Se requiere notificacionService.crearAlertaStockMinimo');
    }
    this.ingredienteService = ingredienteService;
    this.movimientoInventarioService = movimientoInventarioService;
    this.notificacionService = notificacionService;
  }

  /** Valida el movimiento y evalúa la alerta con el stock confirmado por la transacción. */
  async execute({ ingredienteId, tipoMovimiento, cantidad } = {}) {
    const id = toIngredienteId(ingredienteId);
    if (!esTipoMovimientoValido(tipoMovimiento)) {
      const tipos = Object.values(TIPOS_MOVIMIENTO_INVENTARIO).join(', ');
      throw new ValidationError(`Tipo de movimiento inválido. Tipos válidos: ${tipos}`);
    }
    const monto = new Cantidad(cantidad, { fieldName: 'cantidad' }).value;
    const fila = await this.ingredienteService.getById(id);
    if (!fila) {
      throw new EntityNotFoundError('Ingrediente', id, `Ingrediente con ID ${id} no encontrado.`);
    }

    const item = toInventoryItem(fila);
    if (esSalida(tipoMovimiento)) {
      item.consume(monto);
    } else {
      item.restock(monto);
    }

    const { movimiento, stock_actual, punto_reorden } =
      await this.movimientoInventarioService.registrarMovimientoConAjusteStock({
        ingrediente_id: id,
        tipo_movimiento: tipoMovimiento,
        cantidad: monto
      });
    const ingrediente = toInventoryItem({ ...fila, stock_actual, punto_reorden });
    const alertaStockMinimo = ingrediente.isLowStock();
    let notificacion = null;
    if (alertaStockMinimo) {
      try {
        notificacion = await this.notificacionService.crearAlertaStockMinimo(
          ingrediente.name, ingrediente.quantity, ingrediente.minStock
        );
      } catch {
        // El movimiento ya está confirmado aunque falle la notificación.
        notificacion = null;
      }
    }
    return { movimiento, ingrediente, alertaStockMinimo, notificacion };
  }
}

export default RegistrarMovimientoInventarioUseCase;
