# Nova Finance — Sistema Bancario Web

Aplicación web de banca digital educativa: registro con validación de identidad y edad, inicio de sesión contra **JSON Server** y un panel protegido para consultar cuentas, hacer depósitos y transferencias, ver movimientos y administrar el perfil.

---

## Características principales

* **Landing page (`index.html`):** presentación de Nova Finance con accesos al inicio de sesión y a la creación de cuenta.
* **Registro (`pages/registro.html` / `js/registro.js`):**
  * Validación en tiempo real de nombre, documento (6 a 10 dígitos), correo, celular colombiano (10 dígitos que empiezan por `3`) y contraseña (mínimo 8 caracteres, con letras y números).
  * Cálculo de la edad en vivo y restricción a mayores de 18 años.
  * Verificación de correo y documento duplicados.
  * Al terminar, muestra la página `registro-exitoso.html` con el aviso y un botón para iniciar sesión.
* **Inicio y cierre de sesión (`pages/login.html`, `js/login.js`, `js/logout.js`):** validación de credenciales, sesión persistente y cierre con confirmación.
* **Rutas protegidas (`js/routeGuard.js`, `js/session.js`):** el dashboard redirige al login si no hay sesión.
* **Panel financiero (`pages/dashboard.html`):**
  * Saldo total consolidado y tarjetas de cuentas.
  * **Depósitos** a cualquiera de tus cuentas.
  * **Transferencias** entre tus cuentas o a otra persona (el número de cuenta debe coincidir con el nombre del destinatario), con confirmación y reversión automática si algo falla.
  * Últimos cinco movimientos.
  * **Mi perfil** y **Seguridad** (cambio de contraseña).

### Reglas de negocio

* Cada operación (depósito o transferencia) admite como máximo **$50.000.000 COP**, solo en pesos enteros.
* Una transferencia no puede superar el saldo de la cuenta de origen ni tener el mismo origen y destino.

---

## Tecnologías utilizadas

* **HTML5 y CSS3 (Tailwind CSS por CDN):** estructura semántica y diseño responsivo.
* **JavaScript (ES modules):** sesión, validaciones y peticiones con `fetch`.
* **JSON Server:** API REST simulada sobre `db.json`.
* **SweetAlert2:** avisos y confirmaciones.
* **Web Crypto (SHA-256):** las contraseñas se guardan como hash.

---

## Estructura del proyecto

```text
sistema-bancario-web/
├── .vscode/settings.json     # Evita que Live Server recargue la página al cambiar db.json
├── css/styles.css            # Estilos complementarios
├── js/
│   ├── dashboard.js          # Saludo, iniciales y fecha del panel
│   ├── depositos.js          # Depósitos
│   ├── transferencias.js     # Transferencias
│   ├── perfil.js             # Perfil y cambio de contraseña
│   ├── saldo.js              # Cuentas, saldo consolidado y tope por operación
│   ├── movimiento.js         # Últimos movimientos
│   ├── login.js / logout.js  # Inicio y cierre de sesión
│   ├── registro.js           # Registro de usuarios
│   ├── session.js            # Sesión en localStorage
│   ├── routeGuard.js         # Protección de rutas
│   ├── hash.js               # Hash SHA-256 de contraseñas
│   └── mensajes.js           # Avisos dentro de los formularios
├── pages/
│   ├── login.html
│   ├── registro.html
│   ├── registro-exitoso.html
│   └── dashboard.html
├── index.html                # Landing page
├── db.json                   # Base de datos local (datos de ejemplo)
├── package.json
└── README.md
```

---

## Instalación y ejecución local

1. **Clona el repositorio e instala las dependencias** (necesitas Node.js):
   ```bash
   git clone https://github.com/Grok-Riwi/sistema-bancario-web.git
   cd sistema-bancario-web
   npm install
   ```

2. **Inicia la aplicación:**
   ```bash
   npm start
   ```
   JSON Server sirve la API y también las páginas.

3. **Abre** [http://localhost:3000](http://localhost:3000) en el navegador.

> Si prefieres **Live Server**, abre en VS Code la carpeta raíz del proyecto (el archivo `.vscode/settings.json` evita que la página se recargue cada vez que cambia `db.json`) y deja corriendo `npm start` para la API. Abre el proyecto siempre desde `localhost` o `127.0.0.1`: el cifrado de contraseñas no funciona desde la IP de tu red.

### Usuarios de ejemplo

| Usuario | Correo | Contraseña |
|---|---|---|
| Usuario Demo | `demo@nova.example` | `Demo12345` |
| Laura Demo | `laura@nova.example` | `Demo12345` |

Para probar una transferencia a otra persona, entra como Usuario Demo y envía a la cuenta `4821` de `Laura Demo`.

---

## Limitaciones conocidas (proyecto educativo)

* JSON Server no tiene autenticación: cualquiera que abra `http://localhost:3000/usuarios` ve los datos de los usuarios y los hashes de sus contraseñas.
* El inicio de sesión se verifica en el navegador y la sesión es un dato en `localStorage`. En un sistema real, esto debe hacerse en un servidor.
* El hash SHA-256 no usa sal. Es mejor que guardar texto plano, pero no es suficiente para producción.
* Las operaciones de dinero son varias escrituras seguidas; no hay transacciones reales.
* **No subas a GitHub datos reales** en `db.json`. Mientras pruebas, usa `git update-index --assume-unchanged db.json` para que tus pruebas locales no se suban.

---

## Flujo de trabajo en Git

1. Crea y cámbiate a tu rama personal desde `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b <nombre-de-tu-rama>
   ```
2. Confirma tus cambios y súbelos al repositorio remoto:
   ```bash
   git add .
   git commit -m "feat: descripción del cambio"
   git push -u origin <nombre-de-tu-rama>
   ```
3. Crea un **Pull Request** hacia `develop` para revisión e integración.

---

## Licencia

© 2026 Nova Finance. Proyecto desarrollado con fines educativos.
