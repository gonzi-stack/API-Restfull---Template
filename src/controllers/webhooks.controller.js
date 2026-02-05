/**
 * @fileoverview Controlador para webhooks
 * Maneja las notificaciones de servicios externos
 */

const webhooksService = require('../services/webhooks.service');
const { successResponse } = require('../utils/responses');
const logger = require('../config/logger');

/**
 * POST /webhooks/events - Manejar evento genérico
 */
const handleEvent = async (req, res, next) => {
    try {
        const event = req.body;
        const signature = req.headers['x-webhook-signature'];

        // Verificar firma del webhook
        const isValid = webhooksService.verifySignature(
            JSON.stringify(event),
            signature,
            process.env.WEBHOOK_SECRET
        );

        if (!isValid) {
            logger.warn('Webhook con firma inválida recibido');
            return res.status(401).json({
                success: false,
                error: 'Firma inválida'
            });
        }

        // Procesar el evento
        await webhooksService.processEvent(event);

        logger.info(`Webhook procesado: ${event.type}`);
        return successResponse(res, { received: true });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /webhooks/stripe - Manejar webhooks de Stripe
 * Descomentar y configurar según necesidad
 */
const handleStripe = async (req, res, next) => {
    try {
        const signature = req.headers['stripe-signature'];

        // Verificar y procesar evento de Stripe
        const event = await webhooksService.processStripeWebhook(req.body, signature);

        logger.info(`Stripe webhook procesado: ${event.type}`);
        return successResponse(res, { received: true });
    } catch (error) {
        logger.error('Error procesando webhook de Stripe:', error);
        next(error);
    }
};

/**
 * POST /webhooks/mercadopago - Manejar webhooks de Mercado Pago
 * Descomentar y configurar según necesidad
 */
const handleMercadoPago = async (req, res, next) => {
    try {
        const { type, data } = req.body;

        // Procesar notificación de Mercado Pago
        await webhooksService.processMercadoPagoWebhook(type, data);

        logger.info(`Mercado Pago webhook procesado: ${type}`);
        return successResponse(res, { received: true });
    } catch (error) {
        logger.error('Error procesando webhook de Mercado Pago:', error);
        next(error);
    }
};

/**
 * POST /webhooks/pagos360 - Manejar webhooks de Pagos360
 * Descomentar y configurar según necesidad
 */
const handlePagos360 = async (req, res, next) => {
    try {
        const notification = req.body;

        // Procesar notificación de Pagos360
        await webhooksService.processPagos360Webhook(notification);

        logger.info('Pagos360 webhook procesado');
        return successResponse(res, { received: true });
    } catch (error) {
        logger.error('Error procesando webhook de Pagos360:', error);
        next(error);
    }
};

module.exports = {
    handleEvent,
    handleStripe,
    handleMercadoPago,
    handlePagos360,
};
