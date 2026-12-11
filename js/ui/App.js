import { VistaLogin, VistaRegistro, VistaRestringida } from './VistasPublicas.js';
import { VistaMascotas, VistaReservar, VistaMisCitas, VistaHistorial, VistaNotificaciones } from './VistasCliente.js';
import { VistaAgendaGroomer, VistaAgenda, VistaCatalogo, VistaDisponibilidad, VistaReportes } from './VistasPersonal.js';
import { esc } from './Vista.js';

const icono = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CALENDARIO = '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>';
const ICONOS = {
  '#/mascotas': icono('<circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M8 17.5c0-2.5 1.8-5 4-5s4 2.5 4 5c0 1.7-1.5 2.5-4 2.5s-4-.8-4-2.5z"/>'),
  '#/reservar': icono(CALENDARIO + '<path d="M12 13.5v4M10 15.5h4"/>'),
  '#/mis-citas': icono(CALENDARIO + '<path d="M8 15h3"/>'),
  '#/historial': icono('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
  '#/notificaciones': icono('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  '#/agenda-groomer': icono(CALENDARIO),
  '#/agenda': icono(CALENDARIO),
  '#/catalogo': icono('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  '#/disponibilidad': icono('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  '#/reportes': icono('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
};

/**
 * Aplicación: arma los servicios, decide qué vista mostrar según la ruta y el rol (control de acceso)
 * y pinta el menú lateral.
 */
export class App {
  static RUTAS_PUBLICAS = { '#/login': VistaLogin, '#/registro': VistaRegistro };
  static RUTAS_PRIVADAS = {
    '#/mascotas': VistaMascotas, '#/reservar': VistaReservar, '#/mis-citas': VistaMisCitas, '#/historial': VistaHistorial, '#/notificaciones': VistaNotificaciones,
    '#/agenda-groomer': VistaAgendaGroomer, '#/agenda': VistaAgenda, '#/catalogo': VistaCatalogo, '#/disponibilidad': VistaDisponibilidad, '#/reportes': VistaReportes,
  };

  constructor({ repositorio, autenticacion, catalogo, mascotas, reservas, reportes, notificadorCorreo }) {
    Object.assign(this, { repositorio, autenticacion, catalogo, mascotas, reservas, reportes, notificadorCorreo });
    this.contenedor = document.querySelector('#app');
  }

  iniciar() {
    window.addEventListener('hashchange', () => this.navegar());
    return this.navegar();
  }

  async navegar() {
    this.repositorio.recargar();
    const habiaSesion = Boolean(this.autenticacion.usuarioActual);
    if (habiaSesion && !this.autenticacion.renovarSesion()) this.aviso('Tu sesión venció por inactividad. Ingresa de nuevo');
    const ruta = App.RUTAS_PUBLICAS[location.hash] || App.RUTAS_PRIVADAS[location.hash] ? location.hash : '#/login';
    const usuario = this.autenticacion.usuarioActual;
    if (usuario && ['#/login', '#/registro'].includes(ruta)) { location.hash = usuario.rutaInicio; return; }
    let ClaseVista = App.RUTAS_PUBLICAS[ruta];
    if (!ClaseVista) {
      if (!usuario) { location.hash = '#/login'; return; }
      ClaseVista = usuario.puedeAcceder(ruta) ? App.RUTAS_PRIVADAS[ruta] : VistaRestringida;
    }
    this.#pintarMenu(ruta, ClaseVista);
    this.vistaActual = new ClaseVista(this);
    await this.vistaActual.pintar();
  }

  #pintarMenu(ruta, ClaseVista) {
    const usuario = this.autenticacion.usuarioActual;
    const esPublica = Object.values(App.RUTAS_PUBLICAS).includes(ClaseVista);
    document.body.classList.toggle('sin-sesion', !usuario || esPublica);
    document.querySelector('#menu').innerHTML = usuario ? usuario.menu.map(o => `<a href="${o.ruta}" class="${ruta === o.ruta ? 'activo' : ''}">${ICONOS[o.ruta] || ''}<span>${o.texto}</span></a>`).join('') : '';
    const sesion = document.querySelector('#sesion');
    sesion.innerHTML = usuario ? `<div class="avatar-u">${esc(usuario.iniciales)}</div><span class="nombre">${esc(usuario.nombre)}<br><span class="rol">${usuario.rol}</span></span><button class="sec mini" id="salir">Salir</button>` : '';
    if (usuario) sesion.querySelector('#salir').onclick = () => { this.autenticacion.cerrarSesion(); location.hash = '#/login'; };
  }

  aviso(texto) {
    const t = document.querySelector('#toast');
    t.textContent = texto;
    t.classList.add('ver');
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = setTimeout(() => t.classList.remove('ver'), 3200);
  }
}
