/**
 * @fileoverview Controlador OAuth2 Provider
 * Tu API actuando como servidor OAuth2
 */

const oauth2ProviderService = require('../services/oauth2-provider.service');
const { successResponse, createdResponse } = require('../utils/responses');
const { AppError } = require('../utils/errors');
const logger = require('../config/logger');

// =========================================
// GESTIÓN DE CLIENTES OAUTH2
// =========================================

/**
 * POST /oauth/clients - Registrar nuevo cliente OAuth2
 */
const registerClient = async (req, res, next) => {
    try {
        const { name, description, redirectUris, scopes, grantTypes } = req.body;

        const client = await oauth2ProviderService.registerClient({
            name,
            description,
            redirectUris,
            scopes,
            grantTypes,
            ownerId: req.user.id,
        });

        return createdResponse(res, client, 'Cliente OAuth2 registrado');
    } catch (error) {
        next(error);
    }
};

/**
 * GET /oauth/clients/:clientId - Obtener información del cliente
 */
const getClient = async (req, res, next) => {
    try {
        const { clientId } = req.params;
        const client = oauth2ProviderService.getClient(clientId);

        if (!client) {
            throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
        }

        // No exponer el secreto
        const { secret, ...clientInfo } = client;
        return successResponse(res, clientInfo);
    } catch (error) {
        next(error);
    }
};

// =========================================
// AUTHORIZATION ENDPOINT
// =========================================

/**
 * GET /oauth/authorize - Pantalla de autorización
 */
const authorizeGet = async (req, res, next) => {
    try {
        const { client_id, redirect_uri, response_type, scope, state } = req.query;

        // Validar cliente
        const client = oauth2ProviderService.getClient(client_id);
        if (!client) {
            throw new AppError('Cliente inválido', 400, 'INVALID_CLIENT');
        }

        // Validar redirect_uri
        if (!oauth2ProviderService.validateRedirectUri(client_id, redirect_uri)) {
            throw new AppError('Redirect URI no permitido', 400, 'INVALID_REDIRECT_URI');
        }

        // Validar response_type
        if (response_type !== 'code') {
            throw new AppError('Response type no soportado', 400, 'UNSUPPORTED_RESPONSE_TYPE');
        }

        // Parsear scopes solicitados
        const requestedScopes = scope ? scope.split(' ') : ['read'];
        const allowedScopes = requestedScopes.filter(s => client.allowedScopes.includes(s));

        // En producción, mostrar página de consentimiento
        // Por ahora, devolver los datos para que el frontend muestre el formulario
        return successResponse(res, {
            client: {
                id: client.id,
                name: client.name,
                description: client.description,
            },
            requestedScopes: allowedScopes,
            redirectUri: redirect_uri,
            state,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /oauth/authorize - Procesar autorización
 */
const authorizePost = async (req, res, next) => {
    try {
        const { client_id, redirect_uri, scope, state, approved } = req.body;

        // Usuario debe estar autenticado
        if (!req.user) {
            throw new AppError('Autenticación requerida', 401, 'UNAUTHORIZED');
        }

        // Si el usuario rechaza
        if (!approved) {
            const errorUrl = `${redirect_uri}?error=access_denied&state=${state}`;
            return res.redirect(errorUrl);
        }

        // Validar cliente
        const client = oauth2ProviderService.getClient(client_id);
        if (!client) {
            throw new AppError('Cliente inválido', 400, 'INVALID_CLIENT');
        }

        // Validar redirect_uri
        if (!oauth2ProviderService.validateRedirectUri(client_id, redirect_uri)) {
            throw new AppError('Redirect URI no permitido', 400, 'INVALID_REDIRECT_URI');
        }

        // Parsear scopes
        const scopes = scope ? scope.split(' ') : ['read'];

        // Generar código de autorización
        const code = oauth2ProviderService.generateAuthorizationCode(
            client_id,
            req.user.id,
            redirect_uri,
            scopes
        );

        // Redirigir al cliente con el código
        const successUrl = `${redirect_uri}?code=${code}&state=${state}`;
        return res.redirect(successUrl);

    } catch (error) {
        next(error);
    }
};

// =========================================
// TOKEN ENDPOINT
// =========================================

/**
 * POST /oauth/token - Obtener tokens
 */
const token = async (req, res, next) => {
    try {
        const { grant_type, code, redirect_uri, client_id, client_secret, refresh_token, scope } = req.body;

        // También aceptar credenciales en header Authorization: Basic
        let clientIdAuth = client_id;
        let clientSecretAuth = client_secret;

        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Basic ')) {
            const credentials = Buffer.from(authHeader.slice(6), 'base64').toString();
            const [id, secret] = credentials.split(':');
            clientIdAuth = clientIdAuth || id;
            clientSecretAuth = clientSecretAuth || secret;
        }

        let result;

        switch (grant_type) {
            case 'authorization_code':
                result = await handleAuthorizationCodeGrant(
                    code,
                    redirect_uri,
                    clientIdAuth,
                    clientSecretAuth
                );
                break;

            case 'refresh_token':
                result = await oauth2ProviderService.refreshAccessToken(
                    refresh_token,
                    clientIdAuth,
                    clientSecretAuth
                );
                break;

            case 'client_credentials':
                const scopes = scope ? scope.split(' ') : [];
                result = oauth2ProviderService.clientCredentialsGrant(
                    clientIdAuth,
                    clientSecretAuth,
                    scopes
                );
                break;

            default:
                throw new AppError('Grant type no soportado', 400, 'UNSUPPORTED_GRANT_TYPE');
        }

        if (!result) {
            throw new AppError('Error al generar token', 400, 'TOKEN_ERROR');
        }

        // Respuesta según OAuth2 spec
        return res.status(200).json(result);

    } catch (error) {
        // Respuesta de error según OAuth2 spec
        return res.status(400).json({
            error: error.code || 'invalid_request',
            error_description: error.message,
        });
    }
};

/**
 * Maneja el grant type authorization_code
 */
const handleAuthorizationCodeGrant = async (code, redirectUri, clientId, clientSecret) => {
    // Validar cliente
    const client = oauth2ProviderService.validateClient(clientId, clientSecret);
    if (!client) {
        throw new AppError('Credenciales de cliente inválidas', 401, 'invalid_client');
    }

    // Validar código
    const codeData = oauth2ProviderService.validateAuthorizationCode(code, clientId, redirectUri);
    if (!codeData) {
        throw new AppError('Código de autorización inválido o expirado', 400, 'invalid_grant');
    }

    // Generar tokens
    const user = { id: codeData.userId };
    const accessToken = oauth2ProviderService.generateAccessToken(client, user, codeData.scopes);
    const refreshToken = oauth2ProviderService.generateRefreshToken(client, user, codeData.scopes);

    return {
        access_token: accessToken.accessToken,
        token_type: 'Bearer',
        expires_in: accessToken.expiresIn,
        refresh_token: refreshToken.refreshToken,
        scope: codeData.scopes.join(' '),
    };
};

// =========================================
// TOKEN REVOCATION
// =========================================

/**
 * POST /oauth/revoke - Revocar token
 */
const revokeToken = async (req, res, next) => {
    try {
        const { token, token_type_hint } = req.body;

        if (!token) {
            throw new AppError('Token requerido', 400, 'INVALID_REQUEST');
        }

        const tokenType = token_type_hint || 'access_token';
        oauth2ProviderService.revokeToken(token, tokenType);

        // Siempre responder 200 según OAuth2 spec
        return res.status(200).json({ revoked: true });
    } catch (error) {
        return res.status(200).json({ revoked: true });
    }
};

// =========================================
// TOKEN INTROSPECTION
// =========================================

/**
 * POST /oauth/introspect - Inspeccionar token
 */
const introspectToken = async (req, res, next) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(200).json({ active: false });
        }

        const tokenData = oauth2ProviderService.validateAccessToken(token);

        if (!tokenData) {
            return res.status(200).json({ active: false });
        }

        return res.status(200).json({
            active: true,
            client_id: tokenData.clientId,
            sub: tokenData.userId,
            scope: tokenData.scopes.join(' '),
            token_type: 'Bearer',
        });
    } catch (error) {
        return res.status(200).json({ active: false });
    }
};

module.exports = {
    registerClient,
    getClient,
    authorizeGet,
    authorizePost,
    token,
    revokeToken,
    introspectToken,
};
