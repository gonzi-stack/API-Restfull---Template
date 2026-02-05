/**
 * @fileoverview Router principal de la API
 */

const express = require('express');
const router = express.Router();

// Importar rutas de recursos
const usersRouter = require('./users.routes');
const authRouter = require('./auth.routes');
const webhooksRouter = require('./webhooks.routes');
const oauth2ClientRouter = require('./oauth2-client.routes');
const oauth2ProviderRouter = require('./oauth2-provider.routes');
const rolesRouter = require('./roles.routes');

// =========================================
// RUTAS PÚBLICAS
// =========================================

// Información de la API
router.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'API RESTful - Bienvenido',
        version: process.env.API_VERSION || 'v1',
        documentation: `/api/${process.env.API_VERSION || 'v1'}/docs`,
        endpoints: {
            auth: '/auth',
            users: '/users',
            roles: '/roles',
            permissions: '/permissions',
            oauth: '/oauth',
            webhooks: '/webhooks',
        },
    });
});

// Autenticación
router.use('/auth', authRouter);

// OAuth2 Cliente (login con Google, GitHub, Discord)
router.use('/auth/oauth', oauth2ClientRouter);

// OAuth2 Provider (tu API como servidor OAuth2)
router.use('/oauth', oauth2ProviderRouter);

// Roles y Permisos
router.use('/roles', rolesRouter);

// Alias: /permissions redirige a /roles
router.use('/permissions', rolesRouter);

// =========================================
// RUTAS DE RECURSOS (RESTful)
// =========================================

// Usuarios
router.use('/users', usersRouter);

// Webhooks
router.use('/webhooks', webhooksRouter);

// =========================================
// RUTAS ADICIONALES
// Descomentar según necesidades
// =========================================

// Productos
// const productsRouter = require('./products.routes');
// router.use('/products', productsRouter);

// Órdenes
// const ordersRouter = require('./orders.routes');
// router.use('/orders', ordersRouter);

// Pagos
// const paymentsRouter = require('./payments.routes');
// router.use('/payments', paymentsRouter);

module.exports = router;

