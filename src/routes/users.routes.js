/**
 * @fileoverview Rutas para el recurso Users (Usuarios)
 * Sigue convenciones REST:
 * - GET /users - Listar usuarios
 * - GET /users/:id - Obtener un usuario
 * - POST /users - Crear usuario
 * - PUT /users/:id - Actualizar usuario (reemplazo completo)
 * - PATCH /users/:id - Actualizar usuario (parcial)
 * - DELETE /users/:id - Eliminar usuario
 */

const express = require('express');
const router = express.Router();

const usersController = require('../controllers/users.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const {
    createUserValidation,
    updateUserValidation,
    patchUserValidation,
    userIdValidation
} = require('../validators/users.validator');

// =========================================
// RUTAS PÚBLICAS
// =========================================

// GET /users - Listar todos los usuarios
router.get('/', usersController.getAll);

// GET /users/:id - Obtener un usuario por ID
router.get('/:id', userIdValidation, validate, usersController.getById);

// =========================================
// RUTAS PROTEGIDAS (requieren autenticación)
// =========================================

// POST /users - Crear un nuevo usuario
router.post(
    '/',
    authenticate,
    authorize('admin'),
    createUserValidation,
    validate,
    usersController.create
);

// PUT /users/:id - Actualizar usuario completamente
router.put(
    '/:id',
    authenticate,
    authorize('admin'),
    userIdValidation,
    updateUserValidation,
    validate,
    usersController.update
);

// PATCH /users/:id - Actualizar usuario parcialmente
router.patch(
    '/:id',
    authenticate,
    authorize('admin'),
    userIdValidation,
    patchUserValidation,
    validate,
    usersController.patch
);

// DELETE /users/:id - Eliminar usuario
router.delete(
    '/:id',
    authenticate,
    authorize('admin'),
    userIdValidation,
    validate,
    usersController.delete
);

module.exports = router;
