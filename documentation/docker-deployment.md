# Despliegue con Docker

Guía para construir y desplegar la API usando Docker.

## 📋 Requisitos

- Docker 20.10+
- Docker Compose 2.0+

---

## 🚀 Desarrollo Local

### Iniciar Todos los Servicios

```bash
# Levantar API con bases de datos
docker-compose up -d

# Ver logs en tiempo real
docker-compose logs -f api
```

### Servicios Disponibles

Descomentar en `docker-compose.yml` según necesidad:

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| api | 3000 | API RESTful |
| mysql | 3306 | MySQL 8.0 |
| postgres | 5432 | PostgreSQL 15 |
| mongo | 27017 | MongoDB 7 |
| redis | 6379 | Redis 7 |
| adminer | 8080 | GUI para SQL |
| mongo-express | 8081 | GUI para MongoDB |

### Comandos Útiles

```bash
# Reconstruir imagen después de cambios en Dockerfile
docker-compose up -d --build

# Reiniciar un servicio específico
docker-compose restart api

# Ver recursos usados
docker stats

# Detener todo
docker-compose down

# Detener y eliminar volúmenes (⚠️ borra datos)
docker-compose down -v
```

---

## 🏭 Producción

### 1. Construir Imagen

```bash
docker build -t api-restful:latest .
```

### 2. Ejecutar Contenedor

```bash
docker run -d \
  --name api-restful \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e JWT_SECRET=tu_secreto_seguro \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  api-restful:latest
```

### 3. Con Docker Compose (Recomendado)

Crear `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  api:
    image: api-restful:latest
    restart: always
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
    env_file:
      - .env.production
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
```

Ejecutar:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🔧 Optimizaciones

### Multi-Stage Build

El Dockerfile incluye build multi-stage para reducir tamaño:

```dockerfile
# Etapa de build
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Etapa de producción (imagen final más pequeña)
FROM node:18-alpine AS production
COPY --from=builder /app/node_modules ./node_modules
COPY . .
CMD ["node", "src/index.js"]
```

### .dockerignore

Crear `.dockerignore`:

```
node_modules
npm-debug.log
.env
.env.*
!.env.example
.git
.gitignore
*.md
tests
coverage
.vscode
```

---

## 🌐 Despliegue en la Nube

### AWS ECS

1. Crear repositorio en ECR:
```bash
aws ecr create-repository --repository-name api-restful
```

2. Subir imagen:
```bash
aws ecr get-login-password | docker login --username AWS --password-stdin <account>.dkr.ecr.<region>.amazonaws.com

docker tag api-restful:latest <account>.dkr.ecr.<region>.amazonaws.com/api-restful:latest
docker push <account>.dkr.ecr.<region>.amazonaws.com/api-restful:latest
```

3. Crear Task Definition y Service en ECS

### Google Cloud Run

```bash
# Autenticar
gcloud auth configure-docker

# Tag y push
docker tag api-restful gcr.io/PROJECT_ID/api-restful
docker push gcr.io/PROJECT_ID/api-restful

# Desplegar
gcloud run deploy api-restful \
  --image gcr.io/PROJECT_ID/api-restful \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### DigitalOcean App Platform

1. Conectar repositorio de GitHub
2. Configurar como "Docker" app
3. Agregar variables de entorno
4. Desplegar

### Railway

```bash
# Instalar CLI
npm install -g @railway/cli

# Login y desplegar
railway login
railway init
railway up
```

---

## 🔒 Seguridad

### Usuario No-Root

El Dockerfile crea un usuario sin privilegios:

```dockerfile
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001
USER nodeuser
```

### Variables de Entorno Sensibles

Usar Docker secrets o servicios de gestión de secretos:

```yaml
# docker-compose con secretos
services:
  api:
    secrets:
      - jwt_secret
      - db_password

secrets:
  jwt_secret:
    external: true
  db_password:
    external: true
```

---

## 📊 Monitoreo

### Health Checks

El Dockerfile incluye health check:

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1
```

### Logs

```bash
# Ver logs
docker logs api-restful

# Seguir logs
docker logs -f api-restful

# Últimas 100 líneas
docker logs --tail 100 api-restful
```

### Integrar con Stack de Monitoreo

Agregar a docker-compose:

```yaml
services:
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml

  grafana:
    image: grafana/grafana
    ports:
      - "3001:3000"
```

---

## 🔄 CI/CD

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: docker build -t api-restful .
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker tag api-restful ${{ secrets.DOCKER_USERNAME }}/api-restful:latest
          docker push ${{ secrets.DOCKER_USERNAME }}/api-restful:latest
```

---

## ⚠️ Troubleshooting

### Container sale inmediatamente
```bash
docker logs api-restful
# Verificar errores de sintaxis o configuración
```

### Cannot connect to database
- Verificar que los containers estén en la misma red
- Usar nombre de servicio como host (ej: `postgres` no `localhost`)

### Permission denied
- Verificar que el usuario nodeuser tenga permisos
- Verificar ownership de volúmenes montados

### Out of memory
- Aumentar límites en deploy.resources
- Revisar memory leaks en la aplicación
