import { BaseComponent } from '../components/BaseComponent.js';
import { KdsBoard } from '../components/KdsBoard.js';
import { KdsApiClient } from '../components/KdsApiClient.js';

const SEGUNDOS_ACTUALIZACION = 5;
const UMBRAL_DEMORA = 15;
const CATEGORIAS = ['Entradas', 'Platos Fuertes', 'Bebidas', 'Postres', 'Otros'];

/**
 * Pantalla de Cocina (KDS)
 * - HU-005.2: se actualiza sola cada 5 segundos para mostrar pedidos nuevos.
 * - HU-006.1 / HU-006.3: botones para cambiar el estado y refrescar la pantalla.
 */
export class KdsPage extends BaseComponent {
  constructor(apiClient = new KdsApiClient()) {
    super('div', 'kds-page');
    this.api = apiClient;
    this.intervalo = null;
    this.tablero = null;
    this.filtros = { soloDemorados: false, categoria: '', texto: '' };
  }

  template() {
    let opciones = '';
    for (const categoria of CATEGORIAS) {
      opciones += `<option value="${categoria}">${categoria}</option>`;
    }

    return `
      <header class="kds-header">
        <h1>Pantalla de Cocina (KDS)</h1>
        <div class="kds-resumen">
          <span id="kdsActivas">Activas: -</span>
          <span id="kdsDemoradas" class="kds-resumen-demoradas">Demoradas: -</span>
          <span id="kdsPromedio" class="kds-kpi">Espera promedio: - min</span>
          <span id="kdsPorcentaje" class="kds-kpi">Demoras: - %</span>
          <span id="kdsActualizado" class="kds-actualizado">Cargando...</span>
        </div>
      </header>
      <div class="kds-filtros">
        <label>
          <input type="checkbox" id="filtroDemorados">
          Solo demorados
        </label>
        <select id="filtroCategoria">
          <option value="">Todas las categorías</option>
          ${opciones}
        </select>
        <input type="text" id="filtroTexto" placeholder="Buscar mesa o plato">
      </div>
      <p id="kdsMensaje" class="kds-mensaje" hidden></p>
      <div id="kdsBoardContainer" class="kds-board"></div>
    `;
  }

  afterRender() {
    // Un solo listener para todos los botones de los tickets
    // Fuera del navegador (por ejemplo en las pruebas con node) solo se dibuja la página
    if (typeof this.element.addEventListener !== 'function') return;

    this.element.addEventListener('click', evento => {
      const botonCancelar = evento.target.closest('.kds-btn-cancelar');
      if (botonCancelar) {
        this.cancelar(botonCancelar.dataset.id);
        return;
      }

      const boton = evento.target.closest('.kds-btn');
      if (boton) this.avanzar(boton.dataset.id, boton);
    });

    this.element.addEventListener('input', () => this.leerFiltros());
    this.element.addEventListener('change', () => this.leerFiltros());

    this.cargarComandas();
    this.intervalo = setInterval(() => this.cargarComandas(), SEGUNDOS_ACTUALIZACION * 1000);
  }

  /** Pide las comandas al backend y dibuja el tablero */
  async cargarComandas() {
    // Si el usuario cambió de pantalla, dejamos de actualizar
    if (this.intervalo && !this.element.isConnected) {
      clearInterval(this.intervalo);
      return;
    }

    try {
      const tablero = await this.api.obtenerTablero();
      const metricas = await this.api.obtenerMetricas(UMBRAL_DEMORA);
      this.tablero = tablero;
      this.dibujarTablero();
      this.element.querySelector('#kdsActivas').textContent = `Activas: ${tablero.totalActivas}`;
      this.element.querySelector('#kdsDemoradas').textContent = `Demoradas: ${tablero.demoradasCount}`;
      this.element.querySelector('#kdsPromedio').textContent =
        `Espera promedio: ${metricas.tiempoPromedioEsperaMin} min`;
      this.element.querySelector('#kdsPorcentaje').textContent =
        `Demoras: ${metricas.porcentajeDemoradas} %`;
      this.element.querySelector('#kdsActualizado').textContent =
        `Actualizado ${new Date().toLocaleTimeString('es-CO')}`;
    } catch (error) {
      this.mostrarMensaje(`No se pudieron cargar los pedidos: ${error.message}`, 'error');
    }
  }

  leerFiltros() {
    this.filtros = {
      soloDemorados: this.element.querySelector('#filtroDemorados').checked,
      categoria: this.element.querySelector('#filtroCategoria').value,
      texto: this.element.querySelector('#filtroTexto').value
    };
    this.dibujarTablero();
  }

  filtrarComandas(comandas) {
    const texto = this.filtros.texto.trim().toLowerCase();

    const resultado = [];
    for (const comanda of comandas) {
      if (this.filtros.soloDemorados && !comanda.es_demorado) {
        continue;
      }
      if (this.filtros.categoria && comanda.plato_categoria !== this.filtros.categoria) {
        continue;
      }
      if (texto) {
        const mesa = String(comanda.mesa_numero || '').toLowerCase();
        const plato = String(comanda.plato_nombre || '').toLowerCase();
        if (!mesa.includes(texto) && !plato.includes(texto)) {
          continue;
        }
      }
      resultado.push(comanda);
    }
    return resultado;
  }

  dibujarTablero() {
    if (!this.tablero) return;

    const tableroFiltrado = {
      recibidos: this.filtrarComandas(this.tablero.recibidos),
      preparacion: this.filtrarComandas(this.tablero.preparacion),
      listos: this.filtrarComandas(this.tablero.listos)
    };
    this.element.querySelector('#kdsBoardContainer').innerHTML = new KdsBoard(tableroFiltrado).template();
  }

  /** Cambia la comanda al siguiente estado y vuelve a cargar el tablero */
  async avanzar(id, boton) {
    boton.disabled = true;
    try {
      const resultado = await this.api.avanzarComanda(id);
      this.mostrarMensaje(`Pedido #${id}: ${resultado.estadoAnterior} → ${resultado.nuevoEstado}`, 'ok');
      await this.cargarComandas();
    } catch (error) {
      // Aquí llegan los errores de validación del dominio (HU-006.4)
      this.mostrarMensaje(error.message, 'error');
      boton.disabled = false;
      await this.cargarComandas(); // por si el pedido cambió desde otro lado
    }
  }

  async cancelar(id) {
    const motivo = window.prompt(`¿Por qué se cancela el pedido #${id}?`);
    if (motivo === null) return;

    try {
      await this.api.cancelarComanda(id, motivo);
      this.mostrarMensaje(`Pedido #${id} cancelado.`, 'ok');
      await this.cargarComandas();
    } catch (error) {
      this.mostrarMensaje(error.message, 'error');
    }
  }

  mostrarMensaje(texto, tipo) {
    const mensaje = this.element.querySelector('#kdsMensaje');
    mensaje.textContent = texto;
    mensaje.className = `kds-mensaje kds-mensaje--${tipo}`;
    mensaje.hidden = false;
    clearTimeout(this.timeoutMensaje);
    this.timeoutMensaje = setTimeout(() => { mensaje.hidden = true; }, 4000);
  }
}

export default KdsPage;
