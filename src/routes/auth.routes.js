/**
 * @fileoverview Rutas de autenticación
 */

const express = require('express');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth');
const { authRateLimiter } = require('../middlewares/rateLimiter');
const { validate } = require('../middlewares/validate');
const { loginValidation, registerValidation } = require('../validators/auth.validator');

// POST /auth/register - Registrar nuevo usuario
router.post(
    '/register',
    authRateLimiter,
    registerValidation,
    validate,
    authController.register
);

// POST /auth/login - Iniciar sesión
router.post(
    '/login',
    authRateLimiter,
    loginValidation,
    validate,
    authController.login
);

// POST /auth/logout - Cerrar sesión
router.post('/logout', authenticate, authController.logout);

// GET /auth/me - Obtener usuario actual
router.get('/me', authenticate, authController.me);

// POST /auth/refresh - Refrescar token
router.post('/refresh', authController.refreshToken);

// POST /auth/forgot-password - Solicitar recuperación de contraseña
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);

// POST /auth/reset-password - Restablecer contraseña
router.post('/reset-password', authRateLimiter, authController.resetPassword);

module.exports = router;
