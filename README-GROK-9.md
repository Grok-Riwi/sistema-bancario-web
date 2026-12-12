# GROK-9: Módulo de gestión de sesión

Archivo: `js/session.js` (ES Module, JavaScript puro, sin dependencias).

| Función | Qué hace | Devuelve |
|---|---|---|
| `guardarSesion(usuario)` | Guarda el usuario activo | `true` / `false` |
| `obtenerSesion()` | Lee el usuario activo | objeto / `null` |
| `estaAutenticado()` | Indica si hay sesión válida | `true` / `false` |
| `cerrarSesionStorage()` | Borra la sesión | `true` / `false` |

> **Advertencia:** este módulo controla lo que muestra la interfaz. **No protege datos ni dinero.** Cualquiera puede crear una sesión falsa desde la consola. En un banco real, el servidor debe autenticar y autorizar cada petición.

## 1. Por qué `localStorage` y estas funciones

El proyecto es HTML estático con varias páginas y todavía no tiene backend. Necesitamos que la sesión sobreviva al pasar de `login.html` a `dashboard.html`.

| Alternativa | Ventaja | Por qué no la usamos ahora |
|---|---|---|
| Variables globales | Muy simples | Se pierden al recargar o cambiar de página |
| `sessionStorage` | Se borra al cerrar la pestaña | No comparte la sesión entre pestañas abiertas por separado |
| Cookies creadas con JavaScript | Permiten expiración | API incómoda, se envían al servidor en las peticiones y JavaScript puede leerlas |
| Cookies `HttpOnly` + `Secure` + `SameSite` | JavaScript no puede leerlas | Las debe crear un servidor, que aún no tenemos |
| **`localStorage`** | API simple, persiste entre páginas y pestañas | **Elegida** para esta etapa |

Lo que aceptamos al elegirla:

- La sesión **no expira**: permanece hasta que se llame a `cerrarSesionStorage()` o se borren los datos del navegador.
- Cualquier script que se ejecute en la página puede leerla (riesgo ante XSS).

Cuando exista un backend, la opción recomendada es una cookie `HttpOnly` creada por el servidor. En ese caso este módulo tendrá que cambiar y probablemente las funciones pasen a ser asíncronas.

Usamos funciones en lugar de llamar a `localStorage` en cada página para que la clave, la validación y el manejo de errores estén en un solo lugar.

## 2. En qué destacan

- **Modularidad:** solo se exportan cuatro funciones. La clave y las funciones auxiliares son privadas.
- **Manejo de errores:** el almacenamiento bloqueado, lleno o corrupto no rompe la página.
- **Desacoplamiento del login:** el módulo no conoce formularios, rutas ni cómo se validan las credenciales. Solo recibe un objeto con `id` o `email`.
- **Cuidado con las contraseñas:** elimina `password`, `confirmar_password`, `contrasena` y `contraseña` antes de guardar. Solo revisa el primer nivel del objeto y esos nombres, así que lo correcto sigue siendo no enviarlas.

## 3. Cómo funcionan, paso a paso

La sesión se guarda como texto JSON bajo la clave `nova:sesion`.

**`guardarSesion(usuario)`**
1. Comprueba que sea un objeto con `id` o `email`. Si no, devuelve `false` y conserva la sesión anterior.
2. Hace una copia sin los campos sensibles (el original no cambia).
3. Convierte la copia a texto con `JSON.stringify`.
4. La guarda con `localStorage.setItem`.
5. Si algo falla, registra el error y devuelve `false`.

**`obtenerSesion()`**
1. Lee el texto con `localStorage.getItem`. Si el acceso está bloqueado, devuelve `null`.
2. Si no hay nada guardado, devuelve `null`.
3. Convierte el texto con `JSON.parse`.
4. Valida que el resultado sea un usuario.
5. Si el JSON está dañado o no es un usuario, borra la entrada y devuelve `null`.

**`estaAutenticado()`** llama a `obtenerSesion()` y devuelve `true` si el resultado no es `null`. Así ambas funciones nunca se contradicen.

**`cerrarSesionStorage()`** ejecuta `localStorage.removeItem` solo sobre nuestra clave (no usa `clear()`, que borraría otros datos). No redirige.

## 4. Cómo se creó y cómo usarlo

El módulo se escribió a partir de los requisitos de GROK-9, separando el almacenamiento de la lógica de login para que ambas tareas avancen en paralelo.

### Probarlo con un usuario simulado

Los ES Modules no funcionan abriendo el archivo con doble clic (`file://`). Desde la raíz del proyecto, usa un servidor local (Live Server o `python -m http.server 8000`), abre `http://localhost:8000` y ejecuta en la consola:

```js
const sesion = await import('/js/session.js');

const usuarioMock = {
    id: 1,
    nombre: 'Carlos Rodríguez',
    email: 'carlos@ejemplo.com',
    password: 'noDebeGuardarse'
};

sesion.guardarSesion(usuarioMock);   // true
sesion.estaAutenticado();            // true
sesion.obtenerSesion();              // sin "password"

localStorage.setItem('nova:sesion', '{roto');
sesion.obtenerSesion();              // null, y borra el dato dañado

sesion.guardarSesion(usuarioMock);
sesion.cerrarSesionStorage();        // true
sesion.estaAutenticado();            // false
```

### Importarlo desde otro módulo

Los siguientes son ejemplos para cuando se conecte el HTML; todavía no están aplicados. Cada script se carga con `<script type="module" src="../js/archivo.js"></script>`.

**Login** (`js/login.js`):

```js
import { guardarSesion } from './session.js';

document.querySelector('form').addEventListener('submit', (evento) => {
    evento.preventDefault();

    // Aquí va la validación de credenciales del compañero.
    const usuario = { email: evento.target.elements.email.value };

    if (guardarSesion(usuario)) {
        window.location.href = 'dashboard.html';
    }
});
```

**Dashboard** (`js/dashboard.js`):

```js
import { estaAutenticado, obtenerSesion, cerrarSesionStorage } from './session.js';

if (!estaAutenticado()) {
    window.location.replace('login.html');
} else {
    const usuario = obtenerSesion();
    // Usar usuario.nombre con textContent (no innerHTML).
}

document.querySelector('a[href="login.html"]')
    .addEventListener('click', () => cerrarSesionStorage());
```

## Pendientes para el equipo

- `login.html` y `registro.html` envían sus formularios con `method="get"`, por lo que **la contraseña aparece en la URL**. El JavaScript debe llamar a `preventDefault()`, y conviene cambiar el método a `post` cuando haya backend.
- Acordar con quien hace el login qué campos tendrá el usuario.
- Definir si la sesión debe expirar.
