import { Repositorio } from '../js/servicios/Repositorio.js';
import { ServicioAutenticacion } from '../js/servicios/ServicioAutenticacion.js';
import { ServicioCatalogo } from '../js/servicios/ServicioCatalogo.js';
import { ServicioReservas } from '../js/servicios/ServicioReservas.js';
import { ServicioReportes } from '../js/servicios/ServicioReportes.js';
import { NotificadorInterno } from '../js/servicios/Notificador.js';
import { ServicioMascotas } from '../js/servicios/ServicioMascotas.js';
import { PetCareApiSimulada } from '../js/servicios/PetCareApi.js';
import { Mascota } from '../js/modelo/Mascota.js';

/** Almacén en memoria que reemplaza al localStorage del navegador durante las pruebas */
export class AlmacenEnMemoria {
  #datos = new Map();
  getItem(clave) { return this.#datos.has(clave) ? this.#datos.get(clave) : null; }
  setItem(clave, valor) { this.#datos.set(clave, String(valor)); }
  removeItem(clave) { this.#datos.delete(clave); }
}

/** Arma el sistema completo con datos de demostración, igual que main.js pero sin interfaz */
export async function crearSistema(almacen = new AlmacenEnMemoria()) {
  const repositorio = await new Repositorio(almacen).cargar();
  const autenticacion = new ServicioAutenticacion(repositorio);
  const catalogo = new ServicioCatalogo(repositorio);
  const notificador = new NotificadorInterno(repositorio);
  const reservas = new ServicioReservas({ repositorio, autenticacion, catalogo, notificador });
  const reportes = new ServicioReportes(repositorio);
  const mascotas = new ServicioMascotas({ repositorio, petcare: new PetCareApiSimulada() });
  return { almacen, repositorio, autenticacion, catalogo, reservas, reportes, mascotas };
}

export const luna = () => new Mascota({ id: 'M-101', propietarioId: 'PC-001', nombre: 'Luna', especie: 'Perro', raza: 'Labrador', tamano: 'Grande', edad: 4, alergias: ['Champú con avena'] });
export const michi = () => new Mascota({ id: 'M-102', propietarioId: 'PC-001', nombre: 'Michi', especie: 'Gato', raza: 'Criollo', tamano: 'Pequeño', edad: 2 });

/** Martes 15 de diciembre de 2026: atienden los dos groomers */
export const MARTES = '2026-12-15';
