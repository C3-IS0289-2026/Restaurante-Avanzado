
 function mostrarMesa(pagina, mesa) {
  const numero = mesa.dataset.id;
  const ocupada = mesa.classList.contains('mesasOcupada');
  const reservada = mesa.classList.contains('mesasReservada');

  pagina.querySelector('#tituloMesa').textContent = `Mesa ${numero}`;

  let textoEstado = 'Libre';

 if (ocupada) {
    textoEstado = 'Ocupada';
  }
  else if (reservada) {
    textoEstado = 'Reservada'
  }

  pagina.querySelector('#estadoMesa').textContent = `Estado: ${textoEstado}`;

  pagina.querySelector('#infomesero').textContent = mesa.dataset.mesero ? `Mesero: ${mesa.dataset.mesero}` : '';

  pagina.querySelector('#personasMesa').textContent = mesa.dataset.personas ? `Comensales: ${mesa.dataset.personas}` : '';

  pagina.querySelector('#horaMesa').textContent = mesa.dataset.hora ? `Hora: ${mesa.dataset.hora}` : '';

  const noDisponible = ocupada || reservada; pagina.querySelector('#abrirMesa').disabled = noDisponible; pagina.querySelector('#reservaMesa').disabled = noDisponible;
 }

 // EVENTO PARA SELECCIONAR MESAS
 document.addEventListener('click', (event) => {

  const pagina = event.target.closest('.table-map-page');

  if (!pagina)
    return;

  const mesa = event.target.closest('.mapa .mesas');

  if (mesa) {
    pagina.querySelectorAll('.mapa .mesas').forEach(boton => {
      boton.classList.remove('seleccionada');
    });

    mesa.classList.add('seleccionada');

    // Mostrar la información del recuadro
    pagina.querySelector('#infoMesa').hidden = false;

    // Actualizar los datos
    mostrarMesa(pagina, mesa);

    return;
  }

  // ABRIR FORMULARIO

  if (event.target.id === 'abrirMesa') {

    const seleccionada = pagina.querySelector('.mapa .mesas.seleccionada');

    if (!seleccionada || seleccionada.classList.contains('mesasOcupada') || seleccionada.classList.contains('mesasReservada')) {

      return;

    }/*Validar si este if se puede mejorar */

    const dialogo = pagina.querySelector('#abrir');
    dialogo.dataset.mesaId = seleccionada.dataset.id;

    pagina.querySelector('#mesaFormulario').textContent = `Mesa ${seleccionada.dataset.id}`;

    dialogo.showModal();
  }

  if (event.target.id === 'reservaMesa') {

    const seleccionada = pagina.querySelector('.mapa .mesas.seleccionada');

    if (!seleccionada || seleccionada.classList.contains('mesasOcupada') || seleccionada.classList.contains('mesasReservada')) {
      return;
    }
    const dialogo = pagina.querySelector('#reserva');

    dialogo.dataset.mesaId = seleccionada.dataset.id;

    pagina.querySelector('#mesareservaFormulario').textContent =`Mesa ${seleccionada.dataset.id}`;
    dialogo.showModal();
  }

  // CANCELAR
  if (event.target.id === 'cancelOpen') {
    pagina.querySelector('#abrir').close();
  }

  if (event.target.id === 'cancelBooking') {
    pagina.querySelector('#reserva').close();
  }

 });

 document.addEventListener('submit', (event) => {

  if (!event.target.matches('.table-map-page #formAbrirMesa'))
    return;

  event.preventDefault();

  const formulario = event.target;
  const pagina = formulario.closest('.table-map-page');
  const dialogo = pagina.querySelector('#abrir');

  const id = dialogo.dataset.mesaId;

  const mesa = Array.from(pagina.querySelectorAll('.mapa .mesas') ).find(boton => boton.dataset.id === id);

  const personas = Number(formulario.querySelector('#numeroPersonasAbrir').value
  );

  // Validar cantidad de personas
  if (!Number.isInteger(personas) || personas < 1) {
    alert('Ingresa una cantidad válida de personas');
    return;
  }

  // Validar que la mesa esté libre
  if (!mesa || mesa.classList.contains('mesasOcupada')||mesa.classList.contains('mesasReservada')) {
    alert('La mesa no esta disponible');
    return;
  }

  const selectMesero = formulario.querySelector('#meseroAbrir');
  const nombreMesero = selectMesero.options[selectMesero.selectedIndex].text;

  mesa.dataset.mesero = nombreMesero;
  mesa.dataset.personas = String(personas);
  mesa.dataset.hora = new Date().toLocaleTimeString('es-CO');

  // Cambiar el estado visual
  mesa.classList.remove('mesasLibre');
  mesa.classList.add('mesasOcupada');

  // Actualizar la información del recuadro
  mostrarMesa(pagina, mesa);

  // Cerrar formulario
  dialogo.close();
  formulario.reset();

 });

 
document.addEventListener('submit', (event) => {

 if (!event.target.matches('.table-map-page #formReservarMesa'))
   return;

 event.preventDefault();

 const formulario = event.target;
 const pagina = formulario.closest('.table-map-page');
 const dialogo = pagina.querySelector('#reserva');

 const id = dialogo.dataset.mesaId;

 const mesa = Array.from(
   pagina.querySelectorAll('.mapa .mesas')
 ).find(boton => boton.dataset.id === id);

 const personas = Number(
   formulario.querySelector('#numeroPersonasReserva').value
 );

 // Validar cantidad de personas
 if (!Number.isInteger(personas) || personas < 1) {
   alert('Ingresa una cantidad válida de personas');
   return;
 }

 // Validar que la mesa esté libre
 if (
   !mesa ||
   mesa.classList.contains('mesasOcupada') ||
   mesa.classList.contains('mesasReservada')
 ) {
   alert('La mesa no está disponible');
   return;
 }

 const selectMesero = formulario.querySelector('#meseroReserva');

 const nombreMesero =
   selectMesero.options[selectMesero.selectedIndex].text;

 // Registrar datos de reserva
 mesa.dataset.mesero = nombreMesero;
 mesa.dataset.personas = String(personas);
 mesa.dataset.hora = new Date().toLocaleTimeString('es-CO');

 // Cambiar el estado visual
 mesa.classList.remove('mesasLibre');
 mesa.classList.add('mesasReservada');

 // Actualizar la información
 mostrarMesa(pagina, mesa);

 // Cerrar formulario
 dialogo.close();
 formulario.reset();

});


