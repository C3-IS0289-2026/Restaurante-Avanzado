import { NotificacionService } from './NotificacionService.js';

/**
 * Adapter (GoF, estructural, de objeto) para HU-011.2.
 * Target: la parte de stock bajo de INotificacionPort (notifyLowStock),
 * definida en src/domain/repositories/contracts.js.
 * Adaptee: NotificacionService.crearAlertaStockMinimo(nombre, stockActual, puntoReorden).
 * Traduce cada InventoryItem (name, quantity, minStock) a los parámetros del adaptado.
 *
 * No hereda de INotificacionPort a propósito: ese contrato también exige
 * crearNotificacionPlatilloListo (HU-007.1). Heredarlo sin implementarlo dejaría un
 * método que lanza Error y violaría LSP; implementarlo mezclaría responsabilidades.
 */
export class StockNotificationService {
  constructor(notificacionService = new NotificacionService()) {
    this.notificacionService = notificacionService;
  }

  async notifyLowStock(items) {
    for (const item of items) {
      await this.notificacionService.crearAlertaStockMinimo(
        item.name,
        item.quantity,
        item.minStock
      );
    }
  }
}