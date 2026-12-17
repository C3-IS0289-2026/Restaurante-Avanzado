import { BaseComponent } from '../components/BaseComponent.js';
import { InventoryApiClient } from '../components/InventoryApiClient.js';

function escapeHtml(valor) {
  return String(valor ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function formatearFecha(valor) {
  if (valor == null) return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'medium' });
}

export class InventoryDashboardPage extends BaseComponent {
  constructor({ apiClient = new InventoryApiClient() } = {}) {
    super('div', 'inventory-dashboard');
    this.apiClient = apiClient;
    this.cargaActual = 0;
    this.consultaHistorial = 0;
  }

  template() {
    return `
      <h1>Inventario</h1>
      <div id="inv-feedback" role="status"></div>
      <section id="inv-alertas" class="inv-alertas-panel">
        <h2>Alertas de Stock Crítico</h2>
        <div class="inv-lista-alertas">Cargando alertas…</div>
      </section>
      <section>
        <h2>Nuevo ingrediente</h2>
        <form id="inv-form-crear">
          <label>Nombre<input name="nombre" required></label>
          <label>Unidad de medida<input name="unidad_medida" placeholder="kg, l, unidad" required></label>
          <label>Stock actual<input name="stock_actual" type="number" min="0" step="any" required></label>
          <label>Punto de reorden<input name="punto_reorden" type="number" min="0" step="any" required></label>
          <button type="submit">Crear ingrediente</button>
        </form>
      </section>
      <section>
        <h2>Ingredientes</h2>
        <div id="inv-tabla">Cargando inventario…</div>
      </section>
      <section id="inv-historial" aria-live="polite"><h2>Historial de movimientos</h2>
        <p>Sin ingrediente seleccionado.</p>
      </section>`;
  }

  renderAlertas(alertas) {
    if (!alertas.length) return '<p>No hay alertas de stock crítico.</p>';
    return alertas.map(item => `
      <article>
        <strong>${escapeHtml(item.nombre)}</strong>
        <span class="${item.nivel_alerta === 'AGOTADO' ? 'inv-nivel-agotado' : 'inv-nivel-critico'}">${escapeHtml(item.nivel_alerta)}</span>
        <p>Stock: ${escapeHtml(item.stock_actual)} ${escapeHtml(item.unidad_medida)} ·
          Punto de reorden: ${escapeHtml(item.punto_reorden)} · Déficit: ${escapeHtml(item.deficit)}</p>
      </article>`).join('');
  }

  renderTabla(items) {
    if (!items.length) return '<p>No hay ingredientes registrados.</p>';
    return `
      <table>
        <thead><tr><th>Ingrediente</th><th>Stock actual</th><th>Punto de reorden</th>
          <th>Movimiento</th><th>Historial</th></tr></thead>
        <tbody>${items.map(item => `
          <tr>
            <th scope="row">${escapeHtml(item.nombre)}</th>
            <td>${escapeHtml(item.stock_actual)} ${escapeHtml(item.unidad_medida)}</td>
            <td>${escapeHtml(item.punto_reorden)}</td>
            <td>
              <form data-id="${escapeHtml(item.id)}">
                <select name="tipo_movimiento" aria-label="Tipo de movimiento">
                  <option>Ingreso</option><option>Merma/Ajuste</option>
                </select>
                <input name="cantidad" type="number" min="0" step="any" aria-label="Cantidad" placeholder="Cantidad" required>
                <button type="submit">Registrar</button>
              </form>
            </td>
            <td><button type="button" data-historial="${escapeHtml(item.id)}">Ver historial</button></td>
          </tr>`).join('')}</tbody>
      </table>`;
  }

  renderHistorial(ingrediente, movimientos) {
    const titulo = `<h2>Historial de ${escapeHtml(ingrediente.nombre)}</h2>`;
    if (!movimientos.length) return titulo + '<p>No hay movimientos registrados.</p>';
    return titulo + `
      <table>
        <thead><tr><th>Fecha</th><th>Movimiento</th><th>Cantidad</th></tr></thead>
        <tbody>${movimientos.map(mov => `
          <tr>
            <td>${escapeHtml(formatearFecha(mov.fecha_movimiento))}</td>
            <td>${escapeHtml(mov.tipo_movimiento)}</td>
            <td>${escapeHtml(mov.cantidad)} ${escapeHtml(ingrediente.unidad_medida)}</td>
          </tr>`).join('')}</tbody>
      </table>`;
  }

  afterRender() {
    if (typeof document === 'undefined') return;
    this.element.onsubmit = event => {
      event.preventDefault();
      this._guardar(event.target);
    };
    this.element.onclick = event => {
      const boton = event.target.closest('[data-historial]');
      if (boton) this._mostrarHistorial(boton.dataset.historial);
    };
    this.cargar();
  }

  async cargar() {
    const carga = ++this.cargaActual;
    const tabla = this.element.querySelector('#inv-tabla');
    const panel = this.element.querySelector('#inv-alertas .inv-lista-alertas');
    try {
      const [items, alertas] = await Promise.all([this.apiClient.listar(), this.apiClient.alertas()]);
      if (carga !== this.cargaActual) return;
      tabla.innerHTML = this.renderTabla(items);
      panel.innerHTML = this.renderAlertas(alertas);
    } catch (error) {
      if (carga !== this.cargaActual) return;
      tabla.innerHTML = `No se pudo cargar el inventario. ${escapeHtml(error.message)}`;
      panel.innerHTML = 'Alertas no disponibles.';
    }
  }

  async _guardar(form) {
    const boton = form.querySelector('button');
    if (boton.disabled) return;
    boton.disabled = true;
    const feedback = this.element.querySelector('#inv-feedback');
    const datos = new FormData(form);
    const id = form.dataset.id;
    try {
      if (id) {
        const { alertaStockMinimo } = await this.apiClient.registrarMovimiento(Number(id), {
          tipo_movimiento: datos.get('tipo_movimiento'),
          cantidad: Number(datos.get('cantidad'))
        });
        feedback.className = alertaStockMinimo ? 'inv-aviso' : '';
        feedback.innerHTML = alertaStockMinimo
          ? 'Movimiento registrado. Se activó la alerta de stock mínimo.'
          : 'Movimiento registrado.';
      } else {
        await this.apiClient.crearIngrediente({
          nombre: datos.get('nombre').trim(),
          unidad_medida: datos.get('unidad_medida').trim(),
          stock_actual: Number(datos.get('stock_actual')),
          punto_reorden: Number(datos.get('punto_reorden'))
        });
        feedback.className = '';
        feedback.innerHTML = 'Ingrediente registrado.';
      }
      form.reset();
      await Promise.all([this.cargar(), id && this._mostrarHistorial(id)]);
    } catch (error) {
      feedback.className = '';
      feedback.innerHTML = `<span class="inv-error">${escapeHtml(error.message)}</span>`;
    } finally {
      boton.disabled = false;
    }
  }

  async _mostrarHistorial(id) {
    const panel = this.element.querySelector('#inv-historial');
    const consulta = ++this.consultaHistorial;
    panel.innerHTML = 'Cargando historial…';
    try {
      const { ingrediente, movimientos } = await this.apiClient.historial(Number(id));
      if (consulta === this.consultaHistorial) panel.innerHTML = this.renderHistorial(ingrediente, movimientos);
    } catch (error) {
      if (consulta === this.consultaHistorial) panel.innerHTML = escapeHtml(error.message);
    }
  }
}

export default InventoryDashboardPage;
