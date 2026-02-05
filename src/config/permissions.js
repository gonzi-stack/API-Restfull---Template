/**
 * @fileoverview Sistema de Permisos RCE (Resource:Controller:Entity)
 * 
 * Formato de permisos: "resource:action" o "resource:action:entityId"
 * 
 * Ejemplos:
 * - "users:read" - Puede leer cualquier usuario
 * - "users:create" - Puede crear usuarios
 * - "users:update:own" - Puede actualizar solo su propio perfil
 * - "posts:delete:123" - Puede eliminar solo el post con ID 123
 * - "*:*" - Acceso total (superadmin)
 */

/**
 * Acciones CRUD estándar
 */
const ACTIONS = {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    MANAGE: 'manage', // Incluye todas las acciones
};

/**
 * Recursos de la API
 */
const RESOURCES = {
    USERS: 'users',
    ROLES: 'roles',
    PERMISSIONS: 'permissions',
    POSTS: 'posts',
    PRODUCTS: 'products',
    ORDERS: 'orders',
    PAYMENTS: 'payments',
    WEBHOOKS: 'webhooks',
    OAUTH_CLIENTS: 'oauth_clients',
    OAUTH_TOKENS: 'oauth_tokens',
    SETTINGS: 'settings',
};

/**
 * Entidades especiales
 */
const ENTITIES = {
    OWN: 'own',      // Solo recursos propios del usuario
    TEAM: 'team',    // Recursos del equipo del usuario
    ALL: '*',        // Todos los recursos
};

/**
 * Roles predefinidos con sus permisos
 */
const PREDEFINED_ROLES = {
    superadmin: {
        name: 'Super Administrador',
        description: 'Acceso total al sistema',
        permissions: ['*:*'],
    },

    admin: {
        name: 'Administrador',
        description: 'Gestión completa excepto configuración de sistema',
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
        ],
    },

    moderator: {
        name: 'Moderador',
        description: 'Moderación de contenido',
        permissions: [
            'users:read',
            'users:list',
            'users:update:own',
            'posts:read',
            'posts:list',
            'posts:update',
            'posts:delete',
        ],
    },

    user: {
        name: 'Usuario',
        description: 'Usuario estándar',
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
        ],
    },

    guest: {
        name: 'Invitado',
        description: 'Acceso de solo lectura',
        permissions: [
            'posts:read',
            'posts:list',
            'products:read',
            'products:list',
        ],
    },
};

/**
 * Parsea un permiso en sus componentes
 * @param {string} permission - Permiso a parsear (ej: "users:read:own")
 * @returns {object} - { resource, action, entity }
 */
const parsePermission = (permission) => {
    const parts = permission.split(':');
    return {
        resource: parts[0] || '*',
        action: parts[1] || '*',
        entity: parts[2] || '*',
    };
};

/**
 * Construye un string de permiso
 * @param {string} resource - Recurso
 * @param {string} action - Acción
 * @param {string} entity - Entidad (opcional)
 * @returns {string}
 */
const buildPermission = (resource, action, entity = null) => {
    if (entity && entity !== '*') {
        return `${resource}:${action}:${entity}`;
    }
    return `${resource}:${action}`;
};

/**
 * Verifica si un permiso otorgado cubre un permiso requerido
 * @param {string} granted - Permiso que tiene el usuario
 * @param {string} required - Permiso requerido
 * @param {object} context - Contexto adicional (userId, resourceOwnerId, etc.)
 * @returns {boolean}
 */
const permissionMatches = (granted, required, context = {}) => {
    const g = parsePermission(granted);
    const r = parsePermission(required);

    // Wildcard total
    if (g.resource === '*' && g.action === '*') {
        return true;
    }

    // Verificar recurso
    if (g.resource !== '*' && g.resource !== r.resource) {
        return false;
    }

    // Verificar acción
    if (g.action !== '*' && g.action !== 'manage' && g.action !== r.action) {
        return false;
    }

    // Verificar entidad
    if (g.entity === '*') {
        return true;
    }

    if (g.entity === 'own') {
        // Solo permitir si el recurso pertenece al usuario
        return context.userId && context.resourceOwnerId &&
            context.userId === context.resourceOwnerId;
    }

    if (g.entity === 'team') {
        // Solo permitir si el recurso pertenece al equipo del usuario
        return context.userTeamId && context.resourceTeamId &&
            context.userTeamId === context.resourceTeamId;
    }

    // Entidad específica (ID)
    return g.entity === r.entity || g.entity === context.resourceId;
};

/**
 * Verifica si un usuario tiene un permiso específico
 * @param {array} userPermissions - Permisos del usuario
 * @param {string} requiredPermission - Permiso requerido
 * @param {object} context - Contexto adicional
 * @returns {boolean}
 */
const hasPermission = (userPermissions, requiredPermission, context = {}) => {
    if (!userPermissions || !Array.isArray(userPermissions)) {
        return false;
    }

    return userPermissions.some(granted =>
        permissionMatches(granted, requiredPermission, context)
    );
};

/**
 * Obtiene los permisos de un rol predefinido
 * @param {string} roleName - Nombre del rol
 * @returns {array}
 */
const getRolePermissions = (roleName) => {
    const role = PREDEFINED_ROLES[roleName.toLowerCase()];
    return role ? role.permissions : [];
};

/**
 * Expande los permisos de múltiples roles
 * @param {array} roleNames - Nombres de roles
 * @returns {array} - Permisos únicos combinados
 */
const expandRolePermissions = (roleNames) => {
    const permissions = new Set();

    roleNames.forEach(roleName => {
        const rolePerms = getRolePermissions(roleName);
        rolePerms.forEach(perm => permissions.add(perm));
    });

    return Array.from(permissions);
};

module.exports = {
    ACTIONS,
    RESOURCES,
    ENTITIES,
    PREDEFINED_ROLES,
    parsePermission,
    buildPermission,
    permissionMatches,
    hasPermission,
    getRolePermissions,
    expandRolePermissions,
};
