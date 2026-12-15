
import { BaseComponent } from '../components/BaseComponent.js';
import { DishForm } from '../components/DishForm.js';
import { DishList } from '../components/DishList.js';
import { MenuApiClient } from '../components/MenuApiClient.js';

export class MenuManagementPage extends BaseComponent {
  static instance = null;

static getInstance() {
  if (!MenuManagementPage.instance) {
    MenuManagementPage.instance = new MenuManagementPage();
  }

  return MenuManagementPage.instance;
}

  constructor() {
    super('div', 'menu-management-page');

    this.api = new MenuApiClient();
    this.consultaId = 0;

    this.formulario = new DishForm({
      onGuardar: (datos, id) => this.guardar(datos, id)
    });

    this.lista = new DishList({
      onFiltrar: filtros => this.cargarPlatos(filtros),
      onEditar: plato => this.formulario.editar(plato),
      onCambiarEstado: plato => this.cambiarEstado(plato)
    });
  }

  template() {
    return `
      <h1>Gestión de Menú</h1>

      <div id="menu-mensaje" role="status"></div>

      <div class="management-layout">
        <div class="list-section" id="dishListContainer"></div>
        <div class="form-section" id="dishFormContainer"></div>
      </div>
    `;
  }

  afterRender() {
    if (typeof document === 'undefined') return;

    this.element.querySelector('#dishListContainer')
      .appendChild(this.lista.render());

    this.element.querySelector('#dishFormContainer')
      .appendChild(this.formulario.render());

    this.cargarPlatos();
  }

  mostrarMensaje(mensaje, error = false) {
    const elemento = this.element.querySelector('#menu-mensaje');

    elemento.textContent = mensaje;

    elemento.className = error
      ? 'mensaje-error'
      : 'mensaje-exito';
  }

  async cargarPlatos(filtros = this.lista.filtros()) {
    const consulta = ++this.consultaId;

    try {
      const platos = await this.api.listar(filtros);

      if (consulta === this.consultaId) {
        this.lista.actualizar(platos);
      }
    } catch (error) {
      if (consulta === this.consultaId) {
        this.mostrarMensaje(error.message, true);
      }
    }
  }

  async guardar(datos, id) {
    try {
      if (id === null) {
        await this.api.crear(datos);
        this.mostrarMensaje('Plato creado correctamente');
      } else {
        await this.api.actualizar(id, datos);
        this.mostrarMensaje('Plato actualizado correctamente');
      }

      await this.cargarPlatos();

      return true;

    } catch (error) {
      this.mostrarMensaje(error.message, true);
      return false;
    }
  }

  async cambiarEstado(plato) {
    try {
      if (plato.activo) {
        await this.api.desactivar(plato.id);
        this.mostrarMensaje('Plato desactivado correctamente');
      } else {
        await this.api.reactivar(plato.id);
        this.mostrarMensaje('Plato reactivado correctamente');
      }

      await this.cargarPlatos();

    } catch (error) {
      this.mostrarMensaje(error.message, true);
    }
  }
}
