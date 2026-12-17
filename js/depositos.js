import { obtenerSesion } from './session.js';
import { mostrarMovimientos } from './movimiento.js';
import {
    actualizarSaldos,
    actualizarSaldoCuenta,
    obtenerCuentas,
    formatoPesos,
    MONTO_MAXIMO_OPERACION
} from './saldo.js';
import { mostrarMensaje } from './mensajes.js';

const API_MOVIMIENTOS = 'http://localhost:3000/movimientos';
let depositoEnProceso = false;

const btnAccesoRapidoDepositos = document.getElementById('btn-acceso-rapido-depositos');
const seccionDepositos = document.getElementById('depositos');
const formDeposito = document.getElementById('form-deposito');
const selectCuenta = document.getElementById('deposito-cuenta');
const inputMonto = document.getElementById('deposito-monto');
const inputDescripcion = document.getElementById('deposito-descripcion');
const contenedorMensaje = document.getElementById('deposito-mensaje');
const btnConfirmarDeposito = document.getElementById('btn-confirmar-deposito');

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

async function buscarCuenta(usuarioId, numero) {
    const cuentas = await obtenerCuentas(usuarioId);
    return cuentas.find((cuenta) => String(cuenta.numero) === String(numero)) || null;
}

/**
 * Devuelve el mensaje de error si el monto no es válido, o '' si está bien.
 * Debe ser un número entero de pesos, mayor a 0 y menor o igual al tope.
 */
function validarMonto(valor) {
    if (!Number.isInteger(valor) || valor <= 0) {
        return 'Ingresa un monto entero mayor a 0 COP.';
    }

    if (valor > MONTO_MAXIMO_OPERACION) {
        return `El valor máximo por depósito es ${formatoPesos.format(MONTO_MAXIMO_OPERACION)}.`;
    }

    return '';
}

async function registrarDeposito(evento) {
    evento.preventDefault();

    if (depositoEnProceso) return;

    const usuario = obtenerSesion();
    if (!usuario || !usuario.id) {
        mostrarMensaje(contenedorMensaje, 'No hay una sesión activa válida para realizar el depósito.', true);
        return;
    }

    const valor = Number(inputMonto ? inputMonto.value : 0);
    const errorMonto = validarMonto(valor);
    if (errorMonto) {
        mostrarMensaje(contenedorMensaje, errorMonto, true);
        if (inputMonto) inputMonto.focus();
        return;
    }

    const cuenta = selectCuenta ? selectCuenta.value : '';
    if (!cuenta) {
        mostrarMensaje(contenedorMensaje, 'Selecciona una cuenta de destino.', true);
        if (selectCuenta) selectCuenta.focus();
        return;
    }
    const descripcionLimpia = inputDescripcion ? inputDescripcion.value.trim() : '';
    const descripcion = descripcionLimpia || `Depósito en cuenta •••• ${cuenta}`;

    const nuevoMovimiento = {
        usuarioId: usuario.id,
        descripcion,
        fecha: new Date().toISOString(),
        tipo: 'ingreso',
        cuentaNumero: cuenta,
        valor
    };

    try {
        depositoEnProceso = true;
        if (btnConfirmarDeposito) {
            btnConfirmarDeposito.disabled = true;
        }

        const cuentaDestino = await buscarCuenta(usuario.id, cuenta);

        if (!cuentaDestino) {
            mostrarMensaje(contenedorMensaje, 'No encontramos la cuenta seleccionada.', true);
            return;
        }

        const saldoAnterior = Number(cuentaDestino.saldo) || 0;
        await actualizarSaldoCuenta(cuentaDestino.id, saldoAnterior + valor);

        const respuesta = await fetch(API_MOVIMIENTOS, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(nuevoMovimiento)
        }).catch(() => null);

        if (!respuesta || !respuesta.ok) {
            await actualizarSaldoCuenta(cuentaDestino.id, saldoAnterior).catch(() => {});
            throw new Error('Error al registrar el depósito en el servidor.');
        }

        formDeposito.reset();
        mostrarMensaje(contenedorMensaje, 'Depósito registrado correctamente en tus movimientos.');

        await Promise.all([mostrarMovimientos(), actualizarSaldos()]);
    } catch (error) {
        console.error('Error en depósito:', error);
        mostrarMensaje(contenedorMensaje, 'No se pudo registrar el depósito. Verifica que json-server esté activo.', true);
    } finally {
        depositoEnProceso = false;
        if (btnConfirmarDeposito) {
            btnConfirmarDeposito.disabled = false;
        }
    }
}

async function cargarCuentasDeposito() {
    if (!selectCuenta) return;
    const usuario = obtenerSesion();
    if (!usuario || !usuario.id) return;

    try {
        const cuentas = await obtenerCuentas(usuario.id);
        const opciones = [new Option('Selecciona una cuenta', '')];
        cuentas.forEach((cuenta) => {
            const nombre = cuenta.tipo || cuenta.nombre || 'Cuenta';
            opciones.push(new Option(`${nombre} (•••• ${cuenta.numero})`, String(cuenta.numero)));
        });
        selectCuenta.replaceChildren(...opciones);
        selectCuenta.disabled = cuentas.length === 0;
    } catch (error) {
        console.error('No se pudieron cargar las cuentas para depósito:', error);
        selectCuenta.replaceChildren(new Option('No fue posible cargar tus cuentas', ''));
        selectCuenta.disabled = true;
    }
}

if (btnAccesoRapidoDepositos) {
    btnAccesoRapidoDepositos.addEventListener('click', irADepositos);
}

if (formDeposito) {
    formDeposito.addEventListener('submit', registrarDeposito);
}

cargarCuentasDeposito();
