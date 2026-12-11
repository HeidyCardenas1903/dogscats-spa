/**
 * Mascota tal como la entrega la API de PetCare.
 * DogsCats Spa solo la consulta: no la crea ni la modifica (la historia clínica sigue en PetCare).
 */
export class Mascota {
  static TAMANOS = ['Pequeño', 'Mediano', 'Grande'];

  constructor({ id, propietarioId, nombre, especie, raza, tamano, edad, alergias = [], observaciones = '' }) {
    if (!Mascota.TAMANOS.includes(tamano)) throw new Error(`Tamaño no válido: ${tamano}`);
    this.id = id;
    this.propietarioId = propietarioId;
    this.nombre = nombre;
    this.especie = especie;
    this.raza = raza;
    this.tamano = tamano;
    this.edad = edad;
    this.alergias = [...alergias];
    this.observaciones = observaciones;
  }

  get tieneAlergias() { return this.alergias.length > 0; }
  get icono() { return this.especie === 'Gato' ? '🐱' : '🐶'; }
  get descripcion() { return `${this.especie} · ${this.raza} · Tamaño ${this.tamano} · ${this.edad} años`; }
}
