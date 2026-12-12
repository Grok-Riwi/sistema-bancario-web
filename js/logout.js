/**
 * logout.js - Cierre de sesión con confirmación (GROK-11 y GROK-12)
 *
 * Requiere SweetAlert2 cargado antes en el HTML (global `Swal`).
 * El botón debe tener id="btn-logout" o class="btn-logout".
 */

import { cerrarSesionStorage } from './session.js';

const RUTA_LOGIN = new URL('../pages/login.html', import.meta.url).href;
const SELECTOR_LOGOUT = '#btn-logout, .btn-logout';

const TITULO = '¿Cerrar sesión?';
const TEXTO = 'Tendrás que volver a iniciar sesión para acceder a tu cuenta.';

/**
 * Lógica de cierre: borra la sesión y reemplaza la vista por el login.
 * No depende de ningún botón ni evento.
 */
export function ejecutarCierreSesion() {
    cerrarSesionStorage();
    window.location.replace(RUTA_LOGIN);
}

/**
 * Pide confirmación al usuario.
 *
 * @returns {Promise<boolean>} `true` solo si confirma.
 */
async function confirmarCierreSesion() {
    // Si el CDN no cargó, se usa el diálogo nativo para no bloquear la salida.
    if (!window.Swal) {
        return window.confirm(`${TITULO}\n${TEXTO}`);
    }

    const resultado = await window.Swal.fire({
        title: TITULO,
        text: TEXTO,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, cerrar sesión',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#6c35de',
        reverseButtons: true,
        // Evita que un Enter accidental cierre la sesión.
        focusCancel: true
    });

    return resultado.isConfirmed;
}

async function manejarClicLogout(evento) {
    // Debe llamarse antes de cualquier `await`, o el enlace navegaría.
    evento.preventDefault();

    if (await confirmarCierreSesion()) {
        ejecutarCierreSesion();
    }
}

// Si la página no tiene botón, la lista está vacía y no ocurre nada.
document.querySelectorAll(SELECTOR_LOGOUT).forEach((boton) => {
    boton.addEventListener('click', manejarClicLogout);
});
