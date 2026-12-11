import { Repositorio } from './servicios/Repositorio.js';
import { ServicioAutenticacion } from './servicios/ServicioAutenticacion.js';
import { ServicioCatalogo } from './servicios/ServicioCatalogo.js';
import { ServicioMascotas } from './servicios/ServicioMascotas.js';
import { ServicioReservas } from './servicios/ServicioReservas.js';
import { ServicioReportes } from './servicios/ServicioReportes.js';
import { PetCareApiSimulada } from './servicios/PetCareApi.js';
import { NotificadorInterno, NotificadorCorreo, NotificadorCompuesto } from './servicios/Notificador.js';
import { App } from './ui/App.js';

/** Punto de entrada: crea los objetos, inyecta sus dependencias y arranca la aplicación */
async function arrancar() {
  const repositorio = await new Repositorio().cargar();
  const autenticacion = new ServicioAutenticacion(repositorio);
  const catalogo = new ServicioCatalogo(repositorio);
  const notificadorCorreo = new NotificadorCorreo();
  const notificador = new NotificadorCompuesto(notificadorCorreo, new NotificadorInterno(repositorio));
  const reservas = new ServicioReservas({ repositorio, autenticacion, catalogo, notificador });
  const reportes = new ServicioReportes(repositorio);
  const mascotas = new ServicioMascotas({ repositorio, petcare: new PetCareApiSimulada() });
  await new App({ repositorio, autenticacion, catalogo, mascotas, reservas, reportes, notificadorCorreo }).iniciar();
}

arrancar().catch((error) => {
  document.querySelector('#app').innerHTML = '<div class="card"><h1>No se pudo iniciar la aplicación</h1><p class="muted">Recarga la página. Si el problema sigue, borra los datos del sitio en el navegador</p></div>';
  console.error(error);
});
