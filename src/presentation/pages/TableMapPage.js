import { BaseComponent } from '../components/BaseComponent.js';
import './TableMapEvents.js';

export class TableMapPage extends BaseComponent {
  constructor() {
    super('div', 'table-map-page');
  }

  template() {
    return `
      <h1>Mapa de Mesas</h1>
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
</figure>
        
        <div class="mapa" id="mapaMesas">
  <p>Cargando mesas...</p>
</div>
  </div>
      </div>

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
    this.cargarMesas();
  }

  // Consultar las mesas desde la API
  async cargarMesas() {
    const mapa = this.element.querySelector('#mapaMesas');

    try {
      const respuesta = await fetch('http://localhost:3001/api/mesas');

      if (!respuesta.ok) {
        throw new Error('Error al consultar las mesas');
      }

      const resultado = await respuesta.json();

      if (!resultado.success || !Array.isArray(resultado.data)) {
        throw new Error('La respuesta de la API no es válida');
      }

      // Ordenar las mesas numéricamente
      const mesas = resultado.data.sort(
        (a, b) => Number(a.numero) - Number(b.numero)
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

        // Estado obtenido de PostgreSQL
        const claseEstado = clasesEstado[mesa.estado];

        if (!claseEstado) {
          throw new Error(`Estado desconocido: ${mesa.estado}`);
        }

        boton.className = `mesas ${claseEstado}`;

        fragmento.appendChild(boton);
      });

      mapa.replaceChildren(fragmento);

    } catch (error) {
      console.error('Error cargando mesas:', error);
      mapa.textContent = 'No se pudieron cargar las mesas';
    }
  }
}