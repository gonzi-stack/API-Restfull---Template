/**
 * @fileoverview Middleware global de manejo de errores
 */

const logger = require('../config/logger');

/**
 * Manejador global de errores
 */
const errorHandler = (err, req, res, next) => {
    // Log del error
    logger.error(err.stack || err.message);

    // Determinar código de estado
    const statusCode = err.statusCode || err.status || 500;

    // Respuesta de error
    const errorResponse = {
        success: false,
        error: {
            code: err.code || 'INTERNAL_ERROR',
            message: err.message || 'Error interno del servidor',
        },
    };

    // Agregar detalles en desarrollo
    if (process.env.NODE_ENV === 'development') {
        errorResponse.error.stack = err.stack;
        errorResponse.error.details = err.details || null;
    }

    // Agregar errores de validación si existen
    if (err.errors) {
        errorResponse.error.validationErrors = err.errors;
    }

    // Headers adicionales para debugging
    if (process.env.NODE_ENV === 'development') {
        res.setHeader('X-Error-Code', errorResponse.error.code);
    }

    res.status(statusCode).json(errorResponse);
};

module.exports = { errorHandler };
