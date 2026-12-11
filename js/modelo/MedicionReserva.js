/**
 * Registro del tiempo que tarda una persona en completar una reserva.
 * Se usa para verificar el requisito no funcional RNF01 (reservar en menos de tres minutos).
 */
export class MedicionReserva {
  static LIMITE_SEGUNDOS = 180;

  constructor({ id = crypto.randomUUID(), citaId, participante = 'Sin nombre', segundos, dispositivo, fecha = new Date().toISOString() }) {
    if (!(segundos >= 0)) throw new Error('La medición debe tener una duración válida');
    Object.assign(this, { id, citaId, participante, segundos: Math.round(segundos), dispositivo, fecha });
  }

  get cumple() { return this.segundos < MedicionReserva.LIMITE_SEGUNDOS; }
  get tiempoTexto() { return `${Math.floor(this.segundos / 60)} min ${this.segundos % 60} s`; }

  aDatos() { return { id: this.id, citaId: this.citaId, participante: this.participante, segundos: this.segundos, dispositivo: this.dispositivo, fecha: this.fecha }; }
}

/** Cronómetro que arranca al abrir la pantalla de reserva y se detiene al confirmar */
export class Cronometro {
  #inicio = null;
  iniciar() { this.#inicio = performance.now(); }
  get corriendo() { return this.#inicio !== null; }
  detener() {
    if (!this.corriendo) throw new Error('El cronómetro no se inició');
    const segundos = (performance.now() - this.#inicio) / 1000;
    this.#inicio = null;
    return segundos;
  }
}
