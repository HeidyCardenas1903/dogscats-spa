import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Seguridad } from '../js/servicios/Seguridad.js';
import { crearSistema, luna, michi, MARTES, AlmacenEnMemoria } from './ayudas.js';
import { ControlIntentos } from '../js/servicios/ControlIntentos.js';
import { ServicioAutenticacion } from '../js/servicios/ServicioAutenticacion.js';

test('Seguridad: guarda un hash con sal y no la contraseña', async () => {
  const { repositorio } = await crearSistema();
  const datos = repositorio.usuarios.map(u => u.aDatos());
  assert.ok(datos.every(d => !JSON.stringify(d).includes('Cliente123')));
  assert.notEqual(datos[0].sal, datos[1].sal);
  const credenciales = await Seguridad.protegerClave('MiClave2026');
  assert.equal(await Seguridad.verificar('MiClave2026', credenciales), true);
  assert.equal(await Seguridad.verificar('otraClave1', credenciales), false);
  assert.equal(Seguridad.escapar('<script>'), '&lt;script&gt;');
});

test('Autenticación: rechaza credenciales incorrectas y acepta las correctas', async () => {
  const { autenticacion } = await crearSistema();
  await assert.rejects(autenticacion.iniciarSesion('cliente@dogscats.co', 'malaClave1'));
  const usuario = await autenticacion.iniciarSesion('cliente@dogscats.co', 'Cliente123');
  assert.equal(usuario.rol, 'cliente');
});

test('Autenticación: no permite registrar dos veces el mismo correo ni claves débiles', async () => {
  const { autenticacion } = await crearSistema();
  await assert.rejects(autenticacion.registrarCliente({ nombre: 'Laura', correo: 'cliente@dogscats.co', clave: 'Segura2026' }));
  await assert.rejects(autenticacion.registrarCliente({ nombre: 'Pedro', correo: 'pedro@example.com', clave: '123' }));
});

test('Reservas: crea la cita, avisa al cliente y quita la franja cuando no quedan groomers', async () => {
  const { reservas, autenticacion, repositorio } = await crearSistema();
  const cliente = autenticacion.usuario('U-1');
  const cita = await reservas.reservar({ cliente, mascota: luna(), servicioId: 'S-1', fecha: MARTES, hora: '09:00' });
  assert.equal(cita.estado, 'Pendiente');
  assert.equal(reservas.notificacionesDe('U-1').length, 1);
  assert.ok(reservas.franjasDisponibles(MARTES, 'S-1').some(f => f.hora === '09:00'), 'aún queda el otro groomer');
  await reservas.reservar({ cliente, mascota: michi(), servicioId: 'S-1', fecha: MARTES, hora: '09:00' });
  assert.ok(!reservas.franjasDisponibles(MARTES, 'S-1').some(f => f.hora === '09:00'), 'franja llena');
  await assert.rejects(reservas.reservar({ cliente, mascota: michi(), servicioId: 'S-1', fecha: MARTES, hora: '09:00' }), /ocupada/);
  assert.equal(repositorio.citas.length, 2);
});

test('Reservas: dos sesiones sobre el mismo almacén no logran una doble reserva', async () => {
  const almacen = new AlmacenEnMemoria();
  const a = await crearSistema(almacen);
  const b = await crearSistema(almacen);
  const cliente = a.autenticacion.usuario('U-1');
  await a.reservas.reservar({ cliente, mascota: luna(), servicioId: 'S-1', fecha: MARTES, hora: '10:00' });
  await a.reservas.reservar({ cliente, mascota: michi(), servicioId: 'S-1', fecha: MARTES, hora: '10:00' });
  await assert.rejects(b.reservas.reservar({ cliente, mascota: luna(), servicioId: 'S-1', fecha: MARTES, hora: '10:00' }), /ocupada/);
});

test('Reservas: no ofrece horas en domingo ni en días no laborables', async () => {
  const { reservas } = await crearSistema();
  assert.deepEqual(reservas.franjasDisponibles('2026-12-13', 'S-1'), []);
  assert.deepEqual(reservas.franjasDisponibles('2026-12-25', 'S-1'), []);
});

test('Reservas: rechaza un servicio que no aplica al tamaño de la mascota', async () => {
  const { reservas, autenticacion } = await crearSistema();
  await assert.rejects(reservas.reservar({ cliente: autenticacion.usuario('U-1'), mascota: luna(), servicioId: 'S-4', fecha: MARTES, hora: '11:00' }), /tamaño/);
});

test('Reservas: reprogramar, cancelar, registrar el servicio y consultar el historial', async () => {
  const { reservas, autenticacion } = await crearSistema();
  const cliente = autenticacion.usuario('U-1');
  const cita = await reservas.reservar({ cliente, mascota: luna(), servicioId: 'S-1', fecha: MARTES, hora: '14:00' });
  await reservas.reprogramar(cita.id, MARTES, '15:00');
  assert.equal(reservas.buscar(cita.id).hora, '15:00');
  await reservas.cambiarEstado(cita.id, 'confirmar');
  reservas.registrarServicio(cita.id, 'Se usó champú sin avena');
  const historial = reservas.historialDe('U-1');
  assert.equal(historial.Luna[0].observacion, 'Se usó champú sin avena');
  await assert.rejects(reservas.cambiarEstado(cita.id, 'cancelar'), /no puede pasar/);
  await assert.rejects(reservas.cambiarEstado(cita.id, 'borrar'), /no válida/);
});

test('Reportes: resume mediciones, encuestas e indicadores', async () => {
  const { reportes, reservas, autenticacion } = await crearSistema();
  const cita = await reservas.reservar({ cliente: autenticacion.usuario('U-1'), mascota: luna(), servicioId: 'S-1', fecha: MARTES, hora: '16:00' });
  const m = reportes.registrarMedicion({ citaId: cita.id, segundos: 100, participante: 'P1', dispositivo: 'Celular' });
  reportes.registrarMedicion({ citaId: cita.id, segundos: 200, participante: 'P2', dispositivo: 'Computador' });
  reportes.registrarEncuesta({ medicionId: m.id, participante: 'P1', respuestas: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2] });
  const resumen = reportes.resumenMediciones();
  assert.equal(resumen.cantidad, 2);
  assert.equal(resumen.porcentaje, 50);
  assert.equal(reportes.resumenEncuestas().promedio, 75);
  assert.equal(reportes.indicadores().total, 1);
  assert.match(reportes.medicionesCSV(), /"P1","100","si"/);
});

test('Catálogo: crea, edita y desactiva servicios', async () => {
  const { catalogo } = await crearSistema();
  const nuevo = catalogo.crear({ nombre: 'Corte de uñas', duracion: 30, precio: 15000, tamanos: ['Pequeño', 'Mediano', 'Grande'] });
  catalogo.editar(nuevo.id, { nombre: 'Corte de uñas y limado', duracion: 30, precio: 18000, tamanos: ['Pequeño'] });
  assert.equal(catalogo.buscar(nuevo.id).precio, 18000);
  catalogo.alternarEstado(nuevo.id);
  assert.ok(!catalogo.activos().includes(nuevo));
});

test('Seguridad: la política exige mayúscula, minúscula y número', () => {
  assert.throws(() => Seguridad.validarFortaleza('sinmayuscula1'));
  assert.throws(() => Seguridad.validarFortaleza('SINMINUSCULA1'));
  assert.throws(() => Seguridad.validarFortaleza('SinNumero'));
  assert.doesNotThrow(() => Seguridad.validarFortaleza('Valida2026'));
});

test('Seguridad: las claves nuevas usan 600.000 iteraciones y las antiguas se actualizan al iniciar sesión', async () => {
  const { autenticacion, repositorio } = await crearSistema();
  const laura = repositorio.usuarios.find(u => u.id === 'U-1');
  assert.equal(laura.credenciales().iteraciones, Seguridad.ITERACIONES);
  const sal = Seguridad.generarSal();
  laura.actualizarCredenciales({ sal, claveHash: await Seguridad.calcularHash('Cliente123', sal, 100000) });
  await autenticacion.iniciarSesion('cliente@dogscats.co', 'Cliente123');
  assert.equal(laura.credenciales().iteraciones, 600000);
});

test('Autenticación: bloquea el correo después de cinco intentos fallidos', async () => {
  let ahora = Date.parse('2026-12-11T10:00:00Z');
  const { repositorio, almacen } = await crearSistema();
  const autenticacion = new ServicioAutenticacion(repositorio, { sesion: null, intentos: new ControlIntentos(almacen, () => ahora), reloj: () => ahora });
  for (let i = 0; i < 5; i++) await assert.rejects(autenticacion.iniciarSesion('cliente@dogscats.co', 'Mala2026x'), /incorrectos/);
  await assert.rejects(autenticacion.iniciarSesion('cliente@dogscats.co', 'Cliente123'), /Demasiados intentos/);
  ahora += 6 * 60000;
  assert.equal((await autenticacion.iniciarSesion('cliente@dogscats.co', 'Cliente123')).id, 'U-1');
});

test('Autenticación: la sesión vence después de 30 minutos sin uso', async () => {
  let ahora = Date.parse('2026-12-11T10:00:00Z');
  const { repositorio } = await crearSistema();
  const sesion = new AlmacenEnMemoria();
  const autenticacion = new ServicioAutenticacion(repositorio, { sesion, reloj: () => ahora });
  await autenticacion.iniciarSesion('admin@dogscats.co', 'Admin123');
  ahora += 20 * 60000;
  assert.equal(autenticacion.renovarSesion(), true);
  ahora += 31 * 60000;
  assert.equal(autenticacion.renovarSesion(), false);
  assert.equal(autenticacion.usuarioActual, null);
});

test('Mascotas: un cliente sin PetCare registra, lista y elimina sus mascotas', async () => {
  const { autenticacion, mascotas } = await crearSistema();
  const sofia = await autenticacion.registrarCliente({ nombre: 'Sofía Díaz', correo: 'sofia@example.org', clave: 'Sofia2026' });
  assert.equal((await mascotas.mascotasDe(sofia)).length, 0);
  const toby = mascotas.agregar(sofia, { nombre: 'Toby', especie: 'Perro', raza: '', tamano: 'Mediano', edad: '3', alergias: 'pollo, perfume' });
  assert.deepEqual(toby.alergias, ['pollo', 'perfume']);
  assert.equal(toby.raza, 'Criollo');
  assert.equal((await mascotas.mascotasDe(sofia))[0].nombre, 'Toby');
  assert.throws(() => mascotas.agregar(sofia, { nombre: '', especie: 'Perro', tamano: 'Mediano', edad: 1 }), /nombre/);
  assert.throws(() => mascotas.agregar(sofia, { nombre: 'Rex', especie: 'Loro', tamano: 'Mediano', edad: 1 }), /perro o gato/);
  mascotas.eliminar(sofia, toby.id);
  assert.equal((await mascotas.mascotasDe(sofia)).length, 0);
});

test('Mascotas: no se elimina una mascota con citas activas ni una de PetCare', async () => {
  const { autenticacion, mascotas, reservas } = await crearSistema();
  const laura = autenticacion.usuario('U-1');
  const kira = mascotas.agregar(laura, { nombre: 'Kira', especie: 'Gato', tamano: 'Pequeño', edad: 1 });
  assert.equal((await mascotas.mascotasDe(laura)).length, 3, 'dos de PetCare y una propia');
  await reservas.reservar({ cliente: laura, mascota: kira, servicioId: 'S-3', fecha: MARTES, hora: '08:00' });
  assert.throws(() => mascotas.eliminar(laura, kira.id), /citas activas/);
  assert.throws(() => mascotas.eliminar(laura, 'M-101'), /Solo puedes eliminar/);
  assert.equal((await mascotas.buscar(kira.id)).nombre, 'Kira');
  assert.equal((await mascotas.buscar('M-101')).nombre, 'Luna');
});

test('Reportes: el CSV neutraliza fórmulas de hoja de cálculo', async () => {
  const { reportes } = await crearSistema();
  reportes.registrarMedicion({ citaId: 'C-1', segundos: 10, participante: '=HYPERLINK("x")', dispositivo: 'Celular' });
  assert.match(reportes.medicionesCSV(), /"'=HYPERLINK\(""x""\)"/);
});
