# Nova Finance — Sistema Bancario Web

Aplicación web de banca digital que permite a los usuarios registrarse con validación de identidad y edad, iniciar sesión de forma segura mediante persistencia en **JSON Server** y gestionar sus finanzas personales, cuentas de ahorro y transferencias desde un panel protegido.

---

## Características principales

* **Landing Page (`index.html`):** Página principal restaurada y optimizada con la presentación de Nova Finance y accesos directos al inicio de sesión y creación de cuenta.
* **Registro con validación y cálculo de edad (`registro.html` / `js/registro.js`):**
  * Validación en tiempo real de nombre completo, documento de identidad (6 a 10 dígitos), correo electrónico, celular colombiano (10 dígitos iniciando en `3`) y contraseña segura.
  * Cálculo dinámico en vivo de la edad del usuario a partir de su fecha de nacimiento y restricción estricta para mayores de 18 años.
  * Alertas interactivas con SweetAlert2 y verificación de registros duplicados.
* **Autenticación e integración con JSON Server (`login.html`):**
  * Validación de credenciales contra la API REST simulada (`JSON Server`).
  * Creación y persistencia de sesión activa al iniciar sesión correctamente.
* **Módulos de sesión y guardia de rutas:**
  * Protección de vistas privadas (`dashboard.html`): redirige automáticamente al login si no existe una sesión activa.
  * Cierre de sesión seguro con limpieza del estado del usuario.
* **Panel financiero (`dashboard.html`):**
  * Visualización de saldo total consolidado, ingresos y gastos del mes.
  * Gestión de cuentas (Cuenta principal, Cuenta secundaria y Cuenta de gastos).
  * Módulo de transferencias entre cuentas propias o a terceros y consulta de movimientos recientes.

---

## Tecnologías utilizadas

* **HTML5 & CSS3 (Tailwind CSS):** Estructura semántica accesible (`ARIA`) y diseño responsivo.
* **JavaScript (ES6+):** Arquitectura modular para sesión, guardia de rutas, validaciones con expresiones regulares y peticiones asíncronas (`fetch`).
* **JSON Server:** Backend simulado mediante API REST (`db.json`) para la gestión de usuarios y sesiones.
* **SweetAlert2:** Notificaciones y alertas visuales interactivas.

---

## Estructura del proyecto

```text
sistema-bancario-web/
├── css/
│   └── styles.css          # Estilos personalizados complementarios
├── js/
│   ├── main.js             # Lógica general y del panel financiero
│   ├── registro.js         # Validaciones y cálculo de edad en el registro
│   └── sesion.js           # Módulos de sesión y guardia de rutas protegidas
├── index.html              # Landing page principal
├── login.html              # Vista de inicio de sesión integrada con JSON Server
├── registro.html           # Formulario de creación de cuenta
├── dashboard.html          # Panel principal protegido del cliente
├── db.json                 # Base de datos local para JSON Server
└── README.md               # Documentación del proyecto
```

---

## Instalación y ejecución local

1. **Clona el repositorio:**
   ```bash
   git clone <url-del-repositorio>
   cd sistema-bancario-web
   ```

2. **Inicia el servidor de datos (JSON Server):**
   Asegúrate de tener Node.js instalado y ejecuta en la raíz del proyecto:
   ```bash
   npx json-server --watch db.json --port 3000
   ```

3. **Ejecuta la aplicación web:**
   * Abre el proyecto en Visual Studio Code y levanta `index.html` usando la extensión **Live Server** (`http://127.0.0.1:5500`).

---

## Historial de funcionalidades integradas

* **Módulos de sesión y guardia de rutas (`GROK-9..12`):** Control de acceso a rutas privadas y manejo centralizado de la sesión del usuario.
* **Integración con JSON Server:** Conexión del formulario de `login.html` con la base de datos REST y protección del panel principal.
* **Restauración de Landing Page:** Corrección y limpieza de `index.html` como página de bienvenida principal.
* **Cálculo de edad en registro:** Visualización dinámica de la edad calculada en `registro.html` antes de enviar el formulario.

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
