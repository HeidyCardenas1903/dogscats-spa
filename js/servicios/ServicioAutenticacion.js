import { Usuario } from '../modelo/Usuario.js';
import { Seguridad } from './Seguridad.js';
import { ControlIntentos } from './ControlIntentos.js';

/**
 * Inicio de sesión, registro de clientes y manejo de la sesión activa (RF01, RNF03).
 * La sesión vence después de MINUTOS_INACTIVIDAD sin uso.
 */
export class ServicioAutenticacion {
  static CLAVE_SESION = 'dogscats-sesion';
  static MINUTOS_INACTIVIDAD = 30;
  static #SAL_FICTICIA = '00000000000000000000000000000000';

  #idActual = null;
  #sesion;

  constructor(repositorio, { sesion = ServicioAutenticacion.#almacenSesion(), intentos = new ControlIntentos(repositorio.almacen), reloj = () => Date.now() } = {}) {
    this.repositorio = repositorio;
    this.#sesion = sesion;
    this.intentos = intentos;
    this.reloj = reloj;
    try {
      const guardada = JSON.parse(this.#sesion?.getItem(ServicioAutenticacion.CLAVE_SESION));
      if (guardada?.expira > this.reloj()) this.#idActual = guardada.id;
    } catch { this.#idActual = null; }
  }

  static #almacenSesion() {
    try { return globalThis.sessionStorage ?? null; } catch { return null; }
  }

  /** Usuario con sesión abierta, buscado siempre en los datos vigentes del repositorio */
  get usuarioActual() {
    return this.#idActual ? this.repositorio.usuarios.find(u => u.id === this.#idActual) || null : null;
  }

  #guardarSesion(usuario) {
    const datos = { ...usuario.aSesion(), expira: this.reloj() + ServicioAutenticacion.MINUTOS_INACTIVIDAD * 60000 };
    try { this.#sesion?.setItem(ServicioAutenticacion.CLAVE_SESION, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
  }

  #abrirSesion(usuario) {
    this.#idActual = usuario.id;
    this.#guardarSesion(usuario);
    return usuario;
  }

  /** Se llama en cada navegación: si la sesión venció la cierra, si no la extiende */
  renovarSesion() {
    if (!this.#idActual) return false;
    let guardada = null;
    try { guardada = JSON.parse(this.#sesion?.getItem(ServicioAutenticacion.CLAVE_SESION)); } catch { guardada = null; }
    if (this.#sesion && !(guardada?.expira > this.reloj())) { this.cerrarSesion(); return false; }
    if (this.usuarioActual) this.#guardarSesion(this.usuarioActual);
    return true;
  }

  cerrarSesion() {
    this.#idActual = null;
    try { this.#sesion?.removeItem(ServicioAutenticacion.CLAVE_SESION); } catch { /* sin almacenamiento */ }
  }

  async iniciarSesion(correo, clave) {
    if (!correo || !clave) throw new Error('Completa el correo y la contraseña');
    const limpio = correo.trim().toLowerCase();
    this.intentos.verificar(limpio);
    const usuario = this.repositorio.usuarios.find(u => u.correo === limpio);
    // Si el correo no existe se calcula un hash igual, para que el tiempo de respuesta no revele qué correos están registrados
    const valida = usuario
      ? await Seguridad.verificar(clave, usuario.credenciales())
      : (await Seguridad.calcularHash(clave, ServicioAutenticacion.#SAL_FICTICIA), false);
    if (!valida) {
      this.intentos.registrarFallo(limpio);
      throw new Error('Correo o contraseña incorrectos');
    }
    this.intentos.limpiar(limpio);
    // Las claves creadas con menos iteraciones se vuelven a proteger con la cantidad actual
    if ((usuario.credenciales().iteraciones || Seguridad.ITERACIONES_ANTERIORES) < Seguridad.ITERACIONES) {
      usuario.actualizarCredenciales(await Seguridad.protegerClave(clave));
      this.repositorio.guardar();
    }
    return this.#abrirSesion(usuario);
  }

  async registrarCliente({ nombre, correo, clave }) {
    if (!nombre?.trim() || !correo?.trim() || !clave) throw new Error('Todos los campos son obligatorios');
    if (nombre.trim().length > 80) throw new Error('El nombre puede tener máximo 80 caracteres');
    if (correo.trim().length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim())) throw new Error('El correo no tiene un formato válido');
    Seguridad.validarFortaleza(clave);
    if (this.repositorio.usuarios.some(u => u.correo === correo.trim().toLowerCase())) throw new Error('Ya existe una cuenta con ese correo');
    const cliente = Usuario.desdeDatos({ id: this.repositorio.nuevoId('U'), nombre: nombre.trim(), correo: correo.trim(), rol: 'cliente', ...(await Seguridad.protegerClave(clave)) });
    this.repositorio.usuarios.push(cliente);
    this.repositorio.guardar();
    return this.#abrirSesion(cliente);
  }

  definirCorreoAvisos(correo) {
    if (!this.usuarioActual) throw new Error('Inicia sesión primero');
    this.usuarioActual.definirCorreoAvisos(correo);
    this.repositorio.guardar();
  }

  groomers() { return this.repositorio.usuarios.filter(u => u.rol === 'groomer'); }
  usuario(id) { return this.repositorio.usuarios.find(u => u.id === id); }
}
