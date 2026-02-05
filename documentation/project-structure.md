# Estructura del Proyecto

Este documento describe la organización de archivos y carpetas de la plantilla API RESTful.

## 📁 Árbol de Directorios

```
api-restful/
├── src/                          # Código fuente principal
│   ├── config/                   # Configuraciones de la aplicación
│   │   ├── database/            # Conexiones a bases de datos
│   │   │   ├── index.js         # Exportaciones de database
│   │   │   ├── mongoose.js      # Conexión MongoDB
│   │   │   └── prisma.js        # Conexión Prisma
│   │   ├── logger.js            # Configuración de Winston
│   │   └── socket.js            # Configuración de Socket.IO
│   │
│   ├── controllers/              # Controladores (lógica de endpoints)
│   │   ├── index.js             # Exportaciones
│   │   ├── auth.controller.js   # Controlador de autenticación
│   │   ├── users.controller.js  # Controlador de usuarios
│   │   └── webhooks.controller.js # Controlador de webhooks
│   │
│   ├── middlewares/              # Middlewares de Express
│   │   ├── index.js             # Exportaciones
│   │   ├── auth.js              # Autenticación y autorización
│   │   ├── errorHandler.js      # Manejo global de errores
│   │   ├── notFoundHandler.js   # Manejo de rutas 404
│   │   ├── rateLimiter.js       # Rate limiting
│   │   ├── requestLogger.js     # Logging de requests
│   │   └── validate.js          # Validación de datos
│   │
│   ├── models/                   # Definición de modelos
│   │   └── mongoose/            # Modelos de Mongoose
│   │       ├── index.js         # Exportaciones
│   │       ├── user.model.js    # Modelo de usuario
│   │       └── webhookEvent.model.js # Modelo de evento
│   │
│   ├── routes/                   # Definición de rutas
│   │   ├── index.js             # Router principal
│   │   ├── auth.routes.js       # Rutas de autenticación
│   │   ├── users.routes.js      # Rutas de usuarios (CRUD)
│   │   └── webhooks.routes.js   # Rutas de webhooks
│   │
│   ├── services/                 # Lógica de negocio
│   │   ├── index.js             # Exportaciones
│   │   ├── auth.service.js      # Lógica de autenticación
│   │   ├── payments.service.js  # Lógica de pagos
│   │   ├── users.service.js     # Lógica de usuarios
│   │   └── webhooks.service.js  # Lógica de webhooks
│   │
│   ├── utils/                    # Utilidades y helpers
│   │   ├── index.js             # Exportaciones
│   │   ├── errors.js            # Clases de error personalizadas
│   │   ├── helpers.js           # Funciones auxiliares
│   │   └── responses.js         # Respuestas estandarizadas
│   │
│   ├── validators/               # Validadores de express-validator
│   │   ├── index.js             # Exportaciones
│   │   ├── auth.validator.js    # Validadores de auth
│   │   └── users.validator.js   # Validadores de usuarios
│   │
│   ├── app.js                    # Configuración de Express
│   └── index.js                  # Punto de entrada principal
│
├── prisma/                       # Configuración de Prisma ORM
│   └── schema.prisma            # Esquema de base de datos
│
├── documentation/                # Documentación del proyecto
│   ├── openapi.yaml             # Especificación OpenAPI/Swagger
│   ├── project-structure.md     # Este archivo
│   ├── database-setup.md        # Configuración de bases de datos
│   ├── middlewares.md           # Documentación de middlewares
│   ├── socket-io.md             # Guía de Socket.IO
│   ├── webhooks.md              # Documentación de webhooks
│   ├── payment-gateways.md      # Pasarelas de pago
│   └── docker-deployment.md     # Despliegue con Docker
│
├── logs/                         # Archivos de log (auto-generado)
├── public/                       # Archivos estáticos (opcional)
├── .env                          # Variables de entorno
├── .env.example                  # Ejemplo de variables de entorno
├── .eslintrc.json               # Configuración de ESLint
├── .gitignore                    # Archivos ignorados por Git
├── docker-compose.yml            # Configuración de Docker Compose
├── Dockerfile                    # Imagen de Docker
├── package.json                  # Dependencias y scripts
└── README.md                     # Documentación principal
```

## 🎯 Responsabilidades por Carpeta

### `/src/config/`
Contiene toda la configuración de la aplicación:
- Conexiones a bases de datos (Prisma, Mongoose)
- Configuración del logger (Winston)
- Configuración de Socket.IO

### `/src/controllers/`
Los controladores reciben las peticiones HTTP y devuelven respuestas:
- Extraen datos de `req.params`, `req.query`, `req.body`
- Llaman a los servicios correspondientes
- Formatean y envían la respuesta

### `/src/middlewares/`
Funciones que se ejecutan antes de llegar al controlador:
- `auth.js` - Verifica tokens JWT y roles
- `rateLimiter.js` - Limita requests por IP
- `errorHandler.js` - Maneja errores globalmente
- `validate.js` - Procesa errores de validación

### `/src/models/`
Definición de esquemas y modelos de datos:
- **Mongoose**: Modelos para MongoDB
- **Prisma**: El esquema está en `/prisma/schema.prisma`

### `/src/routes/`
Define las rutas HTTP disponibles:
- Mapea URLs a controladores
- Aplica middlewares específicos por ruta
- Agrupa rutas por recurso

### `/src/services/`
Contiene la lógica de negocio:
- Interactúa con la base de datos
- Procesa datos y aplica reglas de negocio
- Es independiente de HTTP (reutilizable)

### `/src/utils/`
Funciones auxiliares reutilizables:
- `errors.js` - Clases de error personalizadas
- `helpers.js` - Funciones utilitarias comunes
- `responses.js` - Formatos de respuesta estandarizados

### `/src/validators/`
Reglas de validación con express-validator:
- Validan datos de entrada
- Sanitizan inputs (trim, escape, etc.)
- Definen mensajes de error personalizados

## 🔄 Flujo de una Petición

```
Cliente
   │
   ▼
┌─────────────────┐
│   Express App   │
│   (app.js)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Middlewares   │  ← Helmet, CORS, Rate Limit, Auth
│   Globales      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│     Router      │  ← Mapea URL a controlador
│  (routes/*.js)  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Validators    │  ← Valida datos de entrada
│                 │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Controller    │  ← Procesa request
│                 │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Service      │  ← Lógica de negocio
│                 │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Database/ORM   │  ← Acceso a datos
│                 │
└─────────────────┘
```

## 📝 Convenciones de Nombres

### Archivos
- Controllers: `<recurso>.controller.js`
- Routes: `<recurso>.routes.js`
- Services: `<recurso>.service.js`
- Models: `<recurso>.model.js`
- Validators: `<recurso>.validator.js`

### Funciones en Controllers
- `getAll` - Listar recursos
- `getById` - Obtener uno por ID
- `create` - Crear nuevo
- `update` - Actualizar completo (PUT)
- `patch` - Actualizar parcial (PATCH)
- `delete` - Eliminar

### Rutas REST
- `GET /recursos` - Listar
- `GET /recursos/:id` - Obtener uno
- `POST /recursos` - Crear
- `PUT /recursos/:id` - Reemplazar
- `PATCH /recursos/:id` - Actualizar parcial
- `DELETE /recursos/:id` - Eliminar
