/**
 * @fileoverview Rutas de Permisos y Roles
 */

const express = require('express');
const router = express.Router();

const permissionsController = require('../controllers/permissions.controller');
const { authenticate, authorize } = require('../middlewares/auth');

// =========================================
// INFORMACIÓN DE PERMISOS (usuario actual)
// =========================================

// GET /permissions/me - Mis permisos
router.get('/me', authenticate, permissionsController.getMyPermissions);

// POST /permissions/check - Verificar permiso
router.post('/check', authenticate, permissionsController.checkPermission);

// GET /permissions/resources - Recursos disponibles
router.get('/resources', authenticate, permissionsController.getResources);

// GET /permissions/actions - Acciones disponibles
router.get('/actions', authenticate, permissionsController.getActions);

// =========================================
// GESTIÓN DE ROLES (solo admin)
// =========================================

// GET /roles - Listar roles
router.get('/', authenticate, permissionsController.getAllRoles);

// GET /roles/:roleId - Obtener rol
router.get('/:roleId', authenticate, permissionsController.getRole);

// POST /roles - Crear rol
router.post(
    '/',
    authenticate,
    authorize('admin', 'superadmin'),
    permissionsController.createRole
);

// PUT /roles/:roleId - Actualizar rol
router.put(
    '/:roleId',
    authenticate,
    authorize('admin', 'superadmin'),
    permissionsController.updateRole
);

// DELETE /roles/:roleId - Eliminar rol
router.delete(
    '/:roleId',
    authenticate,
    authorize('superadmin'),
    permissionsController.deleteRole
);

module.exports = router;
