import { Vista, esc } from './Vista.js';

const panelMarca = `<div class="auth-hero"><span class="burbuja" style="width:320px;height:320px;right:-90px;top:-90px"></span><span class="burbuja" style="width:200px;height:200px;left:-60px;bottom:-60px"></span>
  <div class="brand" style="color:#fff;padding:0"><img class="logo" src="img/logo-icono.png" alt="" style="background:#fff;padding:3px"> DogsCats Spa</div>
  <div><div class="pets">🐶🐱</div><h2>El spa de tu mascota, sin filas ni llamadas</h2><p>Reserva baño, peluquería y cuidados en línea. Conectado con PetCare para que conozcamos a tu mascota antes de que llegue</p></div>
  <p style="font-size:13px;opacity:.75">Proyecto de software · Versión 2.0</p></div>`;

/** Página de presentación del demo */
export class VistaInicio extends Vista {
  async pintar() {
    const u = this.usuario;
    const boton = u ? `<a href="${u.rutaInicio}"><button>Volver a mi panel</button></a>` : '<a href="#/login"><button>Ingresar al demo</button></a>';
    const tarjeta = (icono, titulo, texto) => `<div class="card feat"><div class="feat-ico">${icono}</div><h3>${titulo}</h3><p class="muted">${texto}</p></div>`;
    const rol = (nombre, icono, correo, clave, pasos) => `<div class="card rol-card"><div class="rol-top"><span class="feat-ico">${icono}</span><div><h3>${nombre}</h3>
      <div class="cred"><span>Correo</span><code>${correo}</code></div><div class="cred"><span>Contraseña</span><code>${clave}</code></div></div></div>
      <ol>${pasos.map(p => `<li>${p}</li>`).join('')}</ol></div>`;
    this.contenedor.innerHTML = `<div class="landing">
      <header class="l-top"><div class="brand" style="padding:0"><img class="logo" src="img/logo-icono.png" alt=""> DogsCats <b>Spa</b></div>${boton}</header>
      <section class="l-hero"><div><span class="pill">Prototipo funcional · Versión 2.0</span><h1>Agenda en línea para el spa de tu mascota, sin citas cruzadas</h1>
        <p class="muted">DogsCats Spa reemplaza la agenda en cuaderno y WhatsApp por reservas en línea que nunca se cruzan, y le muestra al spa las alergias y cuidados de cada mascota antes del servicio, consultándolos en PetCare</p>
        <div class="acciones">${boton}<button class="sec" id="ver-guia">Ver cómo probarlo</button></div></div>
        <img src="img/logo.png" alt="Logo DogsCats Spa" class="l-logo"></section>
      <section><h2 class="l-h2">Qué puedes probar</h2><div class="grid">
        ${tarjeta('📅', 'Reservas sin cruces', 'Solo se ofrecen las horas libres. Si dos personas eligen la misma franja, el sistema rechaza la segunda')}
        ${tarjeta('🐾', 'Ficha e historial', 'Las alergias y cuidados llegan desde PetCare, y el cliente consulta el historial de servicios de su mascota')}
        ${tarjeta('📧', 'Correo de confirmación', 'Al reservar, reprogramar o cancelar, el sistema envía el aviso al correo real que el cliente defina')}
        ${tarjeta('⏱️', 'Tiempo de reserva medido', 'Cada reserva registra cuánto tardó la persona, para verificar que se haga en menos de tres minutos')}</div></section>
      <section id="guia"><h2 class="l-h2">Cómo recorrer el demo</h2><p class="muted" style="margin-top:-6px">Usuarios de demostración con datos ficticios, uno por rol</p><div class="grid">
        ${rol('Cliente', '🧑', 'cliente@dogscats.co', 'Cliente123', ['Revisa <b>Mis mascotas</b>: Luna tiene una alergia resaltada', 'En <b>Reservar</b> elige mascota, servicio, fecha y una hora libre', 'Reserva dos veces la misma hora: al ocuparse los dos groomers, esa hora desaparece', 'Revisa <b>Mis citas</b>, <b>Historial</b> y <b>Notificaciones</b>'])}
        ${rol('Groomer', '✂️', 'groomer@dogscats.co', 'Groomer123', ['Abre <b>Mi agenda</b> y revisa la ficha de cada mascota', 'Escribe una observación y marca el servicio como realizado'])}
        ${rol('Administrador', '⚙️', 'admin@dogscats.co', 'Admin123', ['En <b>Agenda</b> confirma citas o marca inasistencias', 'Gestiona <b>Catálogo</b> y <b>Disponibilidad</b>', 'En <b>Reportes</b> revisa los indicadores y la medición del tiempo de reserva'])}</div>
        <p class="muted" style="font-size:13.5px">Para recibir el correo real de confirmación, entra como cliente, ve a <b>Notificaciones</b>, escribe tu correo en «Correo para recibir avisos» y luego haz una reserva</p></section>
      <section class="card aviso"><b>Aviso:</b> prototipo académico. Los datos de demostración son ficticios y se guardan solo en este navegador. Solo se envía un correo cuando una persona escribe su propio correo para recibir avisos</section>
    </div>`;
    this.$('#ver-guia').onclick = () => this.$('#guia').scrollIntoView({ behavior: 'smooth' });
  }
}

export class VistaLogin extends Vista {
  async pintar() {
    this.contenedor.innerHTML = `<div class="auth">${panelMarca}<div class="auth-form"><img src="img/logo.png" alt="Logo DogsCats Spa" class="auth-logo"><div class="login">
      <h1>Iniciar sesión</h1><p class="muted">Agenda el spa de tu mascota en minutos</p>
      <form id="f" novalidate><label for="correo">Correo</label><input id="correo" type="email" autocomplete="username">
      <label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="current-password">
      <div class="acciones"><button>Ingresar</button><a href="#/registro"><button type="button" class="sec">Crear cuenta</button></a></div><div id="msg"></div></form>
      <p class="muted" style="margin-top:22px;font-size:13.5px"><a href="#/inicio">← Volver a la presentación del demo</a></p></div></div></div>`;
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
      <h1>Crear cuenta</h1><p class="muted">Usa el mismo correo con el que estás registrada(o) en PetCare para traer tus mascotas</p>
      <form id="f" novalidate><label>Nombre completo</label><input id="nombre" autocomplete="name"><label>Correo</label><input id="correo" type="email" autocomplete="email">
      <label>Contraseña</label><input id="clave" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres, letras y un número">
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
