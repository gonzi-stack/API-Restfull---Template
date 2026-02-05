/**
 * @fileoverview Controlador de Permisos RCE
 */

const permissionsService = require('../services/permissions.service');
const { successResponse, createdResponse, noContentResponse } = require('../utils/responses');
const { AppError, NotFoundError } = require('../utils/errors');

// =========================================
// INFORMACIÓN DE PERMISOS
// =========================================

/**
 * GET /permissions/me - Obtener permisos del usuario actual
 */
const getMyPermissions = async (req, res, next) => {
    try {
        const summary = permissionsService.getPermissionsSummary(req.user);
        return successResponse(res, summary);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /permissions/check - Verificar si tiene un permiso
 */
const checkPermission = async (req, res, next) => {
    try {
        const { resource, action, entityId, entityOwnerId } = req.body;

        const context = {};
        if (entityId) context.resourceId = entityId;
        if (entityOwnerId) context.resourceOwnerId = entityOwnerId;

        const allowed = permissionsService.can(req.user, resource, action, context);

        return successResponse(res, {
            allowed,
            permission: `${resource}:${action}`,
            context,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /permissions/resources - Obtener recursos disponibles
 */
const getResources = async (req, res, next) => {
    try {
        const resources = permissionsService.getResources();
        return successResponse(res, resources);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /permissions/actions - Obtener acciones disponibles
 */
const getActions = async (req, res, next) => {
    try {
        const actions = permissionsService.getActions();
        return successResponse(res, actions);
    } catch (error) {
        next(error);
    }
};

// =========================================
// GESTIÓN DE ROLES
// =========================================

/**
 * GET /roles - Listar todos los roles
 */
const getAllRoles = async (req, res, next) => {
    try {
        const roles = permissionsService.getAllRoles();
        return successResponse(res, roles);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /roles/:roleId - Obtener un rol específico
 */
const getRole = async (req, res, next) => {
    try {
        const { roleId } = req.params;
        const role = permissionsService.getRole(roleId);

        if (!role) {
            throw new NotFoundError('Rol');
        }

        return successResponse(res, role);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /roles - Crear nuevo rol
 */
const createRole = async (req, res, next) => {
    try {
        const { name, description, permissions } = req.body;

        const role = permissionsService.createRole({
            name,
            description,
            permissions,
        });

        return createdResponse(res, role, 'Rol creado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /roles/:roleId - Actualizar rol
 */
const updateRole = async (req, res, next) => {
    try {
        const { roleId } = req.params;
        const { name, description, permissions } = req.body;

        const role = permissionsService.updateRole(roleId, {
            name,
            description,
            permissions,
        });

        if (!role) {
            throw new NotFoundError('Rol');
        }

        return successResponse(res, role, 'Rol actualizado');
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /roles/:roleId - Eliminar rol
 */
const deleteRole = async (req, res, next) => {
    try {
        const { roleId } = req.params;
        const deleted = permissionsService.deleteRole(roleId);

        if (!deleted) {
            throw new AppError('No se puede eliminar este rol', 400, 'CANNOT_DELETE_ROLE');
        }

        return noContentResponse(res);
    } catch (error) {
        next(error);
    }
};

// =========================================
// GESTIÓN DE PERMISOS DE USUARIOS
// =========================================

/**
 * GET /users/:userId/permissions - Obtener permisos de un usuario
 */
const getUserPermissions = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const customPermissions = permissionsService.getCustomPermissions(userId);

        return successResponse(res, {
            userId,
            customPermissions,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /users/:userId/permissions - Asignar permisos a un usuario
 */
const assignUserPermissions = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const { permissions } = req.body;

        if (!Array.isArray(permissions)) {
            throw new AppError('permissions debe ser un array', 400, 'INVALID_INPUT');
        }

        const updated = permissionsService.assignPermissions(userId, permissions);

        return successResponse(res, {
            userId,
            permissions: updated,
        }, 'Permisos asignados');
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /users/:userId/permissions - Revocar permisos de un usuario
 */
const revokeUserPermissions = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const { permissions } = req.body;

        if (!Array.isArray(permissions)) {
            throw new AppError('permissions debe ser un array', 400, 'INVALID_INPUT');
        }

        const remaining = permissionsService.revokePermissions(userId, permissions);

        return successResponse(res, {
            userId,
            remainingPermissions: remaining,
        }, 'Permisos revocados');
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyPermissions,
    checkPermission,
    getResources,
    getActions,
    getAllRoles,
    getRole,
    createRole,
    updateRole,
    deleteRole,
    getUserPermissions,
    assignUserPermissions,
    revokeUserPermissions,
};
