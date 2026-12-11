import { Cita } from '../modelo/Cita.js';
import { Horario } from '../modelo/Horario.js';
import { Notificacion } from '../modelo/Notificacion.js';

/**
 * Reglas de negocio de la agenda: disponibilidad, reservas sin cruces y gestión de citas (RF04, RF05, RF06, RF07, RF08).
 */
export class ServicioReservas {
  constructor({ repositorio, autenticacion, catalogo, notificador }) {
    Object.assign(this, { repositorio, autenticacion, catalogo, notificador });
  }

  get horario() { return this.repositorio.horario; }

  /** Groomers que trabajan ese día y no tienen otra cita que se cruce con el rango pedido */
  groomersLibres(fecha, inicio, duracion, excluirCitaId = null) {
    return this.autenticacion.groomers()
      .filter(g => this.horario.trabaja(g.id, fecha))
      .filter(g => !this.repositorio.citas.some(c => c.id !== excluirCitaId && c.groomerId === g.id && c.seCruzaCon(fecha, inicio, duracion)));
  }

  /** Franjas de 30 minutos en las que el servicio cabe completo y hay al menos un groomer libre */
  franjasDisponibles(fecha, servicioId, excluirCitaId = null) {
    if (!fecha || !servicioId || !this.horario.atiende(fecha)) return [];
    const servicio = this.catalogo.buscar(servicioId);
    const ahora = new Date();
    const esHoy = fecha === ahora.toISOString().slice(0, 10);
    const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
    return this.horario.iniciosPosibles(servicio.duracion)
      .filter(inicio => !(esHoy && inicio <= minutosAhora))
      .map(inicio => ({ hora: Horario.aHora(inicio), groomers: this.groomersLibres(fecha, inicio, servicio.duracion, excluirCitaId) }))
      .filter(franja => franja.groomers.length > 0);
  }

  async reservar({ cliente, mascota, servicioId, fecha, hora }) {
    if (!mascota || !servicioId || !fecha || !hora) throw new Error('Selecciona mascota, servicio, fecha y hora');
    this.repositorio.recargar();
    const servicio = this.catalogo.buscar(servicioId);
    if (!servicio.aptoPara(mascota)) throw new Error(`El servicio no está disponible para mascotas de tamaño ${mascota.tamano}`);
    // Verificación final justo antes de guardar: si otra persona tomó la franja, se rechaza (sin dobles reservas)
    const libres = this.groomersLibres(fecha, Horario.aMinutos(hora), servicio.duracion);
    if (!libres.length) throw new Error('Esa franja acaba de ser ocupada. Elige otra hora');
    const groomer = libres[0];
    const cita = new Cita({ id: this.repositorio.nuevoId('C'), clienteId: cliente.id, mascotaId: mascota.id, mascotaNombre: mascota.nombre,
      servicioId: servicio.id, servicio: servicio.nombre, duracion: servicio.duracion, precio: servicio.precio, fecha, hora, groomerId: groomer.id, groomer: groomer.nombre });
    this.repositorio.citas.push(cita);
    this.repositorio.guardar();
    await this.#avisar(cliente, 'Confirmación de tu reserva', `${cita.servicio} para ${cita.mascotaNombre} el ${fecha} a las ${hora} con ${cita.groomer}. Código ${cita.id}`, cita);
    return cita;
  }

  citas({ clienteId, groomerId, fecha } = {}) {
    return this.repositorio.citas
      .filter(c => (!clienteId || c.clienteId === clienteId) && (!groomerId || c.groomerId === groomerId) && (!fecha || c.fecha === fecha))
      .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  }

  buscar(id) {
    const cita = this.repositorio.citas.find(c => c.id === id);
    if (!cita) throw new Error('La cita no existe');
    return cita;
  }

  /** Aplica una transición de estado y avisa al cliente cuando corresponde */
  async cambiarEstado(id, accion) {
    this.repositorio.recargar();
    const cita = this.buscar(id);
    const acciones = { confirmar: () => cita.confirmar(), cancelar: () => cita.cancelar(), inasistencia: () => cita.marcarInasistencia() };
    if (!acciones[accion]) throw new Error('Acción no válida');
    acciones[accion]();
    this.repositorio.guardar();
    const cliente = this.autenticacion.usuario(cita.clienteId);
    if (cliente && accion === 'cancelar') await this.#avisar(cliente, 'Cita cancelada', `Se canceló ${cita.servicio} de ${cita.mascotaNombre} del ${cita.fecha} a las ${cita.hora}`, cita);
    if (cliente && accion === 'confirmar') await this.#avisar(cliente, 'Cita confirmada por el spa', `${cita.servicio} de ${cita.mascotaNombre} el ${cita.fecha} a las ${cita.hora} quedó confirmada`, cita);
    return cita;
  }

  async reprogramar(id, fecha, hora) {
    this.repositorio.recargar();
    const cita = this.buscar(id);
    const libres = this.groomersLibres(fecha, Horario.aMinutos(hora), cita.duracion, id);
    if (!libres.length) throw new Error('La nueva franja no está disponible');
    cita.reprogramar(fecha, hora, libres[0]);
    this.repositorio.guardar();
    const cliente = this.autenticacion.usuario(cita.clienteId);
    if (cliente) await this.#avisar(cliente, 'Cita reprogramada', `${cita.servicio} de ${cita.mascotaNombre} ahora es el ${fecha} a las ${hora} con ${cita.groomer}`, cita);
    return cita;
  }

  registrarServicio(id, observacion) {
    this.repositorio.recargar();
    const cita = this.buscar(id);
    cita.registrarServicio(observacion);
    this.repositorio.guardar();
    return cita;
  }

  /** Historial de servicios realizados de las mascotas de un cliente, agrupado por mascota (RF08) */
  historialDe(clienteId) {
    const realizadas = this.citas({ clienteId }).filter(c => c.estado === Cita.ESTADOS.REALIZADA).reverse();
    return realizadas.reduce((grupos, c) => { (grupos[c.mascotaNombre] ||= []).push(c); return grupos; }, {});
  }

  notificacionesDe(usuarioId) { return this.repositorio.notificaciones.filter(n => n.usuarioId === usuarioId); }

  async #avisar(usuario, asunto, cuerpo, cita) {
    const notificacion = new Notificacion({ usuarioId: usuario.id, para: usuario.destinoAvisos, asunto, cuerpo });
    await this.notificador.notificar(notificacion, {
      to_name: usuario.nombre, servicio: cita.servicio, mascota: cita.mascotaNombre, fecha: cita.fecha, hora: cita.hora, groomer: cita.groomer, codigo: cita.id,
    });
    this.repositorio.guardar();
    return notificacion;
  }
}
