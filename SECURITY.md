# Seguridad

Este repositorio contiene un prototipo académico. No es un sistema en producción

## Medidas aplicadas

- Los datos de demostración son ficticios y se guardan solo en el navegador de quien usa la aplicación
- Las contraseñas no se guardan: se guarda un hash calculado con PBKDF2 (SHA-256, 100.000 iteraciones) y una sal aleatoria distinta para cada usuario. Un hash no se puede revertir; para validar se recalcula y se compara
- Política de seguridad de contenido (CSP): solo se ejecutan scripts propios del sitio y solo se permite conectarse con el servicio de correo
- Todo texto ingresado por el usuario se escapa antes de mostrarse, para prevenir XSS
- Los correos solo se envían a la dirección que el propio usuario registra para recibir avisos; las cuentas de demostración no reciben correos
- La clave de EmailJS incluida es la pública, diseñada para usarse en el navegador. El plan gratuito limita los envíos a 200 por mes y la plantilla no guarda los datos enviados
- Sin rastreadores ni publicidad

## Limitaciones conocidas

- La validación de roles y el hash se hacen en el navegador. En una versión con servidor se harían en el backend

## Reportar un problema

Abre un issue en este repositorio
