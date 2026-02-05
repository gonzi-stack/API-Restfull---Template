/**
 * @fileoverview Servicio OAuth2 Cliente
 * Maneja la autenticación con proveedores externos (Google, GitHub, Discord)
 */

const axios = require('axios');
const crypto = require('crypto');
const { getProviderConfig } = require('../config/oauth2');
const { generateToken } = require('../utils/helpers');
const usersService = require('./users.service');
const logger = require('../config/logger');

/**
 * Almacén temporal de estados OAuth (en producción usar Redis)
 */
const oauthStates = new Map();

/**
 * Genera un estado único para la sesión OAuth
 * @returns {string}
 */
const generateState = () => {
    const state = crypto.randomBytes(32).toString('hex');

    // Almacenar con expiración de 10 minutos
    oauthStates.set(state, {
        createdAt: Date.now(),
        expiresAt: Date.now() + 10 * 60 * 1000,
    });

    // Limpiar estados expirados
    cleanExpiredStates();

    return state;
};

/**
 * Valida un estado OAuth
 * @param {string} state - Estado a validar
 * @returns {boolean}
 */
const validateState = (state) => {
    const stateData = oauthStates.get(state);

    if (!stateData) {
        return false;
    }

    if (Date.now() > stateData.expiresAt) {
        oauthStates.delete(state);
        return false;
    }

    // Eliminar estado usado (one-time use)
    oauthStates.delete(state);
    return true;
};

/**
 * Limpia estados expirados
 */
const cleanExpiredStates = () => {
    const now = Date.now();
    for (const [state, data] of oauthStates.entries()) {
        if (now > data.expiresAt) {
            oauthStates.delete(state);
        }
    }
};

/**
 * Intercambia el código de autorización por tokens
 * @param {string} provider - Nombre del proveedor
 * @param {string} code - Código de autorización
 * @returns {Promise<object>}
 */
const exchangeCodeForTokens = async (provider, code) => {
    const config = getProviderConfig(provider);
    if (!config) {
        throw new Error(`Proveedor OAuth2 no configurado: ${provider}`);
    }

    const params = new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.callbackUrl,
        grant_type: 'authorization_code',
    });

    try {
        const response = await axios.post(config.tokenUrl, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json',
            },
        });

        return response.data;
    } catch (error) {
        logger.error(`Error intercambiando código OAuth (${provider}):`, error.response?.data || error.message);
        throw new Error('Error al obtener token de acceso');
    }
};

/**
 * Obtiene la información del usuario desde el proveedor
 * @param {string} provider - Nombre del proveedor
 * @param {string} accessToken - Token de acceso
 * @returns {Promise<object>}
 */
const getUserInfo = async (provider, accessToken) => {
    const config = getProviderConfig(provider);
    if (!config) {
        throw new Error(`Proveedor OAuth2 no configurado: ${provider}`);
    }

    try {
        const response = await axios.get(config.userInfoUrl, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json',
            },
        });

        let userInfo = response.data;

        // GitHub requiere llamada adicional para obtener email
        if (provider === 'github' && !userInfo.email) {
            const emailResponse = await axios.get(config.userEmailUrl, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Accept': 'application/json',
                },
            });
            const primaryEmail = emailResponse.data.find(e => e.primary);
            if (primaryEmail) {
                userInfo.email = primaryEmail.email;
            }
        }

        return normalizeUserInfo(provider, userInfo);
    } catch (error) {
        logger.error(`Error obteniendo info de usuario (${provider}):`, error.response?.data || error.message);
        throw new Error('Error al obtener información del usuario');
    }
};

/**
 * Normaliza la información del usuario de diferentes proveedores
 * @param {string} provider - Nombre del proveedor
 * @param {object} userInfo - Información del usuario del proveedor
 * @returns {object}
 */
const normalizeUserInfo = (provider, userInfo) => {
    switch (provider) {
        case 'google':
            return {
                providerId: userInfo.sub,
                email: userInfo.email,
                name: userInfo.name,
                avatar: userInfo.picture,
                emailVerified: userInfo.email_verified,
            };

        case 'github':
            return {
                providerId: String(userInfo.id),
                email: userInfo.email,
                name: userInfo.name || userInfo.login,
                avatar: userInfo.avatar_url,
                username: userInfo.login,
                emailVerified: true, // GitHub verifica emails
            };

        case 'discord':
            return {
                providerId: userInfo.id,
                email: userInfo.email,
                name: userInfo.global_name || userInfo.username,
                avatar: userInfo.avatar
                    ? `https://cdn.discordapp.com/avatars/${userInfo.id}/${userInfo.avatar}.png`
                    : null,
                username: userInfo.username,
                emailVerified: userInfo.verified,
            };

        default:
            return userInfo;
    }
};

/**
 * Procesa el callback de OAuth y crea/actualiza el usuario
 * @param {string} provider - Nombre del proveedor
 * @param {string} code - Código de autorización
 * @param {string} state - Estado de la sesión
 * @returns {Promise<object>}
 */
const handleOAuthCallback = async (provider, code, state) => {
    // Validar estado
    if (!validateState(state)) {
        throw new Error('Estado OAuth inválido o expirado');
    }

    // Obtener tokens
    const tokens = await exchangeCodeForTokens(provider, code);

    // Obtener información del usuario
    const providerUserInfo = await getUserInfo(provider, tokens.access_token);

    if (!providerUserInfo.email) {
        throw new Error('No se pudo obtener el email del proveedor');
    }

    // Buscar o crear usuario
    let user = await usersService.findByEmail(providerUserInfo.email);

    if (user) {
        // Actualizar información OAuth del usuario existente
        user = await usersService.patch(user.id, {
            [`oauth_${provider}_id`]: providerUserInfo.providerId,
            avatar: user.avatar || providerUserInfo.avatar,
            emailVerified: user.emailVerified || providerUserInfo.emailVerified,
            lastLoginAt: new Date().toISOString(),
        });
    } else {
        // Crear nuevo usuario
        user = await usersService.create({
            email: providerUserInfo.email,
            name: providerUserInfo.name,
            avatar: providerUserInfo.avatar,
            password: crypto.randomBytes(32).toString('hex'), // Password aleatorio
            emailVerified: providerUserInfo.emailVerified,
            [`oauth_${provider}_id`]: providerUserInfo.providerId,
            role: 'user',
        });
    }

    // Generar JWT
    const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions || [],
    });

    return {
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            role: user.role,
        },
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
        provider,
    };
};

module.exports = {
    generateState,
    validateState,
    exchangeCodeForTokens,
    getUserInfo,
    handleOAuthCallback,
};
