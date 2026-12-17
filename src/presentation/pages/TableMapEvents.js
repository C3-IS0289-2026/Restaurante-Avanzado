
 function mostrarMesa(pagina, mesa) {
  const numero = mesa.dataset.id;
  const ocupada = mesa.classList.contains('mesasOcupada');
  const reservada = mesa.classList.contains('mesasReservada');

  pagina.querySelector('#tituloMesa').textContent = numero;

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

 async function guardarEstadoMesa(api, mesa, estado) {

  try {

    await api.cambiarEstado(
      Number(mesa.dataset.dbId),
      estado
    );

    mesa.classList.remove(
      'mesasLibre',
      'mesasOcupada',
      'mesasReservada'
    );

    mesa.classList.add(`mesas${estado}`);

    mesa.dataset.estado = estado;

    return true;

  } catch (error) {

    console.error('Error actualizando mesa:', error);

    alert('No se pudo actualizar el estado de la mesa');

    return false;
  }
}

 // EVENTO PARA SELECCIONAR MESAS
 export function registrarEventosMesas(pagina,api,alCambiarEstado,alCrearMesa) {
 pagina.addEventListener('click', (event) => {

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
// ABRIR FORMULARIO DE CREACIÓN DE MESA
if (event.target.id === 'crearMesa') {

  pagina.querySelector('#dialogoCrearMesa').showModal();

  return;
}

// CANCELAR CREACIÓN DE MESA
if (event.target.id === 'cancelarCrearMesa') {

  pagina.querySelector('#dialogoCrearMesa').close();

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

    pagina.querySelector('#mesaFormulario').textContent = seleccionada.dataset.id;

    dialogo.showModal();
  }

  if (event.target.id === 'reservaMesa') {

    const seleccionada = pagina.querySelector('.mapa .mesas.seleccionada');

    if (!seleccionada || seleccionada.classList.contains('mesasOcupada') || seleccionada.classList.contains('mesasReservada')) {
      return;
    }
    const dialogo = pagina.querySelector('#reserva');

    dialogo.dataset.mesaId = seleccionada.dataset.id;

    pagina.querySelector('#mesareservaFormulario').textContent = seleccionada.dataset.id;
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

pagina.addEventListener('submit', async (event) => {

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

  const capacidad = Number(mesa.dataset.capacidad);

if (personas > capacidad) {
  alert(`Esta mesa tiene capacidad máxima de ${capacidad} personas`);
  return;
}

  const selectMesero = formulario.querySelector('#meseroAbrir');
  const nombreMesero = selectMesero.options[selectMesero.selectedIndex].text;
// Guardar el estado en PostgreSQL
const guardado = await guardarEstadoMesa(
  api,
  mesa,
  'Ocupada'
);

if (!guardado) {
  return;
}

mesa.dataset.mesero = nombreMesero;
mesa.dataset.personas = String(personas);
mesa.dataset.hora = new Date().toLocaleTimeString('es-CO');

// Actualizar la información del recuadro
mostrarMesa(pagina, mesa);

// Cerrar formulario
dialogo.close();
formulario.reset();

// Actualizar contadores y filtros
alCambiarEstado();
 });

 
 pagina.addEventListener('submit', async (event) => {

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

 const capacidad = Number(mesa.dataset.capacidad);

if (personas > capacidad) {
  alert(`Esta mesa tiene capacidad máxima de ${capacidad} personas`);
  return;
}
 const selectMesero = formulario.querySelector('#meseroReserva');

 const nombreMesero =
   selectMesero.options[selectMesero.selectedIndex].text;

 // Guardar la reserva en PostgreSQL
const guardado = await guardarEstadoMesa(
  api,
  mesa,
  'Reservada'
);

if (!guardado) {
  return;
}

// Registrar datos de reserva
mesa.dataset.mesero = nombreMesero;
mesa.dataset.personas = String(personas);
mesa.dataset.hora = new Date().toLocaleTimeString('es-CO');

// Actualizar la información
mostrarMesa(pagina, mesa);

// Cerrar formulario
dialogo.close();
formulario.reset();

// Actualizar contadores y filtros
alCambiarEstado();

  });
  // EVENTO PARA CREAR UNA NUEVA MESA

pagina.addEventListener('submit', async (event) => {

  if (!event.target.matches('#formCrearMesa'))
    return;

  event.preventDefault();

  const formulario = event.target;

  const dialogo = pagina.querySelector('#dialogoCrearMesa');

  const numero = formulario
    .querySelector('#numeroNuevaMesa').value.trim();

  const capacidad = Number(
    formulario.querySelector('#capacidadNuevaMesa').value
  );

  // Validar nombre de la mesa
  if (numero === '') {
    alert('Ingresa el nombre de la mesa');
    return;
  }

  // Validar capacidad
  if (!Number.isInteger(capacidad) || capacidad < 1) {
    alert('Ingresa una capacidad válida');
    return;
  }

  const boton = formulario.querySelector('button[type="submit"]');

  boton.disabled = true;

  try {

    // Registrar mesa en PostgreSQL
    await api.crearMesa({
      numero,
      capacidad
    });

    dialogo.close();
    formulario.reset();

  } catch (error) {

    console.error('Error creando mesa:', error);
    alert(error.message);
    return;

  } finally {

    boton.disabled = false;

  }

  // Actualizar el mapa
  await alCrearMesa();

});
}

