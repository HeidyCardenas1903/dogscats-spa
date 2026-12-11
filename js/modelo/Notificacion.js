/** Notificación enviada a un usuario (RF07) */
export class Notificacion {
  static CANALES = { APP: 'app', CORREO: 'correo' };

  constructor({ id = crypto.randomUUID(), usuarioId, para, asunto, cuerpo, fecha = new Date().toISOString(), canal = Notificacion.CANALES.APP, estadoEnvio = 'Mostrada en la app' }) {
    Object.assign(this, { id, usuarioId, para, asunto, cuerpo, fecha, canal, estadoEnvio });
  }

  marcarEnviada() { this.canal = Notificacion.CANALES.CORREO; this.estadoEnvio = 'Enviada por correo'; }
  marcarFallida(motivo) { this.estadoEnvio = `No se pudo enviar por correo (${motivo})`; }

  aDatos() { return { ...this }; }
}
