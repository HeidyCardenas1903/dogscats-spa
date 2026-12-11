import { Notificacion } from '../modelo/Notificacion.js';
import { CONFIG } from '../config.js';

/**
 * Estrategia de notificación (polimorfismo): el resto del sistema llama a notificar()
 * sin saber si el mensaje se guarda en la app, se envía por correo o ambas cosas.
 */
export class Notificador {
  constructor() {
    if (new.target === Notificador) throw new Error('Notificador es una clase abstracta; usa una de sus subclases');
  }

  async notificar(notificacion, datosPlantilla) { throw new Error('No implementado'); }
}

/** Guarda la notificación en la bandeja interna del usuario */
export class NotificadorInterno extends Notificador {
  constructor(repositorio) { super(); this.repositorio = repositorio; }
  async notificar(notificacion) {
    this.repositorio.notificaciones.unshift(notificacion);
    this.repositorio.guardar();
  }
}

/** Envía un correo real con EmailJS (servicio externo de envío de correos desde el navegador) */
export class NotificadorCorreo extends Notificador {
  static URL = 'https://api.emailjs.com/api/v1.0/email/send';

  get configurado() {
    const c = CONFIG.emailjs;
    return Boolean(c.serviceId && c.templateId && c.publicKey);
  }

  /** Los correos de demostración (@dogscats.co) son ficticios: no se les envía nada */
  puedeEnviarA(correo) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) && !CONFIG.dominiosFicticios.some(d => correo.endsWith(d)); }

  async notificar(notificacion, datosPlantilla) {
    if (!this.configurado || !this.puedeEnviarA(notificacion.para)) return;
    try {
      const respuesta = await fetch(NotificadorCorreo.URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: CONFIG.emailjs.serviceId,
          template_id: CONFIG.emailjs.templateId,
          user_id: CONFIG.emailjs.publicKey,
          template_params: { to_email: notificacion.para, asunto: notificacion.asunto, mensaje: notificacion.cuerpo, ...datosPlantilla },
        }),
      });
      if (!respuesta.ok) throw new Error(`respuesta ${respuesta.status}`);
      notificacion.marcarEnviada();
    } catch (error) {
      notificacion.marcarFallida(error.message);
    }
  }
}

/** Combina varios notificadores: primero intenta el correo y luego deja la constancia en la app */
export class NotificadorCompuesto extends Notificador {
  constructor(...notificadores) { super(); this.notificadores = notificadores; }
  async notificar(notificacion, datosPlantilla) {
    for (const n of this.notificadores) await n.notificar(notificacion, datosPlantilla);
  }
}

export { Notificacion };
