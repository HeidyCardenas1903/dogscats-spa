/**
 * Jerarquía de usuarios del sistema.
 * Usuario es la clase base y cada rol la especializa (herencia y polimorfismo):
 * cada subclase decide su menú, su pantalla de inicio y a qué rutas puede entrar.
 */
export class Usuario {
  #claveHash;
  #sal;
  #iteraciones;

  constructor({ id, nombre, correo, claveHash, sal, iteraciones, correoAvisos = '' }) {
    if (new.target === Usuario) throw new Error('Usuario es una clase abstracta; usa Cliente, Groomer o Administrador');
    this.id = id;
    this.nombre = nombre;
    this.correo = correo.toLowerCase();
    this.#claveHash = claveHash;
    this.#sal = sal;
    this.#iteraciones = iteraciones;
    this.correoAvisos = correoAvisos;
  }

  /** Correo al que llegan los avisos: el de contacto si lo definió, o el de la cuenta */
  get destinoAvisos() { return this.correoAvisos || this.correo; }

  definirCorreoAvisos(correo) {
    const limpio = (correo || '').trim().toLowerCase();
    if (limpio && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(limpio)) throw new Error('El correo de avisos no tiene un formato válido');
    this.correoAvisos = limpio;
  }

  get rol() { throw new Error('Cada rol debe definir su nombre'); }
  get rutaInicio() { throw new Error('Cada rol debe definir su pantalla de inicio'); }
  get menu() { return []; }

  get iniciales() {
    return this.nombre.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
  }

  puedeAcceder(ruta) {
    return this.menu.some(opcion => opcion.ruta === ruta);
  }

  credenciales() {
    return { claveHash: this.#claveHash, sal: this.#sal, iteraciones: this.#iteraciones };
  }

  /** Reemplaza el hash guardado, por ejemplo al subir el número de iteraciones */
  actualizarCredenciales({ claveHash, sal, iteraciones }) {
    this.#claveHash = claveHash;
    this.#sal = sal;
    this.#iteraciones = iteraciones;
  }

  /** Datos que se guardan en el repositorio (incluye el hash, nunca la contraseña) */
  aDatos() {
    return { id: this.id, nombre: this.nombre, correo: this.correo, rol: this.rol, claveHash: this.#claveHash, sal: this.#sal, iteraciones: this.#iteraciones, correoAvisos: this.correoAvisos };
  }

  /** Datos públicos que se guardan en la sesión del navegador (sin hash ni sal) */
  aSesion() {
    return { id: this.id, nombre: this.nombre, correo: this.correo, rol: this.rol };
  }

  /** Fábrica: crea la subclase correcta según el rol guardado */
  static desdeDatos(datos) {
    const clases = { cliente: Cliente, groomer: Groomer, admin: Administrador };
    const Clase = clases[datos.rol];
    if (!Clase) throw new Error(`Rol desconocido: ${datos.rol}`);
    return new Clase(datos);
  }
}

export class Cliente extends Usuario {
  get rol() { return 'cliente'; }
  get rutaInicio() { return '#/mascotas'; }
  get menu() {
    return [
      { ruta: '#/mascotas', texto: 'Mis mascotas' },
      { ruta: '#/reservar', texto: 'Reservar' },
      { ruta: '#/mis-citas', texto: 'Mis citas' },
      { ruta: '#/historial', texto: 'Historial' },
      { ruta: '#/notificaciones', texto: 'Notificaciones' },
    ];
  }
}

export class Groomer extends Usuario {
  get rol() { return 'groomer'; }
  get rutaInicio() { return '#/agenda-groomer'; }
  get menu() { return [{ ruta: '#/agenda-groomer', texto: 'Mi agenda' }]; }
}

export class Administrador extends Usuario {
  get rol() { return 'admin'; }
  get rutaInicio() { return '#/agenda'; }
  get menu() {
    return [
      { ruta: '#/agenda', texto: 'Agenda' },
      { ruta: '#/catalogo', texto: 'Catálogo' },
      { ruta: '#/disponibilidad', texto: 'Disponibilidad' },
      { ruta: '#/reportes', texto: 'Reportes' },
    ];
  }
}
