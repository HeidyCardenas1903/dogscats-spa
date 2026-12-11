import { Horario } from './Horario.js';

/**
 * Cita del spa. Encapsula su ciclo de vida como una máquina de estados:
 * solo se permiten las transiciones definidas en TRANSICIONES (RF06).
 */
export class Cita {
  static ESTADOS = { PENDIENTE: 'Pendiente', CONFIRMADA: 'Confirmada', REALIZADA: 'Realizada', CANCELADA: 'Cancelada', INASISTENCIA: 'Inasistencia' };

  static TRANSICIONES = {
    Pendiente: ['Confirmada', 'Cancelada', 'Inasistencia', 'Realizada'],
    Confirmada: ['Cancelada', 'Inasistencia', 'Realizada'],
    Realizada: [],
    Cancelada: [],
    Inasistencia: [],
  };

  constructor({ id, clienteId, mascotaId, mascotaNombre, servicioId, servicio, duracion, precio, fecha, hora, groomerId, groomer,
    estado = Cita.ESTADOS.PENDIENTE, creada = new Date().toISOString(), observacion = null }) {
    Object.assign(this, { id, clienteId, mascotaId, mascotaNombre, servicioId, servicio, duracion, precio, fecha, hora, groomerId, groomer, estado, creada, observacion });
  }

  get inicio() { return Horario.aMinutos(this.hora); }
  get fin() { return this.inicio + this.duracion; }
  get activa() { return [Cita.ESTADOS.PENDIENTE, Cita.ESTADOS.CONFIRMADA].includes(this.estado); }
  get ocupaAgenda() { return this.estado !== Cita.ESTADOS.CANCELADA; }

  /** ¿Se cruza con otro rango de tiempo del mismo groomer el mismo día? */
  seCruzaCon(fecha, inicio, duracion) {
    return this.ocupaAgenda && this.fecha === fecha && this.inicio < inicio + duracion && inicio < this.fin;
  }

  #cambiarEstado(nuevo) {
    if (!Cita.TRANSICIONES[this.estado].includes(nuevo)) throw new Error(`Una cita ${this.estado.toLowerCase()} no puede pasar a ${nuevo.toLowerCase()}`);
    this.estado = nuevo;
  }

  confirmar() { this.#cambiarEstado(Cita.ESTADOS.CONFIRMADA); }
  cancelar() { this.#cambiarEstado(Cita.ESTADOS.CANCELADA); }
  marcarInasistencia() { this.#cambiarEstado(Cita.ESTADOS.INASISTENCIA); }

  registrarServicio(observacion) {
    this.#cambiarEstado(Cita.ESTADOS.REALIZADA);
    this.observacion = observacion?.trim() || 'Sin observaciones';
  }

  reprogramar(fecha, hora, groomer) {
    if (!this.activa) throw new Error('Solo se pueden reprogramar citas pendientes o confirmadas');
    Object.assign(this, { fecha, hora, groomerId: groomer.id, groomer: groomer.nombre, estado: Cita.ESTADOS.PENDIENTE });
  }

  aDatos() { return { ...this }; }
}
