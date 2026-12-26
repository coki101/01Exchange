# o1.exchange

Dashboard web de accesos oficiales a o1.exchange (Website, Launchpad, Trading App, X, Discord y Telegram). No es un exchange adicional ni ejecuta operaciones financieras.

## Ejecutar
Requiere Node.js 24 (Node 22.13+ compatible).
```bash
npm ci
npm test
npm run check
npm start
```
Abre http://localhost:3000. Para desarrollo local, SQLite guarda datos en `data/o1.sqlite`. Para administración, configura `ADMIN_PASSWORD` (mínimo 12 caracteres) y reinicia. No hay credenciales por defecto.

## Arquitectura
- HTTP Node.js: API real, redirecciones 302 registradas, autenticación de administrador con sesión aleatoria HttpOnly y SameSite, validación de origen y límite de intentos.
- PostgreSQL por `DATABASE_URL` (recomendado en producción); SQLite es una alternativa de desarrollo, no persistencia durable en un servicio Render gratuito.
- Arte cinematográfico original: cuatro renders de alto detalle (Hero, Website, Launchpad y Trading App) en WebP local; composición a sangre, movimiento por puntero, reflejos animados y respeto al movimiento reducido. Las velas son ilustrativas y no representan precios reales. El render geométrico anterior queda en el repositorio pero no se utiliza en la portada.
- UI responsive, respeto a movimiento reducido, alternativa no-WebGL, copia de enlaces y navegación a destinos oficiales.
- Contador de redirecciones (no de usuarios únicos), privado en /admin.

## Render
El Dockerfile ejecuta el servidor en el puerto de entorno PORT (10000 por defecto). Servicio web, no static site. Configura:
- DATABASE_URL: cadena PostgreSQL con TLS; no incluir en git.
- ADMIN_PASSWORD: secreto de al menos 12 caracteres. Se recomienda 24+ caracteres aleatorios.
- PUBLIC_ORIGIN: URL pública exacta sin barra final (por ejemplo `https://zero1exchange.onrender.com`).
- Health: GET /health.
La primera ejecución crea la tabla y los seis enlaces de forma idempotente. Deshabilitar un enlace conserva el historial y lo excluye del dashboard y de las redirecciones.

## Seguridad y validación
`npm test`: rutas, nueve recursos, destinos exactos, registro de redirecciones, acceso privado, logout, origen, validación URL, persistencia tras reinicio y ausencia de contraseña por defecto. El servidor no guarda los IP de visitantes en la base de datos. Sesiones de administrador expiran a 8 h y al reiniciar.
El acabado visual debe comprobarse en navegador con GPU y dispositivos reales. No se afirma calidad AAA certificada ni tiempos de frame concretos sin medición.

## Configurar el CA desde GitHub

Edita `src/config/token.json` en la rama `main`. Sustituye el valor vacío de `contractAddress` por la dirección completa del contrato (Solana base58 de 32 bytes o EVM hexadecimal de 20 bytes). Guarda el commit: Render ejecuta un despliegue automático, y la portada obtiene el CA mediante `GET /api/config`. Si está vacío, el botón Copy CA permanece deshabilitado. La validación es de formato, no una confirmación on-chain de la identidad del contrato.

## Recursos visuales

Los cuatro WebP están en `public/art/`. Se sirven desde Node mediante rutas explícitas. Las ilustraciones originales no son capturas ni recortes de una maqueta.

La portada renderiza las tarjetas y el CA directamente desde el servidor. La hoja de estilos se incluye en el HTML y el módulo de interacción tiene una ruta versionada. HTML, CSS y JS se sirven sin caché para evitar mezclar versiones.
