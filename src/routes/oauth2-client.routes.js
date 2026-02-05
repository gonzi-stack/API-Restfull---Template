/**
 * @fileoverview Rutas OAuth2 Cliente
 * Autenticación con proveedores externos (Google, GitHub, Discord)
 */

const express = require('express');
const router = express.Router();

const oauth2ClientController = require('../controllers/oauth2-client.controller');

// GET /auth/oauth/providers - Lista proveedores habilitados
router.get('/providers', oauth2ClientController.getProviders);

// GET /auth/oauth/:provider - Iniciar flujo OAuth2
router.get('/:provider', oauth2ClientController.initiateOAuth);

// GET /auth/oauth/:provider/callback - Callback de OAuth2
router.get('/:provider/callback', oauth2ClientController.handleCallback);

module.exports = router;
