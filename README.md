# TaskFlow - Despliegue con Docker y Nube

[![CI](https://github.com/Franklin1203/taskflowFranklin-mongoDB/actions/workflows/ci.yml/badge.svg)](https://github.com/Franklin1203/taskflowFranklin-mongoDB/actions/workflows/ci.yml)
[![CD](https://github.com/Franklin1203/taskflowFranklin-mongoDB/actions/workflows/cd.yml/badge.svg)](https://github.com/Franklin1203/taskflowFranklin-mongoDB/actions/workflows/cd.yml)

<p>
TaskFlow es una aplicación full stack para la gestión eficiente de tareas.
</p>

### Requisitos previos

> Instalar Docker Desktop

### Para levantar el proyecto en local

> Clonar repositorio

```bash
git clone [https://github.com/Franklin1203/taskflowFranklin-mongoDB.git](https://github.com/Franklin1203/taskflowFranklin-mongoDB.git)
cd taskflowFranklin-mongoDB
```

> Configurar variables de entorno (copia `.env.example` a `.env` y reemplaza las credenciales con las tuyas)

```bash
cp .env.example .env
```

### Construir y Levantar los Contenedores

```bash
docker compose up -d --build
```

### Verificar la Salud de los Servicios

```bash
docker compose ps
```

### Puertos y URLs para probarlo en local

```text
Aplicación Web (Frontend): http://localhost:8080
Estado de la API (Liveness): http://localhost:3008/health
Disponibilidad con BD (Readiness): http://localhost:3008/ready
Conexión a MongoDB: mongodb://localhost:27017
```

### Comandos para detener contenedores y borrar datos

> Para apagar contenedores

```bash
docker compose down
```

> Para apagar contenedores y borrar datos

```bash
docker compose down -v
```

### Arquitectura en Producción

> Flujo y servicios en la nube

```text
Usuario (Navegador)
   │
   ▼
Frontend (React + Vite) ──► Vercel (despliegue automático desde main, rewrites SPA en vercel.json)
   │  HTTPS (VITE_API_URL)
   ▼
Backend API (Node.js + Express) ──► Render (contenedor Docker desde GHCR, logs JSON con Pino, validación con Zod)
   │  MONGO_URI (TLS)
   ▼
Base de Datos ──► MongoDB Atlas (clúster gestionado en la nube)

Monitoreo continuo ──► UptimeRobot consultando GET /health y GET /ready con alertas por caída
```

### URLs Públicas

```text
Frontend (Vercel): https://<TU_URL_DE_VERCEL>.vercel.app
API Base (Render): [https://taskflow-api-sha-82fb594.onrender.com](https://taskflow-api-sha-82fb594.onrender.com)
Healthcheck Liveness: [https://taskflow-api-sha-82fb594.onrender.com/health](https://taskflow-api-sha-82fb594.onrender.com/health)
Healthcheck Readiness (ping a MongoDB): [https://taskflow-api-sha-82fb594.onrender.com/ready](https://taskflow-api-sha-82fb594.onrender.com/ready)
Página de Estado (Uptime): https://<TU_URL_DE_STATUS_PAGE>
```

### Pipeline de CI/CD

> Integración Continua (CI) - En cada Pull Request hacia `main`

```text
API (api-taskflow): instalación de dependencias, lint y tests
Frontend (frontend): instalación de dependencias, lint, tests y build
Docker: validación de construcción de imágenes
Protección de rama: si algún check falla, se bloquea el merge a main
```

> Despliegue Continuo (CD) - Al hacer merge a `main` o crear un tag de versión

```text
Construye y publica automáticamente las imágenes en paralelo (api y web)
En merge a main genera los tags: sha-<commit> y latest
Con un tag de Git (ej. v1.0.0) genera los tags de versión: 1.0.0 y 1.0
Despliega automáticamente la nueva versión en producción (Render + Vercel)
```

> Publicación de imágenes en GitHub Container Registry (GHCR)

```text
API: ghcr.io/franklin1203/taskflow-api
Frontend: ghcr.io/franklin1203/taskflow-web
```

> Levantar el proyecto usando las imágenes publicadas en GHCR

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

### Mini Runbook de Operación (Logs y Rollback)

> 1. Dónde ver los logs

```text
En Producción (Render):
- Ir al servicio taskflow-api en Render → pestaña "Logs"
- Los logs se emiten en JSON estructurado (Pino) con reqId, nivel (info/warn/error/fatal) y versión
- Puedes filtrar por reqId (cabecera x-request-id) o por "level":50 para errores 5xx

En Local (Docker Compose):
- docker compose logs -f api
- docker compose logs -f web
```

> 2. Pasos ante un incidente

```text
1. Detectar: revisar alerta del monitor de uptime
2. Evaluar: revisar /health, /ready, logs en Render y estado de MongoDB Atlas
3. Mitigar: hacer rollback primero para restaurar el servicio
4. Corregir: aplicar el fix en una rama nueva mediante Pull Request (CI + CD)
5. Aprender: documentar qué falló y cómo evitarlo
```

> 3. Cómo hacer Rollback

```text
Opción A - Rollback rápido en Render (API):
- Entrar a Render → pestaña "Deploys" → ubicar el último despliegue exitoso → hacer clic en "Rollback to this deploy"

Opción B - Rollback por imagen fija en GHCR:
- En Render → Settings → Image URL, cambiar :latest por el tag estable anterior:
  ghcr.io/franklin1203/taskflow-api:sha-<commit_bueno>

Opción C - Rollback rápido en Vercel (Frontend):
- Entrar al proyecto en Vercel → pestaña "Deployments" → abrir el despliegue estable anterior → "Promote to Production"

Opción D - Rollback permanente en Git (solución definitiva):
- git revert <hash_del_commit_con_fallo>
- Subir mediante Pull Request a main para que CI/CD reconstruya y despliegue limpio
```

