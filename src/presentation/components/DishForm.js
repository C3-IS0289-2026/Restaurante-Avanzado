
import { BaseComponent } from './BaseComponent.js';

export class DishForm extends BaseComponent {

  constructor({ onGuardar = async () => {} } = {}) {
    super('div', 'dish-form');

    this.onGuardar = onGuardar;
    this.platoId = null;
  }

  template() {
    return `
      <h2 id="titulo-formulario">Crear plato</h2>

      <form id="dishForm">

        <label>Nombre:</label>
        <input name="nombre" maxlength="100" required>

        <label>Precio:</label>
        <input type="number" name="precio"
          min="0.01" max="99999999.99"
          step="0.01" required>

        <label>Descripción:</label>
        <textarea name="descripcion"></textarea>

        <label>Categoría:</label>
        <select name="categoria" required>
          <option>Entradas</option>
          <option>Platos Fuertes</option>
          <option>Bebidas</option>
          <option>Postres</option>
          <option>Otros</option>
        </select>

        <button type="submit">Guardar plato</button>

        <button type="button" id="cancelar-edicion">
          Cancelar
        </button>
      </form>
    `;
  }

  afterRender() {

    if (typeof document === 'undefined') return;

    const form = this.element.querySelector('#dishForm');

    form.addEventListener('submit', async evento => {
      evento.preventDefault();

      const datos = {
        nombre: form.elements.nombre.value,
        precio: Number(form.elements.precio.value),
        descripcion: form.elements.descripcion.value,
        categoria: form.elements.categoria.value
      };

      const guardado = await this.onGuardar(
        datos, this.platoId
      );

      if (guardado) this.limpiar();
    });

    this.element.querySelector('#cancelar-edicion')
      .addEventListener('click', () => this.limpiar());
  }

  editar(plato) {

    this.platoId = plato.id;

    const form = this.element.querySelector('#dishForm');

    form.elements.nombre.value = plato.nombre;
    form.elements.precio.value = plato.precio;
    form.elements.descripcion.value = plato.descripcion || '';
    form.elements.categoria.value = plato.categoria;

    this.element.querySelector('#titulo-formulario')
      .textContent = 'Editar plato';
  }

  limpiar() {

    this.platoId = null;

    this.element.querySelector('#dishForm').reset();

    this.element.querySelector('#titulo-formulario')
      .textContent = 'Crear plato';
  }
}
