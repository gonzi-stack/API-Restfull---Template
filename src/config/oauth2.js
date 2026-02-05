/**
 * @fileoverview Configuración de OAuth2 Cliente
 * Soporta múltiples proveedores: Google, GitHub, Discord
 */

/**
 * Configuración de proveedores OAuth2
 */
const oauth2Providers = {
    google: {
        name: 'Google',
        enabled: process.env.OAUTH_GOOGLE_ENABLED === 'true',
        clientId: process.env.OAUTH_GOOGLE_CLIENT_ID,
        clientSecret: process.env.OAUTH_GOOGLE_CLIENT_SECRET,
        authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        userInfoUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
        scopes: ['openid', 'email', 'profile'],
        callbackUrl: process.env.OAUTH_CALLBACK_BASE_URL + '/api/v1/auth/oauth/google/callback',
    },

    github: {
        name: 'GitHub',
        enabled: process.env.OAUTH_GITHUB_ENABLED === 'true',
        clientId: process.env.OAUTH_GITHUB_CLIENT_ID,
        clientSecret: process.env.OAUTH_GITHUB_CLIENT_SECRET,
        authorizationUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        userInfoUrl: 'https://api.github.com/user',
        userEmailUrl: 'https://api.github.com/user/emails',
        scopes: ['read:user', 'user:email'],
        callbackUrl: process.env.OAUTH_CALLBACK_BASE_URL + '/api/v1/auth/oauth/github/callback',
    },

    discord: {
        name: 'Discord',
        enabled: process.env.OAUTH_DISCORD_ENABLED === 'true',
        clientId: process.env.OAUTH_DISCORD_CLIENT_ID,
        clientSecret: process.env.OAUTH_DISCORD_CLIENT_SECRET,
        authorizationUrl: 'https://discord.com/api/oauth2/authorize',
        tokenUrl: 'https://discord.com/api/oauth2/token',
        userInfoUrl: 'https://discord.com/api/users/@me',
        scopes: ['identify', 'email'],
        callbackUrl: process.env.OAUTH_CALLBACK_BASE_URL + '/api/v1/auth/oauth/discord/callback',
    },
};

/**
 * Obtiene la configuración de un proveedor
 * @param {string} provider - Nombre del proveedor
 * @returns {object|null}
 */
const getProviderConfig = (provider) => {
    const config = oauth2Providers[provider.toLowerCase()];
    if (!config || !config.enabled) {
        return null;
    }
    return config;
};

/**
 * Obtiene los proveedores habilitados
 * @returns {array}
 */
const getEnabledProviders = () => {
    return Object.entries(oauth2Providers)
        .filter(([_, config]) => config.enabled)
        .map(([key, config]) => ({
            id: key,
            name: config.name,
        }));
};

/**
 * Genera la URL de autorización OAuth2
 * @param {string} provider - Nombre del proveedor
 * @param {string} state - Estado para prevenir CSRF
 * @returns {string}
 */
const generateAuthorizationUrl = (provider, state) => {
    const config = getProviderConfig(provider);
    if (!config) {
        throw new Error(`Proveedor OAuth2 no configurado: ${provider}`);
    }

    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.callbackUrl,
        response_type: 'code',
        scope: config.scopes.join(' '),
        state,
    });

    // Parámetros adicionales según proveedor
    if (provider === 'google') {
        params.append('access_type', 'offline');
        params.append('prompt', 'consent');
    }

    return `${config.authorizationUrl}?${params.toString()}`;
};

module.exports = {
    oauth2Providers,
    getProviderConfig,
    getEnabledProviders,
    generateAuthorizationUrl,
};
