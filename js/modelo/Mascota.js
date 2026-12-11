/**
 * Mascota de un cliente. Puede venir de PetCare (solo se consulta, la historia clínica sigue allá)
 * o haber sido registrada por el cliente directamente en DogsCats Spa.
 */
export class Mascota {
  static TAMANOS = ['Pequeño', 'Mediano', 'Grande'];
  static ESPECIES = ['Perro', 'Gato'];
  static ORIGENES = { PETCARE: 'PetCare', DOGSCATS: 'DogsCats' };

  constructor({ id, propietarioId, nombre, especie, raza, tamano, edad, alergias = [], observaciones = '', origen = Mascota.ORIGENES.PETCARE }) {
    const limpio = (t) => String(t ?? '').trim();
    if (!limpio(nombre) || limpio(nombre).length > 40) throw new Error('El nombre de la mascota es obligatorio (máximo 40 caracteres)');
    if (!Mascota.ESPECIES.includes(especie)) throw new Error('Elige si es perro o gato');
    if (!Mascota.TAMANOS.includes(tamano)) throw new Error('Elige un tamaño válido');
    if (!Number.isInteger(Number(edad)) || Number(edad) < 0 || Number(edad) > 30) throw new Error('La edad debe ser un número entero entre 0 y 30');
    if (limpio(raza).length > 40 || limpio(observaciones).length > 300) throw new Error('La raza admite máximo 40 caracteres y las observaciones 300');
    this.id = id;
    this.propietarioId = propietarioId;
    this.nombre = limpio(nombre);
    this.especie = especie;
    this.raza = limpio(raza) || 'Criollo';
    this.tamano = tamano;
    this.edad = Number(edad);
    this.alergias = (Array.isArray(alergias) ? alergias : String(alergias).split(',')).map(limpio).filter(Boolean).slice(0, 10);
    this.observaciones = limpio(observaciones);
    this.origen = origen;
  }

  get registradaEnDogsCats() { return this.origen === Mascota.ORIGENES.DOGSCATS; }

  get tieneAlergias() { return this.alergias.length > 0; }
  get icono() { return this.especie === 'Gato' ? '🐱' : '🐶'; }
  get descripcion() { return `${this.especie} · ${this.raza} · Tamaño ${this.tamano} · ${this.edad} ${this.edad === 1 ? 'año' : 'años'}`; }

  aDatos() {
    return { id: this.id, propietarioId: this.propietarioId, nombre: this.nombre, especie: this.especie, raza: this.raza, tamano: this.tamano,
      edad: this.edad, alergias: this.alergias, observaciones: this.observaciones, origen: this.origen };
  }
}
