# GROK-10: Protección de rutas

Archivo: `js/routeGuard.js`. Depende solo de `js/session.js` (GROK-9).

| Función | Se usa en | Qué hace |
|---|---|---|
| `protegerRuta()` | `dashboard.html` | Sin sesión, redirige a `login.html`. Devuelve `true` / `false` |
| `redirigirSiAutenticado()` | `login.html`, `registro.html` | Con sesión, redirige a `dashboard.html` |

`index.html` es pública y no cambia. "Mi perfil" y "Seguridad" son secciones de `dashboard.html`, así que quedan cubiertas.

> **Advertencia:** es protección de interfaz, no de datos. El HTML se puede descargar y leer sin ejecutar JavaScript, y cualquiera puede crear una sesión falsa. La información real debe venir de un servidor que valide cada petición.

## 1. Por qué esta arquitectura

La regla de acceso vive en un solo archivo y cada vista solo declara qué tipo de ruta es. Si cambia la forma de validar la sesión, se cambia `session.js`, no cada página.

### Por qué `window.location.replace()`

| Opción | Efecto en el historial | Resultado |
|---|---|---|
| `location.href = ...` o `location.assign()` | Agrega una entrada | Al pulsar "Atrás" se vuelve a la ruta prohibida, que redirige otra vez: el usuario queda atrapado |
| `<meta http-equiv="refresh">` | Depende del navegador y del retardo | No puede decidir según la sesión |
| `history.replaceState()` | Cambia la URL | No carga la otra página |
| **`location.replace()`** | **Sustituye la entrada actual** | **"Atrás" lleva a la página anterior válida** |

## 2. En qué destaca

- **Sin parpadeo de contenido privado.** Los ES Modules se ejecutan después de leer el HTML, así que redirigir no basta. La vista privada empieza oculta y solo se muestra si hay sesión.
- **Falla cerrando.** Si `routeGuard.js` no carga o JavaScript está desactivado, la vista privada queda en blanco.
- **Cubre el botón "Atrás"** cuando el navegador recupera la página desde su caché (`pageshow`).
- **Sincroniza pestañas.** Cerrar sesión en una saca al usuario de las demás (`storage`).
- **Reutilizable.** Las rutas se calculan desde la ubicación del script, por lo que funcionan en subcarpetas.

## 3. Flujo de validación

**Vista privada**
1. El navegador lee el `<head>`; la clase `ruta-protegida` mantiene la página oculta.
2. Se ejecuta el módulo y `protegerRuta()` consulta `estaAutenticado()`.
3. Con sesión: quita la clase y la página se muestra.
4. Sin sesión: sigue oculta y se llama a `location.replace()` hacia el login.
5. La validación se repite al volver desde el historial o si cambia el almacenamiento en otra pestaña.

**Login y registro**
1. La página se muestra normalmente (no tiene datos privados).
2. `redirigirSiAutenticado()` consulta `estaAutenticado()`.
3. Si hay sesión, reemplaza la página por el dashboard. Puede verse el formulario un instante.

## 4. Cómo se creó e integró

Se construyó sobre `session.js`, sin tocar ese módulo. Los cambios en el HTML son los siguientes.

### Vista privada (`dashboard.html`)

```html
<html lang="es" class="ruta-protegida">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <style>html.ruta-protegida { visibility: hidden; }</style>
    <script type="module">
        import { protegerRuta } from '../js/routeGuard.js';
        import { cerrarSesionStorage } from './js/session.js';

        protegerRuta();

        document.querySelector('[data-cerrar-sesion]')
            .addEventListener('click', () => cerrarSesionStorage());
    </script>
```

Al enlace "Cerrar sesión" se le agregó `data-cerrar-sesion`. Sin borrar la sesión, el login devolvería al usuario al dashboard.

Para proteger otra vista hacen falta la clase, el `<style>` y la llamada a `protegerRuta()`. **La clase y el `<style>` son obligatorios** para evitar el parpadeo.

Si la vista carga datos privados, hazlo solo cuando haya sesión:

```js
if (protegerRuta()) {
    // cargar los datos del usuario
}
```

Este patrón reemplaza el ejemplo de dashboard de `README-GROK-9.md`.

### Vistas de acceso (`login.html` y `registro.html`)

```html
<script type="module">
    import { redirigirSiAutenticado } from '../js/routeGuard.js';

    redirigirSiAutenticado();
</script>
```

## Cómo probarlo

Usa un servidor local (`python -m http.server 8000`). Con doble clic (`file://`) los módulos no cargan y el dashboard se ve en blanco.

1. Sin sesión, abre `/dashboard.html`: debe llevarte al login.
2. En la consola del login, crea una sesión de prueba:
   ```js
   const s = await import('/js/session.js');
   s.guardarSesion({ id: 1, email: 'carlos@ejemplo.com' });
   ```
3. Recarga: debe llevarte al dashboard.
4. Pulsa "Cerrar sesión" y luego "Atrás": no debes volver a ver el dashboard.

**Mientras no esté el login:** enviar el formulario no crea ninguna sesión, así que se vuelve a `login.html`. Quien haga el login debe llamar a `guardarSesion()` y después redirigir.
