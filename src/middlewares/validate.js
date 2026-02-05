/**
 * @fileoverview Middleware de validación con express-validator
 */

const { validationResult } = require('express-validator');
const { AppError } = require('../utils/errors');

/**
 * Middleware para procesar resultados de validación
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        const formattedErrors = errors.array().map((error) => ({
            field: error.path,
            message: error.msg,
            value: error.value,
        }));

        const error = new AppError('Error de validación', 400, 'VALIDATION_ERROR');
        error.errors = formattedErrors;
        return next(error);
    }

    next();
};

module.exports = { validate };
