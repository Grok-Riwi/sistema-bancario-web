/**
 * perfil.js - Secciones "Mi perfil" y "Seguridad" del dashboard.
 *
 *  - Perfil: muestra los datos del cliente (solo lectura).
 *  - Seguridad: cambio de contraseña. Se verifica la contraseña actual y
 *    la nueva se guarda como hash SHA-256, igual que en el registro.
 */

import { obtenerSesion } from './session.js';
import { generarHashSHA256 } from './hash.js';
import { mostrarMensaje, ocultarMensaje } from './mensajes.js';

const API_USUARIOS = 'http://localhost:3000/usuarios';

const formPassword = document.getElementById('form-password');
const inputActual = document.getElementById('password-actual');
const inputNueva = document.getElementById('password-nueva');
const inputConfirmar = document.getElementById('password-confirmar');
const contenedorMensaje = document.getElementById('password-mensaje');
const botonCambiar = document.getElementById('btn-cambiar-password');

const CAMPOS_PERFIL = {
    'perfil-nombre': (u) => u.nombre,
    'perfil-documento': (u) => u.documento,
    'perfil-email': (u) => u.email,
    'perfil-telefono': (u) => u.telefono,
    'perfil-nacimiento': (u) => formatearFecha(u.fechaNacimiento),
    'perfil-desde': (u) => formatearFecha(u.creadoEn)
};

/** Mismo criterio que el registro: mínimo 8 caracteres, con letras y números. */
const REGLA_PASSWORD = /^(?=.*\p{L})(?=.*\d).{8,}$/u;

function formatearFecha(valor) {
    if (!valor) return '—';

    // "1999-05-20" se lee como fecha local para que no cambie de día por la zona horaria.
    const texto = String(valor);
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(texto) ? new Date(`${texto}T00:00:00`) : new Date(texto);

    if (Number.isNaN(fecha.getTime())) return '—';

    return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
}

async function obtenerUsuario(id) {
    const respuesta = await fetch(`${API_USUARIOS}/${encodeURIComponent(id)}`);

    if (!respuesta.ok) {
        throw new Error(`No se pudo consultar el usuario (${respuesta.status})`);
    }

    return respuesta.json();
}

async function mostrarPerfil() {
    const sesion = obtenerSesion();
    if (!sesion || !sesion.id) return;

    try {
        const usuario = await obtenerUsuario(sesion.id);

        Object.entries(CAMPOS_PERFIL).forEach(([id, obtener]) => {
            const elemento = document.getElementById(id);
            if (elemento) {
                elemento.textContent = obtener(usuario) || '—';
            }
        });
    } catch (error) {
        console.error('Error al cargar el perfil:', error);
    }
}

async function cambiarPassword(evento) {
    evento.preventDefault();
    ocultarMensaje(contenedorMensaje);

    const sesion = obtenerSesion();
    if (!sesion || !sesion.id) {
        mostrarMensaje(contenedorMensaje, 'No hay una sesión activa válida.', true);
        return;
    }

    const actual = inputActual.value;
    const nueva = inputNueva.value;

    if (!REGLA_PASSWORD.test(nueva)) {
        mostrarMensaje(contenedorMensaje, 'La nueva contraseña debe tener mínimo 8 caracteres, con letras y números.', true);
        inputNueva.focus();
        return;
    }

    if (nueva !== inputConfirmar.value) {
        mostrarMensaje(contenedorMensaje, 'La confirmación no coincide con la nueva contraseña.', true);
        inputConfirmar.focus();
        return;
    }

    if (nueva === actual) {
        mostrarMensaje(contenedorMensaje, 'La nueva contraseña debe ser distinta a la actual.', true);
        inputNueva.focus();
        return;
    }

    botonCambiar.disabled = true;

    try {
        const usuario = await obtenerUsuario(sesion.id);

        if (usuario.password !== await generarHashSHA256(actual)) {
            mostrarMensaje(contenedorMensaje, 'La contraseña actual es incorrecta.', true);
            inputActual.focus();
            return;
        }

        const respuesta = await fetch(`${API_USUARIOS}/${encodeURIComponent(sesion.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: await generarHashSHA256(nueva) })
        });

        if (!respuesta.ok) {
            throw new Error(`No se pudo guardar la contraseña (${respuesta.status})`);
        }

        formPassword.reset();
        mostrarMensaje(contenedorMensaje, 'Contraseña actualizada correctamente. Úsala la próxima vez que inicies sesión.');
    } catch (error) {
        console.error('Error al cambiar la contraseña:', error);
        mostrarMensaje(
            contenedorMensaje,
            error.message.includes('Web Crypto')
                ? error.message
                : 'No se pudo actualizar la contraseña. Verifica que json-server esté activo.',
            true
        );
    } finally {
        botonCambiar.disabled = false;
    }
}

mostrarPerfil();

if (formPassword && inputActual && inputNueva && inputConfirmar && botonCambiar) {
    formPassword.addEventListener('submit', cambiarPassword);
}
