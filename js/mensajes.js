/** Utilidades compartidas para mostrar mensajes accesibles en formularios. */
export function mostrarMensaje(contenedor, texto, esError = false) {
    if (!contenedor) return;

    contenedor.textContent = texto;
    contenedor.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'border-red-200', 'bg-green-50', 'text-green-700', 'border-green-200');
    contenedor.classList.add('border');

    if (esError) {
        contenedor.classList.add('bg-red-50', 'text-red-700', 'border-red-200');
        contenedor.setAttribute('role', 'alert');
    } else {
        contenedor.classList.add('bg-green-50', 'text-green-700', 'border-green-200');
        contenedor.setAttribute('role', 'status');
    }
}

export function ocultarMensaje(contenedor) {
    if (!contenedor) return;
    contenedor.classList.add('hidden');
    contenedor.textContent = '';
    contenedor.removeAttribute('role');
}
