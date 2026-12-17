import { InventoryItem } from '../../domain/entities/InventoryItem.js';
import { ValidationError } from '../../domain/exceptions/DomainErrors.js';

/** Normaliza el identificador recibido como número o texto numérico. */
export function toIngredienteId(valor) {
  const id = typeof valor === 'string' ? Number(valor) : valor;
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('ingredienteId debe ser un número entero mayor a 0');
  }
  return id;
}

/** Convierte una fila de ingrediente en una entidad de inventario. */
export function toInventoryItem(row) {
  return new InventoryItem({
    id: row.id,
    name: row.nombre,
    quantity: Number(row.stock_actual),
    unit: row.unidad_medida,
    minStock: Number(row.punto_reorden),
    cost: 0
  });
}
