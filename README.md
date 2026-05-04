# 🎡 Ruleta de Premios — Feria NINA

Web app ligera para la feria física de **NINA**: el visitante escanea un QR,
ingresa nombre y celular, gira una ruleta y recibe un código único que canjea
en el stand. El staff valida y redime los códigos desde un panel interno.

Construida sobre el edge de Cloudflare: **Vite + React** en el cliente,
**Pages Functions** en el servidor y **D1 (SQLite)** como base de datos.
Lista para soportar 100+ jugadores en simultáneo sin servidor propio.

---

## Tabla de contenidos

- [Características](#características)
- [Stack técnico](#stack-técnico)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Flujo de usuario](#flujo-de-usuario)
- [Reglas del sistema](#reglas-del-sistema)
- [Configuración de premios](#configuración-de-premios)
- [API](#api)
- [Modelo de datos](#modelo-de-datos)
- [Desarrollo local](#desarrollo-local)
- [Despliegue en Cloudflare Pages](#despliegue-en-cloudflare-pages)
- [Variables de entorno](#variables-de-entorno)
- [Operación durante la feria](#operación-durante-la-feria)
- [Seguridad](#seguridad)

---

## Características

- 🎯 **Ruleta visual** animada en SVG, totalmente responsive.
- 📱 **Una jugada por celular** validada en base de datos (no en cliente).
- 🎟️ **Códigos únicos** con formato `NINA-XXXX` (alfanumérico, alfabeto
  reducido para evitar ambigüedad).
- 🛠️ **Premios configurables** desde un único `prizes.json` (con sistema de
  pesos / probabilidades).
- 🔐 **Panel `/admin`** protegido con contraseña para verificar y redimir
  códigos en segundos.
- 📊 **Estadísticas en vivo** en el panel: total, redimidos y pendientes.
- ☁️ **Edge-native**: cero servidores que mantener, escala automática.

---

## Stack técnico

| Capa         | Tecnología                                              |
| ------------ | ------------------------------------------------------- |
| Frontend     | Vite + React 18 + TypeScript + React Router             |
| API          | Cloudflare Pages Functions (Workers, edge)              |
| Base de datos| Cloudflare D1 (SQLite serverless en el edge)            |
| Hosting      | Cloudflare Pages                                        |
| Estilos      | CSS plano (sin dependencias)                            |

> **¿Por qué no Next.js?** Para este caso de uso (sitio estático + 4 endpoints
> + DB clave-valor), Vite + Pages Functions es más rápido de desarrollar,
> arranca en milisegundos y se despliega 1-a-1 a Cloudflare sin adaptadores.

---

## Estructura del proyecto

```
ruleta-web/
├── functions/              # API en el edge (Cloudflare Pages Functions)
│   ├── _shared/utils.ts    # Utilidades: validación, códigos, premios
│   └── api/
│       ├── prizes.ts       # GET  → lista de premios
│       ├── play.ts         # POST → registrar jugador y asignar premio
│       ├── verify.ts       # POST → verificar código (admin)
│       ├── redeem.ts       # POST → marcar código redimido (admin)
│       └── stats.ts        # GET  → estadísticas (admin)
├── public/
│   ├── _redirects          # SPA fallback
│   └── favicon.svg
├── src/
│   ├── components/RouletteWheel.tsx
│   ├── lib/api.ts          # cliente HTTP del frontend
│   ├── pages/
│   │   ├── Landing.tsx     # /
│   │   ├── Wheel.tsx       # /play
│   │   ├── Result.tsx      # /result
│   │   └── Admin.tsx       # /admin
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── prizes.json             # Premios y pesos (editable)
├── schema.sql              # Esquema D1
├── wrangler.toml           # Config Cloudflare (D1 + vars)
├── vite.config.ts
└── package.json
```

---

## Flujo de usuario

1. **Landing (`/`)** — el cliente escanea el QR del stand. Ve el logo NINA y
   un formulario con **nombre** y **celular**. Pulsa _Participar_.
2. **Ruleta (`/play`)** — pulsa _Girar ruleta_. El servidor:
   - verifica que el celular no haya jugado antes,
   - selecciona un premio según los pesos de `prizes.json`,
   - genera un código único `NINA-XXXX`,
   - guarda el registro en D1.
   La ruleta se anima ~5 s y se detiene exactamente en el premio asignado.
3. **Premio (`/result`)** — pantalla con el premio ganado, el código grande y
   la instrucción _“Muestra este código en el stand”_.
4. **Panel staff (`/admin`)** — login con contraseña. Permite:
   - escribir un código y verificar que existe,
   - ver los datos del participante y el estado (pendiente / redimido),
   - marcar el código como redimido,
   - ver estadísticas en vivo.

---

## Reglas del sistema

- Un mismo número de celular **solo puede jugar una vez**. Validado tanto a
  nivel de aplicación como con un `UNIQUE` en la base de datos.
- Cada jugada genera un **código único** (`UNIQUE` en BD). Si por casualidad
  hubiese una colisión, el servidor reintenta hasta 8 veces.
- Los premios son **inmutables una vez asignados**: el código queda enlazado
  al premio. Lo que cambia con la redención es el `estado`.
- Los premios y sus probabilidades se editan en `prizes.json` (sin tocar
  código). Tras editar es necesario hacer redeploy.

---

## Configuración de premios

Edita [`prizes.json`](./prizes.json):

```json
[
  { "label": "15% en jeans",        "weight": 30 },
  { "label": "10% en chaquetas",    "weight": 25 },
  { "label": "20% segunda prenda",  "weight": 20 },
  { "label": "Accesorio gratis",    "weight": 15 },
  { "label": "Premio sorpresa",     "weight": 10 }
]
```

- `label`: texto que se muestra en la ruleta y en la pantalla de resultado.
- `weight`: peso relativo. La probabilidad real es `weight / sum(weights)`.
  En el ejemplo: 30 % / 25 % / 20 % / 15 % / 10 %.
- Soporta entre 2 y 10 premios. Más de 10 hace que las etiquetas sean ilegibles.

> Para que los cambios entren en producción, vuelve a desplegar:
> `npm run pages:deploy`.

---

## API

Todas las rutas devuelven JSON. Las rutas de admin requieren el header
`Authorization: Bearer <ADMIN_PASSWORD>`.

| Método | Ruta            | Auth  | Descripción                                       |
| ------ | --------------- | :---: | ------------------------------------------------- |
| GET    | `/api/prizes`   |  ❌   | Devuelve la lista de premios (con pesos).         |
| POST   | `/api/play`     |  ❌   | Registra al participante y asigna premio + código.|
| POST   | `/api/verify`   |  ✅   | Verifica un código y devuelve datos del participante. |
| POST   | `/api/redeem`   |  ✅   | Marca un código como redimido.                    |
| GET    | `/api/stats`    |  ✅   | Devuelve totales y desglose por premio.           |

### `POST /api/play`

```jsonc
// Request
{ "nombre": "Andrea", "celular": "3001234567" }

// 200 OK
{
  "nombre": "Andrea",
  "premio": "15% en jeans",
  "codigo": "NINA-7K2P",
  "prizeIndex": 0,
  "totalPrizes": 5
}

// 409 Conflict — celular ya participó
{ "error": "Este celular ya participó en la ruleta." }
```

### `POST /api/verify`

```jsonc
// Request
{ "codigo": "NINA-7K2P" }

// 200 OK — código válido
{
  "valid": true,
  "participant": {
    "id": "…uuid…",
    "nombre": "Andrea",
    "celular": "3001234567",
    "premio": "15% en jeans",
    "codigo": "NINA-7K2P",
    "estado": "pendiente",
    "fecha": "2026-04-29 14:32:11"
  }
}

// 200 OK — código no existe
{ "valid": false }
```

### `POST /api/redeem`

```jsonc
// Request
{ "codigo": "NINA-7K2P" }

// 200 OK
{ "ok": true, "codigo": "NINA-7K2P", "estado": "redimido" }

// 404 Not Found — código no existe
// 409 Conflict — código ya fue redimido
```

---

## Modelo de datos

Tabla `participants` (D1 / SQLite):

| Campo     | Tipo                              | Descripción                  |
| --------- | --------------------------------- | ---------------------------- |
| `id`      | TEXT PRIMARY KEY                  | UUID v4.                     |
| `nombre`  | TEXT NOT NULL                     | Nombre normalizado.          |
| `celular` | TEXT NOT NULL **UNIQUE**          | Solo dígitos.                |
| `premio`  | TEXT NOT NULL                     | Etiqueta del premio.         |
| `codigo`  | TEXT NOT NULL **UNIQUE**          | `NINA-XXXX`.                 |
| `estado`  | `pendiente` \| `redimido`         | Default `pendiente`.         |
| `fecha`   | TEXT NOT NULL (UTC)               | Default `datetime('now')`.   |

Índices auxiliares en `celular`, `codigo` y `estado` para búsquedas O(log n).

---

## Desarrollo local

### Requisitos

- Node.js 18 o superior
- Una cuenta gratuita de Cloudflare ([dash.cloudflare.com](https://dash.cloudflare.com))

### Setup inicial

```bash
# 1. Instalar dependencias
npm install

# 2. (Una sola vez) crear la base de datos D1
npx wrangler login
npx wrangler d1 create ruleta-nina
# → copia el database_id que devuelve y pégalo en wrangler.toml

# 3. Inicializar el esquema en D1 (local + remoto)
npm run db:init:local
npm run db:init:remote
```

### Levantar el entorno

Tienes dos modos:

```bash
# Modo Vite (solo frontend, sin API ni DB)
npm run dev
# → http://localhost:5173
```

```bash
# Modo Pages (frontend + Functions + D1 local)  ← recomendado
npm run build
npx wrangler pages dev ./dist
# → http://localhost:8788
```

> Para iterar rápido en la UI usa `npm run dev`.
> Para probar el flujo completo (jugar, verificar, redimir) usa
> `wrangler pages dev`, que sirve las Functions y conecta a D1 local.

---

## Despliegue en Cloudflare Pages

### Opción A — Desde la terminal (más rápido)

```bash
npm run pages:deploy
```

Esto compila el sitio (`vite build`) y sube `dist/` + `functions/` a
Cloudflare Pages.

### Opción B — Desde Git (CI/CD automático)

1. Sube el repo a GitHub / GitLab.
2. En el dashboard de Cloudflare → **Workers & Pages** → **Create** →
   **Pages** → **Connect to Git**.
3. Configura el build:
   - **Framework preset**: `None`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Asocia la base de datos D1:
   - **Settings → Functions → D1 database bindings**
   - Variable name: `DB`, Database: `ruleta-nina`.
5. Configura `ADMIN_PASSWORD` como **secret** en
   **Settings → Environment variables**.
6. Cada `git push` hará un deploy automático.

---

## Variables de entorno

| Variable         | Tipo    | Dónde se configura                    |
| ---------------- | ------- | ------------------------------------- |
| `ADMIN_PASSWORD` | secret  | `wrangler.toml` (dev) + Pages → Settings → Env vars (prod). **Cámbiala antes del evento.** |
| `DB`             | binding | `wrangler.toml` + Pages → Settings → Functions → D1 bindings |

---

## Operación durante la feria

1. Imprime el QR apuntando a la URL de producción (ej. `https://nina.pages.dev/`).
2. Abre `/admin` en una tablet del stand y deja la sesión iniciada.
3. Cuando un cliente muestre su código, escríbelo y pulsa **Verificar**.
4. Si está disponible, pulsa **Marcar como redimido**.
5. El contador de _redimidos_ y _pendientes_ se actualiza en vivo.

> Tip: si vas a manejar más de un stand simultáneamente, todos pueden usar
> `/admin` con la misma contraseña — la BD es la fuente única de la verdad.

---

## Seguridad

- El servidor decide el premio: el cliente **no** puede elegir o falsificarlo.
- `celular` y `codigo` tienen `UNIQUE` en BD: imposible duplicar registros
  por race condition.
- El panel `/admin` está protegido con un secret enviado como `Bearer` token
  en cada request. Es un esquema simple pensado para staff del stand; no es
  apto para audiencias hostiles. Para mayor seguridad considera Cloudflare
  Access encima de la ruta `/admin`.
- Los datos personales (`nombre`, `celular`) se almacenan únicamente para
  validar y entregar el premio. Define una política de borrado al cierre de
  la feria si aplica (RGPD / Habeas Data).

---

## Licencia

MIT — uso interno de NINA.
