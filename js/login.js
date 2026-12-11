const form = document.getElementById('form-login');
const email = document.getElementById('email');
const password = document.getElementById('password');
const remember = document.getElementById('remember');

const CLAVE_CORREO = 'nova_login_email';
const LONGITUD_MINIMA_PASSWORD = 8;

const reglas = {
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Ingresa un correo válido, como correo@ejemplo.com.',
    password: (v) => v.length >= LONGITUD_MINIMA_PASSWORD ? '' : `La contraseña debe tener mínimo ${LONGITUD_MINIMA_PASSWORD} caracteres.`
};

function validarCampo(id) {
    const campo = document.getElementById(id);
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

const correoGuardado = localStorage.getItem(CLAVE_CORREO);
if (correoGuardado) {
    email.value = correoGuardado;
    remember.checked = true;
}

form.noValidate = true;

Object.keys(reglas).forEach((id) => {
    const campo = document.getElementById(id);
    campo.addEventListener('blur', () => validarCampo(id));
    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true') validarCampo(id);
    });
});

form.addEventListener('submit', (event) => {
    event.preventDefault();

    const invalidos = Object.keys(reglas).filter((id) => !validarCampo(id));

    if (invalidos.length > 0) {
        document.getElementById(invalidos[0]).focus();
        return;
    }

    if (remember.checked) {
        localStorage.setItem(CLAVE_CORREO, email.value.trim());
    } else {
        localStorage.removeItem(CLAVE_CORREO);
    }

    window.location.href = form.getAttribute('action');
});