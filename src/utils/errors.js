/**
 * @fileoverview Clase de error personalizada para la aplicación
 */

/**
 * Error personalizado de la aplicación
 */
class AppError extends Error {
    /**
     * @param {string} message - Mensaje de error
     * @param {number} statusCode - Código HTTP
     * @param {string} code - Código de error interno
     */
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
        super(message);

        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Error de validación
 */
class ValidationError extends AppError {
    constructor(message, errors = []) {
        super(message, 400, 'VALIDATION_ERROR');
        this.errors = errors;
    }
}

/**
 * Error de autenticación
 */
class AuthenticationError extends AppError {
    constructor(message = 'No autenticado') {
        super(message, 401, 'UNAUTHORIZED');
    }
}

/**
 * Error de autorización
 */
class AuthorizationError extends AppError {
    constructor(message = 'No autorizado') {
        super(message, 403, 'FORBIDDEN');
    }
}

/**
 * Error de recurso no encontrado
 */
class NotFoundError extends AppError {
    constructor(resource = 'Recurso') {
        super(`${resource} no encontrado`, 404, 'NOT_FOUND');
    }
}

/**
 * Error de conflicto (ej: recurso ya existe)
 */
class ConflictError extends AppError {
    constructor(message = 'El recurso ya existe') {
        super(message, 409, 'CONFLICT');
    }
}

module.exports = {
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,
};
