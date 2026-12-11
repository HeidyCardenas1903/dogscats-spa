/**
 * Protección de contraseñas con una función de derivación de claves (PBKDF2 + SHA-256).
 * Importante: esto es un HASH con sal, no un cifrado. Un hash no se puede revertir para
 * obtener la contraseña; para validar se vuelve a calcular con la misma sal y se compara.
 */
export class Seguridad {
  static ITERACIONES = 100000;
  static #codificador = new TextEncoder();

  static #aHex(buffer) { return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join(''); }
  static #desdeHex(hex) { return new Uint8Array(hex.match(/.{2}/g).map(h => parseInt(h, 16))); }

  /** Genera una sal aleatoria de 16 bytes, distinta para cada usuario */
  static generarSal() { return Seguridad.#aHex(crypto.getRandomValues(new Uint8Array(16))); }

  static async calcularHash(clave, salHex) {
    const material = await crypto.subtle.importKey('raw', Seguridad.#codificador.encode(clave), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: Seguridad.#desdeHex(salHex), iterations: Seguridad.ITERACIONES }, material, 256);
    return Seguridad.#aHex(bits);
  }

  /** Crea las credenciales que se guardan: nunca la contraseña, solo el hash y su sal */
  static async protegerClave(clave) {
    const sal = Seguridad.generarSal();
    return { sal, claveHash: await Seguridad.calcularHash(clave, sal) };
  }

  /** Compara en tiempo constante para no dar pistas por la duración de la comparación */
  static async verificar(clave, { claveHash, sal }) {
    const calculado = await Seguridad.calcularHash(clave, sal);
    if (calculado.length !== claveHash.length) return false;
    let diferencia = 0;
    for (let i = 0; i < calculado.length; i++) diferencia |= calculado.charCodeAt(i) ^ claveHash.charCodeAt(i);
    return diferencia === 0;
  }

  static validarFortaleza(clave) {
    if (!clave || clave.length < 8 || !/\d/.test(clave) || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(clave)) {
      throw new Error('La contraseña debe tener mínimo 8 caracteres, con letras y al menos un número');
    }
  }

  /** Escapa texto antes de insertarlo en el HTML (prevención de XSS) */
  static escapar(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
}
