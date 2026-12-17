import { guardarSesion } from './session.js';
import { generarHashSHA256 } from './hash.js';

const form = document.getElementById('form-login');
const email = document.getElementById('email');
const password = document.getElementById('password');
const remember = document.getElementById('remember');
const botonSubmit = form ? form.querySelector('button[type="submit"]') : null;

const API_USUARIOS = 'http://localhost:3000/usuarios';
const CLAVE_CORREO = 'nova_login_email';
const LONGITUD_MINIMA_PASSWORD = 8;

const reglas = {
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Ingresa un correo válido, como correo@ejemplo.com.',
    password: (v) => v.length >= LONGITUD_MINIMA_PASSWORD ? '' : `La contraseña debe tener mínimo ${LONGITUD_MINIMA_PASSWORD} caracteres.`
};

function mostrarAlertaLogin(mensaje) {
    if (!form || !botonSubmit) return;

    let alerta = document.getElementById('alerta-login');

    if (!alerta) {
        alerta = document.createElement('div');
        alerta.id = 'alerta-login';
        alerta.setAttribute('role', 'alert');
        alerta.className = 'p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium';
        botonSubmit.before(alerta);
    }

    alerta.textContent = mensaje;
    alerta.classList.remove('hidden');
}

function ocultarAlertaLogin() {
    const alerta = document.getElementById('alerta-login');
    if (alerta) {
        alerta.classList.add('hidden');
        alerta.textContent = '';
    }
}

function validarCampo(id) {
    const campo = document.getElementById(id);
    if (!campo) return false;

    const vacio = campo.value.trim() === '';
    const mensaje = vacio ? 'Este campo es obligatorio.' : reglas[id](campo.value);
    let error = document.getElementById(`error-${id}`);

    if (!error) {
        error = document.createElement('p');
        error.id = `error-${id}`;
        error.className = 'text-xs text-red-600 mt-1';
        campo.after(error);
        campo.setAttribute('aria-describedby', error.id);
    }

    error.textContent = mensaje;
    campo.setAttribute('aria-invalid', String(mensaje !== ''));
    campo.style.borderColor = mensaje ? '#dc2626' : '';
    return mensaje === '';
}

async function verificarCredenciales(correoIngresado, passwordIngresada) {
    const respuesta = await fetch(API_USUARIOS);

    if (!respuesta.ok) {
        throw new Error(`Error al consultar usuarios (${respuesta.status})`);
    }

    const usuarios = await respuesta.json();
    const correoLimpio = correoIngresado.trim().toLowerCase();

    const usuarioPorCorreo = usuarios.find(
        (usuario) => (usuario.email || '').trim().toLowerCase() === correoLimpio
    );

    if (!usuarioPorCorreo) {
        return { ok: false, motivo: 'correo_no_existe' };
    }

    const passwordHash = await generarHashSHA256(passwordIngresada);

    if (usuarioPorCorreo.password !== passwordHash) {
        return { ok: false, motivo: 'password_incorrecta' };
    }

    return { ok: true, usuario: usuarioPorCorreo };
}

if (form && email && password && botonSubmit) {
    const correoGuardado = localStorage.getItem(CLAVE_CORREO);
    if (correoGuardado) {
        email.value = correoGuardado;
        if (remember) remember.checked = true;
    }

    form.noValidate = true;

    Object.keys(reglas).forEach((id) => {
        const campo = document.getElementById(id);
        if (!campo) return;

        campo.addEventListener('blur', () => validarCampo(id));
        campo.addEventListener('input', () => {
            ocultarAlertaLogin();
            if (campo.getAttribute('aria-invalid') === 'true') validarCampo(id);
        });
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        ocultarAlertaLogin();

        const invalidos = Object.keys(reglas).filter((id) => !validarCampo(id));

        if (invalidos.length > 0) {
            const primerInvalido = document.getElementById(invalidos[0]);
            if (primerInvalido) primerInvalido.focus();
            return;
        }

        const textoOriginalBoton = botonSubmit.textContent;
        botonSubmit.disabled = true;
        botonSubmit.textContent = 'Verificando...';

        try {
            const resultado = await verificarCredenciales(email.value, password.value);

            if (!resultado.ok) {
                if (resultado.motivo === 'correo_no_existe') {
                    mostrarAlertaLogin('No encontramos ninguna cuenta registrada con este correo electrónico.');
                    email.focus();
                } else {
                    mostrarAlertaLogin('La contraseña ingresada es incorrecta. Inténtalo de nuevo.');
                    password.value = '';
                    password.focus();
                }
                return;
            }

            if (remember && remember.checked) {
                localStorage.setItem(CLAVE_CORREO, email.value.trim());
            } else {
                localStorage.removeItem(CLAVE_CORREO);
            }

            const sesionGuardada = guardarSesion({
                id: resultado.usuario.id,
                nombre: resultado.usuario.nombre,
                email: resultado.usuario.email
            });

            if (!sesionGuardada) {
                mostrarAlertaLogin('No pudimos iniciar tu sesión en este navegador. Revisa que permita guardar datos del sitio.');
                return;
            }

            const destino = form.getAttribute('action') || 'dashboard.html';
            window.location.replace(destino);
        } catch (error) {
            console.error('Error al verificar credenciales:', error);
            mostrarAlertaLogin(error.message.includes('Web Crypto')
                ? error.message
                : 'No pudimos conectarnos con el servidor. Verifica que JSON Server esté activo.');
        } finally {
            botonSubmit.disabled = false;
            botonSubmit.textContent = textoOriginalBoton;
        }
    });
}