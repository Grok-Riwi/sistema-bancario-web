/**
 * routeGuard.js - Protección de rutas (GROK-10)
 *
 * Es protección de INTERFAZ: evita que se muestre una vista a quien no
 * corresponde, pero no reemplaza la autorización en un servidor.
 *
 * Las vistas privadas deben empezar ocultas (ver README-GROK-10.md).
 */

import { estaAutenticado } from './session.js';

// Se resuelven desde la ubicación de este archivo (js/), así funcionan
// aunque el proyecto esté publicado en una subcarpeta.
const RUTA_LOGIN = new URL('../pages/login.html', import.meta.url).href;
const RUTA_PRIVADA = new URL('../pages/dashboard.html', import.meta.url).href;

const CLASE_OCULTA = 'ruta-protegida';

/**
 * Ejecuta la validación ahora y la repite cuando la sesión pudo haber cambiado.
 */
function vigilar(validar) {
    // La página se recuperó del historial sin volver a ejecutar sus scripts.
    window.addEventListener('pageshow', (evento) => {
        if (evento.persisted) validar();
    });

    // La sesión cambió en otra pestaña.
    window.addEventListener('storage', validar);

    validar();
}

/**
 * Para vistas privadas: muestra la página solo si hay sesión.
 * Si no la hay, la mantiene oculta y redirige al login.
 *
 * @returns {boolean} `true` si el usuario puede ver la página.
 */
export function protegerRuta() {
    const raiz = document.documentElement;

    // Oculta la página al salir, para que no reaparezca visible desde el historial.
    window.addEventListener('pagehide', () => raiz.classList.add(CLASE_OCULTA));

    vigilar(() => {
        const autorizado = estaAutenticado();

        raiz.classList.toggle(CLASE_OCULTA, !autorizado);

        if (!autorizado) {
            window.location.replace(RUTA_LOGIN);
        }
    });

    return estaAutenticado();
}

/**
 * Para login y registro: si ya hay sesión, envía a la vista principal.
 */
export function redirigirSiAutenticado() {
    vigilar(() => {
        if (estaAutenticado()) {
            window.location.replace(RUTA_PRIVADA);
        }
    });
}
