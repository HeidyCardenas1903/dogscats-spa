import { Vista, esc, hoyISO } from './Vista.js';
import { Cronometro } from '../modelo/MedicionReserva.js';
import { Mascota } from '../modelo/Mascota.js';
import { EncuestaSUS } from '../modelo/EncuestaSUS.js';

/** Mis mascotas: las de PetCare y las que el cliente registra en DogsCats Spa (RF02) */
export class VistaMascotas extends Vista {
  async pintar() {
    const opciones = (lista) => lista.map(v => `<option>${v}</option>`).join('');
    this.contenedor.innerHTML = `<h1>Mis mascotas</h1><p class="muted">Si tienes cuenta en PetCare, tus mascotas aparecen solas. También puedes registrarlas aquí</p>
      <div id="lista"><div class="card muted">Cargando mascotas…</div></div>
      <details class="card" id="nueva"><summary><b>+ Agregar una mascota</b></summary>
        <form id="fm" novalidate class="form-mascota">
          <div><label for="mn">Nombre</label><input id="mn" maxlength="40" required></div>
          <div><label for="me">Especie</label><select id="me">${opciones(Mascota.ESPECIES)}</select></div>
          <div><label for="mr">Raza</label><input id="mr" maxlength="40" placeholder="Ej.: Criollo"></div>
          <div><label for="mt">Tamaño</label><select id="mt">${opciones(Mascota.TAMANOS)}</select></div>
          <div><label for="ma">Edad (años)</label><input id="ma" type="number" min="0" max="30" step="1" value="1"></div>
          <div style="grid-column:1/-1"><label for="mal">Alergias (separadas por coma)</label><input id="mal" maxlength="200" placeholder="Ej.: Champú con avena, pollo"></div>
          <div style="grid-column:1/-1"><label for="mo">Observaciones para el groomer</label><input id="mo" maxlength="300" placeholder="Ej.: Se pone nervioso con el secador"></div>
          <div style="grid-column:1/-1"><div id="msgm"></div><button>Guardar mascota</button></div>
        </form></details>`;
    this.$('#fm').onsubmit = (e) => {
      e.preventDefault();
      try {
        const m = this.app.mascotas.agregar(this.usuario, { nombre: this.$('#mn').value, especie: this.$('#me').value, raza: this.$('#mr').value,
          tamano: this.$('#mt').value, edad: this.$('#ma').value, alergias: this.$('#mal').value, observaciones: this.$('#mo').value });
        this.aviso(`${m.nombre} quedó registrada`);
        this.pintar();
      } catch (error) { this.mostrarError('#msgm', error); }
    };
    const mascotas = await this.app.mascotas.mascotasDe(this.usuario);
    if (!this.vigente) return;
    if (!mascotas.length) this.$('#nueva').open = true;
    this.$('#lista').innerHTML = mascotas.length ? `<div class="grid">${mascotas.map(m => `<div class="card">${this.fichaMascota(m)}
      <div class="acciones"><a href="#/reservar" data-m="${m.id}"><button class="mini">Reservar para ${esc(m.nombre)}</button></a>
      ${m.registradaEnDogsCats ? `<button class="sec mini" data-borrar="${m.id}">Eliminar</button>` : ''}</div></div>`).join('')}</div>`
      : '<div class="card">Aún no tienes mascotas. Agrega la primera con el formulario de abajo</div>';
    this.$$('[data-m]').forEach(a => a.onclick = () => { try { sessionStorage.setItem('dogscats-mascota', a.dataset.m); } catch { /* sin almacenamiento */ } });
    this.$$('[data-borrar]').forEach(b => b.onclick = () => {
      if (!confirm('¿Eliminar esta mascota?')) return;
      try { this.app.mascotas.eliminar(this.usuario, b.dataset.borrar); this.aviso('Mascota eliminada'); this.pintar(); } catch (error) { this.aviso(error.message); }
    });
  }
}

/** Reservar un servicio sin cruces (RF05) con medición del tiempo de reserva (RNF01) */
export class VistaReservar extends Vista {
  #estado = { mascota: null, servicioId: '', fecha: '', hora: '' };
  #mascotas = [];
  #cronometro = new Cronometro();

  async pintar() {
    this.#mascotas = await this.app.mascotas.mascotasDe(this.usuario);
    if (!this.vigente) return;
    const preseleccion = sessionStorage.getItem('dogscats-mascota');
    this.#estado.mascota = this.#mascotas.find(m => m.id === preseleccion) || this.#mascotas[0];
    this.contenedor.innerHTML = `<h1>Reservar un servicio</h1><p class="muted">Solo se muestran las horas libres. Una franja ocupada no se puede volver a reservar</p>
      <div class="card"><div class="grid">
        <div><label>1. Mascota</label><select id="mascota">${this.#mascotas.map(m => `<option value="${m.id}" ${m === this.#estado.mascota ? 'selected' : ''}>${esc(m.nombre)} (${esc(m.tamano)})</option>`).join('')}</select></div>
        <div><label>2. Servicio</label><select id="servicio"></select></div>
        <div><label>3. Fecha</label><input type="date" id="fecha" min="${hoyISO()}"></div></div>
        <label>4. Hora disponible</label><div id="horas" class="chips"><span class="muted">Elige servicio y fecha</span></div>
        <div id="resumen"></div><div class="acciones"><button id="confirmar" disabled>Confirmar reserva</button></div><div id="msg"></div>
        <details class="prueba"><summary>Prueba de usabilidad (opcional)</summary><label for="participante">Nombre del participante</label>
          <input id="participante" placeholder="Ej.: Participante 1" maxlength="40"><p class="muted" style="font-size:13px;margin:6px 0 0">El cronómetro arranca con la primera selección y se detiene al confirmar. Si escribes el nombre, al final aparece la encuesta SUS</p></details></div>`;
    if (!this.#mascotas.length) return this.mostrarError('#msg', 'Primero agrega una mascota en «Mis mascotas»');
    const arrancar = () => { if (!this.#cronometro.corriendo) this.#cronometro.iniciar(); };
    this.$('#mascota').onchange = (e) => { arrancar(); this.#estado.mascota = this.#mascotas.find(m => m.id === e.target.value); this.#pintarServicios(); };
    this.$('#servicio').onchange = (e) => { arrancar(); this.#estado.servicioId = e.target.value; this.#pintarHoras(); };
    this.$('#fecha').onchange = (e) => { arrancar(); this.#estado.fecha = e.target.value; this.#pintarHoras(); };
    this.$('#confirmar').onclick = () => this.#confirmar();
    this.#pintarServicios();
  }

  #pintarServicios() {
    const servicios = this.app.catalogo.paraMascota(this.#estado.mascota);
    this.$('#servicio').innerHTML = '<option value="">Selecciona…</option>' + servicios.map(s => `<option value="${s.id}">${esc(s.nombre)} · ${s.duracion} min · ${s.precioTexto}</option>`).join('');
    this.#estado.servicioId = '';
    this.#pintarHoras();
  }

  #pintarHoras() {
    this.#estado.hora = '';
    const { fecha, servicioId } = this.#estado;
    const horas = this.$('#horas');
    if (!servicioId || !fecha) { horas.innerHTML = '<span class="muted">Elige servicio y fecha</span>'; return this.#actualizar(); }
    const franjas = this.app.reservas.franjasDisponibles(fecha, servicioId);
    horas.innerHTML = franjas.length ? franjas.map(f => `<button type="button" class="chip" data-h="${f.hora}">${f.hora}</button>`).join('')
      : '<span class="error" style="margin:0">No hay horarios disponibles ese día (cerrado, festivo o agenda llena)</span>';
    horas.querySelectorAll('[data-h]').forEach(b => b.onclick = () => {
      this.#estado.hora = b.dataset.h;
      horas.querySelectorAll('.chip').forEach(x => x.classList.toggle('sel', x === b));
      this.#actualizar();
    });
    this.#actualizar();
  }

  #actualizar() {
    const { mascota, servicioId, fecha, hora } = this.#estado;
    const servicio = servicioId ? this.app.catalogo.buscar(servicioId) : null;
    this.$('#confirmar').disabled = !(mascota && servicio && fecha && hora);
    this.$('#resumen').innerHTML = servicio && hora ? `<div class="exito">Resumen: <b>${esc(servicio.nombre)}</b> para <b>${esc(mascota.nombre)}</b> el <b>${fecha}</b> a las <b>${hora}</b> · ${servicio.precioTexto}</div>` : '';
  }

  async #confirmar() {
    const boton = this.$('#confirmar');
    boton.disabled = true;
    try {
      const segundos = this.#cronometro.corriendo ? this.#cronometro.detener() : 0;
      const cita = await this.app.reservas.reservar({ cliente: this.usuario, ...this.#estado });
      const participante = this.$('#participante').value.trim();
      const medicion = this.app.reportes.registrarMedicion({ citaId: cita.id, segundos, participante: participante || this.usuario.nombre,
        dispositivo: window.innerWidth < 760 ? 'Celular' : 'Computador' });
      const aviso = this.app.reservas.notificacionesDe(this.usuario.id)[0];
      this.contenedor.innerHTML = `<div class="card"><h1>¡Reserva confirmada! 🎉</h1>
        <p>${esc(cita.servicio)} para <b>${esc(cita.mascotaNombre)}</b> el <b>${cita.fecha}</b> a las <b>${cita.hora}</b> con ${esc(cita.groomer)}</p>
        <p class="muted">Código ${cita.id} · ${esc(aviso?.estadoEnvio || 'Aviso registrado')} · Tiempo de reserva: ${medicion.tiempoTexto}</p>
        <div class="acciones"><a href="#/mis-citas"><button>Ver mis citas</button></a><a href="#/notificaciones"><button class="sec">Ver notificaciones</button></a></div></div>`;
      if (participante) this.#pintarEncuesta(participante, medicion.id);
    } catch (error) {
      this.mostrarError('#msg', error);
      this.#pintarHoras();
    }
  }
  /** Encuesta SUS para la prueba de usabilidad con el participante */
  #pintarEncuesta(participante, medicionId) {
    const escala = (i) => [1, 2, 3, 4, 5].map(v => `<label class="opcion-sus"><input type="radio" name="p${i}" value="${v}" required><span>${v}</span></label>`).join('');
    const tarjeta = document.createElement('div');
    tarjeta.className = 'card';
    tarjeta.innerHTML = `<h2>Encuesta de usabilidad (SUS)</h2>
      <div class="guia-sus"><p><b>${esc(participante)}</b>, lee cada frase y marca qué tan de acuerdo estás con ella. No hay respuestas buenas ni malas</p>
        <p><b>1</b> = totalmente en desacuerdo con la frase · <b>5</b> = totalmente de acuerdo con la frase</p>
        <p>Ojo: unas frases son positivas y otras negativas. Si la frase dice «fue difícil» y para ti fue fácil, marca 1</p></div>
      <form id="sus">${EncuestaSUS.PREGUNTAS.map((p, i) => `<fieldset class="pregunta-sus"><legend>${i + 1}. ${esc(p)}</legend><div class="escala-sus">${escala(i)}</div>
        <div class="extremos-sus"><span>1 = Nada de acuerdo</span><span>5 = Muy de acuerdo</span></div></fieldset>`).join('')}
      <div id="msgSus"></div><button type="submit">Enviar encuesta</button></form>`;
    this.contenedor.appendChild(tarjeta);
    tarjeta.querySelector('#sus').addEventListener('submit', (evento) => {
      evento.preventDefault();
      try {
        const datos = new FormData(evento.target);
        const respuestas = EncuestaSUS.PREGUNTAS.map((_, i) => Number(datos.get(`p${i}`)));
        const encuesta = this.app.reportes.registrarEncuesta({ participante, medicionId, respuestas });
        tarjeta.innerHTML = `<h2>¡Gracias, ${esc(participante)}!</h2><p>Puntaje SUS: <b>${encuesta.puntaje}</b> de 100</p>`;
      } catch (error) { this.mostrarError('#msgSus', error); }
    });
  }

}

/** Mis citas: reprogramar o cancelar (RF06) */
export class VistaMisCitas extends Vista {
  async pintar() {
    const citas = this.app.reservas.citas({ clienteId: this.usuario.id });
    this.contenedor.innerHTML = `<h1>Mis citas</h1><div class="card">${citas.length ? `<div class="tabla"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Mascota</th><th>Servicio</th><th>Groomer</th><th>Estado</th><th></th></tr></thead><tbody>
      ${citas.map(c => `<tr><td>${c.fecha}</td><td>${c.hora}</td><td>${esc(c.mascotaNombre)}</td><td>${esc(c.servicio)}</td><td>${esc(c.groomer)}</td><td>${this.estado(c)}</td>
      <td>${c.activa ? `<button class="sec mini" data-rep="${c.id}">Reprogramar</button> <button class="peligro mini" data-can="${c.id}">Cancelar</button>` : ''}</td></tr>
      <tr id="rep-${c.id}" hidden><td colspan="7"></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Aún no tienes citas. <a href="#/reservar">Reserva la primera</a></p>'}</div>`;
    this.$$('[data-can]').forEach(b => b.onclick = async () => {
      if (!confirm('¿Cancelar esta cita?')) return;
      await this.app.reservas.cambiarEstado(b.dataset.can, 'cancelar');
      this.aviso('Cita cancelada. La franja quedó libre');
      this.pintar();
    });
    this.$$('[data-rep]').forEach(b => b.onclick = () => this.#formularioReprogramar(b.dataset.rep));
  }

  #formularioReprogramar(id) {
    const cita = this.app.reservas.buscar(id);
    const fila = this.$(`#rep-${id}`);
    fila.hidden = false;
    fila.firstElementChild.innerHTML = `<div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div><label>Nueva fecha</label><input type="date" min="${hoyISO()}" id="nf-${id}" value="${cita.fecha}"></div>
      <div style="flex:1"><label>Hora</label><div class="chips" id="nh-${id}"></div></div></div>`;
    const pintarHoras = () => {
      const fecha = this.$(`#nf-${id}`).value;
      const contenedor = this.$(`#nh-${id}`);
      const franjas = this.app.reservas.franjasDisponibles(fecha, cita.servicioId, id);
      contenedor.innerHTML = franjas.map(f => `<button class="chip" data-h="${f.hora}">${f.hora}</button>`).join('') || '<span class="muted">Sin horas libres</span>';
      contenedor.querySelectorAll('[data-h]').forEach(b => b.onclick = async () => {
        try { await this.app.reservas.reprogramar(id, fecha, b.dataset.h); this.aviso('Cita reprogramada'); this.pintar(); }
        catch (error) { this.aviso(error.message); }
      });
    };
    this.$(`#nf-${id}`).onchange = pintarHoras;
    pintarHoras();
  }
}

/** Historial de servicios realizados a cada mascota (RF08) */
export class VistaHistorial extends Vista {
  async pintar() {
    const grupos = this.app.reservas.historialDe(this.usuario.id);
    const nombres = Object.keys(grupos);
    this.contenedor.innerHTML = `<h1>Historial de servicios</h1><p class="muted">Servicios realizados a tus mascotas, con las observaciones del groomer</p>
      ${nombres.length ? nombres.map(n => `<div class="card"><h2>${esc(n)}</h2><div class="tabla"><table><thead><tr><th>Fecha</th><th>Servicio</th><th>Groomer</th><th>Observación del groomer</th></tr></thead><tbody>
        ${grupos[n].map(c => `<tr><td>${c.fecha}</td><td>${esc(c.servicio)}</td><td>${esc(c.groomer)}</td><td>${esc(c.observacion)}</td></tr>`).join('')}</tbody></table></div></div>`).join('')
        : '<div class="card muted">Todavía no hay servicios realizados. Cuando el groomer registre un servicio, aparecerá aquí</div>'}`;
  }
}

/** Bandeja de notificaciones con el estado de envío de cada correo (RF07) */
export class VistaNotificaciones extends Vista {
  async pintar() {
    const lista = this.app.reservas.notificacionesDe(this.usuario.id);
    const correoActivo = this.app.notificadorCorreo.configurado;
    this.contenedor.innerHTML = `<h1>Notificaciones</h1><p class="muted">Avisos del sistema. Si defines un correo real, también te llegan por correo electrónico</p>
      <div class="card"><h2>Correo para recibir avisos</h2><form id="fa" class="fila-form" novalidate><input id="correoAvisos" type="email" placeholder="tu-correo@ejemplo.com" value="${esc(this.usuario.correoAvisos)}">
        <button>Guardar</button></form><div id="msg"></div>
        <p class="muted" style="font-size:13px;margin:8px 0 0">${correoActivo ? 'El envío por correo está activo' : 'El envío por correo todavía no está configurado en esta versión'}. Las cuentas de demostración (@dogscats.co) son ficticias y sin este dato solo reciben el aviso en la app</p></div>
      ${lista.length ? lista.map(n => `<div class="card"><b>${n.canal === 'correo' ? '📧' : '🔔'} ${esc(n.asunto)}</b>
        <div class="muted" style="font-size:13px">Para: ${esc(n.para)} · ${new Date(n.fecha).toLocaleString('es-CO')} · <span class="tag">${esc(n.estadoEnvio)}</span></div>
        <p style="margin-bottom:0">${esc(n.cuerpo)}</p></div>`).join('') : '<div class="card muted">Sin notificaciones</div>'}`;
    this.$('#fa').onsubmit = (e) => {
      e.preventDefault();
      try { this.app.autenticacion.definirCorreoAvisos(this.$('#correoAvisos').value); this.aviso('Correo de avisos guardado'); this.pintar(); }
      catch (error) { this.mostrarError('#msg', error); }
    };
  }
}
