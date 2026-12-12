/**
 * session.js - Gestión de la sesión del usuario (GROK-9)
 *
 * Es el único módulo que debe leer o escribir la sesión en localStorage.
 *
 * IMPORTANTE: esto es una sesión del lado del cliente. Sirve para la interfaz,
 * pero NO es un mecanismo de seguridad: cualquiera puede editar localStorage.
 *
 * Prueba rápida con un mock (consola del navegador, sirviendo el proyecto por HTTP):
 *
 *   const sesion = await import('/js/session.js');
 *   sesion.guardarSesion({ id: 1, nombre: 'Carlos Rodríguez', email: 'carlos@ejemplo.com' });
 *   sesion.estaAutenticado();     // true
 *   sesion.obtenerSesion();       // { id: 1, nombre: 'Carlos Rodríguez', email: '...' }
 *   sesion.cerrarSesionStorage(); // true
 *   sesion.estaAutenticado();     // false
 */

const CLAVE_SESION = 'nova:sesion';

// Campos que nunca deben quedar guardados en el navegador.
const CAMPOS_SENSIBLES = ['password', 'confirmar_password', 'contrasena', 'contraseña'];

/**
 * Un usuario válido es un objeto (no un arreglo) con `id` o `email`.
 */
function esUsuarioValido(usuario) {
    if (typeof usuario !== 'object' || usuario === null || Array.isArray(usuario)) {
        return false;
    }

    const tieneId = Number.isFinite(usuario.id) ||
        (typeof usuario.id === 'string' && usuario.id.trim() !== '');
    const tieneEmail = typeof usuario.email === 'string' && usuario.email.trim() !== '';

    return tieneId || tieneEmail;
}

/**
 * Devuelve una copia del usuario sin campos sensibles (solo en el primer nivel).
 * No modifica el objeto original.
 */
function quitarCamposSensibles(usuario) {
    const copia = { ...usuario };

    for (const campo of CAMPOS_SENSIBLES) {
        delete copia[campo];
    }

    return copia;
}

/**
 * Guarda la sesión del usuario. Reemplaza la sesión anterior, si existía.
 *
 * @param {object} usuario Datos del usuario; requiere `id` o `email`.
 * @returns {boolean} `true` si se guardó, `false` si no fue posible.
 */
export function guardarSesion(usuario) {
    if (!esUsuarioValido(usuario)) {
        console.warn('[session] No se guardó: el usuario debe ser un objeto con "id" o "email".');
        return false;
    }

    try {
        const datos = JSON.stringify(quitarCamposSensibles(usuario));
        localStorage.setItem(CLAVE_SESION, datos);
        return true;
    } catch (error) {
        // Almacenamiento bloqueado o lleno, o datos no serializables.
        console.error('[session] No se pudo guardar la sesión:', error);
        return false;
    }
}

/**
 * Obtiene los datos del usuario activo.
 * Si lo guardado está corrupto, lo elimina.
 *
 * @returns {object|null} El usuario, o `null` si no hay una sesión válida.
 */
export function obtenerSesion() {
    let datos;

    try {
        datos = localStorage.getItem(CLAVE_SESION);
    } catch (error) {
        console.error('[session] No se pudo acceder al almacenamiento:', error);
        return null;
    }

    if (datos === null) {
        return null;
    }

    try {
        const usuario = JSON.parse(datos);

        if (esUsuarioValido(usuario)) {
            return usuario;
        }
    } catch (error) {
        console.warn('[session] La sesión guardada no es un JSON válido:', error);
    }

    cerrarSesionStorage();
    return null;
}

/**
 * Indica si hay una sesión activa y válida.
 *
 * @returns {boolean}
 */
export function estaAutenticado() {
    return obtenerSesion() !== null;
}

/**
 * Elimina la sesión guardada. No redirige: eso le corresponde a quien la llama.
 *
 * @returns {boolean} `true` si no hubo errores, `false` si el almacenamiento falló.
 */
export function cerrarSesionStorage() {
    try {
        localStorage.removeItem(CLAVE_SESION);
        return true;
    } catch (error) {
        console.error('[session] No se pudo eliminar la sesión:', error);
        return false;
    }
}
