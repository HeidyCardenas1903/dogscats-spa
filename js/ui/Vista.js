import { Seguridad } from '../servicios/Seguridad.js';

export const esc = Seguridad.escapar;
export const hoyISO = () => new Date().toISOString().slice(0, 10);

/**
 * Clase base de todas las pantallas. Cada vista recibe la aplicación (con sus servicios),
 * pinta su HTML en el contenedor y conecta sus eventos. Las subclases implementan pintar().
 */
export class Vista {
  constructor(app) {
    this.app = app;
    this.contenedor = app.contenedor;
  }

  /** false si el usuario ya navegó a otra pantalla mientras esta esperaba datos */
  get vigente() { return this.app.vistaActual === this; }

  get usuario() { return this.app.autenticacion.usuarioActual; }
  $(selector) { return this.contenedor.querySelector(selector); }
  $$(selector) { return [...this.contenedor.querySelectorAll(selector)]; }

  async pintar() { throw new Error('Cada vista debe implementar pintar()'); }

  mostrarError(selector, error) {
    const destino = this.$(selector);
    if (destino) destino.innerHTML = `<div class="error">${esc(error.message || error)}</div>`;
  }

  aviso(texto) { this.app.aviso(texto); }

  estado(cita) { return `<span class="estado e-${cita.estado}">${cita.estado}</span>`; }

  fichaMascota(m) {
    return `<div class="mascota"><div class="avatar">${m.icono}</div><div>
      <h2 style="margin:0">${esc(m.nombre)} <span class="tag">${m.registradaEnDogsCats ? 'Registrada en DogsCats' : `PetCare ${esc(m.id)}`}</span></h2>
      <div class="muted">${esc(m.descripcion)}</div>
      ${m.tieneAlergias ? `<div class="alerta">⚠️ <b>Alergias:</b> ${m.alergias.map(esc).join(', ')}</div>` : '<div class="muted" style="margin-top:8px">Sin alergias registradas</div>'}
      <div style="margin-top:6px;font-size:14px"><b>Observaciones:</b> ${esc(m.observaciones || '—')}</div></div></div>`;
  }
}
