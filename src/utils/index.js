/**
 * @fileoverview Exportación de utilidades
 */

const {
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError
} = require('./errors');

const {
    successResponse,
    createdResponse,
    noContentResponse,
    paginatedResponse,
    errorResponse
} = require('./responses');

const {
    hashPassword,
    comparePassword,
    generateToken,
    verifyToken,
    parsePagination,
    parseSort,
    cleanObject,
    generateSlug,
} = require('./helpers');

module.exports = {
    // Errores
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,

    // Respuestas
    successResponse,
    createdResponse,
    noContentResponse,
    paginatedResponse,
    errorResponse,

    // Helpers
    hashPassword,
    comparePassword,
    generateToken,
    verifyToken,
    parsePagination,
    parseSort,
    cleanObject,
    generateSlug,
};
