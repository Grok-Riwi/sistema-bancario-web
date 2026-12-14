# GROK-12: Confirmación de cierre de sesión con SweetAlert2

Archivo actualizado: `js/logout.js`.

## Instalación en el HTML

En el `<head>` de cada página con botón de cierre, **antes** de `logout.js`:

```html
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11.26.25/dist/sweetalert2.all.min.js"
        integrity="sha384-nLoOnA/BDh8A/jxqtckg4DumuCGOBYUnNJLZdQz/zfYNp3wcjGSoWTAzgko06G/2"
        crossorigin="anonymous"></script>
<script type="module" src="../js/logout.js"></script>
```

- `sweetalert2.all.min.js` incluye JavaScript y CSS.
- La versión está fija para que no cambie sin que lo decidamos.
- `integrity` hace que el navegador rechace el archivo si fue alterado. Al cambiar de versión hay que cambiar también este valor.

En `dashboard.html` ya está agregado.

## 1. Por qué SweetAlert2 y promesas

| | `confirm()` nativo | SweetAlert2 |
|---|---|---|
| Texto de los botones | No se puede cambiar | "Sí, cerrar sesión" y "Cancelar" |
| Título, icono y colores | No | Sí |
| Ejecución | Detiene la página mientras está abierto | Asíncrona |
| Dependencia externa | Ninguna | Sí, una librería de terceros |

`confirm()` funciona, pero no permite el diseño ni los textos que pide la tarea. El costo es descargar una librería externa, por eso fijamos versión e `integrity`.

`Swal.fire()` devuelve una **promesa**, que se resuelve cuando el usuario responde. Con `async/await` el código se lee de arriba abajo, sin encadenar `.then()`.

## 2. En qué destaca

- **Previene cierres accidentales:** hace falta confirmar, y el foco inicial está en "Cancelar".
- **Salida fácil:** "Cancelar", la tecla Esc o un clic fuera cierran la ventana sin cambiar nada.
- **Diseño coherente:** el botón de confirmación usa el morado de Nova (`#6c35de`).
- **Tolera fallos del CDN:** si `Swal` no carga, se usa `confirm()` y el usuario puede salir igualmente.

## 3. Cómo funciona la integración

1. El usuario pulsa `#btn-logout`.
2. `manejarClicLogout` llama a `preventDefault()` antes de esperar nada.
3. `await confirmarCierreSesion()` muestra la ventana con `Swal.fire()`.
4. La promesa se resuelve con la respuesta del usuario.
5. Si `resultado.isConfirmed` es `true`, se llama a `ejecutarCierreSesion()`: borra la sesión y redirige con `location.replace()`.
6. Si es `false`, la función termina y el usuario sigue en el dashboard.

## 4. Cómo se actualizó `logout.js`

1. Se agregaron las constantes `TITULO` y `TEXTO`, compartidas por ambos diálogos.
2. Se creó `confirmarCierreSesion()`, que solo pregunta y devuelve `true` o `false`.
3. `manejarClicLogout` pasó a ser `async` y espera esa respuesta.
4. `ejecutarCierreSesion()` **no cambió**: la separación hecha en GROK-11 permitió agregar la confirmación sin tocarla.

Esto reemplaza el ejemplo con `window.confirm()` de `README-GROK-11.md`.

## Cómo probarlo

Con un servidor local y una sesión de prueba, abre `/dashboard.html`:

1. Pulsa "Cerrar sesión" y luego "Cancelar": sigues en el dashboard.
2. Repite con la tecla Esc: sigues en el dashboard.
3. Pulsa "Sí, cerrar sesión": llegas al login y `localStorage.getItem('nova:sesion')` devuelve `null`.
