import { InventoryItem } from '../../domain/entities/InventoryItem.js';
import { ValidationError } from '../../domain/exceptions/DomainErrors.js';
import { Cantidad } from '../../domain/value-objects/Cantidad.js';
import { toInventoryItem } from '../mappers/IngredienteMapper.js';

function validarNumero(valor, campo) {
  valor ??= 0;
  if (typeof valor === 'number' || (typeof valor === 'string' && valor.trim())) {
    return new Cantidad(valor, { allowZero: true, fieldName: campo }).value;
  }
  throw new ValidationError(`${campo} debe ser un número válido`);
}

export class RegistrarIngredienteUseCase {
  constructor({ ingredienteService } = {}) {
    if (typeof ingredienteService?.create !== 'function') {
      throw new ValidationError('Se requiere ingredienteService.create');
    }
    this.ingredienteService = ingredienteService;
  }

  /** Valida y normaliza los datos antes de crear el ingrediente. */
  async execute({ nombre, unidad_medida, stock_actual, punto_reorden } = {}) {
    const item = new InventoryItem({
      name: nombre,
      unit: unidad_medida,
      quantity: validarNumero(stock_actual, 'stock_actual'),
      minStock: validarNumero(punto_reorden, 'punto_reorden')
    });
    const fila = await this.ingredienteService.create({
      nombre: item.name,
      unidad_medida: item.unit,
      stock_actual: item.quantity,
      punto_reorden: item.minStock
    });
    return toInventoryItem(fila);
  }
}

export default RegistrarIngredienteUseCase;
