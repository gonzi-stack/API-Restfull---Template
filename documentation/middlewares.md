# Middlewares

Documentación de todos los middlewares disponibles en la plantilla y cómo usarlos.

## 📋 Índice

1. [Rate Limiter](#rate-limiter)
2. [Autenticación (JWT)](#autenticación-jwt)
3. [Autorización (Roles)](#autorización-roles)
4. [Validación](#validación)
5. [Logging](#logging)
6. [Manejo de Errores](#manejo-de-errores)

---

## Rate Limiter

Limita el número de peticiones por IP para prevenir ataques de fuerza bruta y DoS.

### Tipos Disponibles

```javascript
const { 
  rateLimiter,           // General: 100 req/15min
  authRateLimiter,       // Auth: 5 req/15min
  heavyOperationRateLimiter  // Operaciones pesadas: 10 req/hora
} = require('./middlewares/rateLimiter');
```

### Uso en Rutas

```javascript
const express = require('express');
const router = express.Router();
const { authRateLimiter } = require('../middlewares/rateLimiter');

// Aplicar rate limiting estricto a login
router.post('/login', authRateLimiter, authController.login);
```

### Personalizar Límites

Editar `.env`:
```env
RATE_LIMIT_WINDOW_MS=900000  # 15 minutos en ms
RATE_LIMIT_MAX_REQUESTS=100  # Máximo de requests
```

O crear un limiter personalizado:
```javascript
const rateLimit = require('express-rate-limit');

const customLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 50,
  message: {
    success: false,
    error: { code: 'LIMIT_EXCEEDED', message: 'Límite alcanzado' }
  }
});
```

---

## Autenticación (JWT)

Verifica que el usuario tenga un token JWT válido.

### Middleware: `authenticate`

```javascript
const { authenticate } = require('../middlewares/auth');

// Ruta protegida
router.get('/profile', authenticate, (req, res) => {
  // req.user contiene los datos del token decodificado
  res.json({ user: req.user });
});
```

### Middleware: `authenticateApiKey`

Para endpoints que requieren API Key en lugar de JWT:

```javascript
const { authenticateApiKey } = require('../middlewares/auth');

router.post('/webhook', authenticateApiKey, webhookController.handle);
```

El cliente debe enviar header:
```
X-API-Key: tu_api_key_aqui
```

### Middleware: `optionalAuth`

Para rutas donde la autenticación es opcional:

```javascript
const { optionalAuth } = require('../middlewares/auth');

router.get('/products', optionalAuth, (req, res) => {
  if (req.user) {
    // Usuario autenticado - mostrar precios especiales
  } else {
    // Usuario anónimo
  }
});
```

---

## Autorización (Roles)

Verifica que el usuario tenga los roles o permisos necesarios.

### Middleware: `authorize`

```javascript
const { authenticate, authorize } = require('../middlewares/auth');

// Solo admins pueden eliminar usuarios
router.delete(
  '/users/:id',
  authenticate,
  authorize('admin'),
  usersController.delete
);

// Admins y moderadores pueden editar
router.put(
  '/posts/:id',
  authenticate,
  authorize('admin', 'moderator'),
  postsController.update
);
```

### Middleware: `hasPermission`

Para control granular de permisos:

```javascript
const { authenticate, hasPermission } = require('../middlewares/auth');

router.post(
  '/reports/export',
  authenticate,
  hasPermission('reports:export'),
  reportsController.export
);
```

---

## Validación

Procesa las reglas de validación de express-validator.

### Crear Validadores

```javascript
// src/validators/products.validator.js
const { body, param, query } = require('express-validator');

const createProductValidation = [
  body('name')
    .notEmpty().withMessage('El nombre es requerido')
    .isLength({ max: 100 }).withMessage('Máximo 100 caracteres'),
  
  body('price')
    .isFloat({ min: 0 }).withMessage('El precio debe ser mayor a 0'),
  
  body('category')
    .optional()
    .isMongoId().withMessage('ID de categoría inválido'),
];

const getProductsValidation = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = { createProductValidation, getProductsValidation };
```

### Aplicar Validación

```javascript
const { validate } = require('../middlewares/validate');
const { createProductValidation } = require('../validators/products.validator');

router.post(
  '/products',
  createProductValidation,  // Reglas de validación
  validate,                 // Procesa errores
  productController.create
);
```

### Respuesta de Error de Validación

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Error de validación",
    "validationErrors": [
      {
        "field": "name",
        "message": "El nombre es requerido",
        "value": ""
      },
      {
        "field": "price",
        "message": "El precio debe ser mayor a 0",
        "value": -10
      }
    ]
  }
}
```

---

## Logging

Registra información de cada petición HTTP.

### Configuración

El middleware `requestLogger` se aplica globalmente en `app.js`:

```javascript
const { requestLogger } = require('./middlewares/requestLogger');
app.use(requestLogger);
```

### Ejemplo de Logs

```
2024-01-15 10:30:45 [http]: ➡️ GET /api/v1/users [abc123-def456]
2024-01-15 10:30:45 [http]: ⬅️ GET /api/v1/users ✅ 200 - 45ms [abc123-def456]
```

### Request ID

Cada petición recibe un ID único disponible en:
- `req.requestId`
- Header de respuesta: `X-Request-ID`

Útil para debugging y correlación de logs.

---

## Manejo de Errores

### Errores Personalizados

```javascript
const { AppError, NotFoundError, ConflictError } = require('../utils/errors');

// En un servicio o controlador:
const getUser = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    throw new NotFoundError('Usuario');
  }
  return user;
};

const createUser = async (data) => {
  const exists = await User.findByEmail(data.email);
  if (exists) {
    throw new ConflictError('El email ya está registrado');
  }
  // ...
};
```

### Clases de Error Disponibles

| Clase | Código HTTP | Uso |
|-------|-------------|-----|
| `AppError` | Variable | Error genérico |
| `ValidationError` | 400 | Datos inválidos |
| `AuthenticationError` | 401 | No autenticado |
| `AuthorizationError` | 403 | Sin permisos |
| `NotFoundError` | 404 | Recurso no existe |
| `ConflictError` | 409 | Conflicto (ej: duplicado) |

### Formato de Respuesta de Error

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Usuario no encontrado"
  }
}
```

En desarrollo, incluye stack trace:
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Usuario no encontrado",
    "stack": "NotFoundError: Usuario no encontrado\n    at..."
  }
}
```

---

## 🔧 Crear Middleware Personalizado

```javascript
// src/middlewares/customMiddleware.js

const customMiddleware = (options = {}) => {
  return (req, res, next) => {
    // Lógica del middleware
    
    // Modificar request
    req.customData = 'algo';
    
    // Validar algo
    if (!req.headers['x-custom']) {
      return res.status(400).json({
        success: false,
        error: { message: 'Header X-Custom requerido' }
      });
    }
    
    // Continuar al siguiente middleware/controlador
    next();
  };
};

module.exports = { customMiddleware };
```

Uso:
```javascript
const { customMiddleware } = require('../middlewares/customMiddleware');

router.get('/custom', customMiddleware({ option: true }), controller.handle);
```
