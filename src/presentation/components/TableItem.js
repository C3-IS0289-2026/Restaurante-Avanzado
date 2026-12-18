import { BaseComponent } from './BaseComponent.js';

export class TableItem extends BaseComponent {
  constructor({ id, numero, capacidad, estado } = {}) {

    super('button', `mesas mesas${estado}`);
  
    this.id = id;
    this.numero = numero;
    this.capacidad = capacidad;
    this.estado = estado;
  }
  template() {
    return `
      <span class="table-id"></span>
      <span class="table-capacity"></span>
    `;
  }
  afterRender() {

    if (typeof this.element.querySelector !== 'function') {
      return;
    }
  
    this.element.type = 'button';
  
    this.element.dataset.id = this.numero;
    this.element.dataset.dbId = this.id;
    this.element.dataset.capacidad = this.capacidad;
    this.element.dataset.estado = this.estado;
  
    this.element.querySelector('.table-id')
      .textContent = this.numero;
  
    this.element.querySelector('.table-capacity')
      .textContent = `Capacidad: ${this.capacidad}`;
  }
}
