/**
 * Limita los intentos fallidos de inicio de sesión para frenar ataques de fuerza bruta.
 * Después de MAXIMO intentos fallidos con un mismo correo dentro de VENTANA_MIN minutos,
 * ese correo queda bloqueado BLOQUEO_MIN minutos.
 */
export class ControlIntentos {
  static CLAVE = 'dogscats-intentos';
  static MAXIMO = 5;
  static VENTANA_MIN = 15;
  static BLOQUEO_MIN = 5;

  constructor(almacen, reloj = () => Date.now()) {
    this.almacen = almacen;
    this.reloj = reloj;
  }

  #leer() {
    try { return JSON.parse(this.almacen.getItem(ControlIntentos.CLAVE)) || {}; } catch { return {}; }
  }

  #escribir(datos) {
    try { this.almacen.setItem(ControlIntentos.CLAVE, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
  }

  /** Lanza un error si el correo está bloqueado en este momento */
  verificar(correo) {
    const registro = this.#leer()[correo];
    if (registro?.bloqueadoHasta > this.reloj()) {
      const minutos = Math.ceil((registro.bloqueadoHasta - this.reloj()) / 60000);
      throw new Error(`Demasiados intentos fallidos. Intenta de nuevo en ${minutos} minuto${minutos === 1 ? '' : 's'}`);
    }
  }

  registrarFallo(correo) {
    const datos = this.#leer();
    const ahora = this.reloj();
    const limite = ahora - ControlIntentos.VENTANA_MIN * 60000;
    const fallos = (datos[correo]?.fallos || []).filter(t => t > limite);
    fallos.push(ahora);
    datos[correo] = { fallos, bloqueadoHasta: fallos.length >= ControlIntentos.MAXIMO ? ahora + ControlIntentos.BLOQUEO_MIN * 60000 : 0 };
    this.#escribir(datos);
  }

  limpiar(correo) {
    const datos = this.#leer();
    delete datos[correo];
    this.#escribir(datos);
  }
}
