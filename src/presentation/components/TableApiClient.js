/**
 * Cliente HTTP para la gestión de mesas.
 * HU-C3-01 - Issue #117
 */
const API_URL = 'http://localhost:3001/api/mesas';

export class TableApiClient {

  constructor(baseUrl = API_URL) {
    this.baseUrl = baseUrl;
  }

  // CA-3: Consultar mesas y filtrar por estado.
  async obtenerMesas(estado) {

    const url = estado
      ? `${this.baseUrl}?estado=${encodeURIComponent(estado)}`
      : this.baseUrl;

    const respuesta = await fetch(url);

    return this._leerRespuesta(respuesta);
  }

  // CA-2: Crear una mesa.
  async crearMesa(datos) {

    const respuesta = await fetch(this.baseUrl, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify(datos)
    });

    return this._leerRespuesta(respuesta);
  }

  // CA-4: Cambiar el estado de una mesa.
  async cambiarEstado(id, estado) {

    const respuesta = await fetch(
      `${this.baseUrl}/${id}/estado`,
      {
        method: 'PATCH',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({ estado })
      }
    );

    return this._leerRespuesta(respuesta);
  }

  // Procesar las respuestas de la API.
  async _leerRespuesta(respuesta) {

    const json = await respuesta.json();

    if (!respuesta.ok || json.success !== true) {
      throw new Error(
        json.error || 'Error al comunicarse con el servidor'
      );
    }

    return json.data;
  }
}

export default TableApiClient;