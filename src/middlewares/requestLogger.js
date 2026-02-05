/**
 * @fileoverview Middleware de logging de requests
 */

const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

/**
 * Middleware para logging de requests HTTP
 */
const requestLogger = (req, res, next) => {
    // Generar ID único para el request
    req.requestId = req.headers['x-request-id'] || uuidv4();
    res.setHeader('X-Request-ID', req.requestId);

    // Timestamp de inicio
    const startTime = Date.now();

    // Log de request entrante
    logger.http(`➡️ ${req.method} ${req.originalUrl} [${req.requestId}]`);

    // Interceptar respuesta para logging
    const originalSend = res.send;
    res.send = function (body) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;

        // Determinar emoji según código de estado
        let statusEmoji = '✅';
        if (statusCode >= 400 && statusCode < 500) statusEmoji = '⚠️';
        if (statusCode >= 500) statusEmoji = '❌';

        logger.http(
            `⬅️ ${req.method} ${req.originalUrl} ${statusEmoji} ${statusCode} - ${duration}ms [${req.requestId}]`
        );

        return originalSend.call(this, body);
    };

    next();
};

module.exports = { requestLogger };
