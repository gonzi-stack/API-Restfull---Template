/**
 * @fileoverview Servicio de Permisos RCE
 * Gestiona la verificación y asignación de permisos
 */

const {
    ACTIONS,
    RESOURCES,
    PREDEFINED_ROLES,
    hasPermission,
    getRolePermissions,
    expandRolePermissions,
    buildPermission,
    parsePermission,
} = require('../config/permissions');
const logger = require('../config/logger');

/**
 * Almacén de permisos personalizados por usuario (en producción usar DB)
 */
const userCustomPermissions = new Map();

/**
 * Almacén de roles personalizados (en producción usar DB)
 */
const customRoles = new Map();

// =========================================
// VERIFICACIÓN DE PERMISOS
// =========================================

/**
 * Verifica si un usuario puede realizar una acción sobre un recurso
 * @param {object} user - Usuario con roles y permisos
 * @param {string} resource - Recurso
 * @param {string} action - Acción
 * @param {object} context - Contexto adicional
 * @returns {boolean}
 */
const can = (user, resource, action, context = {}) => {
    if (!user) {
        return false;
    }

    // Obtener todos los permisos del usuario
    const permissions = getUserPermissions(user);
    const requiredPermission = buildPermission(resource, action);

    // Agregar userId al contexto si no está
    const fullContext = {
        ...context,
        userId: user.id,
    };

    const allowed = hasPermission(permissions, requiredPermission, fullContext);

    logger.debug(`Permiso ${requiredPermission}: ${allowed ? 'PERMITIDO' : 'DENEGADO'} para usuario ${user.id}`);

    return allowed;
};

/**
 * Verifica si el usuario puede acceder a una entidad específica
 * @param {object} user - Usuario
 * @param {string} resource - Recurso
 * @param {string} action - Acción
 * @param {object} entity - Entidad a acceder
 * @returns {boolean}
 */
const canAccessEntity = (user, resource, action, entity) => {
    const context = {
        userId: user.id,
        resourceId: entity.id,
        resourceOwnerId: entity.userId || entity.ownerId || entity.createdBy,
        resourceTeamId: entity.teamId,
        userTeamId: user.teamId,
    };

    return can(user, resource, action, context);
};

/**
 * Obtiene todos los permisos de un usuario (roles + permisos personalizados)
 * @param {object} user - Usuario
 * @returns {array}
 */
const getUserPermissions = (user) => {
    const permissions = new Set();

    // Permisos del rol principal
    if (user.role) {
        const rolePerms = getRolePermissions(user.role);
        rolePerms.forEach(p => permissions.add(p));
    }

    // Permisos de roles adicionales
    if (user.roles && Array.isArray(user.roles)) {
        const rolePerms = expandRolePermissions(user.roles);
        rolePerms.forEach(p => permissions.add(p));
    }

    // Permisos personalizados del usuario
    if (user.permissions && Array.isArray(user.permissions)) {
        user.permissions.forEach(p => permissions.add(p));
    }

    // Permisos personalizados almacenados
    const customPerms = userCustomPermissions.get(user.id);
    if (customPerms) {
        customPerms.forEach(p => permissions.add(p));
    }

    return Array.from(permissions);
};

// =========================================
// GESTIÓN DE PERMISOS
// =========================================

/**
 * Asigna permisos personalizados a un usuario
 * @param {string} userId - ID del usuario
 * @param {array} permissions - Permisos a asignar
 * @returns {array}
 */
const assignPermissions = (userId, permissions) => {
    const current = userCustomPermissions.get(userId) || new Set();

    permissions.forEach(p => current.add(p));
    userCustomPermissions.set(userId, current);

    logger.info(`Permisos asignados a usuario ${userId}: ${permissions.join(', ')}`);

    return Array.from(current);
};

/**
 * Revoca permisos de un usuario
 * @param {string} userId - ID del usuario
 * @param {array} permissions - Permisos a revocar
 * @returns {array}
 */
const revokePermissions = (userId, permissions) => {
    const current = userCustomPermissions.get(userId);
    if (!current) return [];

    permissions.forEach(p => current.delete(p));

    if (current.size === 0) {
        userCustomPermissions.delete(userId);
        return [];
    }

    logger.info(`Permisos revocados de usuario ${userId}: ${permissions.join(', ')}`);

    return Array.from(current);
};

/**
 * Obtiene los permisos personalizados de un usuario
 * @param {string} userId - ID del usuario
 * @returns {array}
 */
const getCustomPermissions = (userId) => {
    const perms = userCustomPermissions.get(userId);
    return perms ? Array.from(perms) : [];
};

// =========================================
// GESTIÓN DE ROLES
// =========================================

/**
 * Crea un rol personalizado
 * @param {object} roleData - Datos del rol
 * @returns {object}
 */
const createRole = (roleData) => {
    const roleId = roleData.id || roleData.name.toLowerCase().replace(/\s+/g, '_');

    const role = {
        id: roleId,
        name: roleData.name,
        description: roleData.description,
        permissions: roleData.permissions || [],
        createdAt: new Date().toISOString(),
    };

    customRoles.set(roleId, role);

    // Agregar al objeto PREDEFINED_ROLES para que funcione con getRolePermissions
    PREDEFINED_ROLES[roleId] = role;

    logger.info(`Rol creado: ${roleId}`);

    return role;
};

/**
 * Actualiza un rol personalizado
 * @param {string} roleId - ID del rol
 * @param {object} updates - Actualizaciones
 * @returns {object|null}
 */
const updateRole = (roleId, updates) => {
    const role = customRoles.get(roleId);
    if (!role) return null;

    Object.assign(role, updates, { updatedAt: new Date().toISOString() });
    customRoles.set(roleId, role);

    // Actualizar en PREDEFINED_ROLES
    PREDEFINED_ROLES[roleId] = role;

    logger.info(`Rol actualizado: ${roleId}`);

    return role;
};

/**
 * Elimina un rol personalizado
 * @param {string} roleId - ID del rol
 * @returns {boolean}
 */
const deleteRole = (roleId) => {
    // No permitir eliminar roles predefinidos
    if (['superadmin', 'admin', 'moderator', 'user', 'guest'].includes(roleId)) {
        return false;
    }

    const deleted = customRoles.delete(roleId);
    if (deleted) {
        delete PREDEFINED_ROLES[roleId];
        logger.info(`Rol eliminado: ${roleId}`);
    }

    return deleted;
};

/**
 * Obtiene todos los roles disponibles
 * @returns {array}
 */
const getAllRoles = () => {
    return Object.entries(PREDEFINED_ROLES).map(([id, role]) => ({
        id,
        name: role.name,
        description: role.description,
        permissionsCount: role.permissions.length,
        isCustom: customRoles.has(id),
    }));
};

/**
 * Obtiene un rol por ID
 * @param {string} roleId - ID del rol
 * @returns {object|null}
 */
const getRole = (roleId) => {
    return PREDEFINED_ROLES[roleId] || null;
};

// =========================================
// UTILIDADES
// =========================================

/**
 * Obtiene los recursos disponibles
 * @returns {object}
 */
const getResources = () => RESOURCES;

/**
 * Obtiene las acciones disponibles
 * @returns {object}
 */
const getActions = () => ACTIONS;

/**
 * Genera un resumen de permisos para una respuesta API
 * @param {object} user - Usuario
 * @returns {object}
 */
const getPermissionsSummary = (user) => {
    const permissions = getUserPermissions(user);

    // Agrupar por recurso
    const byResource = {};
    permissions.forEach(perm => {
        const { resource, action, entity } = parsePermission(perm);

        if (!byResource[resource]) {
            byResource[resource] = {
                actions: [],
                hasFullAccess: false,
            };
        }

        if (action === '*' || action === 'manage') {
            byResource[resource].hasFullAccess = true;
        } else {
            byResource[resource].actions.push({ action, entity });
        }
    });

    return {
        role: user.role,
        roles: user.roles || [],
        permissions,
        byResource,
        isSuperAdmin: permissions.includes('*:*'),
    };
};

module.exports = {
    // Verificación
    can,
    canAccessEntity,
    getUserPermissions,

    // Gestión de permisos
    assignPermissions,
    revokePermissions,
    getCustomPermissions,

    // Gestión de roles
    createRole,
    updateRole,
    deleteRole,
    getAllRoles,
    getRole,

    // Utilidades
    getResources,
    getActions,
    getPermissionsSummary,
};
