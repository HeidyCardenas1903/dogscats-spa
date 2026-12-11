import { Servicio } from '../modelo/Servicio.js';

/** Administración del catálogo de servicios (RF03) */
export class ServicioCatalogo {
  constructor(repositorio) { this.repositorio = repositorio; }

  todos() { return this.repositorio.servicios; }
  activos() { return this.repositorio.servicios.filter(s => s.activo); }
  paraMascota(mascota) { return this.repositorio.servicios.filter(s => s.aptoPara(mascota)); }
  buscar(id) {
    const servicio = this.repositorio.servicios.find(s => s.id === id);
    if (!servicio) throw new Error('El servicio no existe');
    return servicio;
  }

  crear(datos) {
    const servicio = new Servicio({ id: this.repositorio.nuevoId('S'), ...datos });
    this.repositorio.servicios.push(servicio);
    this.repositorio.guardar();
    return servicio;
  }

  editar(id, datos) { const s = this.buscar(id); s.actualizar(datos); this.repositorio.guardar(); return s; }
  alternarEstado(id) { const s = this.buscar(id); s.alternarEstado(); this.repositorio.guardar(); return s; }
}
