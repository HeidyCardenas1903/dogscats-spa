/**
 * Encuesta de usabilidad SUS (System Usability Scale) de Brooke (1996).
 * Diez afirmaciones que se responden de 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo).
 * El puntaje final va de 0 a 100 y la meta del proyecto es 70 o más (criterio de aceptación 4).
 */
export class EncuestaSUS {
  static META = 70;
  static PREGUNTAS = [
    'Creo que me gustaría usar este sistema con frecuencia',
    'Encontré el sistema innecesariamente complejo',
    'Pensé que el sistema era fácil de usar',
    'Creo que necesitaría la ayuda de una persona técnica para poder usar este sistema',
    'Encontré que las funciones del sistema estaban bien integradas',
    'Pensé que había demasiada inconsistencia en el sistema',
    'Imagino que la mayoría de las personas aprenderían a usar este sistema muy rápido',
    'Encontré el sistema muy difícil de usar',
    'Me sentí segura o seguro usando el sistema',
    'Necesité aprender muchas cosas antes de poder usar este sistema',
  ];

  constructor({ id = crypto.randomUUID(), medicionId = null, participante = 'Sin nombre', respuestas, fecha = new Date().toISOString() }) {
    if (!Array.isArray(respuestas) || respuestas.length !== 10 || respuestas.some(r => !Number.isInteger(r) || r < 1 || r > 5)) {
      throw new Error('Responde las diez preguntas con un valor de 1 a 5');
    }
    Object.assign(this, { id, medicionId, participante, respuestas: [...respuestas], fecha });
  }

  /** Las afirmaciones impares son positivas (respuesta - 1) y las pares negativas (5 - respuesta). La suma se multiplica por 2,5 */
  get puntaje() {
    const suma = this.respuestas.reduce((total, r, i) => total + (i % 2 === 0 ? r - 1 : 5 - r), 0);
    return suma * 2.5;
  }

  get cumple() { return this.puntaje >= EncuestaSUS.META; }

  aDatos() { return { id: this.id, medicionId: this.medicionId, participante: this.participante, respuestas: this.respuestas, fecha: this.fecha }; }
}
