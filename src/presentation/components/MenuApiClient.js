
export class MenuApiClient {

  constructor(baseUrl = 'http://localhost:3001/api/platos') {
    this.baseUrl = baseUrl;
  }

  async solicitar(ruta = '', method = 'GET', datos) {

    const respuesta = await fetch(this.baseUrl + ruta, {
      method,
      headers: {
        'Content-Type': 'application/json'
      },
      body: datos === undefined
        ? undefined
        : JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok || resultado.success === false) {
      throw new Error(resultado.error || 'Error en la API');
    }

    return resultado.data;
  }

  listar(filtros = {}) {
    const params = new URLSearchParams();

    for (const [campo, valor] of Object.entries(filtros)) {
      if (valor !== '' && valor !== undefined) {
        params.set(campo, valor);
      }
    }

    return this.solicitar('?' + params.toString());
  }

  crear(datos) {
    return this.solicitar('', 'POST', datos);
  }

  actualizar(id, datos) {
    return this.solicitar(`/${id}`, 'PUT', datos);
  }

  desactivar(id) {
    return this.solicitar(`/${id}/desactivar`, 'PATCH');
  }

  reactivar(id) {
    return this.solicitar(`/${id}/reactivar`, 'PATCH');
  }
}
