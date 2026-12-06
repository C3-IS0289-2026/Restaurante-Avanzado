import { ValidationError } from '../../domain/exceptions/DomainErrors.js';

/**
 * Sujeto del patrón Observer (GoF, comportamiento) para las alertas de stock bajo (HU-011.4).
 *
 * Cumple el mismo puerto que CheckLowStockUseCase espera de su notificationService
 * (notifyLowStock(items), parte de INotificacionPort en src/domain/repositories/contracts.js),
 * por lo que el caso de uso no cambia: recibe el publicador en lugar de un único receptor.
 *
 * Observador: cualquier objeto con notifyLowStock(items). Se avisa a los observadores
 * en el orden de suscripción y de forma secuencial. El fallo de un observador se registra
 * y no impide que los demás reciban el aviso.
 */
export class LowStockAlertPublisher {
  constructor(observers = []) {
    this.observers = [];
    observers.forEach(observer => this.subscribe(observer));
  }

  /**
   * Registra un observador. Registrar dos veces el mismo objeto no duplica el aviso.
   * @param {{ notifyLowStock: (items: Array) => Promise<any> }} observer
   * @returns {() => void} función que retira al observador
   */
  subscribe(observer) {
    if (!observer || typeof observer.notifyLowStock !== 'function') {
      throw new ValidationError('LowStockAlertPublisher requiere un observador con notifyLowStock().');
    }
    if (!this.observers.includes(observer)) {
      this.observers.push(observer);
    }
    return () => this.unsubscribe(observer);
  }

  /**
   * Retira un observador. No falla si el observador no estaba registrado.
   * @param {object} observer
   * @returns {boolean} true si el observador estaba registrado
   */
  unsubscribe(observer) {
    const index = this.observers.indexOf(observer);
    if (index === -1) return false;
    this.observers.splice(index, 1);
    return true;
  }

  /**
   * Avisa a todos los observadores registrados.
   * Se recorre una copia de la lista para que una suscripción o retiro durante el aviso
   * no altere la ronda en curso.
   * @param {Array<import('../../domain/entities/InventoryItem.js').InventoryItem>} items
   * @returns {Promise<{ notificados: number, fallidos: Array<{ observer: object, error: Error }> }>}
   */
  async notifyLowStock(items = []) {
    const fallidos = [];
    let notificados = 0;
    for (const observer of [...this.observers]) {
      try {
        await observer.notifyLowStock(items);
        notificados++;
      } catch (error) {
        fallidos.push({ observer, error });
        console.warn(
          `Aviso: el observador ${observer.constructor?.name || 'anónimo'} no pudo procesar la alerta de stock bajo:`,
          error.message
        );
      }
    }
    return { notificados, fallidos };
  }
}

export default LowStockAlertPublisher;
