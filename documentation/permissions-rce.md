# Sistema de Permisos RCE

Documentación del sistema de permisos granular basado en **Resource:Action:Entity**.

## 📋 Conceptos

### Formato de Permisos

Los permisos siguen el formato: `resource:action:entity`

| Componente | Descripción | Ejemplos |
|------------|-------------|----------|
| `resource` | El recurso a acceder | `users`, `posts`, `orders` |
| `action` | La acción a realizar | `create`, `read`, `update`, `delete` |
| `entity` | Alcance del permiso | `own`, `team`, `*`, o un ID específico |

### Ejemplos de Permisos

```
users:read         → Puede leer cualquier usuario
users:read:own     → Puede leer solo su propio perfil
users:update:own   → Puede actualizar solo su perfil
posts:delete:123   → Puede eliminar solo el post con ID 123
posts:*            → Puede hacer cualquier acción en posts
*:*                → Super admin, acceso total
```

---

## 🎭 Roles Predefinidos

### Super Administrador (`superadmin`)
```javascript
permissions: ['*:*']
```
Acceso total al sistema.

### Administrador (`admin`)
```javascript
permissions: [
  'users:*',
  'roles:read',
  'roles:list',
  'posts:*',
  'products:*',
  'orders:*',
  'payments:read',
  'payments:list',
  'webhooks:*',
  'oauth_clients:*',
]
```

### Moderador (`moderator`)
```javascript
permissions: [
  'users:read',
  'users:list',
  'users:update:own',
  'posts:read',
  'posts:list',
  'posts:update',
  'posts:delete',
]
```

### Usuario (`user`)
```javascript
permissions: [
  'users:read:own',
  'users:update:own',
  'posts:create',
  'posts:read',
  'posts:list',
  'posts:update:own',
  'posts:delete:own',
  'orders:create',
  'orders:read:own',
  'orders:list:own',
]
```

### Invitado (`guest`)
```javascript
permissions: [
  'posts:read',
  'posts:list',
  'products:read',
  'products:list',
]
```

---

## 🔧 Uso en Código

### Verificar Permiso en Middleware

```javascript
const { authenticate, checkPermissionRCE } = require('../middlewares/auth');

// Verificar permiso simple
router.get('/reports',
  authenticate,
  checkPermissionRCE('reports', 'read'),
  reportsController.getAll
);

// Verificar permiso con contexto de entidad propia
router.get('/users/:id',
  authenticate,
  checkPermissionRCE('users', 'read', { ownerField: 'self' }),
  usersController.getById
);
```

### Verificar Permiso en Servicio

```javascript
const permissionsService = require('../services/permissions.service');

const updatePost = async (user, postId, data) => {
  const post = await Post.findById(postId);
  
  // Verificar si puede editar este post específico
  const canEdit = permissionsService.canAccessEntity(
    user,
    'posts',
    'update',
    post
  );
  
  if (!canEdit) {
    throw new ForbiddenError('No puedes editar este post');
  }
  
  return Post.update(postId, data);
};
```

### Verificar Múltiples Permisos

```javascript
const { can, getUserPermissions } = require('../services/permissions.service');

// Verificar si tiene alguno de varios permisos
const canModerate = 
  can(user, 'posts', 'delete') || 
  can(user, 'posts', 'update');

// Obtener todos los permisos del usuario
const permissions = getUserPermissions(user);
```

---

## 📡 Endpoints de Permisos

### Obtener Mis Permisos

```http
GET /api/v1/permissions/me
Authorization: Bearer <token>
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "role": "user",
    "roles": [],
    "permissions": ["users:read:own", "users:update:own", "posts:create", ...],
    "byResource": {
      "users": {
        "actions": [
          { "action": "read", "entity": "own" },
          { "action": "update", "entity": "own" }
        ],
        "hasFullAccess": false
      },
      "posts": {
        "actions": [
          { "action": "create", "entity": "*" },
          ...
        ],
        "hasFullAccess": false
      }
    },
    "isSuperAdmin": false
  }
}
```

### Verificar un Permiso

```http
POST /api/v1/permissions/check
Authorization: Bearer <token>

{
  "resource": "posts",
  "action": "update",
  "entityId": "123",
  "entityOwnerId": "user-456"
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "allowed": true,
    "permission": "posts:update",
    "context": {
      "resourceId": "123",
      "resourceOwnerId": "user-456"
    }
  }
}
```

### Listar Recursos Disponibles

```http
GET /api/v1/permissions/resources
```

### Listar Acciones Disponibles

```http
GET /api/v1/permissions/actions
```

---

## 👥 Gestión de Roles

### Listar Roles

```http
GET /api/v1/roles
Authorization: Bearer <token>
```

### Obtener Rol

```http
GET /api/v1/roles/:roleId
```

### Crear Rol (Admin)

```http
POST /api/v1/roles
Authorization: Bearer <admin_token>

{
  "name": "Editor de Contenido",
  "description": "Puede editar y publicar contenido",
  "permissions": [
    "posts:create",
    "posts:read",
    "posts:update",
    "posts:list",
    "media:create",
    "media:read",
    "media:delete:own"
  ]
}
```

### Actualizar Rol (Admin)

```http
PUT /api/v1/roles/:roleId
Authorization: Bearer <admin_token>

{
  "name": "Editor de Contenido Senior",
  "permissions": [
    "posts:*",
    "media:*"
  ]
}
```

### Eliminar Rol (Superadmin)

```http
DELETE /api/v1/roles/:roleId
Authorization: Bearer <superadmin_token>
```

⚠️ Los roles predefinidos (`superadmin`, `admin`, `moderator`, `user`, `guest`) no se pueden eliminar.

---

## 👤 Gestión de Permisos de Usuarios

### Obtener Permisos de Usuario

```http
GET /api/v1/users/:userId/permissions
Authorization: Bearer <admin_token>
```

### Asignar Permisos Adicionales

```http
POST /api/v1/users/:userId/permissions
Authorization: Bearer <admin_token>

{
  "permissions": [
    "reports:read",
    "analytics:read"
  ]
}
```

### Revocar Permisos

```http
DELETE /api/v1/users/:userId/permissions
Authorization: Bearer <admin_token>

{
  "permissions": ["reports:read"]
}
```

---

## 🎯 Entidades Especiales

### `own` - Solo Recursos Propios

El usuario solo puede acceder a recursos que le pertenecen.

```javascript
// Permiso: users:update:own

// ✅ Usuario 123 editando su perfil
context = { userId: '123', resourceOwnerId: '123' }
// Resultado: PERMITIDO

// ❌ Usuario 123 editando perfil de otro
context = { userId: '123', resourceOwnerId: '456' }
// Resultado: DENEGADO
```

### `team` - Recursos del Equipo

El usuario puede acceder a recursos de su equipo.

```javascript
// Permiso: projects:read:team

// ✅ Usuario del Team A accediendo a proyecto del Team A
context = { userTeamId: 'team-a', resourceTeamId: 'team-a' }
// Resultado: PERMITIDO

// ❌ Usuario del Team A accediendo a proyecto del Team B
context = { userTeamId: 'team-a', resourceTeamId: 'team-b' }
// Resultado: DENEGADO
```

### `*` - Todos los Recursos

Acceso a cualquier recurso de ese tipo.

### ID Específico

Acceso solo a un recurso con ID específico.

```javascript
// Permiso: projects:manage:project-123
// Solo puede gestionar el proyecto con ID "project-123"
```

---

## 🔄 Integración con JWT

Los permisos se incluyen en el token JWT:

```javascript
// Al generar token (auth.service.js)
const token = generateToken({
  id: user.id,
  email: user.email,
  role: user.role,
  permissions: getUserPermissions(user), // Incluir permisos
  teamId: user.teamId,
});
```

El middleware `authenticate` adjunta estos datos a `req.user`.

---

## 📊 Agregar Nuevos Recursos

### 1. Definir en permissions.js

```javascript
// src/config/permissions.js

const RESOURCES = {
  // ... existentes ...
  INVOICES: 'invoices',
  TICKETS: 'tickets',
};
```

### 2. Agregar a Roles

```javascript
const PREDEFINED_ROLES = {
  admin: {
    permissions: [
      // ... existentes ...
      'invoices:*',
      'tickets:*',
    ],
  },
  user: {
    permissions: [
      // ... existentes ...
      'invoices:read:own',
      'invoices:list:own',
      'tickets:create',
      'tickets:read:own',
    ],
  },
};
```

### 3. Usar en Rutas

```javascript
// routes/invoices.routes.js
router.get('/',
  authenticate,
  checkPermissionRCE('invoices', 'list'),
  invoicesController.getAll
);

router.get('/:id',
  authenticate,
  loadAndCheckEntity(Invoice.findById, 'invoices', 'read'),
  invoicesController.getById
);
```
