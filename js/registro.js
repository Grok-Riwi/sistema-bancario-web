const form = document.getElementById('form-registro');
const fecha = document.getElementById('fecha-nacimiento');
const password = document.getElementById('password');
const confirmar = document.getElementById('confirmar-password');
 
const EDAD_MINIMA = 18;
const dosDigitos = (n) => String(n).padStart(2, '0');
const hoy = new Date();
fecha.max = `${hoy.getFullYear()}-${dosDigitos(hoy.getMonth() + 1)}-${dosDigitos(hoy.getDate())}`;
 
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
 
function validarPassword() {
    const coinciden = password.value === confirmar.value;
    confirmar.setCustomValidity(coinciden ? '' : 'Las contraseñas no coinciden');
}
 
password.addEventListener('input', validarPassword);
confirmar.addEventListener('input', validarPassword);
 
form.addEventListener('submit', (event) => {
    event.preventDefault();
 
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
 
    window.location.href = form.getAttribute('action');
});
 