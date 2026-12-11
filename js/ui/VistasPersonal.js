import { Vista, esc } from './Vista.js';
import { Horario } from '../modelo/Horario.js';
import { Mascota } from '../modelo/Mascota.js';

/** Agenda del groomer con la ficha de cada mascota y registro del servicio (RF02, RF08) */
export class VistaAgendaGroomer extends Vista {
  async pintar() {
    const citas = this.app.reservas.citas({ groomerId: this.usuario.id }).filter(c => c.ocupaAgenda);
    const fichas = new Map();
    for (const c of citas) { try { fichas.set(c.mascotaId, await this.app.petcare.mascota(c.mascotaId)); } catch { /* ficha no disponible */ } }
    if (!this.vigente) return;
    this.contenedor.innerHTML = `<h1>Mi agenda</h1><p class="muted">Revisa la ficha de cada mascota antes del servicio</p>
      ${citas.length ? citas.map(c => `<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><div><b>${c.fecha} · ${c.hora}</b> — ${esc(c.servicio)} (${c.duracion} min)</div><div>${this.estado(c)}</div></div>
        <div style="margin-top:12px">${fichas.has(c.mascotaId) ? this.fichaMascota(fichas.get(c.mascotaId)) : '<span class="muted">Ficha no disponible</span>'}</div>
        ${c.activa ? `<label for="obs-${c.id}">Observaciones del servicio</label><textarea id="obs-${c.id}" rows="2" placeholder="Ej.: piel sensible en el lomo, se usó champú hipoalergénico"></textarea>
        <div class="acciones"><button class="mini" data-fin="${c.id}">Registrar servicio realizado</button></div>` : c.observacion ? `<div class="exito">Historial: ${esc(c.observacion)}</div>` : ''}</div>`).join('')
        : '<div class="card muted">No tienes citas asignadas</div>'}`;
    this.$$('[data-fin]').forEach(b => b.onclick = () => {
      this.app.reservas.registrarServicio(b.dataset.fin, this.$(`#obs-${b.dataset.fin}`).value);
      this.aviso('Servicio registrado en el historial');
      this.pintar();
    });
  }
}

/** Agenda general del spa (RF06) */
export class VistaAgenda extends Vista {
  async pintar() {
    const filtro = sessionStorage.getItem('dogscats-filtro') || '';
    const citas = this.app.reservas.citas(filtro ? { fecha: filtro } : {});
    this.contenedor.innerHTML = `<h1>Agenda del spa</h1><div class="card"><div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div><label for="ff">Filtrar por fecha</label><input type="date" id="ff" value="${filtro}"></div><button class="sec" id="todas">Ver todas</button></div></div>
      <div class="card">${citas.length ? `<div class="tabla"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Mascota</th><th>Servicio</th><th>Groomer</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${citas.map(c => `<tr><td>${c.fecha}</td><td>${c.hora}</td><td>${esc(c.mascotaNombre)}</td><td>${esc(c.servicio)}</td><td>${esc(c.groomer)}</td><td>${this.estado(c)}</td><td>
        ${c.estado === 'Pendiente' ? `<button class="mini" data-a="confirmar" data-id="${c.id}">Confirmar</button> ` : ''}
        ${c.activa ? `<button class="sec mini" data-a="inasistencia" data-id="${c.id}">Inasistencia</button> <button class="peligro mini" data-a="cancelar" data-id="${c.id}">Cancelar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No hay citas para mostrar</p>'}</div>`;
    this.$('#ff').onchange = (e) => { sessionStorage.setItem('dogscats-filtro', e.target.value); this.pintar(); };
    this.$('#todas').onclick = () => { sessionStorage.removeItem('dogscats-filtro'); this.pintar(); };
    this.$$('[data-a]').forEach(b => b.onclick = async () => {
      try { const c = await this.app.reservas.cambiarEstado(b.dataset.id, b.dataset.a); this.aviso(`Cita marcada como ${c.estado}`); this.pintar(); }
      catch (error) { this.aviso(error.message); }
    });
  }
}

/** Catálogo de servicios (RF03) */
export class VistaCatalogo extends Vista {
  #editando = null;

  async pintar() {
    const servicios = this.app.catalogo.todos();
    const s = this.#editando ? this.app.catalogo.buscar(this.#editando) : null;
    this.contenedor.innerHTML = `<h1>Catálogo de servicios</h1><div class="card"><h2>${s ? 'Editar servicio' : 'Nuevo servicio'}</h2><form id="f" novalidate><div class="grid">
      <div><label for="n">Nombre</label><input id="n" value="${esc(s?.nombre || '')}"></div><div><label for="d">Duración (min)</label><input id="d" type="number" min="15" step="15" value="${s?.duracion || ''}"></div>
      <div><label for="p">Precio (COP)</label><input id="p" type="number" min="0" step="1000" value="${s?.precio ?? ''}"></div></div>
      <label>Tamaños de mascota</label><div class="dias">${Mascota.TAMANOS.map(t => `<label><input type="checkbox" value="${t}" ${!s || s.tamanos.includes(t) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <div class="acciones"><button>${s ? 'Guardar cambios' : 'Crear servicio'}</button>${s ? '<button type="button" class="sec" id="cancelar">Cancelar</button>' : ''}</div><div id="msg"></div></form></div>
      <div class="card"><div class="tabla"><table><thead><tr><th>Servicio</th><th>Duración</th><th>Precio</th><th>Tamaños</th><th>Estado</th><th></th></tr></thead><tbody>
      ${servicios.map(x => `<tr style="${x.activo ? '' : 'opacity:.55'}"><td>${esc(x.nombre)}</td><td>${x.duracion} min</td><td>${x.precioTexto}</td><td>${x.tamanos.join(', ')}</td><td>${x.activo ? 'Activo' : 'Inactivo'}</td>
      <td><button class="sec mini" data-ed="${x.id}">Editar</button> <button class="mini ${x.activo ? 'peligro' : ''}" data-al="${x.id}">${x.activo ? 'Desactivar' : 'Activar'}</button></td></tr>`).join('')}</tbody></table></div></div>`;
    this.$('#f').onsubmit = (e) => {
      e.preventDefault();
      const datos = { nombre: this.$('#n').value, duracion: Number(this.$('#d').value), precio: Number(this.$('#p').value), tamanos: this.$$('.dias input:checked').map(i => i.value) };
      try {
        s ? this.app.catalogo.editar(s.id, datos) : this.app.catalogo.crear(datos);
        this.aviso(s ? 'Servicio actualizado' : 'Servicio creado');
        this.#editando = null;
        this.pintar();
      } catch (error) { this.mostrarError('#msg', error); }
    };
    if (s) this.$('#cancelar').onclick = () => { this.#editando = null; this.pintar(); };
    this.$$('[data-ed]').forEach(b => b.onclick = () => { this.#editando = b.dataset.ed; this.pintar(); });
    this.$$('[data-al]').forEach(b => b.onclick = () => { this.app.catalogo.alternarEstado(b.dataset.al); this.aviso('Estado del servicio actualizado'); this.pintar(); });
  }
}

/** Horario de atención, días no laborables y turnos (RF04) */
export class VistaDisponibilidad extends Vista {
  async pintar() {
    const h = this.app.repositorio.horario;
    const dias = (seleccion, nombre) => `<div class="dias">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="${nombre}" value="${d}" ${seleccion.includes(d) ? 'checked' : ''}> ${Horario.DIAS[d]}</label>`).join('')}</div>`;
    this.contenedor.innerHTML = `<h1>Disponibilidad</h1><div class="grid">
      <div class="card"><h2>Horario de atención</h2><div class="grid"><div><label for="ap">Apertura</label><input type="time" id="ap" value="${h.apertura}"></div><div><label for="ci">Cierre</label><input type="time" id="ci" value="${h.cierre}"></div></div>
        <label>Días de atención</label>${dias(h.diasLaborables, 'dl')}<div class="acciones"><button id="gh">Guardar horario</button></div><div id="msg"></div></div>
      <div class="card"><h2>Días no laborables</h2><div style="display:flex;gap:8px;align-items:end"><div style="flex:1"><label for="nl">Fecha</label><input type="date" id="nl"></div><button id="anl">Agregar</button></div>
        <table style="margin-top:10px"><tbody>${h.noLaborables.map(f => `<tr><td>${f}</td><td style="text-align:right"><button class="peligro mini" data-q="${f}">Quitar</button></td></tr>`).join('')}</tbody></table><div id="msg2"></div></div></div>
      <div class="card"><h2>Turnos por groomer</h2>${this.app.autenticacion.groomers().map(g => `<div style="margin-bottom:12px"><b>${esc(g.nombre)}</b>${dias(h.turnos[g.id] || [], 'g-' + g.id)}</div>`).join('')}
        <div class="acciones"><button id="gt">Guardar turnos</button></div></div>`;
    const marcados = (nombre) => this.$$(`input[name="${nombre}"]:checked`).map(i => Number(i.value));
    const guardar = (accion, mensaje, destino = '#msg') => {
      try { accion(); this.app.repositorio.guardar(); this.aviso(mensaje); this.pintar(); } catch (error) { this.mostrarError(destino, error); }
    };
    this.$('#gh').onclick = () => guardar(() => h.definirAtencion({ apertura: this.$('#ap').value, cierre: this.$('#ci').value, diasLaborables: marcados('dl') }), 'Horario guardado');
    this.$('#anl').onclick = () => guardar(() => h.agregarNoLaborable(this.$('#nl').value), 'Día no laborable agregado', '#msg2');
    this.$$('[data-q]').forEach(b => b.onclick = () => guardar(() => h.quitarNoLaborable(b.dataset.q), 'Día quitado'));
    this.$('#gt').onclick = () => guardar(() => this.app.autenticacion.groomers().forEach(g => h.asignarTurnos(g.id, marcados('g-' + g.id))), 'Turnos guardados');
  }
}

/** Indicadores y medición del tiempo de reserva (RF09, RNF01) */
export class VistaReportes extends Vista {
  async pintar() {
    const ind = this.app.reportes.indicadores();
    const top = this.app.reportes.serviciosMasSolicitados();
    const med = this.app.reportes.resumenMediciones();
    const sus = this.app.reportes.resumenEncuestas();
    const maximo = top.length ? top[0][1] : 1;
    const seg = (s) => `${Math.floor(s / 60)} min ${s % 60} s`;
    this.contenedor.innerHTML = `<h1>Reportes</h1><div class="grid">
      <div class="card"><div class="muted">Citas registradas</div><div class="kpi">${ind.total}</div></div>
      <div class="card"><div class="muted">Realizadas</div><div class="kpi">${ind.realizadas}</div></div>
      <div class="card"><div class="muted">Inasistencias</div><div class="kpi">${ind.inasistencias}</div><div class="muted">${ind.porcentajeInasistencia}% del total</div></div></div>
      <div class="card"><h2>Servicios más solicitados</h2><table><tbody>${top.map(([s, n]) => `<tr><td>${esc(s)}</td><td style="width:60%"><div class="barra" style="width:${n * 100 / maximo}%"></div></td><td>${n}</td></tr>`).join('') || '<tr><td class="muted">Sin datos</td></tr>'}</tbody></table></div>
      <div class="card"><h2>Tiempo de reserva (meta: menos de 3 minutos)</h2>
        ${med.cantidad ? `<div class="grid"><div><div class="muted">Mediciones</div><div class="kpi">${med.cantidad}</div></div><div><div class="muted">Promedio</div><div class="kpi">${seg(med.promedio)}</div></div>
          <div><div class="muted">Más lenta</div><div class="kpi">${seg(med.maximo)}</div></div><div><div class="muted">Cumplen la meta</div><div class="kpi">${med.porcentaje}%</div></div></div>
          <div class="tabla" style="margin-top:14px"><table><thead><tr><th>Participante</th><th>Tiempo</th><th>Cumple</th><th>Dispositivo</th><th>Fecha</th></tr></thead><tbody>
          ${med.lista.map(m => `<tr><td>${esc(m.participante)}</td><td>${m.tiempoTexto}</td><td>${m.cumple ? 'Sí' : 'No'}</td><td>${esc(m.dispositivo)}</td><td>${new Date(m.fecha).toLocaleString('es-CO')}</td></tr>`).join('')}</tbody></table></div>
          <div class="acciones"><button class="sec" id="csv">Descargar mediciones (CSV)</button></div>`
        : '<p class="muted">Aún no hay mediciones. Cada reserva confirmada registra su tiempo automáticamente</p>'}</div>
      <div class="card"><h2>Encuesta de usabilidad SUS (meta: 70 o más)</h2>
        ${sus.cantidad ? `<div class="grid"><div><div class="muted">Encuestas</div><div class="kpi">${sus.cantidad}</div></div><div><div class="muted">Puntaje promedio</div><div class="kpi">${sus.promedio}</div></div>
          <div><div class="muted">Resultado</div><div class="kpi">${sus.cumpleMeta ? 'Cumple' : 'No cumple'}</div></div></div>
          <div class="tabla" style="margin-top:14px"><table><thead><tr><th>Participante</th><th>Puntaje</th><th>Fecha</th></tr></thead><tbody>
          ${sus.lista.map(e => `<tr><td>${esc(e.participante)}</td><td>${e.puntaje}</td><td>${new Date(e.fecha).toLocaleString('es-CO')}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="muted">Aún no hay encuestas. Aparecen al reservar con la opción «Prueba de usabilidad»</p>'}</div>
      <div class="card"><button class="sec" id="reset">Restablecer datos de demostración</button></div>`;
    this.$('#csv')?.addEventListener('click', () => {
      const archivo = new Blob(['﻿' + this.app.reportes.medicionesCSV()], { type: 'text/csv;charset=utf-8' });
      const enlace = Object.assign(document.createElement('a'), { href: URL.createObjectURL(archivo), download: 'mediciones-tiempo-reserva.csv' });
      enlace.click();
      URL.revokeObjectURL(enlace.href);
    });
    this.$('#reset').onclick = async () => {
      if (!confirm('Se borrarán las citas, notificaciones, mediciones, encuestas y cambios de prueba')) return;
      await this.app.repositorio.reiniciar();
      this.app.autenticacion.cerrarSesion();
      location.hash = '#/inicio';
    };
  }
}
