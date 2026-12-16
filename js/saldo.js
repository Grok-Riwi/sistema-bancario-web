import { obtenerSesion } from './session.js';

const API_CUENTAS = 'http://localhost:3000/cuentas';

// Tope por operación (depósitos y transferencias). Evita montos absurdos y
// la pérdida de precisión de los números muy grandes en JavaScript.
export const MONTO_MAXIMO_OPERACION = 50000000;
const MENSAJE_ERROR = 'No pudimos consultar tus cuentas. Verifica que JSON Server esté activo.';
const VARIANTES_ICONO = ['primary', 'green', 'orange'];

const elementoSaldo = document.getElementById('saldo-total');
const elementoDetalle = document.getElementById('saldo-detalle');
const contenedorCuentas = document.getElementById('lista-cuentas');
const textoDetalleOriginal = elementoDetalle ? elementoDetalle.textContent : '';

export const formatoPesos = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
});

export function calcularSaldoConsolidado(cuentas) {
    const total = cuentas.reduce((suma, cuenta) => {
        const saldo = Number(cuenta.saldo);
        return Number.isFinite(saldo) ? suma + saldo : suma;
    }, 0);

    return Math.round(total * 100) / 100;
}

export async function obtenerCuentas(usuarioId) {
    const respuesta = await fetch(`${API_CUENTAS}?usuarioId=${encodeURIComponent(usuarioId)}`);

    if (!respuesta.ok) {
        throw new Error(`Error al consultar las cuentas (${respuesta.status})`);
    }

    const cuentas = await respuesta.json();

    if (!Array.isArray(cuentas)) {
        throw new Error('La respuesta de cuentas no es una lista');
    }

    return cuentas;
}

/**
 * Cambia el saldo de una cuenta en JSON Server.
 */
export async function actualizarSaldoCuenta(cuentaId, saldo) {
    const respuesta = await fetch(`${API_CUENTAS}/${encodeURIComponent(cuentaId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saldo })
    });

    if (!respuesta.ok) {
        throw new Error('Error al actualizar el saldo de la cuenta.');
    }
}

function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);

    if (clase) {
        elemento.className = clase;
    }

    if (texto !== undefined) {
        elemento.textContent = texto;
    }

    return elemento;
}

function crearTarjetaCuenta(cuenta, indice) {
    const numero = String(cuenta.numero || '');
    const variante = VARIANTES_ICONO[indice % VARIANTES_ICONO.length];

    const tarjeta = crearElemento('article', 'card account-card');
    tarjeta.setAttribute('aria-label', `${cuenta.tipo || 'Cuenta'} ${cuenta.nombre || ''}`.trim());

    const superior = crearElemento('div', 'account-card__top');
    const titulos = document.createElement('div');
    titulos.append(
        crearElemento('p', 'account-card__eyebrow', cuenta.tipo || 'Cuenta'),
        crearElemento('h3', 'account-card__type', cuenta.nombre || '')
    );

    const icono = crearElemento('span', `account-card__icon account-card__icon--${variante}`, '▤');
    icono.setAttribute('aria-hidden', 'true');
    superior.append(titulos, icono);

    const saldo = crearElemento('p', 'account-card__balance', formatoPesos.format(Number(cuenta.saldo) || 0));
    saldo.append(' ', crearElemento('span', '', 'COP'));

    const bloqueNumero = crearElemento('div', 'account-card__number');
    const enmascarado = crearElemento('strong', '', `•••• •••• ${numero}`);
    enmascarado.setAttribute('aria-label', `Cuenta enmascarada terminada en ${numero}`);
    bloqueNumero.append(crearElemento('span', '', 'Número de cuenta'), enmascarado);

    tarjeta.append(superior, crearElemento('p', 'account-card__label', 'Saldo disponible'), saldo, bloqueNumero);

    return tarjeta;
}

function mostrarCuentas(cuentas) {
    if (!contenedorCuentas) {
        return;
    }

    if (cuentas.length === 0) {
        contenedorCuentas.replaceChildren(crearElemento('p', 'text-gray-500 py-6', 'Aún no tienes cuentas registradas.'));
        return;
    }

    contenedorCuentas.replaceChildren(...cuentas.map(crearTarjetaCuenta));
}

function mostrarError() {
    if (elementoSaldo) {
        elementoSaldo.textContent = 'No disponible';
    }

    if (elementoDetalle) {
        elementoDetalle.textContent = MENSAJE_ERROR;
    }

    if (contenedorCuentas) {
        contenedorCuentas.replaceChildren(crearElemento('p', 'text-red-500 py-6', 'No pudimos cargar tus cuentas.'));
    }
}

export async function actualizarSaldos() {
    const usuario = obtenerSesion();

    if (!usuario || !usuario.id) {
        return [];
    }

    try {
        const cuentas = await obtenerCuentas(usuario.id);

        if (elementoSaldo) {
            elementoSaldo.textContent = formatoPesos.format(calcularSaldoConsolidado(cuentas));
        }

        if (elementoDetalle) {
            elementoDetalle.textContent = textoDetalleOriginal;
        }

        mostrarCuentas(cuentas);

        // Avisa a otros módulos (por ejemplo, el selector de transferencias)
        // para que refresquen sus listas con los saldos nuevos.
        document.dispatchEvent(new CustomEvent('cuentas-actualizadas', { detail: cuentas }));

        return cuentas;
    } catch (error) {
        console.error('Error al calcular el saldo consolidado:', error);
        mostrarError();
        return [];
    }
}

actualizarSaldos();
