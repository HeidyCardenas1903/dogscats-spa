/**
 * Configuración pública del sistema.
 * La "Public Key" de EmailJS está diseñada para usarse en el navegador; no es una contraseña.
 * El plan gratuito de EmailJS limita los envíos a 200 por mes y la plantilla no guarda los datos enviados.
 */
export const CONFIG = {
  emailjs: {
    serviceId: 'service_dogscats',
    templateId: 'template_nxthrb6',
    publicKey: 'WRKxb1WBnY36Fgf5J',
  },
  dominiosFicticios: ['@dogscats.co', '@example.com', '@example.org', '@example.net'],
};
