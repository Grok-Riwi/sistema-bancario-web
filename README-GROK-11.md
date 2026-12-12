# GROK-11: Cierre de sesión

Archivo: `js/logout.js`. Usa `cerrarSesionStorage()` de `js/session.js` (GROK-9).

## 1. Por qué separar la lógica del evento

El módulo tiene dos piezas:

- `ejecutarCierreSesion()`: **qué hacer** (borrar la sesión y redirigir).
- `manejarClicLogout(evento)`: **cuándo hacerlo** (al pulsar el botón).

No usamos `onclick="..."` en el HTML porque:

- Las funciones de un ES Module no son globales, así que `onclick` no las encuentra sin exponerlas en `window`.
- Mezcla comportamiento con la estructura de la página y habría que repetirlo en cada botón.
- Una política de seguridad de contenido (CSP) estricta bloquea los manejadores en línea.

Al estar separada, `ejecutarCierreSesion()` también puede usarse sin botón, por ejemplo para cerrar la sesión por inactividad.

## 2. En qué destaca

- **Limpieza de la sesión:** elimina `nova:sesion`, que es todo lo que la aplicación guarda sobre la sesión. No usa `localStorage.clear()` para no borrar datos ajenos. Lo que haya en memoria se pierde al cambiar de página.
- **Sin volver atrás al contenido privado:** `location.replace()` sustituye la entrada actual del historial. Si quedan entradas privadas anteriores, las cubre `routeGuard.js`.
- **Otras pestañas:** `routeGuard.js` detecta el cambio y las envía al login.
- **Sin errores si no hay botón:** `querySelectorAll` devuelve una lista vacía y no se vincula nada.
- **Varios botones:** acepta `#btn-logout` y `.btn-logout` (útil para un menú móvil y otro de escritorio).
- **Preparado para la confirmación:** solo hay que cambiar el manejador:

```js
function manejarClicLogout(evento) {
    evento.preventDefault();

    if (window.confirm('¿Seguro que quieres cerrar sesión?')) {
        ejecutarCierreSesion();
    }
}
```

## 3. Flujo desde el clic

1. El usuario pulsa "Cerrar sesión".
2. `manejarClicLogout` llama a `preventDefault()` para que el enlace no navegue por su cuenta.
3. Llama a `ejecutarCierreSesion()`.
4. `cerrarSesionStorage()` elimina la sesión.
5. `window.location.replace()` carga `login.html`.
6. `redirigirSiAutenticado()` no encuentra sesión y muestra el formulario.

Si el almacenamiento falla al borrar, `session.js` registra el error. Si la sesión siguiera legible, el login devolvería al usuario al dashboard.

## 4. Cómo se creó y conectó

Se reutilizó `session.js` sin modificarlo. En `dashboard.html`:

1. Se agregó en el `<head>`:
   ```html
   <script type="module" src="../js/logout.js"></script>
   ```
2. Al enlace "Cerrar sesión" se le puso `id="btn-logout"` (reemplaza a `data-cerrar-sesion`). Conserva su `href`.
3. Se quitó el código provisional de GROK-10 que borraba la sesión dentro del HTML. Esto actualiza el ejemplo de `README-GROK-10.md`.

Los módulos se ejecutan después de leer el HTML, por lo que el botón ya existe y no hace falta `DOMContentLoaded`.

## Cómo probarlo

Con un servidor local y una sesión de prueba (ver `README-GROK-10.md`):

1. Abre `/dashboard.html` y pulsa "Cerrar sesión": debes llegar al login.
2. En la consola, `localStorage.getItem('nova:sesion')` debe devolver `null`.
3. Pulsa "Atrás": no debes ver el dashboard.
