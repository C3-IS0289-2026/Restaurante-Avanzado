import { NotificacionService } from './NotificacionService.js';
import { UsuarioService, ROLES_USUARIO } from './UsuarioService.js';

/**
 * Observador de LowStockAlertPublisher (HU-011.4): envía la alerta de stock bajo
 * a cada usuario activo con rol Administrador.
 *
 * El destinatario es Administrador porque el enum rol_usuario solo define
 * Mesero, Cocinero, Cajero y Administrador; no existen roles de gerente ni de compras.
 *
 * Cada notificación se crea con crearAlertaStockMinimo(nombre, stockActual, puntoReorden,
 * usuarioDestinoId), de modo que queda asociada al administrador en usuario_destino_id.
 */
export class AdminStockAlertNotifier {
  constructor(usuarioService = new UsuarioService(), notificacionService = new NotificacionService()) {
    this.usuarioService = usuarioService;
    this.notificacionService = notificacionService;
  }

  async notifyLowStock(items) {
    if (!items || items.length === 0) return;

    const administradores = await this.usuarioService.getAll({
      rol: ROLES_USUARIO.ADMINISTRADOR,
      activo: true
    });

    for (const admin of administradores) {
      for (const item of items) {
        await this.notificacionService.crearAlertaStockMinimo(
          item.name,
          item.quantity,
          item.minStock,
          admin.id
        );
      }
    }
  }
}

export default AdminStockAlertNotifier;
