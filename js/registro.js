const form = document.getElementById('form-registro');
const fecha = document.getElementById('fecha-nacimiento');
const password = document.getElementById('password');
const confirmar = document.getElementById('confirmar-password');
 
const EDAD_MINIMA = 18;
const dosDigitos = (n) => String(n).padStart(2, '0');
const hoy = new Date();
fecha.max = `${hoy.getFullYear()}-${dosDigitos(hoy.getMonth() + 1)}-${dosDigitos(hoy.getDate())}`;
if (!fecha.min) {
    fecha.min = `${hoy.getFullYear() - 120}-01-01`;
}

function calcularEdad(fechaNacimiento) {
    const [anio, mes, dia] = fechaNacimiento.split('-').map(Number);
    const actual = new Date();
    let edad = actual.getFullYear() - anio;
    const mesActual = actual.getMonth() + 1;

    if (mesActual < mes || (mesActual === mes && actual.getDate() < dia)) {
        edad--;
    }

    return edad;
}

const terminos = document.getElementById('terms');

const reglas = {
    nombre: (v) => /^\p{L}[\p{L}\p{M}' -]{2,}$/u.test(v.trim()) ? '' : 'Escribe tu nombre usando solo letras (mínimo 3).',
    documento: (v) => /^\d{6,10}$/.test(v) ? '' : 'El documento debe tener entre 6 y 10 números.',
    'fecha-nacimiento': (v) => v >= fecha.min && v <= fecha.max ? '' : 'Ingresa una fecha de nacimiento válida.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Ingresa un correo válido, como correo@ejemplo.com.',
    telefono: (v) => /^(\+?57)?3\d{9}$/.test(v.replace(/\s/g, '')) ? '' : 'Ingresa un celular de 10 números que empiece por 3.',
    password: (v) => /^(?=.*\p{L})(?=.*\d).{8,}$/u.test(v) ? '' : 'Usa mínimo 8 caracteres, con letras y números.',
    'confirmar-password': (v) => v === password.value ? '' : 'Las contraseñas no coinciden.',
    terms: () => terminos.checked ? '' : 'Debes aceptar los términos y condiciones.'
};

function validarCampo(id) {
    const campo = document.getElementById(id);
    const vacio = campo.value.trim() === '' && id !== 'terms';
    const mensaje = vacio ? 'Este campo es obligatorio.' : reglas[id](campo.value);
    const contenedor = id === 'terms' ? campo.parentElement : campo;
    let error = document.getElementById(`error-${id}`);

    if (!error) {
        error = document.createElement('p');
        error.id = `error-${id}`;
        error.className = 'text-xs text-red-600 mt-1';
        contenedor.after(error);
        campo.setAttribute('aria-describedby', error.id);
    }

    error.textContent = mensaje;
    campo.setAttribute('aria-invalid', String(mensaje !== ''));
    campo.style.borderColor = mensaje ? '#dc2626' : '';
    return mensaje === '';
}

form.noValidate = true;

Object.keys(reglas).forEach((id) => {
    const campo = document.getElementById(id);
    campo.addEventListener(id === 'terms' ? 'change' : 'blur', () => validarCampo(id));
    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true') validarCampo(id);
    });
});

password.addEventListener('input', () => {
    if (confirmar.value) validarCampo('confirmar-password');
});

const textoEdad = document.createElement('p');
textoEdad.className = 'text-xs text-gray-500 mt-1';
textoEdad.setAttribute('aria-live', 'polite');
fecha.after(textoEdad);

function mostrarEdad() {
    const esValida = fecha.value >= fecha.min && fecha.value <= fecha.max;
    const edad = esValida ? calcularEdad(fecha.value) : null;
    textoEdad.textContent = esValida ? `Edad: ${edad} ${edad === 1 ? 'año' : 'años'}` : '';
}

fecha.addEventListener('input', mostrarEdad);
mostrarEdad();

form.addEventListener('submit', async (event) => {
form.addEventListener('submit', (event) => {
    event.preventDefault();

    const invalidos = Object.keys(reglas).filter((id) => !validarCampo(id));

    if (invalidos.length > 0) {
        document.getElementById(invalidos[0]).focus();
        return;
    }

    if (calcularEdad(fecha.value) < EDAD_MINIMA) {
        Swal.fire({
            icon: 'info',
            title: 'No es posible crear la cuenta',
            text: 'Debes ser mayor de 18 años. Acércate a la oficina más cercana para recibir asesoría.',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#6c35de'
        });
        return;
    }

    const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
    const emailIngresado = document.getElementById('email').value.trim().toLowerCase();
    const docIngresado = document.getElementById('documento').value.trim();

    if (usuarios.some((u) => u.email === emailIngresado || u.documento === docIngresado)) {
        Swal.fire({
            icon: 'error',
            title: 'Usuario ya registrado',
            text: 'El correo electrónico o documento ya tiene una cuenta activa.',
            confirmButtonColor: '#6c35de'
        });
        return;
    }

    const nuevoUsuario = {
        id: Date.now(),
        nombre: document.getElementById('nombre').value.trim(),
        documento: docIngresado,
        fechaNacimiento: fecha.value,
        email: emailIngresado,
        telefono: document.getElementById('telefono').value.trim(),
        password: password.value,
        cuentas: [
            { tipo: 'Cuenta principal', nombre: 'Cuenta de ahorros', numero: '4821', saldo: 1000000 },
            { tipo: 'Cuenta secundaria', nombre: 'Cuenta de ahorros', numero: '7291', saldo: 0 },
            { tipo: 'Cuenta de gastos', nombre: 'Cuenta de uso diario', numero: '1932', saldo: 0 }
        ],
        movimientos: []
    };

    usuarios.push(nuevoUsuario);
    localStorage.setItem('usuarios', JSON.stringify(usuarios));

    Swal.fire({
        icon: 'success',
        title: '¡Cuenta creada!',
        text: 'Ahora puedes iniciar sesión con tus datos.',
        confirmButtonColor: '#6c35de'
    }).then(() => {
        window.location.href = form.getAttribute('action') || 'login.html';
    });
});
