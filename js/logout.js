/**
 * logout.js - Cierre de sesión con confirmación (GROK-11 y GROK-12)
 *
 * Requiere SweetAlert2 cargado antes en el HTML (global `Swal`).
 * El botón debe tener id="btn-logout" o class="btn-logout".
 *
 * Si este archivo no llegara a cargar (ruta mala, caché, red), el enlace del
 * dashboard apunta a `login.html?cerrar=1`, y el login cierra la sesión por su
 * cuenta (ver pages/login.html). Así el usuario nunca queda atrapado.
 */

import { cerrarSesionStorage } from './session.js';

const RUTA_LOGIN = new URL('../pages/login.html', import.meta.url).href;
const SELECTOR_LOGOUT = '#btn-logout, .btn-logout';

const TITULO = '¿Cerrar sesión?';
const TEXTO = 'Tendrás que volver a iniciar sesión para acceder a tu cuenta.';

// Evita abrir dos diálogos si el usuario hace doble clic.
let confirmando = false;

/**
 * Lógica de cierre: borra la sesión y reemplaza la vista por el login.
 * No depende de ningún botón ni evento.
 */
export function ejecutarCierreSesion() {
    cerrarSesionStorage();
    window.location.replace(RUTA_LOGIN);
}

/**
 * Diálogo nativo del navegador. Se usa si SweetAlert2 no cargó o falló,
 * para no bloquear nunca la salida.
 */
function confirmarConDialogoNativo() {
    return window.confirm(`${TITULO}\n${TEXTO}`);
}

/**
 * Pide confirmación al usuario.
 *
 * @returns {Promise<boolean>} `true` solo si confirma.
 */
async function confirmarCierreSesion() {
    if (!window.Swal) {
        return confirmarConDialogoNativo();
    }

    try {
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
    } catch (error) {
        console.error('[logout] SweetAlert2 falló, se usa el diálogo nativo:', error);
        return confirmarConDialogoNativo();
    }
}

async function manejarClicLogout(evento) {
    // Debe llamarse antes de cualquier `await`, o el enlace navegaría
    // al login con la sesión todavía activa.
    evento.preventDefault();

    if (confirmando) {
        return;
    }

    confirmando = true;

    try {
        if (await confirmarCierreSesion()) {
            ejecutarCierreSesion();
        }
    } finally {
        confirmando = false;
    }
}

// Delegación de eventos: funciona aunque el botón se agregue o cambie después.
// Si la página no tiene botón, simplemente nunca se activa.
document.addEventListener('click', (evento) => {
    if (evento.target instanceof Element && evento.target.closest(SELECTOR_LOGOUT)) {
        manejarClicLogout(evento);
    }
});
