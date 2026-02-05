/**
 * @fileoverview Rutas para webhooks
 * Endpoint para recibir notificaciones de servicios externos
 */

const express = require('express');
const router = express.Router();

const webhooksController = require('../controllers/webhooks.controller');

// =========================================
// WEBHOOKS GENERALES
// =========================================

// POST /webhooks/events - Recibir eventos genéricos
router.post('/events', webhooksController.handleEvent);

// =========================================
// PASARELAS DE PAGO (Descomentar según necesidad)
// =========================================

// Stripe Webhooks
// router.post(
//   '/stripe',
//   express.raw({ type: 'application/json' }),
//   webhooksController.handleStripe
// );

// Mercado Pago Webhooks
// router.post('/mercadopago', webhooksController.handleMercadoPago);

// Pagos360 Webhooks
// router.post('/pagos360', webhooksController.handlePagos360);

// =========================================
// OTROS SERVICIOS
// =========================================

// GitHub Webhooks
// router.post('/github', webhooksController.handleGitHub);

// Slack Webhooks
// router.post('/slack', webhooksController.handleSlack);

module.exports = router;
