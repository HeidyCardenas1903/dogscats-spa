<p align="center"><img src="img/logo.png" alt="DogsCats Spa" width="220"></p>

# DogsCats Spa

Sistema web para gestionar las citas y reservas de un spa y centro de estética para mascotas, programado con JavaScript orientado a objetos. Versión 2.1

## Propósito

Muchos spas de mascotas agendan por llamada, WhatsApp o cuaderno, lo que genera citas cruzadas, inasistencias y falta de información sobre la mascota antes del servicio. DogsCats Spa propone una agenda en línea que evita las dobles reservas y consulta la ficha de cada mascota desde la plataforma PetCare

## Funcionalidades

| Módulo | Qué hace |
|---|---|
| Autenticación y roles | Inicio de sesión con tres roles (cliente, groomer y administrador) y registro abierto solo para clientes |
| Mascotas | El cliente registra sus mascotas con raza, tamaño, alergias y observaciones. Si tiene cuenta en PetCare, también aparecen las de allá |
| Catálogo de servicios | Crear, editar, activar y desactivar servicios con duración, precio y tamaños |
| Disponibilidad | Horario de atención, días no laborables y turnos de cada groomer |
| Reservas | Solo ofrece franjas libres y rechaza una reserva si otra persona ocupó la franja antes |
| Gestión de citas | Confirmar, reprogramar, cancelar y registrar inasistencias, con reglas de cambio de estado |
| Agenda del groomer | Citas con la ficha y alertas de alergias, y registro del servicio realizado |
| Historial | El cliente consulta los servicios realizados a cada mascota con las observaciones del groomer |
| Notificaciones | Aviso en la aplicación y correo real al correo que el cliente defina (EmailJS) |
| Reportes | Indicadores de citas, tiempo que tarda cada reserva y encuesta de usabilidad SUS |

## Estructura del código

```
index.html                    Página principal
css/styles.css                Estilos y diseño adaptable
js/main.js                    Punto de entrada: crea los objetos y arranca la aplicación
js/config.js                  Configuración pública del envío de correos
js/modelo/                    Clases del dominio
  Usuario.js                  Usuario (abstracta), Cliente, Groomer, Administrador
  Mascota.js                  Mascota consultada en PetCare
  Servicio.js                 Servicio del catálogo
  Horario.js                  Horario, días no laborables y turnos
  Cita.js                     Cita y sus estados
  Notificacion.js             Aviso enviado a un usuario
  MedicionReserva.js          Medición del tiempo de reserva y cronómetro
  EncuestaSUS.js              Encuesta de usabilidad SUS y su puntaje
js/servicios/                 Lógica de negocio e integración
  Repositorio.js              Guarda y carga los objetos
  ControlIntentos.js          Bloqueo temporal por intentos fallidos de inicio de sesión
  ServicioMascotas.js         Registro y consulta de mascotas
  Seguridad.js                Hash de contraseñas con sal (PBKDF2) y política de contraseñas
  PetCareApi.js               Contrato con PetCare y su implementación simulada
  Notificador.js              Notificador interno, por correo y compuesto
  ServicioAutenticacion.js    Sesión, inicio de sesión y registro
  ServicioCatalogo.js         Catálogo de servicios
  ServicioReservas.js         Disponibilidad, reservas, estados e historial
  ServicioReportes.js         Indicadores y mediciones
js/ui/                        Interfaz
  App.js                      Navegación y control de acceso por rol
  Vista.js                    Clase base de las pantallas
  VistasPublicas.js           Inicio de sesión y registro
  VistasCliente.js            Pantallas del cliente
  VistasPersonal.js           Pantallas del groomer y del administrador
tests/                        Pruebas unitarias del modelo y de los servicios
.github/workflows/            Ejecución automática de las pruebas en cada cambio
img/                          Logo, ícono y favicon
CHANGELOG.md                  Historial de versiones
docs/                         Documentación del proyecto
```

## Tecnologías

HTML5, CSS3 y JavaScript (ES2022) con clases y módulos, sin dependencias externas. Envío de correos con EmailJS. Pruebas unitarias con el ejecutor de pruebas nativo de Node.js y GitHub Actions

## Datos

Los datos se guardan en el navegador de cada persona y se tratan conforme a la Ley 1581 de 2012. Las cuentas iniciales del sistema usan datos ficticios. Ver [SECURITY.md](SECURITY.md)
