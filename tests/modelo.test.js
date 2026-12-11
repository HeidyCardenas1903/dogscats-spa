import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cita } from '../js/modelo/Cita.js';
import { Horario } from '../js/modelo/Horario.js';
import { Servicio } from '../js/modelo/Servicio.js';
import { Usuario, Cliente, Groomer, Administrador } from '../js/modelo/Usuario.js';
import { MedicionReserva } from '../js/modelo/MedicionReserva.js';
import { EncuestaSUS } from '../js/modelo/EncuestaSUS.js';
import { Notificador } from '../js/servicios/Notificador.js';
import { PetCareApi, PetCareApiSimulada } from '../js/servicios/PetCareApi.js';
import { michi, luna } from './ayudas.js';

const citaBase = (cambios = {}) => new Cita({ id: 'C-1', clienteId: 'U-1', mascotaId: 'M-101', mascotaNombre: 'Luna', servicioId: 'S-1', servicio: 'Baño',
  duracion: 60, precio: 45000, fecha: '2026-12-15', hora: '09:00', groomerId: 'U-2', groomer: 'Camila Torres', ...cambios });

test('Cita: una cita pendiente se puede confirmar y luego realizar', () => {
  const cita = citaBase();
  cita.confirmar();
  assert.equal(cita.estado, 'Confirmada');
  cita.registrarServicio('Se usó champú hipoalergénico');
  assert.equal(cita.estado, 'Realizada');
  assert.equal(cita.observacion, 'Se usó champú hipoalergénico');
});

test('Cita: una cita cancelada no puede volver a confirmarse', () => {
  const cita = citaBase();
  cita.cancelar();
  assert.throws(() => cita.confirmar(), /no puede pasar a confirmada/);
});

test('Cita: detecta cruces de horario y deja libre la franja al cancelarse', () => {
  const cita = citaBase();
  assert.equal(cita.seCruzaCon('2026-12-15', Horario.aMinutos('09:30'), 30), true);
  assert.equal(cita.seCruzaCon('2026-12-15', Horario.aMinutos('10:00'), 30), false);
  assert.equal(cita.seCruzaCon('2026-12-16', Horario.aMinutos('09:00'), 30), false);
  cita.cancelar();
  assert.equal(cita.seCruzaCon('2026-12-15', Horario.aMinutos('09:30'), 30), false);
});

test('Horario: valida que la apertura sea antes del cierre y respeta días no laborables', () => {
  const horario = new Horario({ apertura: '08:00', cierre: '18:00', diasLaborables: [1, 2, 3, 4, 5, 6], noLaborables: ['2026-12-25'] });
  assert.throws(() => horario.definirAtencion('18:00', '08:00'));
  assert.equal(horario.atiende('2026-12-15'), true);
  assert.equal(horario.atiende('2026-12-25'), false);
  assert.equal(horario.atiende('2026-12-13'), false, 'domingo');
  assert.equal(Horario.aHora(Horario.aMinutos('09:30')), '09:30');
});

test('Servicio: la duración debe ser múltiplo de 15 y respeta los tamaños permitidos', () => {
  assert.throws(() => new Servicio({ id: 'S-9', nombre: 'Prueba', duracion: 50, precio: 1000, tamanos: ['Pequeño'] }));
  const spa = new Servicio({ id: 'S-4', nombre: 'Spa relajante', duracion: 60, precio: 70000, tamanos: ['Pequeño', 'Mediano'] });
  assert.equal(spa.aptoPara(michi()), true);
  assert.equal(spa.aptoPara(luna()), false);
  spa.desactivar();
  assert.equal(spa.aptoPara(michi()), false);
});

test('Usuario: la fábrica crea la subclase correcta y cada rol tiene sus rutas', () => {
  const datos = { id: 'U-9', nombre: 'Ana Ruiz', correo: 'ana@example.com', claveHash: 'x', sal: 'y' };
  assert.ok(Usuario.desdeDatos({ ...datos, rol: 'cliente' }) instanceof Cliente);
  assert.ok(Usuario.desdeDatos({ ...datos, rol: 'groomer' }) instanceof Groomer);
  const admin = Usuario.desdeDatos({ ...datos, rol: 'admin' });
  assert.ok(admin instanceof Administrador);
  assert.equal(admin.puedeAcceder('#/reportes'), true);
  assert.equal(admin.puedeAcceder('#/reservar'), false);
  assert.throws(() => new Usuario(datos), /abstracta|directamente/i);
});

test('MedicionReserva: cumple la meta solo por debajo de tres minutos', () => {
  assert.equal(new MedicionReserva({ citaId: 'C-1', segundos: 95, dispositivo: 'Celular' }).cumple, true);
  assert.equal(new MedicionReserva({ citaId: 'C-1', segundos: 180, dispositivo: 'Celular' }).cumple, false);
  assert.equal(new MedicionReserva({ citaId: 'C-1', segundos: 125, dispositivo: 'Celular' }).tiempoTexto, '2 min 5 s');
});

test('EncuestaSUS: calcula el puntaje con la fórmula de Brooke (1996)', () => {
  assert.equal(new EncuestaSUS({ respuestas: [5, 1, 5, 1, 5, 1, 5, 1, 5, 1] }).puntaje, 100);
  assert.equal(new EncuestaSUS({ respuestas: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3] }).puntaje, 50);
  assert.equal(new EncuestaSUS({ respuestas: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2] }).cumple, true);
  assert.throws(() => new EncuestaSUS({ respuestas: [5, 1, 5] }));
});

test('Clases abstractas: Notificador y PetCareApi no se instancian, sus subclases sí', async () => {
  assert.throws(() => new Notificador(), /abstracta/);
  assert.throws(() => new PetCareApi(), /abstracta/);
  const api = new PetCareApiSimulada();
  const mascotas = await api.mascotasDelCorreo('cliente@dogscats.co');
  assert.ok(mascotas.some(m => m.nombre === 'Luna'));
});
