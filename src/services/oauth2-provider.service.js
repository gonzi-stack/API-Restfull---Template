/**
 * @fileoverview Servicio OAuth2 Provider
 * Tu API actuando como servidor OAuth2 para aplicaciones de terceros
 * 
 * Flujos soportados:
 * - Authorization Code (recomendado para apps web)
 * - Client Credentials (para comunicación servidor-servidor)
 * - Refresh Token
 */

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const logger = require('../config/logger');

/**
 * Almacenes temporales (en producción usar Redis/Base de datos)
 */
const authorizationCodes = new Map();
const accessTokens = new Map();
const refreshTokens = new Map();
const oauthClients = new Map();

/**
 * Datos de ejemplo de clientes OAuth2 registrados
 * En producción, estos datos estarían en la base de datos
 */
const seedOAuthClients = () => {
    oauthClients.set('example-client-id', {
        id: 'example-client-id',
        secret: 'example-client-secret',
        name: 'Example Application',
        redirectUris: ['http://localhost:3001/callback', 'http://localhost:5173/callback'],
        allowedScopes: ['read', 'write', 'profile', 'email'],
        allowedGrantTypes: ['authorization_code', 'refresh_token', 'client_credentials'],
        accessTokenLifetime: 3600, // 1 hora
        refreshTokenLifetime: 604800, // 7 días
        createdAt: new Date().toISOString(),
    });
};
seedOAuthClients();

// =========================================
// GESTIÓN DE CLIENTES OAUTH2
// =========================================

/**
 * Registra un nuevo cliente OAuth2
 * @param {object} clientData - Datos del cliente
 * @returns {object}
 */
const registerClient = async (clientData) => {
    const clientId = crypto.randomBytes(16).toString('hex');
    const clientSecret = crypto.randomBytes(32).toString('hex');

    const client = {
        id: clientId,
        secret: clientSecret,
        name: clientData.name,
        description: clientData.description,
        redirectUris: clientData.redirectUris || [],
        allowedScopes: clientData.scopes || ['read', 'profile'],
        allowedGrantTypes: clientData.grantTypes || ['authorization_code', 'refresh_token'],
        accessTokenLifetime: clientData.accessTokenLifetime || 3600,
        refreshTokenLifetime: clientData.refreshTokenLifetime || 604800,
        ownerId: clientData.ownerId,
        createdAt: new Date().toISOString(),
    };

    oauthClients.set(clientId, client);

    logger.info(`Cliente OAuth2 registrado: ${clientId}`);

    return {
        clientId,
        clientSecret,
        name: client.name,
        redirectUris: client.redirectUris,
    };
};

/**
 * Obtiene un cliente OAuth2 por ID
 * @param {string} clientId - ID del cliente
 * @returns {object|null}
 */
const getClient = (clientId) => {
    return oauthClients.get(clientId) || null;
};

/**
 * Valida las credenciales del cliente
 * @param {string} clientId - ID del cliente
 * @param {string} clientSecret - Secreto del cliente
 * @returns {object|null}
 */
const validateClient = (clientId, clientSecret) => {
    const client = oauthClients.get(clientId);
    if (!client) return null;
    if (client.secret !== clientSecret) return null;
    return client;
};

/**
 * Valida que el redirect_uri sea permitido
 * @param {string} clientId - ID del cliente
 * @param {string} redirectUri - URI a validar
 * @returns {boolean}
 */
const validateRedirectUri = (clientId, redirectUri) => {
    const client = oauthClients.get(clientId);
    if (!client) return false;
    return client.redirectUris.includes(redirectUri);
};

// =========================================
// AUTHORIZATION CODE FLOW
// =========================================

/**
 * Genera un código de autorización
 * @param {string} clientId - ID del cliente
 * @param {string} userId - ID del usuario que autoriza
 * @param {string} redirectUri - URI de redirección
 * @param {array} scopes - Scopes autorizados
 * @returns {string}
 */
const generateAuthorizationCode = (clientId, userId, redirectUri, scopes) => {
    const code = crypto.randomBytes(32).toString('hex');

    authorizationCodes.set(code, {
        clientId,
        userId,
        redirectUri,
        scopes,
        createdAt: Date.now(),
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutos
    });

    logger.debug(`Código de autorización generado para cliente: ${clientId}`);

    return code;
};

/**
 * Valida y consume un código de autorización
 * @param {string} code - Código de autorización
 * @param {string} clientId - ID del cliente
 * @param {string} redirectUri - URI de redirección
 * @returns {object|null}
 */
const validateAuthorizationCode = (code, clientId, redirectUri) => {
    const codeData = authorizationCodes.get(code);

    if (!codeData) {
        return null;
    }

    // Verificar expiración
    if (Date.now() > codeData.expiresAt) {
        authorizationCodes.delete(code);
        return null;
    }

    // Verificar cliente y redirect_uri
    if (codeData.clientId !== clientId || codeData.redirectUri !== redirectUri) {
        return null;
    }

    // Eliminar código usado (one-time use)
    authorizationCodes.delete(code);

    return codeData;
};

// =========================================
// TOKENS
// =========================================

/**
 * Genera un access token
 * @param {object} client - Cliente OAuth2
 * @param {object} user - Usuario (puede ser null para client_credentials)
 * @param {array} scopes - Scopes del token
 * @returns {object}
 */
const generateAccessToken = (client, user, scopes) => {
    const tokenId = crypto.randomBytes(16).toString('hex');
    const expiresIn = client.accessTokenLifetime;
    const expiresAt = Date.now() + expiresIn * 1000;

    const payload = {
        jti: tokenId,
        sub: user?.id || client.id,
        client_id: client.id,
        scope: scopes.join(' '),
        type: user ? 'user' : 'client',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(expiresAt / 1000),
    };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET);

    // Almacenar metadata del token
    accessTokens.set(tokenId, {
        clientId: client.id,
        userId: user?.id,
        scopes,
        createdAt: Date.now(),
        expiresAt,
    });

    return {
        accessToken,
        tokenId,
        expiresIn,
        expiresAt,
    };
};

/**
 * Genera un refresh token
 * @param {object} client - Cliente OAuth2
 * @param {object} user - Usuario
 * @param {array} scopes - Scopes del token
 * @returns {object}
 */
const generateRefreshToken = (client, user, scopes) => {
    const refreshToken = crypto.randomBytes(48).toString('hex');
    const expiresAt = Date.now() + client.refreshTokenLifetime * 1000;

    refreshTokens.set(refreshToken, {
        clientId: client.id,
        userId: user?.id,
        scopes,
        createdAt: Date.now(),
        expiresAt,
    });

    return {
        refreshToken,
        expiresIn: client.refreshTokenLifetime,
    };
};

/**
 * Valida un refresh token y genera nuevos tokens
 * @param {string} refreshToken - Refresh token
 * @param {string} clientId - ID del cliente
 * @param {string} clientSecret - Secreto del cliente
 * @returns {object|null}
 */
const refreshAccessToken = async (refreshToken, clientId, clientSecret) => {
    const client = validateClient(clientId, clientSecret);
    if (!client) {
        return null;
    }

    const tokenData = refreshTokens.get(refreshToken);
    if (!tokenData) {
        return null;
    }

    // Verificar expiración
    if (Date.now() > tokenData.expiresAt) {
        refreshTokens.delete(refreshToken);
        return null;
    }

    // Verificar cliente
    if (tokenData.clientId !== clientId) {
        return null;
    }

    // Revocar refresh token antiguo (rotación de tokens)
    refreshTokens.delete(refreshToken);

    // Generar nuevos tokens
    const user = tokenData.userId ? { id: tokenData.userId } : null;
    const newAccessToken = generateAccessToken(client, user, tokenData.scopes);
    const newRefreshToken = generateRefreshToken(client, user, tokenData.scopes);

    return {
        access_token: newAccessToken.accessToken,
        token_type: 'Bearer',
        expires_in: newAccessToken.expiresIn,
        refresh_token: newRefreshToken.refreshToken,
        scope: tokenData.scopes.join(' '),
    };
};

/**
 * Valida un access token
 * @param {string} accessToken - Token a validar
 * @returns {object|null}
 */
const validateAccessToken = (accessToken) => {
    try {
        const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);

        // Verificar que el token esté en el almacén
        const tokenData = accessTokens.get(decoded.jti);
        if (!tokenData) {
            return null;
        }

        // Verificar expiración
        if (Date.now() > tokenData.expiresAt) {
            accessTokens.delete(decoded.jti);
            return null;
        }

        return {
            tokenId: decoded.jti,
            userId: decoded.sub,
            clientId: decoded.client_id,
            scopes: decoded.scope.split(' '),
            type: decoded.type,
        };
    } catch (error) {
        return null;
    }
};

/**
 * Revoca un token
 * @param {string} token - Token a revocar
 * @param {string} tokenType - Tipo: 'access_token' o 'refresh_token'
 * @returns {boolean}
 */
const revokeToken = (token, tokenType = 'access_token') => {
    if (tokenType === 'refresh_token') {
        return refreshTokens.delete(token);
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });
        return accessTokens.delete(decoded.jti);
    } catch (error) {
        return false;
    }
};

// =========================================
// FLUJO CLIENT CREDENTIALS
// =========================================

/**
 * Genera tokens para el flujo client_credentials
 * @param {string} clientId - ID del cliente
 * @param {string} clientSecret - Secreto del cliente
 * @param {array} scopes - Scopes solicitados
 * @returns {object|null}
 */
const clientCredentialsGrant = (clientId, clientSecret, scopes = []) => {
    const client = validateClient(clientId, clientSecret);
    if (!client) {
        return null;
    }

    // Verificar que el flujo esté permitido
    if (!client.allowedGrantTypes.includes('client_credentials')) {
        return null;
    }

    // Filtrar scopes permitidos
    const allowedScopes = scopes.filter(s => client.allowedScopes.includes(s));
    if (allowedScopes.length === 0) {
        allowedScopes.push('read'); // Scope por defecto
    }

    const accessToken = generateAccessToken(client, null, allowedScopes);

    return {
        access_token: accessToken.accessToken,
        token_type: 'Bearer',
        expires_in: accessToken.expiresIn,
        scope: allowedScopes.join(' '),
    };
};

// =========================================
// LIMPIEZA DE TOKENS EXPIRADOS
// =========================================

/**
 * Limpia tokens expirados
 */
const cleanExpiredTokens = () => {
    const now = Date.now();

    // Limpiar códigos de autorización
    for (const [code, data] of authorizationCodes.entries()) {
        if (now > data.expiresAt) {
            authorizationCodes.delete(code);
        }
    }

    // Limpiar access tokens
    for (const [tokenId, data] of accessTokens.entries()) {
        if (now > data.expiresAt) {
            accessTokens.delete(tokenId);
        }
    }

    // Limpiar refresh tokens
    for (const [token, data] of refreshTokens.entries()) {
        if (now > data.expiresAt) {
            refreshTokens.delete(token);
        }
    }
};

// Ejecutar limpieza cada 5 minutos
setInterval(cleanExpiredTokens, 5 * 60 * 1000);

module.exports = {
    // Clientes
    registerClient,
    getClient,
    validateClient,
    validateRedirectUri,

    // Authorization Code
    generateAuthorizationCode,
    validateAuthorizationCode,

    // Tokens
    generateAccessToken,
    generateRefreshToken,
    refreshAccessToken,
    validateAccessToken,
    revokeToken,

    // Client Credentials
    clientCredentialsGrant,
};
