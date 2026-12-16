/**
 * hash.js - Utilidad compartida para cifrar contraseñas.
 *
 * Genera el hash SHA-256 (en hexadecimal) de un texto con la API Web Crypto.
 * Solo está disponible en contextos seguros: abre el proyecto desde
 * http://localhost o http://127.0.0.1 (no desde la IP de tu red).
 */

export async function generarHashSHA256(valor) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
        throw new Error('La API Web Crypto no está disponible. Abre el proyecto mediante localhost o HTTPS.');
    }

    const datos = new TextEncoder().encode(valor);
    const resumen = await crypto.subtle.digest('SHA-256', datos);

    return Array.from(new Uint8Array(resumen), (byte) =>
        byte.toString(16).padStart(2, '0')
    ).join('');
}
