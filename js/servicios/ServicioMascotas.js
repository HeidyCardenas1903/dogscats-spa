import { Mascota } from '../modelo/Mascota.js';

/**
 * Mascotas de cada cliente (RF02). Une las que llegan de PetCare con las que el cliente
 * registra directamente en DogsCats Spa, para que nadie se quede sin poder reservar.
 */
export class ServicioMascotas {
  static MAXIMO_POR_CLIENTE = 10;

  constructor({ repositorio, petcare }) {
    this.repositorio = repositorio;
    this.petcare = petcare;
  }

  /** Mascotas registradas en DogsCats Spa por ese cliente */
  propiasDe(cliente) {
    return this.repositorio.mascotas.filter(m => m.propietarioId === cliente.id);
  }

  /** Todas las mascotas del cliente: primero las de PetCare (si tiene cuenta allá) y luego las propias */
  async mascotasDe(cliente) {
    let dePetCare = [];
    try { dePetCare = await this.petcare.mascotasDelCorreo(cliente.correo); } catch { dePetCare = []; }
    return [...dePetCare, ...this.propiasDe(cliente)];
  }

  agregar(cliente, datos) {
    this.repositorio.recargar();
    if (this.propiasDe(cliente).length >= ServicioMascotas.MAXIMO_POR_CLIENTE) throw new Error(`Puedes registrar máximo ${ServicioMascotas.MAXIMO_POR_CLIENTE} mascotas`);
    const mascota = new Mascota({ ...datos, id: this.repositorio.nuevoId('M'), propietarioId: cliente.id, origen: Mascota.ORIGENES.DOGSCATS });
    this.repositorio.mascotas.push(mascota);
    this.repositorio.guardar();
    return mascota;
  }

  /** Solo se puede eliminar una mascota propia que no tenga citas pendientes o confirmadas */
  eliminar(cliente, mascotaId) {
    this.repositorio.recargar();
    const mascota = this.propiasDe(cliente).find(m => m.id === mascotaId);
    if (!mascota) throw new Error('Solo puedes eliminar mascotas que registraste en DogsCats Spa');
    if (this.repositorio.citas.some(c => c.mascotaId === mascotaId && c.activa)) throw new Error('Esta mascota tiene citas activas. Cancélalas antes de eliminarla');
    this.repositorio.mascotas = this.repositorio.mascotas.filter(m => m.id !== mascotaId);
    this.repositorio.guardar();
  }

  /** Busca una mascota por id, primero en DogsCats Spa y si no, en PetCare */
  async buscar(id) {
    const propia = this.repositorio.mascotas.find(m => m.id === id);
    if (propia) return propia;
    return this.petcare.mascota(id);
  }
}
