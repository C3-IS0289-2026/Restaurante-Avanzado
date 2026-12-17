import { Entity } from './Entity.js';
import { ValidationError } from '../exceptions/DomainErrors.js';

import {
  EstadoMesa,
  ESTADOS_MESA
} from '../value-objects/EstadoMesa.js';

export class Mesa extends Entity {

  constructor({
    id = null,
    numero,
    capacidad,
    estado = ESTADOS_MESA.LIBRE /*Inicializar en estado libre si no se especifica su estado*/
  } = {}) {

    super(id);

    if (typeof numero !== 'string' || numero.trim() === '') {
      throw new ValidationError(
        'El número de mesa es obligatorio'
      );
    }
/*Validamos que la capacidad sea un numero entero mayor que cero*/
    if (!Number.isInteger(capacidad) || capacidad <= 0) {
      throw new ValidationError(
        'La capacidad debe ser un entero mayor a 0'
      );
    }

    this._numero = numero.trim();
    this._capacidad = capacidad;
    this._estadoVO = new EstadoMesa(estado);
  }

  get numero() {
    return this._numero;
  }

  get capacidad() {
    return this._capacidad;
  }

  get estado() {
    return this._estadoVO.value;
  }

  cambiarEstado(nuevoEstado) {
    this._estadoVO = new EstadoMesa(nuevoEstado);
    return this.estado;
  }

  toJSON() {
    return {
      id: this.id,
      numero: this.numero,
      capacidad: this.capacidad,
      estado: this.estado
    };
  }
}

export default Mesa;