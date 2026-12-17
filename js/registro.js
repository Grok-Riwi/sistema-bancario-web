import { generarHashSHA256 } from './hash.js';

const form = document.getElementById('form-registro');
const fecha = document.getElementById('fecha-nacimiento');
const password = document.getElementById('password');
const confirmar = document.getElementById('confirmar-password');

const API_USUARIOS = 'http://localhost:3000/usuarios';
const API_CUENTAS = 'http://localhost:3000/cuentas';
const EDAD_MINIMA = 18;
const PAGINA_EXITO = 'registro-exitoso.html';
const CLAVE_REGISTRO_EXITOSO = 'nova:registro-exitoso';
const VIGENCIA_MARCA_MS = 5000;
const botonSubmit = form.querySelector('button[type="submit"]');
const CUENTAS_INICIALES = [
    { tipo: 'Cuenta principal', nombre: 'Cuenta de ahorros', numero: '4821', saldo: 1000000 },
    { tipo: 'Cuenta secundaria', nombre: 'Cuenta de ahorros', numero: '7291', saldo: 0 },
    { tipo: 'Cuenta de gastos', nombre: 'Cuenta de uso diario', numero: '1932', saldo: 0 }
];
// Si la página se recargó justo después de crear la cuenta (por ejemplo, por
// Live Server al cambiar db.json), seguir hacia la página de éxito.
if (Date.now() - Number(sessionStorage.getItem(CLAVE_REGISTRO_EXITOSO)) < VIGENCIA_MARCA_MS) {
    window.location.replace(PAGINA_EXITO);
}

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

function avisar(icono, titulo, texto) {
    return Swal.fire({
        icon: icono,
        title: titulo,
        text: texto,
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#6c35de'
    });
}

async function consultarUsuarios() {
    const respuesta = await fetch(API_USUARIOS);

    if (!respuesta.ok) {
        throw new Error(`Error al consultar usuarios (${respuesta.status})`);
    }

    return respuesta.json();
}

async function enviarJson(url, datos) {
    const respuesta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    });

    if (!respuesta.ok) {
        throw new Error(`Error al guardar los datos (${respuesta.status})`);
    }

    return respuesta.json();
}

async function crearUsuarioConCuentas(datosUsuario) {
    const usuario = await enviarJson(API_USUARIOS, datosUsuario);
    const cuentasCreadas = [];

    try {
        for (const cuenta of CUENTAS_INICIALES) {
            const creada = await enviarJson(API_CUENTAS, { ...cuenta, usuarioId: usuario.id });
            cuentasCreadas.push(creada.id);
        }
    } catch (error) {
        // JSON Server no ofrece transacciones: limpiar cada recurso creado para
        // evitar usuarios o cuentas huérfanas si falla una de las escrituras.
        await Promise.all(cuentasCreadas.map((id) =>
            fetch(`${API_CUENTAS}/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null)
        ));
        await fetch(`${API_USUARIOS}/${encodeURIComponent(usuario.id)}`, { method: 'DELETE' }).catch(() => null);
        throw error;
    }

    return usuario;
}

form.addEventListener('submit', async (event) => {
form.addEventListener('submit', (event) => {
    event.preventDefault();

    const invalidos = Object.keys(reglas).filter((id) => !validarCampo(id));

    if (invalidos.length > 0) {
        document.getElementById(invalidos[0]).focus();
        return;
    }

    if (calcularEdad(fecha.value) < EDAD_MINIMA) {
        avisar('info', 'No es posible crear la cuenta', 'Debes ser mayor de 18 años. Acércate a la oficina más cercana para recibir asesoría.');
        return;
    }

    const email = document.getElementById('email').value.trim().toLowerCase();
    const documento = document.getElementById('documento').value.trim();
    const textoBoton = botonSubmit ? botonSubmit.textContent : '';

    if (botonSubmit) {
        botonSubmit.disabled = true;
        botonSubmit.textContent = 'Creando cuenta...';
    }

    try {
        const usuarios = await consultarUsuarios();
        const yaExiste = usuarios.some((usuario) =>
            String(usuario.email || '').trim().toLowerCase() === email ||
            String(usuario.documento || '').trim() === documento
        );

        if (yaExiste) {
            await avisar('error', 'Usuario ya registrado', 'El correo electrónico o documento ya tiene una cuenta activa.');
            return;
        }

        const passwordHash = await generarHashSHA256(password.value);

        await crearUsuarioConCuentas({
            nombre: document.getElementById('nombre').value.trim(),
            documento,
            fechaNacimiento: fecha.value,
            email,
            telefono: document.getElementById('telefono').value.replace(/\s/g, ''),
            password: passwordHash,
            aceptaTerminos: terminos.checked,
            creadoEn: new Date().toISOString()
        });

        // Cuenta creada: se redirige de inmediato a una página propia con el aviso y un
        // botón al login. La marca hace que, si la página se recarga antes de salir,
        // igual termine en la página de éxito.
        sessionStorage.setItem(CLAVE_REGISTRO_EXITOSO, String(Date.now()));
        window.location.replace(PAGINA_EXITO);
    } catch (error) {
        console.error('Error al registrar el usuario:', error);
        const mensaje = error.message.includes('Web Crypto')
            ? error.message
            : 'No fue posible conectarnos con el servidor. Verifica que JSON Server esté activo e inténtalo de nuevo.';
        avisar('error', 'No pudimos crear tu cuenta', mensaje);
    } finally {
        if (botonSubmit) {
            botonSubmit.disabled = false;
            botonSubmit.textContent = textoBoton;
        }
    }
});
    window.location.href = form.getAttribute('action');
});
