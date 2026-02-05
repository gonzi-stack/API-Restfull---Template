/**
 * @fileoverview Middleware de Rate Limiting
 */

const rateLimit = require('express-rate-limit');

/**
 * Rate limiter general para la API
 */
const rateLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 minutos
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Demasiadas solicitudes, por favor intenta de nuevo más tarde',
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.ip || req.headers['x-forwarded-for'] || 'unknown';
    },
    skip: (req) => {
        // Omitir rate limiting para health checks
        return req.path === '/health';
    },
});

/**
 * Rate limiter estricto para rutas de autenticación
 */
const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // 5 intentos por ventana
    message: {
        success: false,
        error: {
            code: 'AUTH_RATE_LIMIT_EXCEEDED',
            message: 'Demasiados intentos de autenticación, intenta de nuevo en 15 minutos',
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * Rate limiter para operaciones costosas
 */
const heavyOperationRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 10, // 10 operaciones por hora
    message: {
        success: false,
        error: {
            code: 'HEAVY_OPERATION_LIMIT_EXCEEDED',
            message: 'Has alcanzado el límite de operaciones, intenta de nuevo más tarde',
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = {
    rateLimiter,
    authRateLimiter,
    heavyOperationRateLimiter,
};
