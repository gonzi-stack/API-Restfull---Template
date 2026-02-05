/**
 * @fileoverview Exportación de todos los middlewares
 */

const { rateLimiter, authRateLimiter, heavyOperationRateLimiter } = require('./rateLimiter');
const { authenticate, authenticateApiKey, authorize, hasPermission, optionalAuth } = require('./auth');
const { errorHandler } = require('./errorHandler');
const { notFoundHandler } = require('./notFoundHandler');
const { requestLogger } = require('./requestLogger');
const { validate } = require('./validate');

module.exports = {
    // Rate Limiting
    rateLimiter,
    authRateLimiter,
    heavyOperationRateLimiter,

    // Autenticación y Autorización
    authenticate,
    authenticateApiKey,
    authorize,
    hasPermission,
    optionalAuth,

    // Manejo de errores
    errorHandler,
    notFoundHandler,

    // Logging
    requestLogger,

    // Validación
    validate,
};
