import { Usuario } from '../modelo/Usuario.js';
import { Seguridad } from './Seguridad.js';

/** Inicio de sesión, registro de clientes y manejo de la sesión activa (RF01) */
export class ServicioAutenticacion {
  static CLAVE_SESION = 'dogscats-sesion';

  #idActual = null;

  constructor(repositorio) {
    this.repositorio = repositorio;
    try { this.#idActual = JSON.parse(sessionStorage.getItem(ServicioAutenticacion.CLAVE_SESION))?.id || null; } catch { this.#idActual = null; }
  }

  /** Usuario con sesión abierta, buscado siempre en los datos vigentes del repositorio */
  get usuarioActual() {
    return this.#idActual ? this.repositorio.usuarios.find(u => u.id === this.#idActual) || null : null;
  }

  #abrirSesion(usuario) {
    this.#idActual = usuario.id;
    try { sessionStorage.setItem(ServicioAutenticacion.CLAVE_SESION, JSON.stringify(usuario.aSesion())); } catch { /* sin almacenamiento */ }
    return usuario;
  }

  cerrarSesion() {
    this.#idActual = null;
    try { sessionStorage.removeItem(ServicioAutenticacion.CLAVE_SESION); } catch { /* sin almacenamiento */ }
  }

  async iniciarSesion(correo, clave) {
    if (!correo || !clave) throw new Error('Completa el correo y la contraseña');
    const usuario = this.repositorio.usuarios.find(u => u.correo === correo.trim().toLowerCase());
    const valida = usuario && await Seguridad.verificar(clave, usuario.credenciales());
    if (!valida) throw new Error('Correo o contraseña incorrectos');
    return this.#abrirSesion(usuario);
  }

  async registrarCliente({ nombre, correo, clave }) {
    if (!nombre?.trim() || !correo?.trim() || !clave) throw new Error('Todos los campos son obligatorios');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('El correo no tiene un formato válido');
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
