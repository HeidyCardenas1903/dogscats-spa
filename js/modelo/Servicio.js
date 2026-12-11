import { Mascota } from './Mascota.js';

/** Servicio del catálogo del spa (RF03) */
export class Servicio {
  constructor({ id, nombre, duracion, precio, tamanos, activo = true }) {
    this.id = id;
    this.actualizar({ nombre, duracion, precio, tamanos });
    this.activo = activo;
  }

  /** Valida y cambia los datos editables del servicio */
  actualizar({ nombre, duracion, precio, tamanos }) {
    if (!nombre || !nombre.trim()) throw new Error('El servicio necesita un nombre');
    if (!(duracion > 0) || duracion % 15 !== 0) throw new Error('La duración debe ser mayor que cero y en bloques de 15 minutos');
    if (!(precio >= 0)) throw new Error('El precio no puede ser negativo');
    if (!tamanos?.length || tamanos.some(t => !Mascota.TAMANOS.includes(t))) throw new Error('Elige al menos un tamaño de mascota válido');
    this.nombre = nombre.trim();
    this.duracion = Number(duracion);
    this.precio = Number(precio);
    this.tamanos = [...tamanos];
  }

  aptoPara(mascota) { return this.activo && this.tamanos.includes(mascota.tamano); }
  activar() { this.activo = true; }
  desactivar() { this.activo = false; }
  alternarEstado() { this.activo ? this.desactivar() : this.activar(); }

  get precioTexto() { return '$' + this.precio.toLocaleString('es-CO'); }

  aDatos() {
    return { id: this.id, nombre: this.nombre, duracion: this.duracion, precio: this.precio, tamanos: this.tamanos, activo: this.activo };
  }
}
