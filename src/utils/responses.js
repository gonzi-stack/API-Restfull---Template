/**
 * @fileoverview Utilidades para respuestas API estandarizadas
 */

/**
 * Respuesta exitosa
 * @param {object} res - Response object
 * @param {any} data - Datos a enviar
 * @param {string} message - Mensaje opcional
 * @param {number} statusCode - Código HTTP (default 200)
 */
const successResponse = (res, data, message = null, statusCode = 200) => {
    const response = {
        success: true,
    };

    if (message) {
        response.message = message;
    }

    if (data !== undefined) {
        response.data = data;
    }

    return res.status(statusCode).json(response);
};

/**
 * Respuesta de creación exitosa (201)
 * @param {object} res - Response object
 * @param {any} data - Datos del recurso creado
 * @param {string} message - Mensaje opcional
 */
const createdResponse = (res, data, message = 'Recurso creado exitosamente') => {
    return successResponse(res, data, message, 201);
};

/**
 * Respuesta sin contenido (204)
 * @param {object} res - Response object
 */
const noContentResponse = (res) => {
    return res.status(204).send();
};

/**
 * Respuesta paginada
 * @param {object} res - Response object
 * @param {array} items - Items de la página actual
 * @param {object} pagination - Información de paginación
 */
const paginatedResponse = (res, items, pagination) => {
    const { page, perPage, total } = pagination;
    const totalPages = Math.ceil(total / perPage);

    // Headers de paginación
    res.setHeader('X-Total-Count', total);
    res.setHeader('X-Page', page);
    res.setHeader('X-Per-Page', perPage);
    res.setHeader('X-Total-Pages', totalPages);

    return res.status(200).json({
        success: true,
        data: items,
        pagination: {
            page,
            perPage,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        },
    });
};

/**
 * Respuesta de error
 * @param {object} res - Response object
 * @param {string} message - Mensaje de error
 * @param {number} statusCode - Código HTTP
 * @param {string} code - Código de error interno
 * @param {array} errors - Errores de validación
 */
const errorResponse = (res, message, statusCode = 500, code = 'ERROR', errors = null) => {
    const response = {
        success: false,
        error: {
            code,
            message,
        },
    };

    if (errors) {
        response.error.validationErrors = errors;
    }

    return res.status(statusCode).json(response);
};

module.exports = {
    successResponse,
    createdResponse,
    noContentResponse,
    paginatedResponse,
    errorResponse,
};
