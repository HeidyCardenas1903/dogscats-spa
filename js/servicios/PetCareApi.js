import { Mascota } from '../modelo/Mascota.js';

/**
 * Contrato de integración con PetCare. Cualquier implementación (simulada o real) debe ofrecer estos métodos:
 *   GET /api/propietarios?correo={correo}        -> buscarPropietario(correo)
 *   GET /api/propietarios/{id}/mascotas          -> mascotasDe(propietarioId)
 *   GET /api/mascotas/{id}                       -> mascota(id)
 */
export class PetCareApi {
  constructor() {
    if (new.target === PetCareApi) throw new Error('PetCareApi es una clase abstracta; usa una implementación concreta');
  }

  async buscarPropietario(correo) { throw new Error('No implementado'); }
  async mascotasDe(propietarioId) { throw new Error('No implementado'); }
  async mascota(id) { throw new Error('No implementado'); }

  async mascotasDelCorreo(correo) {
    const propietario = await this.buscarPropietario(correo);
    return this.mascotasDe(propietario.id);
  }
}

/** Implementación simulada con datos ficticios, usada mientras la API real de PetCare no está publicada (riesgo R2) */
export class PetCareApiSimulada extends PetCareApi {
  #propietarios = [
    { id: 'PC-001', nombre: 'Laura Gómez', correo: 'cliente@dogscats.co' },
    { id: 'PC-002', nombre: 'Andrés Ruiz', correo: 'andres@example.com' },
  ];
  #mascotas = [
    { id: 'M-101', propietarioId: 'PC-001', nombre: 'Luna', especie: 'Perro', raza: 'Golden Retriever', tamano: 'Grande', edad: 4, alergias: ['Champú con avena'], observaciones: 'Se pone nerviosa con el secador' },
    { id: 'M-102', propietarioId: 'PC-001', nombre: 'Michi', especie: 'Gato', raza: 'Criollo', tamano: 'Pequeño', edad: 2, alergias: [], observaciones: 'Prefiere baño en seco' },
    { id: 'M-201', propietarioId: 'PC-002', nombre: 'Rocky', especie: 'Perro', raza: 'Bulldog Francés', tamano: 'Mediano', edad: 6, alergias: ['Perfume', 'Pollo'], observaciones: 'Problemas respiratorios leves: sesiones cortas' },
  ];

  #responder(datos) { return new Promise(res => setTimeout(() => res(structuredClone(datos)), 200)); }

  async buscarPropietario(correo) {
    const encontrado = this.#propietarios.find(p => p.correo === String(correo).toLowerCase());
    if (!encontrado) throw new Error('El correo no está registrado en PetCare');
    return this.#responder(encontrado);
  }

  async mascotasDe(propietarioId) {
    const lista = await this.#responder(this.#mascotas.filter(m => m.propietarioId === propietarioId));
    return lista.map(m => new Mascota(m));
  }

  async mascota(id) {
    const encontrada = this.#mascotas.find(m => m.id === id);
    if (!encontrada) throw new Error('Mascota no encontrada en PetCare');
    return new Mascota(await this.#responder(encontrada));
  }
}
