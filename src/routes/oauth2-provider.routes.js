/**
 * @fileoverview Rutas OAuth2 Provider
 * Tu API actuando como servidor OAuth2
 */

const express = require('express');
const router = express.Router();

const oauth2ProviderController = require('../controllers/oauth2-provider.controller');
const { authenticate, authorize } = require('../middlewares/auth');

// =========================================
// GESTIÓN DE CLIENTES (requiere autenticación)
// =========================================

// POST /oauth/clients - Registrar nuevo cliente
router.post(
    '/clients',
    authenticate,
    oauth2ProviderController.registerClient
);

// GET /oauth/clients/:clientId - Obtener cliente
router.get(
    '/clients/:clientId',
    authenticate,
    oauth2ProviderController.getClient
);

// =========================================
// ENDPOINTS OAUTH2 (según RFC 6749)
// =========================================

// GET /oauth/authorize - Pantalla de autorización
router.get('/authorize', authenticate, oauth2ProviderController.authorizeGet);

// POST /oauth/authorize - Procesar autorización
router.post('/authorize', authenticate, oauth2ProviderController.authorizePost);

// POST /oauth/token - Obtener tokens
router.post('/token', oauth2ProviderController.token);

// POST /oauth/revoke - Revocar token
router.post('/revoke', oauth2ProviderController.revokeToken);

// POST /oauth/introspect - Inspeccionar token
router.post('/introspect', oauth2ProviderController.introspectToken);

module.exports = router;
