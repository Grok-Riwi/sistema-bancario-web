import { obtenerSesion } from './session.js';

const saludo = document.getElementById('saludo-usuario');
const nombreCompleto = document.getElementById('nombre-usuario');
const iniciales = document.getElementById('iniciales-usuario');
const fechaActual = document.getElementById('fecha-actual');

function obtenerNombre(usuario) {
    if (!usuario || typeof usuario.nombre !== 'string') {
        return '';
    }

    return usuario.nombre.trim().replace(/\s+/g, ' ');
}

function obtenerPrimerNombre(usuario) {
    return obtenerNombre(usuario).split(' ')[0];
}

function obtenerIniciales(usuario) {
    const letras = obtenerNombre(usuario)
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((palabra) => palabra[0]);

    return letras.join('').toUpperCase();
}

export function mostrarSaludo() {
    const usuario = obtenerSesion();
    const nombre = obtenerPrimerNombre(usuario);

    if (saludo) {
        saludo.textContent = nombre ? `¡Hola, ${nombre}! 👋` : '¡Hola! 👋';
    }

    if (nombreCompleto && obtenerNombre(usuario)) {
        nombreCompleto.textContent = obtenerNombre(usuario);
    }

    if (iniciales && obtenerIniciales(usuario)) {
        iniciales.textContent = obtenerIniciales(usuario);
    }
}

export function mostrarFecha() {
    if (!fechaActual) {
        return;
    }

    const texto = new Date().toLocaleDateString('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    });

    fechaActual.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
}

mostrarSaludo();
mostrarFecha();
