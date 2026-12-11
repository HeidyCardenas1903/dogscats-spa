# Seguridad

## Medidas aplicadas

- **Contraseñas.** No se guardan. Se guarda un hash calculado con PBKDF2 (SHA-256, 600.000 iteraciones, como recomienda OWASP) y una sal aleatoria de 16 bytes distinta para cada usuario. Un hash no se puede revertir; para validar se recalcula y se compara en tiempo constante. Las claves creadas con versiones anteriores se actualizan solas al iniciar sesión
- **Política de contraseñas.** Entre 8 y 64 caracteres, con mayúscula, minúscula y número
- **Fuerza bruta.** Después de cinco intentos fallidos con un mismo correo en 15 minutos, ese correo queda bloqueado 5 minutos
- **Enumeración de usuarios.** El mensaje de error es el mismo para correo o contraseña incorrectos, y el tiempo de respuesta también
- **Sesión.** Vence después de 30 minutos sin uso y no guarda el hash ni la sal
- **Control de acceso.** Cada rol solo entra a sus pantallas; el registro abierto crea únicamente cuentas de cliente
- **XSS.** Todo texto ingresado por el usuario se escapa antes de mostrarse y los campos tienen longitud máxima
- **Política de seguridad de contenido (CSP).** Solo se ejecutan scripts propios del sitio y solo se permite conectarse con el servicio de correo. No se envía la dirección de origen a otros sitios
- **Inyección en CSV.** El reporte descargable neutraliza celdas que empiezan con =, +, - o @
- **Secretos.** El repositorio solo contiene la clave pública de EmailJS, diseñada para usarse en el navegador. No hay contraseñas, tokens ni claves privadas
- **Correos.** Solo se envían a la dirección que el propio usuario registra para recibir avisos. La plantilla no guarda los datos enviados
- **Datos personales.** Tratamiento conforme a la Ley 1581 de 2012. Sin rastreadores ni publicidad
- **Pruebas.** Cada cambio ejecuta las pruebas automáticas en GitHub Actions con permisos de solo lectura

## Limitaciones conocidas

- La aplicación no tiene servidor: los datos, el hash y el control de roles viven en el navegador de cada persona. Una versión con backend movería estas validaciones al servidor

## Reportar un problema

Abre un issue en este repositorio
