export class InventoryApiClient {
  constructor(baseUrl = 'http://localhost:3001/api/inventario', fetchFn = (...args) => globalThis.fetch(...args)) {
    this.baseUrl = baseUrl;
    this.fetchFn = fetchFn;
  }

  async listar() {
    return (await this._solicitar('')).data;
  }

  async alertas() {
    return (await this._solicitar('/alertas')).data;
  }

  async crearIngrediente(datos) {
    return (await this._solicitar('', datos)).data;
  }

  async registrarMovimiento(id, { tipo_movimiento, cantidad }) {
    const json = await this._solicitar(`/${id}/movimientos`, { tipo_movimiento, cantidad });
    return json.data;
  }

  async historial(id) {
    const { ingrediente, data } = await this._solicitar(`/${id}/movimientos`);
    return { ingrediente, movimientos: data };
  }

  async _solicitar(ruta, datos) {
    const opciones = datos === undefined ? { method: 'GET' } : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    };
    return this._leerRespuesta(await this.fetchFn(this.baseUrl + ruta, opciones));
  }

  async _leerRespuesta(respuesta) {
    const json = await respuesta.json();
    if (!respuesta.ok || json.success === false) {
      const error = new Error(json.error || 'No se pudo consultar el inventario');
      error.code = json.code;
      throw error;
    }
    return json;
  }
}

export default InventoryApiClient;
