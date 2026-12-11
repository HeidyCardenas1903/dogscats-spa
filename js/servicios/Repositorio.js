import { Usuario } from '../modelo/Usuario.js';
import { Servicio } from '../modelo/Servicio.js';
import { Mascota } from '../modelo/Mascota.js';
import { Horario } from '../modelo/Horario.js';
import { Cita } from '../modelo/Cita.js';
import { Notificacion } from '../modelo/Notificacion.js';
import { MedicionReserva } from '../modelo/MedicionReserva.js';
import { EncuestaSUS } from '../modelo/EncuestaSUS.js';
import { Seguridad } from './Seguridad.js';

/**
 * Repositorio de datos del sistema. Convierte objetos del modelo en datos planos y viceversa,
 * y los guarda en el almacenamiento local del navegador.
 * Es la única clase que conoce cómo se guardan los datos: cambiarla por una API con base de datos
 * no obliga a tocar el resto del sistema.
 */
export class Repositorio {
  static CLAVE = 'dogscats-spa-v2';

  constructor(almacen = window.localStorage) {
    this.almacen = almacen;
    this.usuarios = [];
    this.servicios = [];
    this.mascotas = [];
    this.citas = [];
    this.notificaciones = [];
    this.mediciones = [];
    this.encuestas = [];
    this.horario = null;
  }

  async cargar() {
    let datos = null;
    try { datos = JSON.parse(this.almacen.getItem(Repositorio.CLAVE)); } catch { datos = null; }
    if (!datos) datos = await Repositorio.datosIniciales();
    this.#hidratar(datos);
    this.guardar();
    return this;
  }

  #hidratar(datos) {
    this.usuarios = datos.usuarios.map(u => Usuario.desdeDatos(u));
    this.servicios = datos.servicios.map(s => new Servicio(s));
    this.mascotas = (datos.mascotas || []).map(m => new Mascota(m));
    this.horario = new Horario(datos.horario);
    this.citas = datos.citas.map(c => new Cita(c));
    this.notificaciones = datos.notificaciones.map(n => new Notificacion(n));
    this.mediciones = (datos.mediciones || []).map(m => new MedicionReserva(m));
    this.encuestas = (datos.encuestas || []).map(e => new EncuestaSUS(e));
  }

  /**
   * Vuelve a leer los datos guardados. Se usa justo antes de reservar o reprogramar para trabajar con la
   * agenda más reciente, aunque otra pestaña o persona la haya cambiado mientras tanto.
   */
  recargar() {
    try {
      const datos = JSON.parse(this.almacen.getItem(Repositorio.CLAVE));
      if (datos) this.#hidratar(datos);
    } catch { /* se conserva lo que hay en memoria */ }
    return this;
  }

  guardar() {
    const datos = {
      usuarios: this.usuarios.map(u => u.aDatos()),
      servicios: this.servicios.map(s => s.aDatos()),
      mascotas: this.mascotas.map(m => m.aDatos()),
      horario: this.horario.aDatos(),
      citas: this.citas.map(c => c.aDatos()),
      notificaciones: this.notificaciones.map(n => n.aDatos()),
      mediciones: this.mediciones.map(m => m.aDatos()),
      encuestas: this.encuestas.map(e => e.aDatos()),
    };
    try { this.almacen.setItem(Repositorio.CLAVE, JSON.stringify(datos)); } catch { /* navegación privada: se trabaja en memoria */ }
  }

  async reiniciar() { this.#hidratar(await Repositorio.datosIniciales()); this.guardar(); }

  nuevoId(prefijo) { return `${prefijo}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`; }

  /** Datos iniciales de demostración. Todos son ficticios (Ley 1581 de 2012) */
  static async datosIniciales() {
    const usuario = async (id, nombre, correo, rol, clave) => ({ id, nombre, correo, rol, ...(await Seguridad.protegerClave(clave)) });
    return {
      // Los cuatro hashes se calculan en paralelo para que la primera carga sea más rápida
      usuarios: await Promise.all([
        usuario('U-1', 'Laura Gómez', 'cliente@dogscats.co', 'cliente', 'Cliente123'),
        usuario('U-2', 'Camila Torres', 'groomer@dogscats.co', 'groomer', 'Groomer123'),
        usuario('U-3', 'Administración Spa', 'admin@dogscats.co', 'admin', 'Admin123'),
        usuario('U-4', 'Julián Pérez', 'julian@dogscats.co', 'groomer', 'Groomer123'),
      ]),
      mascotas: [],
      servicios: [
        { id: 'S-1', nombre: 'Baño completo', duracion: 60, precio: 45000, tamanos: ['Pequeño', 'Mediano', 'Grande'] },
        { id: 'S-2', nombre: 'Peluquería y corte', duracion: 90, precio: 65000, tamanos: ['Pequeño', 'Mediano', 'Grande'] },
        { id: 'S-3', nombre: 'Corte de uñas', duracion: 30, precio: 15000, tamanos: ['Pequeño', 'Mediano', 'Grande'] },
        { id: 'S-4', nombre: 'Spa relajante (hidratación)', duracion: 60, precio: 55000, tamanos: ['Pequeño', 'Mediano'] },
      ],
      horario: { apertura: '08:00', cierre: '18:00', diasLaborables: [1, 2, 3, 4, 5, 6], noLaborables: ['2026-12-08', '2026-12-25'],
        turnos: { 'U-2': [1, 2, 3, 4, 5], 'U-4': [2, 3, 4, 5, 6] } },
      citas: [],
      notificaciones: [],
      mediciones: [],
    };
  }
}
