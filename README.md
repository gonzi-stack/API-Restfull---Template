# API RESTful - Plantilla con Node.js y Express.js

Una plantilla profesional y completa para crear APIs RESTful siguiendo las mejores prácticas y convenciones REST.

## 🚀 Características

- ✅ **Convenciones REST estrictas** - URLs con sustantivos en plural, respeto de métodos HTTP
- ✅ **Versionado de API** - Estructura `/api/v1/...`
- ✅ **Seguridad** - Helmet, CORS, Rate Limiting, JWT
- ✅ **Múltiples bases de datos** - Prisma (MySQL/PostgreSQL) y Mongoose (MongoDB)
- ✅ **Socket.IO** - Comunicación en tiempo real
- ✅ **Webhooks** - Endpoint y modelo de eventos
- ✅ **Pasarelas de pago** - Stripe, Mercado Pago, Pagos360
- ✅ **Docker** - Desarrollo y producción containerizado
- ✅ **Documentación** - OpenAPI/Swagger integrado

## 📁 Estructura del Proyecto

```
├── src/
│   ├── config/           # Configuraciones (logger, socket, database)
│   │   └── database/     # Conexiones a bases de datos
│   ├── controllers/      # Controladores de endpoints
│   ├── middlewares/      # Middlewares (auth, rate limit, errors)
│   ├── models/
│   │   └── mongoose/     # Modelos de Mongoose
│   ├── routes/           # Definición de rutas
│   ├── services/         # Lógica de negocio
│   ├── utils/            # Utilidades y helpers
│   ├── validators/       # Validaciones de express-validator
│   ├── app.js            # Configuración de Express
│   └── index.js          # Punto de entrada
├── prisma/
│   └── schema.prisma     # Esquema de Prisma
├── documentation/        # Documentación del proyecto
├── docker-compose.yml    # Configuración de Docker
├── Dockerfile            # Imagen de Docker
├── .env.example          # Variables de entorno de ejemplo
└── package.json          # Dependencias y scripts
```

## 🛠️ Instalación

### 1. Clonar/Copiar el proyecto

```bash
# Si usas git
git clone <url-del-repositorio>
cd api-restful

# O simplemente copia los archivos
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

```bash
# Copiar archivo de ejemplo
cp .env.example .env

# Editar .env con tus configuraciones
```

### 4. Iniciar en desarrollo

```bash
npm run dev
```

## 📦 Scripts disponibles

| Script | Descripción |
|--------|-------------|
| `npm start` | Inicia el servidor en producción |
| `npm run dev` | Inicia con nodemon (hot reload) |
| `npm test` | Ejecuta tests con Jest |
| `npm run lint` | Ejecuta ESLint |
| `npm run lint:fix` | Corrige errores de ESLint |
| `npm run prisma:generate` | Genera cliente de Prisma |
| `npm run prisma:migrate` | Ejecuta migraciones de Prisma |
| `npm run docker:dev` | Inicia containers de desarrollo |
| `npm run docker:down` | Detiene containers |

## 🔧 Configuración de Base de Datos

### Opción 1: MySQL con Prisma

1. Editar `.env`:
```env
DATABASE_URL="mysql://root:password@localhost:3306/api_db"
```

2. Descomentar en `prisma/schema.prisma`:
```prisma
provider = "mysql"
```

3. Ejecutar migraciones:
```bash
npm run prisma:migrate
```

### Opción 2: PostgreSQL con Prisma

1. Editar `.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/api_db"
```

2. Ejecutar migraciones:
```bash
npm run prisma:migrate
```

### Opción 3: MongoDB con Mongoose

1. Editar `.env`:
```env
MONGODB_URI="mongodb://localhost:27017/api_db"
```

2. Descomentar la conexión en `src/index.js`:
```javascript
await connectMongoose();
```

## 🔒 Seguridad

La plantilla incluye:

- **Helmet** - Headers de seguridad HTTP
- **CORS** - Control de acceso cross-origin
- **Rate Limiting** - Límite de requests por IP
- **JWT** - Autenticación con tokens
- **bcrypt** - Hashing de contraseñas
- **express-validator** - Validación de entrada

## 📡 API Endpoints

### Autenticación

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Registrar usuario |
| POST | `/api/v1/auth/login` | Iniciar sesión |
| POST | `/api/v1/auth/logout` | Cerrar sesión |
| GET | `/api/v1/auth/me` | Usuario actual |

### Usuarios (CRUD)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/users` | Listar usuarios |
| GET | `/api/v1/users/:id` | Obtener usuario |
| POST | `/api/v1/users` | Crear usuario |
| PUT | `/api/v1/users/:id` | Actualizar (completo) |
| PATCH | `/api/v1/users/:id` | Actualizar (parcial) |
| DELETE | `/api/v1/users/:id` | Eliminar usuario |

### Webhooks

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/webhooks/events` | Recibir eventos |
| POST | `/api/v1/webhooks/stripe` | Webhook de Stripe |
| POST | `/api/v1/webhooks/mercadopago` | Webhook de MP |

## 📖 Documentación

Accede a la documentación Swagger en:
```
http://localhost:3000/api/v1/docs
```

## 🐳 Docker

### Desarrollo con Docker

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f api

# Detener servicios
docker-compose down
```

### Producción

```bash
# Construir imagen
docker build -t api-restful .

# Ejecutar
docker run -p 3000:3000 --env-file .env api-restful
```

## 📚 Más Documentación

Ver la carpeta `/documentation` para guías detalladas:

- `project-structure.md` - Estructura del proyecto
- `database-setup.md` - Configuración de bases de datos
- `middlewares.md` - Uso de middlewares
- `socket-io.md` - Configuración de Socket.IO
- `webhooks.md` - Implementación de webhooks
- `payment-gateways.md` - Pasarelas de pago
- `docker-deployment.md` - Despliegue con Docker

## 📄 Licencia

MIT License - Ver `LICENSE` para más detalles.
