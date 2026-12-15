import { obtenerSesion } from './session.js';

const API_MOVIMIENTOS = 'http://localhost:3000/movimientos';

const contenedorMovimientos = document.getElementById('lista-movimientos');

/**
 * Consulta los últimos cinco movimientos del usuario autenticado.
 */
async function obtenerUltimosMovimientos() {

    try {

        // Obtener usuario de la sesión
        const usuario = obtenerSesion();

        if (!usuario || !usuario.id) {
            console.warn('No existe un usuario autenticado.');
            return [];
        }

        // Consultar movimientos en JSON Server
        const respuesta = await fetch(
            `${API_MOVIMIENTOS}?usuarioId=${encodeURIComponent(usuario.id)}`
        );

        if (!respuesta.ok) {
            throw new Error('No fue posible consultar los movimientos.');
        }

        const movimientos = await respuesta.json();

        // Ordenar desde el más reciente al más antiguo
        movimientos.sort((a, b) => {
            return new Date(b.fecha) - new Date(a.fecha);
        });

        // Obtener solamente los últimos cinco
        return movimientos.slice(0, 5);

    } catch (error) {

        console.error('Error al obtener movimientos:', error);

        throw error;

    }

}


/**
 * Escapa el texto para insertarlo de forma segura como HTML.
 */
function escaparHtml(texto) {

    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

}


/**
 * Formatea los valores monetarios.
 */
function formatearValor(valor) {

    return Number(valor).toLocaleString('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    });

}


/**
 * Formatea las fechas.
 */
function formatearFecha(fecha) {

    return new Date(fecha).toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });

}


/**
 * Muestra los movimientos en pantalla.
 */
export async function mostrarMovimientos() {

    if (!contenedorMovimientos) {
        console.error('No se encontró el contenedor de movimientos.');
        return;
    }

    try {

        contenedorMovimientos.innerHTML = `
            <p class="text-gray-500 text-center py-6">
                Cargando movimientos...
            </p>
        `;

        const movimientos = await obtenerUltimosMovimientos();

        // Verificar si existen movimientos
        if (movimientos.length === 0) {

            contenedorMovimientos.innerHTML = `
                <div class="text-center py-8">
                    <p class="text-gray-500">
                        No tienes movimientos registrados.
                    </p>
                </div>
            `;

            return;
        }

        // Generar HTML de los movimientos
        contenedorMovimientos.innerHTML = movimientos.map(movimiento => {

            const tipoNormalizado = String(movimiento.tipo || '').toLowerCase();
            const esIngreso = tipoNormalizado === 'ingreso';

            return `

                <article class="flex items-center justify-between gap-4 border-b border-gray-100 py-4">

                    <div class="flex flex-col">

                        <h3 class="font-semibold text-gray-800">
                            ${escaparHtml(movimiento.descripcion)}
                        </h3>

                        <span class="text-sm text-gray-500">
                            ${formatearFecha(movimiento.fecha)}
                        </span>

                    </div>

                    <div class="text-right shrink-0">

                        <span class="text-sm font-medium ${
                            esIngreso ? 'text-green-600' : 'text-red-600'
                        }">
                            ${esIngreso ? 'Ingreso' : 'Egreso'}
                        </span>

                        <p class="font-bold ${
                            esIngreso ? 'text-green-600' : 'text-red-600'
                        }">
                            ${esIngreso ? '+' : '-'}${formatearValor(movimiento.valor)}
                        </p>

                    </div>

                </article>

            `;

        }).join('');

    } catch (error) {

        contenedorMovimientos.innerHTML = `
            <p class="text-center text-red-500 py-6">
                No fue posible cargar tus movimientos.
            </p>
        `;

    }

}


// Ejecutar cuando cargue el documento
document.addEventListener('DOMContentLoaded', mostrarMovimientos);
