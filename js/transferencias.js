/**
 * transferencias.js - Transferencias entre cuentas propias o a otra persona.
 *
 * Flujo: validar los datos -> pedir confirmación -> mover el dinero.
 * Mover el dinero son cuatro escrituras en JSON Server (saldo de origen, saldo
 * de destino y un movimiento para cada lado). Si alguna falla, las anteriores
 * se deshacen para no dejar saldos descuadrados.
 */

import { obtenerSesion } from './session.js';
import { mostrarMovimientos } from './movimiento.js';
import {
    actualizarSaldos,
    actualizarSaldoCuenta,
    obtenerCuentas,
    formatoPesos,
    MONTO_MAXIMO_OPERACION
} from './saldo.js';
import { mostrarMensaje, ocultarMensaje } from './mensajes.js';

const API = 'http://localhost:3000';

const formulario = document.getElementById('form-transferencia');
const selectOrigen = document.getElementById('transferencia-origen');
const selectTipo = document.getElementById('transferencia-tipo');
const inputDestino = document.getElementById('transferencia-destino');
const inputDestinatario = document.getElementById('transferencia-destinatario');
const inputMonto = document.getElementById('transferencia-monto');
const inputDescripcion = document.getElementById('transferencia-descripcion');
const contenedorMensaje = document.getElementById('transferencia-mensaje');
const botonEnviar = document.getElementById('btn-continuar-transferencia');

/** Error con un mensaje pensado para mostrarse tal cual al usuario. */
class ErrorValidacion extends Error {}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Minúsculas, sin tildes y sin espacios repetidos: "  José  PÉREZ" -> "jose perez". */
function normalizarTexto(texto) {
    return String(texto || '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
}

async function pedirJson(url, opciones) {
    const respuesta = await fetch(url, opciones);

    if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al consultar ${url}`);
    }

    return respuesta.json();
}

function enviarJson(url, metodo, datos) {
    return pedirJson(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    });
}

// ---------------------------------------------------------------------------
// Formulario: lista de cuentas y tipo de transferencia
// ---------------------------------------------------------------------------

/** Llena el selector de origen con las cuentas y su saldo actual. */
function llenarCuentasOrigen(cuentas) {
    if (!selectOrigen) return;

    const seleccionada = selectOrigen.value;
    const opciones = [new Option('Selecciona una cuenta', '')];

    cuentas.forEach((cuenta) => {
        const texto = `${cuenta.tipo} (•••• ${cuenta.numero}) - ${formatoPesos.format(Number(cuenta.saldo) || 0)}`;
        opciones.push(new Option(texto, String(cuenta.numero)));
    });

    selectOrigen.replaceChildren(...opciones);
    selectOrigen.value = seleccionada;
}

/** "Entre mis cuentas": el destinatario soy yo. "A otra persona": se escribe. */
function ajustarSegunTipo() {
    const usuario = obtenerSesion();
    const esPropia = selectTipo.value === 'propia';

    inputDestinatario.readOnly = esPropia;

    if (esPropia) {
        inputDestinatario.value = usuario && usuario.nombre ? usuario.nombre : '';
    } else if (inputDestinatario.dataset.automatico === 'true') {
        inputDestinatario.value = '';
    }

    inputDestinatario.dataset.automatico = String(esPropia);
}

// ---------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------

/**
 * Comprueba los datos del formulario contra las cuentas reales del usuario.
 * @returns {Promise<{origen: object, monto: number, tipo: string, numeroDestino: string, nombreDestinatario: string, descripcion: string}>}
 */
async function validarFormulario(usuario) {
    const tipo = selectTipo.value;
    const numeroDestino = inputDestino.value.trim();
    const nombreDestinatario = inputDestinatario.value.trim().replace(/\s+/g, ' ');
    const descripcion = inputDescripcion.value.trim();
    const monto = Number(inputMonto.value);

    if (!selectOrigen.value) {
        throw new ErrorValidacion('Selecciona la cuenta de origen.');
    }

    if (!tipo) {
        throw new ErrorValidacion('Selecciona el tipo de transferencia.');
    }

    if (!/^\d{4,20}$/.test(numeroDestino)) {
        throw new ErrorValidacion('El número de cuenta destino debe tener solo números (mínimo 4).');
    }

    if (nombreDestinatario.length < 3) {
        throw new ErrorValidacion('Escribe el nombre completo del destinatario.');
    }

    if (!Number.isInteger(monto) || monto <= 0) {
        throw new ErrorValidacion('Ingresa un valor entero mayor a 0 COP.');
    }

    if (monto > MONTO_MAXIMO_OPERACION) {
        throw new ErrorValidacion(`El valor máximo por transferencia es ${formatoPesos.format(MONTO_MAXIMO_OPERACION)}.`);
    }

    // Saldo real, leído del servidor (no el que muestra el selector).
    const cuentas = await obtenerCuentas(usuario.id);
    const origen = cuentas.find((cuenta) => String(cuenta.numero) === selectOrigen.value);

    if (!origen) {
        throw new ErrorValidacion('No encontramos la cuenta de origen seleccionada.');
    }

    const saldoOrigen = Number(origen.saldo) || 0;
    if (monto > saldoOrigen) {
        throw new ErrorValidacion(`Saldo insuficiente. Disponible en esa cuenta: ${formatoPesos.format(saldoOrigen)}.`);
    }

    return { origen, cuentas, monto, tipo, numeroDestino, nombreDestinatario, descripcion };
}

/**
 * Busca la cuenta destino.
 *  - "propia": debe ser otra de mis cuentas.
 *  - "tercero": debe existir una cuenta con ese número a nombre del destinatario.
 *    Los números de cuenta tienen 4 dígitos y se repiten entre clientes, por eso
 *    se confirma también el nombre.
 *
 * @returns {Promise<{cuenta: object, titular: string}>}
 */
async function buscarDestino(usuario, datos) {
    const { origen, cuentas, tipo, numeroDestino, nombreDestinatario } = datos;

    if (tipo === 'propia') {
        const cuenta = cuentas.find((c) => String(c.numero) === numeroDestino);

        if (!cuenta) {
            throw new ErrorValidacion('Ese número no corresponde a ninguna de tus cuentas.');
        }

        if (cuenta.id === origen.id) {
            throw new ErrorValidacion('La cuenta de origen y la de destino deben ser distintas.');
        }

        return { cuenta, titular: usuario.nombre };
    }

    // Se filtra aquí y no con "?numero=..." porque JSON Server convierte el número
    // de la URL a entero y no lo encuentra entre los textos guardados ("4821").
    const todas = await pedirJson(`${API}/cuentas`);
    const candidatas = todas.filter((cuenta) => String(cuenta.numero) === numeroDestino);
    const nombreBuscado = normalizarTexto(nombreDestinatario);

    if (nombreBuscado === normalizarTexto(usuario.nombre)) {
        throw new ErrorValidacion('Ese es tu propio nombre. Para moverte dinero entre tus cuentas elige "Entre mis cuentas".');
    }

    for (const cuenta of candidatas) {
        if (cuenta.usuarioId === usuario.id) {
            continue;
        }

        const titular = await pedirJson(`${API}/usuarios/${encodeURIComponent(cuenta.usuarioId)}`).catch(() => null);

        if (titular && normalizarTexto(titular.nombre) === nombreBuscado) {
            return { cuenta, titular: titular.nombre };
        }
    }

    throw new ErrorValidacion(`No encontramos una cuenta ${numeroDestino} a nombre de "${nombreDestinatario}". Verifica los datos.`);
}

// ---------------------------------------------------------------------------
// Confirmación
// ---------------------------------------------------------------------------

async function pedirConfirmacion({ monto, origen, destino, titular }) {
    const resumen = `${formatoPesos.format(monto)} desde •••• ${origen.numero} hacia •••• ${destino.numero} (${titular}).`;

    if (!window.Swal) {
        return window.confirm(`¿Confirmas la transferencia?\n${resumen}`);
    }

    try {
        const resultado = await window.Swal.fire({
            title: '¿Confirmas la transferencia?',
            text: resumen,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sí, transferir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#6c35de',
            reverseButtons: true,
            focusCancel: true
        });

        return resultado.isConfirmed;
    } catch (error) {
        console.error('[transferencias] SweetAlert2 falló, se usa el diálogo nativo:', error);
        return window.confirm(`¿Confirmas la transferencia?\n${resumen}`);
    }
}

// ---------------------------------------------------------------------------
// Ejecución
// ---------------------------------------------------------------------------

/**
 * Mueve el dinero. Si algo falla a mitad de camino, deshace lo ya hecho y
 * vuelve a lanzar el error.
 */
async function ejecutarTransferencia({ usuario, origen, destino, titular, monto, descripcion, tipo }) {
    const deshacer = [];

    try {
        // Se vuelven a leer ambos saldos justo antes de escribir.
        const origenActual = await pedirJson(`${API}/cuentas/${encodeURIComponent(origen.id)}`);
        const destinoActual = await pedirJson(`${API}/cuentas/${encodeURIComponent(destino.id)}`);
        const saldoOrigen = Number(origenActual.saldo) || 0;
        const saldoDestino = Number(destinoActual.saldo) || 0;

        if (monto > saldoOrigen) {
            throw new ErrorValidacion(`Saldo insuficiente. Disponible en esa cuenta: ${formatoPesos.format(saldoOrigen)}.`);
        }

        await actualizarSaldoCuenta(origen.id, saldoOrigen - monto);
        deshacer.push(() => actualizarSaldoCuenta(origen.id, saldoOrigen));

        await actualizarSaldoCuenta(destino.id, saldoDestino + monto);
        deshacer.push(() => actualizarSaldoCuenta(destino.id, saldoDestino));

        const fecha = new Date().toISOString();
        const nota = descripcion ? `: ${descripcion}` : '';

        const egreso = await enviarJson(`${API}/movimientos`, 'POST', {
            usuarioId: usuario.id,
            descripcion: descripcion || `Transferencia a ${titular} (•••• ${destino.numero})`,
            fecha,
            tipo: 'egreso',
            cuentaNumero: origen.numero,
            valor: monto
        });
        deshacer.push(() => fetch(`${API}/movimientos/${encodeURIComponent(egreso.id)}`, { method: 'DELETE' }));

        await enviarJson(`${API}/movimientos`, 'POST', {
            usuarioId: destino.usuarioId,
            descripcion: tipo === 'propia'
                ? `Transferencia desde tu cuenta •••• ${origen.numero}${nota}`
                : `Transferencia recibida de ${usuario.nombre}${nota}`,
            fecha,
            tipo: 'ingreso',
            cuentaNumero: destino.numero,
            valor: monto
        });
    } catch (error) {
        for (const paso of deshacer.reverse()) {
            await paso().catch(() => {});
        }

        throw error;
    }
}

let enProceso = false;

async function manejarEnvio(evento) {
    evento.preventDefault();

    if (enProceso) return;

    const usuario = obtenerSesion();
    if (!usuario || !usuario.id) {
        mostrarMensaje(contenedorMensaje, 'No hay una sesión activa válida para transferir.', true);
        return;
    }

    enProceso = true;
    botonEnviar.disabled = true;
    ocultarMensaje(contenedorMensaje);

    try {
        const datos = await validarFormulario(usuario);
        const { cuenta: destino, titular } = await buscarDestino(usuario, datos);

        const confirmada = await pedirConfirmacion({ monto: datos.monto, origen: datos.origen, destino, titular });
        if (!confirmada) return;

        await ejecutarTransferencia({
            usuario,
            origen: datos.origen,
            destino,
            titular,
            monto: datos.monto,
            descripcion: datos.descripcion,
            tipo: datos.tipo
        });

        formulario.reset();
        mostrarMensaje(
            contenedorMensaje,
            `Transferencia exitosa: ${formatoPesos.format(datos.monto)} enviados a ${titular} (•••• ${destino.numero}).`
        );

        await Promise.all([mostrarMovimientos(), actualizarSaldos()]);
    } catch (error) {
        if (error instanceof ErrorValidacion) {
            mostrarMensaje(contenedorMensaje, error.message, true);
        } else {
            console.error('Error en la transferencia:', error);
            mostrarMensaje(contenedorMensaje, 'No se pudo completar la transferencia y no se movió dinero. Verifica que json-server esté activo e inténtalo de nuevo.', true);
        }
    } finally {
        enProceso = false;
        botonEnviar.disabled = false;
    }
}

// ---------------------------------------------------------------------------
// Inicio
// ---------------------------------------------------------------------------

async function iniciar() {
    selectTipo.addEventListener('change', ajustarSegunTipo);
    formulario.addEventListener('reset', () => setTimeout(ajustarSegunTipo, 0));
    formulario.addEventListener('submit', manejarEnvio);

    // El módulo de saldos avisa cada vez que cambian las cuentas (depósitos incluidos).
    document.addEventListener('cuentas-actualizadas', (evento) => llenarCuentasOrigen(evento.detail));

    const usuario = obtenerSesion();
    if (usuario && usuario.id) {
        llenarCuentasOrigen(await obtenerCuentas(usuario.id).catch(() => []));
    }
}

if (formulario && selectOrigen && selectTipo && inputDestino && inputDestinatario
    && inputMonto && inputDescripcion && botonEnviar) {
    iniciar();
}
