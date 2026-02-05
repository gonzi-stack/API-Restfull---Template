/**
 * @fileoverview Middleware para rutas no encontradas (404)
 */

const { AppError } = require('../utils/errors');

/**
 * Manejador de rutas no encontradas
 */
const notFoundHandler = (req, res, next) => {
    const error = new AppError(
        `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
        404,
        'NOT_FOUND'
    );
    next(error);
};

module.exports = { notFoundHandler };
