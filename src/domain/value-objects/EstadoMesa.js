/**
 * Reutilizacion de una excepcion linea 24 de DomainErros.
 */

import { ValidationError } from '../exceptions/DomainErrors.js';

export const ESTADOS_MESA = Object.freeze({ 
  LIBRE: 'Libre',
  OCUPADA: 'Ocupada',
  RESERVADA: 'Reservada'
});

export class EstadoMesa {

  constructor(valor) {
    const estado = valor instanceof EstadoMesa
      ? valor.value
      : valor;

    if (!Object.values(ESTADOS_MESA).includes(estado)) {
      throw new ValidationError('Estado de mesa inválido');
    }

    this._value = estado;

    /**
 * Garantizar la inmutabilidad del objeto
 * */
    Object.freeze(this);
  }

  get value() {
    return this._value;
  }

  equals(other) {
    if (other instanceof EstadoMesa) {
      return this._value === other.value;
    }

    return this._value === other;
  }

  toString() {
    return this._value;
  }

  toJSON() {
    return this._value;
  }
}

export default EstadoMesa;