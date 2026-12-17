import { BaseComponent } from '../components/BaseComponent.js';
import { registrarEventosMesas } from './TableMapEvents.js';
import { TableApiClient } from '../components/TableApiClient.js';

export class TableMapPage extends BaseComponent {
  constructor(api = new TableApiClient()) {
    super('div', 'table-map-page');
    this.api = api;
    this.estadoFiltro = '';
  }

  template() {
    return `
      <h1>Mapa de Mesas</h1>
      <button id="crearMesa" type="button">
  Crear nueva mesa
</button>
    
      <div class="tables-grid" id="tablesGrid">
        <!-- Renderizar mesas aquí -->
         <div class="contenedor">
   
  <figure>
          
<div class="cuadro">

  <div id="infoMesa" hidden>

    <h2 id="tituloMesa">Información de mesa</h2>

    <p id="estadoMesa"></p>
    <p id="personasMesa"></p>
    <p id="infomesero"></p>
    <p id="horaMesa"></p>

    <button id="abrirMesa" type="button">
      Abrir mesa
    </button>

    <button id="reservaMesa" type="button" >
      Reservar mesa
    </button>

  </div>

</div>


  <div class="resumen-mesas">

    <button type="button"
      class="tarjeta-filtro tarjeta-total activa"
      data-estado=""
      aria-pressed="true">
      <strong id="totalMesas">0</strong>
      <span>Total</span>
    </button>

    <button type="button"
      class="tarjeta-filtro tarjeta-libres"
      data-estado="Libre"
      aria-pressed="false">
      <strong id="totalLibres">0</strong>
      <span>Libres</span>
    </button>

    <button type="button"
      class="tarjeta-filtro tarjeta-ocupadas"
      data-estado="Ocupada"
      aria-pressed="false">
      <strong id="totalOcupadas">0</strong>
      <span>Ocupadas</span>
    </button>

    <button type="button"
      class="tarjeta-filtro tarjeta-reservadas"
      data-estado="Reservada"
      aria-pressed="false">
      <strong id="totalReservadas">0</strong>
      <span>Reservadas</span>
    </button>

  </div>

</figure>

        
        <div class="mapa" id="mapaMesas">
  <p>Cargando mesas...</p>
</div>
  </div>
      </div>
<dialog id="dialogoCrearMesa">

  <form id="formCrearMesa">

    <h2>Crear nueva mesa</h2>

    <label for="numeroNuevaMesa">
      Nombre de la mesa:
    </label>

    <input
      type="text"
      id="numeroNuevaMesa"
      placeholder="Ejemplo: Mesa 16"
      required
    >

    <br><br>

    <label for="capacidadNuevaMesa">
      Capacidad:
    </label>

    <input
      type="number"
      id="capacidadNuevaMesa"
      min="1"
      step="1"
      required
    >

    <br><br>

    <button type="submit">
      Crear mesa
    </button>

    <button type="button" id="cancelarCrearMesa">
      Cancelar
    </button>

  </form>

</dialog>
    <dialog id="abrir">
  <form id="formAbrirMesa">

    <h2>Apertura de mesa</h2>
    <p id="mesaFormulario"></p>

    <label for="numeroPersonasAbrir">
      Comensales:
    </label>

    <input
      type="number"
      id="numeroPersonasAbrir"
      min="1"
      max="10"
      step="1"
      required
    >
    <label for="meseroAbrir">
      Seleccionar mesero:
    </label>

    <select id="meseroAbrir" name="mesero" required>
      <option value="">-- Elige un mesero --</option>
      <option value="1">Ruben Var</option>
      <option value="2">Raquel Sian</option>
    </select>
<br>
<br>

    <button type="submit">
      Confirmar apertura
    </button>

    <button type="button" id="cancelOpen">
      Cancelar
    </button>

  </form>
</dialog>
  
  <dialog id="reserva">
  <form id="formReservarMesa">

    <h2>Reservar Mesa</h2>
    <p id="mesareservaFormulario"></p>

        <label for="numeroPersonasReserva">
      Comensales:
    </label>

    <input
      type="number"
      id="numeroPersonasReserva"
      min="1"
      max="10"
      step="1"
      required
    >
    <label for="meseroReserva">
      Seleccionar mesero:
    </label>

    <select id="meseroReserva" name="mesero" required    >
    <option value="">-- Elige un mesero --</option>
  <option value="1">Ruben Var</option>
  <option value="2">Raquel Sian</option>
  </select>
<br>
<br>

    <button type="submit">
      Confirmar reserva
    </button>

    <button type="button" id="cancelBooking">
      Cancelar
    </button>

  </form>
</dialog>
  
`
      ;
  }
  // Ejecutar después de generar el HTML
  afterRender() {

    const tarjetas = this.element
      .querySelectorAll('.tarjeta-filtro');
  
    tarjetas.forEach(tarjeta => {
  
      const activa =
        tarjeta.dataset.estado === this.estadoFiltro;
  
      tarjeta.classList.toggle('activa', activa);
      tarjeta.setAttribute('aria-pressed', String(activa));
  
      tarjeta.addEventListener('click', () => {
  
        this.estadoFiltro = tarjeta.dataset.estado;
  
        tarjetas.forEach(item => {
          item.classList.remove('activa');
          item.setAttribute('aria-pressed', 'false');
        });
  
        tarjeta.classList.add('activa');
        tarjeta.setAttribute('aria-pressed', 'true');
  
        this.aplicarFiltro();
  
      });
  
    });
  
    if (this.elementEventos !== this.element) {
  
      registrarEventosMesas(
        this.element,
        this.api,
        () => {
          this.actualizarResumenMesas();
        }
      );
  
      this.elementEventos = this.element;
    }
  
    this.cargarMesas();
  }

  aplicarFiltro() {
    const estado = this.estadoFiltro;

    const mesas = this.element
      .querySelectorAll('#mapaMesas .mesas');

    mesas.forEach(mesa => {

      const visible =
        estado === '' || mesa.dataset.estado === estado;

      mesa.style.display = visible ? '' : 'none';

      if (!visible && mesa.classList.contains('seleccionada')) {
        mesa.classList.remove('seleccionada');

        this.element.querySelector('#infoMesa').hidden = true;
      }
    });
  }
  actualizarResumenMesas() {

    const mesas = Array.from(
      this.element.querySelectorAll('#mapaMesas .mesas')
    ).map(boton => ({
      estado: boton.dataset.estado
    }));
  
    this.actualizarContadores(mesas);
  
    this.aplicarFiltro();
  }
  // Consultar las mesas desde la API
  actualizarContadores(mesas) {

    const libres = mesas.filter(
      mesa => mesa.estado === 'Libre'
    ).length;

    const ocupadas = mesas.filter(
      mesa => mesa.estado === 'Ocupada'
    ).length;

    const reservadas = mesas.filter(
      mesa => mesa.estado === 'Reservada'
    ).length;

    this.element.querySelector('#totalMesas')
      .textContent = mesas.length;

    this.element.querySelector('#totalLibres')
      .textContent = libres;

    this.element.querySelector('#totalOcupadas')
      .textContent = ocupadas;

    this.element.querySelector('#totalReservadas')
      .textContent = reservadas;
  }
  async cargarMesas() {
    const mapa = this.element.querySelector('#mapaMesas');

    try {
      const resultado = await this.api.obtenerMesas();

      if (!Array.isArray(resultado)) {
        throw new Error('La respuesta de la API no es válida');
      }

      // Ordenar las mesas numéricamente
      const mesas = [...resultado].sort(
        (a, b) => a.numero.localeCompare(
          b.numero, 'es', { numeric: true }
        )
      );

      const fragmento = document.createDocumentFragment();

      const clasesEstado = {
        Libre: 'mesasLibre',
        Ocupada: 'mesasOcupada',
        Reservada: 'mesasReservada'
      };

      mesas.forEach(mesa => {
        const boton = document.createElement('button');

        boton.type = 'button';
        boton.textContent = mesa.numero;

        // Identificador visible
        boton.dataset.id = mesa.numero;

        // Identificador real de PostgreSQL
        boton.dataset.dbId = mesa.id;

        // Capacidad de la mesa
        boton.dataset.capacidad = mesa.capacidad;

        // Estado actual de la mesa
        boton.dataset.estado = mesa.estado;

        // Estado obtenido de PostgreSQL
        const claseEstado = clasesEstado[mesa.estado];

        if (!claseEstado) {
          throw new Error(`Estado desconocido: ${mesa.estado}`);
        }

        boton.className = `mesas ${claseEstado}`;

        fragmento.appendChild(boton);
      });

      mapa.replaceChildren(fragmento);
      this.actualizarContadores(mesas);
      this.aplicarFiltro();

    } catch (error) {
      console.error('Error cargando mesas:', error);
      mapa.textContent = 'No se pudieron cargar las mesas';
    }
  }
}