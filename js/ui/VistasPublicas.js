import { Vista, esc } from './Vista.js';

const panelMarca = `<div class="auth-hero"><span class="burbuja" style="width:320px;height:320px;right:-90px;top:-90px"></span><span class="burbuja" style="width:200px;height:200px;left:-60px;bottom:-60px"></span>
  <div class="brand" style="color:#fff;padding:0"><img class="logo" src="img/logo-icono.png" alt="" style="background:#fff;padding:3px"> DogsCats Spa</div>
  <div><div class="pets">🐶🐱</div><h2>El spa de tu mascota, sin filas ni llamadas</h2><p>Reserva baño, peluquería y cuidados en línea. Conectado con PetCare para que conozcamos a tu mascota antes de que llegue</p></div>
  <p style="font-size:13px;opacity:.75">Versión 2.1</p></div>`;

export class VistaLogin extends Vista {
  async pintar() {
    this.contenedor.innerHTML = `<div class="auth">${panelMarca}<div class="auth-form"><img src="img/logo.png" alt="Logo DogsCats Spa" class="auth-logo"><div class="login">
      <h1>Iniciar sesión</h1><p class="muted">Agenda el spa de tu mascota en minutos</p>
      <form id="f" novalidate><label for="correo">Correo</label><input id="correo" type="email" autocomplete="username" maxlength="120">
      <label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="current-password" maxlength="64">
      <div class="acciones"><button>Ingresar</button><a href="#/registro"><button type="button" class="sec">Crear cuenta</button></a></div><div id="msg"></div></form></div></div></div>`;
    this.$('#f').onsubmit = async (e) => {
      e.preventDefault();
      const correo = this.$('#correo'), clave = this.$('#clave');
      correo.classList.toggle('invalido', !correo.value);
      clave.classList.toggle('invalido', !clave.value);
      try {
        const u = await this.app.autenticacion.iniciarSesion(correo.value, clave.value);
        this.aviso(`Bienvenida(o), ${u.nombre}`);
        location.hash = u.rutaInicio;
      } catch (error) { this.mostrarError('#msg', error); }
    };
  }
}

export class VistaRegistro extends Vista {
  async pintar() {
    this.contenedor.innerHTML = `<div class="auth">${panelMarca}<div class="auth-form"><img src="img/logo.png" alt="Logo DogsCats Spa" class="auth-logo"><div class="login">
      <h1>Crear cuenta</h1><p class="muted">Las cuentas nuevas son de cliente. Si usas el mismo correo de PetCare, tus mascotas aparecen solas; si no, las agregas después</p>
      <form id="f" novalidate><label for="nombre">Nombre completo</label><input id="nombre" autocomplete="name" maxlength="80"><label for="correo">Correo</label><input id="correo" type="email" autocomplete="email" maxlength="120">
      <label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="new-password" maxlength="64" placeholder="8 o más caracteres, con mayúscula, minúscula y número">
      <div class="acciones"><button>Registrarme</button><a href="#/login"><button type="button" class="sec">Volver</button></a></div><div id="msg"></div></form></div></div></div>`;
    this.$('#f').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const u = await this.app.autenticacion.registrarCliente({ nombre: this.$('#nombre').value, correo: this.$('#correo').value, clave: this.$('#clave').value });
        this.aviso('Cuenta creada');
        location.hash = u.rutaInicio;
      } catch (error) { this.mostrarError('#msg', error); }
    };
  }
}

export class VistaRestringida extends Vista {
  async pintar() {
    this.contenedor.innerHTML = `<div class="card"><h1>Acceso restringido</h1><p class="muted">Tu rol (${esc(this.usuario?.rol || 'visitante')}) no tiene permiso para esta sección</p></div>`;
  }
}
