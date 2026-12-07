import { BaseComponent } from '../components/BaseComponent.js';

export class MenuManagementPage extends BaseComponent {
  static #instance = null;
 constructor() {

  if (MenuManagementPage.#instance !== null) {
    return MenuManagementPage.#instance;
  }

  super('div', 'menu-management-page');

  MenuManagementPage.#instance = this;
}
static getInstance() {

  if (MenuManagementPage.#instance === null) {
    new MenuManagementPage();
  }

  return MenuManagementPage.#instance;
}

  template() {
    return `
      <h1>Gestión de Menú</h1>
      <div class="management-layout">
        <div class="list-section" id="dishListContainer">
          <!-- DishList renderizará aquí -->
        </div>
        <div class="form-section" id="dishFormContainer">
          <!-- DishForm renderizará aquí -->
        </div>
      </div>
    `;
  }
}
