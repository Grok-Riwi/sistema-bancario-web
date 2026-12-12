import { obtenerSesion } from './session.js';

const saludo = document.getElementById('saludo-usuario');

function obtenerPrimerNombre(usuario) {
    if (!usuario || typeof usuario.nombre !== 'string') {
        return '';
    }

    return usuario.nombre.trim().split(/\s+/)[0];
}

export function mostrarSaludo() {
    if (!saludo) {
        return;
    }

    const nombre = obtenerPrimerNombre(obtenerSesion());
    saludo.textContent = nombre ? `¡Hola, ${nombre}! 👋` : '¡Hola! 👋';
}

mostrarSaludo();
