import { obtenerSesion } from './session.js';
import { mostrarMovimientos } from './movimiento.js';

const API_MOVIMIENTOS = 'http://localhost:3000/movimientos';

const btnAccesoRapidoDepositos = document.getElementById('btn-acceso-rapido-depositos');
const seccionDepositos = document.getElementById('depositos');
const formDeposito = document.getElementById('form-deposito');
const selectCuenta = document.getElementById('deposito-cuenta');
const inputMonto = document.getElementById('deposito-monto');
const inputDescripcion = document.getElementById('deposito-descripcion');
const contenedorMensaje = document.getElementById('deposito-mensaje');
const btnConfirmarDeposito = document.getElementById('btn-confirmar-deposito');

function mostrarMensaje(texto, esError = false) {
    if (!contenedorMensaje) return;

    contenedorMensaje.textContent = texto;
    contenedorMensaje.classList.remove(
        'hidden',
        'bg-green-50',
        'text-green-700',
        'border',
        'border-green-200',
        'bg-red-50',
        'text-red-700',
        'border-red-200'
    );

    if (esError) {
        contenedorMensaje.classList.add('bg-red-50', 'text-red-700', 'border', 'border-red-200');
    } else {
        contenedorMensaje.classList.add('bg-green-50', 'text-green-700', 'border', 'border-green-200');
    }
}

function irADepositos(evento) {
    if (!seccionDepositos) return;

    evento.preventDefault();
    seccionDepositos.scrollIntoView({ behavior: 'smooth', block: 'start' });

    setTimeout(() => {
        if (inputMonto) {
            inputMonto.focus();
        }
    }, 250);
}

async function registrarDeposito(evento) {
    evento.preventDefault();

    const usuario = obtenerSesion();
    if (!usuario || !usuario.id) {
        mostrarMensaje('No hay una sesión activa válida para realizar el depósito.', true);
        return;
    }

    const valor = Number(inputMonto ? inputMonto.value : 0);
    if (!Number.isFinite(valor) || valor <= 0) {
        mostrarMensaje('Ingresa un monto mayor a 0 COP.', true);
        if (inputMonto) inputMonto.focus();
        return;
    }

    const cuenta = selectCuenta && selectCuenta.value ? selectCuenta.value : '4821';
    const descripcionLimpia = inputDescripcion ? inputDescripcion.value.trim() : '';
    const descripcion = descripcionLimpia || `Depósito en cuenta •••• ${cuenta}`;

    const nuevoMovimiento = {
        usuarioId: usuario.id,
        descripcion,
        fecha: new Date().toISOString(),
        tipo: 'ingreso',
        valor
    };

    try {
        if (btnConfirmarDeposito) {
            btnConfirmarDeposito.disabled = true;
        }

        const respuesta = await fetch(API_MOVIMIENTOS, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(nuevoMovimiento)
        });

        if (!respuesta.ok) {
            throw new Error('Error al registrar el depósito en el servidor.');
        }

        formDeposito.reset();
        mostrarMensaje('Depósito registrado correctamente en tus movimientos.');

        if (typeof mostrarMovimientos === 'function') {
            await mostrarMovimientos();
        }
    } catch (error) {
        console.error('Error en depósito:', error);
        mostrarMensaje('No se pudo registrar el depósito. Verifica que json-server esté activo.', true);
    } finally {
        if (btnConfirmarDeposito) {
            btnConfirmarDeposito.disabled = false;
        }
    }
}

if (btnAccesoRapidoDepositos) {
    btnAccesoRapidoDepositos.addEventListener('click', irADepositos);
}

if (formDeposito) {
    formDeposito.addEventListener('submit', registrarDeposito);
}