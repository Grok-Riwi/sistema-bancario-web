const form = document.getElementById('form-registro');
const fecha = document.getElementById('fecha-nacimiento');
const password = document.getElementById('password');
const confirmar = document.getElementById('confirmar-password');
 
const hoy = new Date();
const limite = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
const dosDigitos = (n) => String(n).padStart(2, '0');
fecha.max = `${limite.getFullYear()}-${dosDigitos(limite.getMonth() + 1)}-${dosDigitos(limite.getDate())}`;
 
function validarPassword() {
    const coinciden = password.value === confirmar.value;
    confirmar.setCustomValidity(coinciden ? '' : 'Las contraseñas no coinciden');
}
 
password.addEventListener('input', validarPassword);
confirmar.addEventListener('input', validarPassword);
 
form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.location.href = form.getAttribute('action');
});
 