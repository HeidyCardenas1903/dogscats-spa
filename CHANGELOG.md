# Historial de versiones

## 2.1 (diciembre de 2026)

- El sistema abre directamente en el inicio de sesión
- Los clientes registran sus propias mascotas, además de las que llegan de PetCare
- Contraseñas protegidas con PBKDF2 de 600.000 iteraciones; las anteriores se actualizan solas al iniciar sesión
- Bloqueo temporal después de cinco intentos fallidos de inicio de sesión
- La sesión vence después de 30 minutos sin uso
- Política de contraseñas con mayúscula, minúscula y número
- El reporte CSV neutraliza fórmulas de hoja de cálculo
- La encuesta SUS explica la escala antes de responder

## 2.0 (diciembre de 2026)

- Código reescrito con clases de JavaScript en tres capas
- Envío real de correos con EmailJS
- Historial de servicios para el cliente
- Medición del tiempo de reserva y encuesta SUS
- Corrección de la doble reserva entre pestañas
- Pruebas unitarias automáticas en GitHub Actions

## 1.0 (noviembre de 2026)

- Primera versión funcional evaluada con nueve historias de usuario
