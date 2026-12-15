
import { BaseComponent } from './BaseComponent.js';

function escapar(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class DishList extends BaseComponent {

  constructor({
    dishes = [],
    onFiltrar = () => {},
    onEditar = () => {},
    onCambiarEstado = () => {}
  } = {}) {

    super('div', 'dish-list');

    this.dishes = dishes;
    this.onFiltrar = onFiltrar;
    this.onEditar = onEditar;
    this.onCambiarEstado = onCambiarEstado;
  }

  filas() {

    if (this.dishes.length === 0) {
      return '<tr><td colspan="5">No hay platos</td></tr>';
    }

    return this.dishes.map(plato => `
      <tr>
        <td>${escapar(plato.nombre)}</td>
        <td>${escapar(plato.categoria)}</td>
        <td>$${Number(plato.precio).toLocaleString('es-CO')}</td>

        <td class="${plato.activo ? 'activo' : 'inactivo'}">
          ${plato.activo ? 'Activo' : 'Inactivo'}
        </td>

        <td>
          <button data-accion="editar" data-id="${Number(plato.id)}">
            Editar
          </button>

          <button data-accion="estado" data-id="${Number(plato.id)}">
            ${plato.activo ? 'Desactivar' : 'Reactivar'}
          </button>
        </td>
      </tr>
    `).join('');
  }

  template() {
    return `
      <h2>Platos registrados</h2>

      <div class="filters">

        <input id="buscar-plato"
          placeholder="Buscar plato...">

        <select id="filtro-categoria">
          <option value="">Todas las categorías</option>
          <option>Entradas</option>
          <option>Platos Fuertes</option>
          <option>Bebidas</option>
          <option>Postres</option>
          <option>Otros</option>
        </select>

        <select id="filtro-estado">
          <option value="">Todos los estados</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>

      </div>

      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Precio</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>${this.filas()}</tbody>

      </table>
    `;
  }

  filtros() {
    return {
      q: this.element.querySelector('#buscar-plato').value,
      categoria: this.element.querySelector('#filtro-categoria').value,
      activo: this.element.querySelector('#filtro-estado').value
    };
  }

  actualizar(platos) {
    this.dishes = platos;

    this.element.querySelector('tbody').innerHTML =
      this.filas();
  }

  afterRender() {

    if (typeof document === 'undefined') return;

    this.element.querySelector('#buscar-plato')
      .addEventListener('input', () => {
        this.onFiltrar(this.filtros());
      });

    for (const selector of [
      '#filtro-categoria',
      '#filtro-estado'
    ]) {
      this.element.querySelector(selector)
        .addEventListener('change', () => {
          this.onFiltrar(this.filtros());
        });
    }

    this.element.querySelector('tbody')
      .addEventListener('click', evento => {

        const boton = evento.target.closest('button[data-id]');

        if (!boton) return;

        const plato = this.dishes.find(
          p => Number(p.id) === Number(boton.dataset.id)
        );

        if (!plato) return;

        if (boton.dataset.accion === 'editar') {
          this.onEditar(plato);
        } else {
          this.onCambiarEstado(plato);
        }
      });
  }
}
