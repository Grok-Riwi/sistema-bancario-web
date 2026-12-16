/**
 * mensajes.js - Aviso de éxito o error dentro de un formulario.
 *
 * El contenedor es un <div class="hidden ..."> que se muestra con el texto
 * y los colores del tipo de mensaje (verde = éxito, rojo = error).
 */

const CLASES_EXITO = ['bg-green-50', 'text-green-700', 'border', 'border-green-200'];
const CLASES_ERROR = ['bg-red-50', 'text-red-700', 'border', 'border-red-200'];

export function mostrarMensaje(contenedor, texto, esError = false) {
    if (!contenedor) return;

    contenedor.textContent = texto;
    contenedor.classList.remove('hidden', ...CLASES_EXITO, ...CLASES_ERROR);
    contenedor.classList.add(...(esError ? CLASES_ERROR : CLASES_EXITO));
}

export function ocultarMensaje(contenedor) {
    if (!contenedor) return;

    contenedor.textContent = '';
    contenedor.classList.add('hidden');
}
