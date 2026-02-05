/**
 * @fileoverview Middleware de autenticación y autorización
 */

const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

/**
 * Middleware para verificar token JWT
 */
const authenticate = (req, res, next) => {
    try {
        // Obtener token del header Authorization
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('Token de autenticación no proporcionado', 401, 'UNAUTHORIZED');
        }

        const token = authHeader.split(' ')[1];

        // Verificar token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Adjuntar usuario al request
        req.user = decoded;

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return next(new AppError('Token inválido', 401, 'INVALID_TOKEN'));
        }
        if (error.name === 'TokenExpiredError') {
            return next(new AppError('Token expirado', 401, 'TOKEN_EXPIRED'));
        }
        next(error);
    }
};

/**
 * Middleware para verificar API Key
 */
const authenticateApiKey = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];

    if (!apiKey) {
        return next(new AppError('API Key no proporcionada', 401, 'API_KEY_REQUIRED'));
    }

    if (apiKey !== process.env.API_KEY) {
        return next(new AppError('API Key inválida', 401, 'INVALID_API_KEY'));
    }

    next();
};

/**
 * Middleware para verificar roles
 * @param {...string} roles - Roles permitidos
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('No autenticado', 401, 'UNAUTHORIZED'));
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(
                    'No tienes permisos para realizar esta acción',
                    403,
                    'FORBIDDEN'
                )
            );
        }

        next();
    };
};

/**
 * Middleware para verificar permisos específicos (legacy)
 * @param {string} permission - Permiso requerido
 */
const hasPermission = (permission) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('No autenticado', 401, 'UNAUTHORIZED'));
        }

        const userPermissions = req.user.permissions || [];

        if (!userPermissions.includes(permission)) {
            return next(
                new AppError(
                    `Permiso requerido: ${permission}`,
                    403,
                    'PERMISSION_DENIED'
                )
            );
        }

        next();
    };
};

/**
 * Middleware para verificar permisos RCE (Resource:Action:Entity)
 * @param {string} resource - Recurso a acceder
 * @param {string} action - Acción a realizar
 * @param {object} options - Opciones adicionales
 * @param {string} options.ownerField - Campo que contiene el ID del dueño del recurso
 */
const checkPermissionRCE = (resource, action, options = {}) => {
    // Importar dinámicamente para evitar dependencias circulares
    const permissionsService = require('../services/permissions.service');

    return async (req, res, next) => {
        if (!req.user) {
            return next(new AppError('No autenticado', 401, 'UNAUTHORIZED'));
        }

        // Construir contexto
        const context = {
            userId: req.user.id,
            userTeamId: req.user.teamId,
        };

        // Si hay un recurso cargado (por ejemplo, de un middleware previo)
        if (req.resource) {
            context.resourceId = req.resource.id;
            context.resourceOwnerId = req.resource.userId || req.resource.ownerId || req.resource.createdBy;
            context.resourceTeamId = req.resource.teamId;
        }

        // Si se especifica un campo de owner y hay un ID en params
        if (options.ownerField && req.params.id) {
            // Verificar si es el propio usuario
            if (options.ownerField === 'self') {
                context.resourceOwnerId = req.params.id;
            }
        }

        // Verificar permiso
        const allowed = permissionsService.can(req.user, resource, action, context);

        if (!allowed) {
            return next(
                new AppError(
                    `No tienes permiso para ${action} en ${resource}`,
                    403,
                    'PERMISSION_DENIED'
                )
            );
        }

        next();
    };
};

/**
 * Middleware para cargar y verificar acceso a una entidad específica
 * @param {function} loadEntity - Función para cargar la entidad (recibe id)
 * @param {string} resource - Nombre del recurso
 * @param {string} action - Acción a verificar
 */
const loadAndCheckEntity = (loadEntity, resource, action) => {
    const permissionsService = require('../services/permissions.service');

    return async (req, res, next) => {
        try {
            const { id } = req.params;

            if (!id) {
                return next(new AppError('ID de recurso requerido', 400, 'MISSING_ID'));
            }

            // Cargar entidad
            const entity = await loadEntity(id);

            if (!entity) {
                return next(new AppError(`${resource} no encontrado`, 404, 'NOT_FOUND'));
            }

            // Verificar permiso
            const allowed = permissionsService.canAccessEntity(req.user, resource, action, entity);

            if (!allowed) {
                return next(
                    new AppError(
                        `No tienes permiso para ${action} este ${resource}`,
                        403,
                        'PERMISSION_DENIED'
                    )
                );
            }

            // Adjuntar entidad al request
            req.resource = entity;

            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware opcional de autenticación (no falla si no hay token)
 */
const optionalAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
    } catch (error) {
        // Ignorar errores de token en autenticación opcional
    }

    next();
};

/**
 * Middleware para autenticar tokens OAuth2 de provider
 */
const authenticateOAuth2Token = (req, res, next) => {
    const oauth2ProviderService = require('../services/oauth2-provider.service');

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError('Token de acceso requerido', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.split(' ')[1];
    const tokenData = oauth2ProviderService.validateAccessToken(token);

    if (!tokenData) {
        return next(new AppError('Token de acceso inválido o expirado', 401, 'INVALID_TOKEN'));
    }

    // Adjuntar información del token al request
    req.oauth = {
        tokenId: tokenData.tokenId,
        userId: tokenData.userId,
        clientId: tokenData.clientId,
        scopes: tokenData.scopes,
        type: tokenData.type,
    };

    // Si es un token de usuario, adjuntar también como req.user
    if (tokenData.type === 'user' && tokenData.userId) {
        req.user = { id: tokenData.userId };
    }

    next();
};

/**
 * Middleware para verificar scopes OAuth2
 * @param {...string} requiredScopes - Scopes requeridos
 */
const requireScope = (...requiredScopes) => {
    return (req, res, next) => {
        if (!req.oauth) {
            return next(new AppError('Token OAuth2 requerido', 401, 'UNAUTHORIZED'));
        }

        const hasRequired = requiredScopes.every(scope =>
            req.oauth.scopes.includes(scope)
        );

        if (!hasRequired) {
            return next(
                new AppError(
                    `Scopes requeridos: ${requiredScopes.join(', ')}`,
                    403,
                    'INSUFFICIENT_SCOPE'
                )
            );
        }

        next();
    };
};

module.exports = {
    authenticate,
    authenticateApiKey,
    authorize,
    hasPermission,
    checkPermissionRCE,
    loadAndCheckEntity,
    optionalAuth,
    authenticateOAuth2Token,
    requireScope,
};
