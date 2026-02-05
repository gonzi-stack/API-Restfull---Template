/**
 * @fileoverview Controlador OAuth2 Cliente
 * Maneja la autenticación con proveedores externos
 */

const { getEnabledProviders, generateAuthorizationUrl } = require('../config/oauth2');
const oauth2ClientService = require('../services/oauth2-client.service');
const { successResponse } = require('../utils/responses');
const { AppError } = require('../utils/errors');
const logger = require('../config/logger');

/**
 * GET /auth/oauth/providers - Lista proveedores OAuth2 disponibles
 */
const getProviders = async (req, res, next) => {
    try {
        const providers = getEnabledProviders();
        return successResponse(res, providers);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /auth/oauth/:provider - Inicia flujo OAuth2
 */
const initiateOAuth = async (req, res, next) => {
    try {
        const { provider } = req.params;
        const state = oauth2ClientService.generateState();
        const authUrl = generateAuthorizationUrl(provider, state);

        // Opción 1: Redirigir directamente
        // return res.redirect(authUrl);

        // Opción 2: Devolver URL para que el frontend maneje la redirección
        return successResponse(res, {
            provider,
            authorizationUrl: authUrl,
            state,
        });
    } catch (error) {
        next(new AppError(error.message, 400, 'OAUTH_ERROR'));
    }
};

/**
 * GET /auth/oauth/:provider/callback - Callback de OAuth2
 */
const handleCallback = async (req, res, next) => {
    try {
        const { provider } = req.params;
        const { code, state, error, error_description } = req.query;

        // Manejar errores del proveedor
        if (error) {
            logger.warn(`Error OAuth de ${provider}: ${error} - ${error_description}`);

            // Redirigir al frontend con error
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            return res.redirect(`${frontendUrl}/auth/error?error=${error}&provider=${provider}`);
        }

        if (!code || !state) {
            throw new AppError('Código o estado faltante', 400, 'OAUTH_INVALID_CALLBACK');
        }

        // Procesar callback
        const result = await oauth2ClientService.handleOAuthCallback(provider, code, state);

        // Opción 1: Redirigir al frontend con token
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(
            `${frontendUrl}/auth/callback?token=${result.token}&provider=${provider}`
        );

        // Opción 2: Devolver JSON (para testing o apps móviles)
        // return successResponse(res, result, 'Autenticación exitosa');

    } catch (error) {
        logger.error(`Error en callback OAuth (${req.params.provider}):`, error);

        // Redirigir al frontend con error
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/auth/error?error=${error.message}&provider=${req.params.provider}`);
    }
};

module.exports = {
    getProviders,
    initiateOAuth,
    handleCallback,
};
