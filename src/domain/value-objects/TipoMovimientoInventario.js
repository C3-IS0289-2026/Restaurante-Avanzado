export const TIPOS_MOVIMIENTO_INVENTARIO = Object.freeze({
  INGRESO: 'Ingreso',
  DEDUCCION_POR_VENTA: 'Deducción por Venta',
  MERMA_AJUSTE: 'Merma/Ajuste'
});

export function esTipoMovimientoValido(tipo) {
  return Object.values(TIPOS_MOVIMIENTO_INVENTARIO).includes(tipo);
}

export function esSalida(tipo) {
  return tipo === TIPOS_MOVIMIENTO_INVENTARIO.DEDUCCION_POR_VENTA ||
    tipo === TIPOS_MOVIMIENTO_INVENTARIO.MERMA_AJUSTE;
}
