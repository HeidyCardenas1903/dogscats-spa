/** Horario de atención del spa, días no laborables y turnos de cada groomer (RF04) */
export class Horario {
  static DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  constructor({ apertura, cierre, diasLaborables, noLaborables = [], turnos = {} }) {
    this.definirAtencion({ apertura, cierre, diasLaborables });
    this.noLaborables = [...noLaborables].sort();
    this.turnos = { ...turnos };
  }

  static aMinutos(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
  static aHora(minutos) { return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`; }
  static diaSemana(fecha) { return new Date(`${fecha}T12:00:00`).getDay(); }

  definirAtencion({ apertura, cierre, diasLaborables }) {
    if (Horario.aMinutos(apertura) >= Horario.aMinutos(cierre)) throw new Error('La hora de apertura debe ser anterior a la de cierre');
    this.apertura = apertura;
    this.cierre = cierre;
    this.diasLaborables = [...diasLaborables];
  }

  agregarNoLaborable(fecha) {
    if (!fecha) throw new Error('Elige una fecha');
    if (!this.noLaborables.includes(fecha)) { this.noLaborables.push(fecha); this.noLaborables.sort(); }
  }

  quitarNoLaborable(fecha) { this.noLaborables = this.noLaborables.filter(f => f !== fecha); }

  asignarTurnos(groomerId, dias) { this.turnos[groomerId] = [...dias]; }

  /** El spa atiende ese día: es día laborable y no está marcado como festivo o no laborable */
  atiende(fecha) {
    return !this.noLaborables.includes(fecha) && this.diasLaborables.includes(Horario.diaSemana(fecha));
  }

  trabaja(groomerId, fecha) { return (this.turnos[groomerId] || []).includes(Horario.diaSemana(fecha)); }

  /** Inicios posibles (cada 30 minutos) en los que cabe un servicio de la duración dada */
  iniciosPosibles(duracion) {
    const inicios = [];
    for (let t = Horario.aMinutos(this.apertura); t + duracion <= Horario.aMinutos(this.cierre); t += 30) inicios.push(t);
    return inicios;
  }

  aDatos() {
    return { apertura: this.apertura, cierre: this.cierre, diasLaborables: this.diasLaborables, noLaborables: this.noLaborables, turnos: this.turnos };
  }
}
