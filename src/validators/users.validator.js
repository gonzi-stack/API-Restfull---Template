/**
 * @fileoverview Validadores para el recurso Users
 */

const { body, param } = require('express-validator');

/**
 * Validación de ID de usuario
 */
const userIdValidation = [
    param('id')
        .notEmpty()
        .withMessage('El ID es requerido')
        .isString()
        .withMessage('El ID debe ser una cadena de texto'),
];

/**
 * Validación para crear usuario
 */
const createUserValidation = [
    body('name')
        .notEmpty()
        .withMessage('El nombre es requerido')
        .isString()
        .withMessage('El nombre debe ser una cadena de texto')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres')
        .trim(),

    body('email')
        .notEmpty()
        .withMessage('El email es requerido')
        .isEmail()
        .withMessage('El email no es válido')
        .normalizeEmail(),

    body('password')
        .notEmpty()
        .withMessage('La contraseña es requerida')
        .isLength({ min: 8 })
        .withMessage('La contraseña debe tener al menos 8 caracteres')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('La contraseña debe contener al menos una mayúscula, una minúscula y un número'),

    body('role')
        .optional()
        .isIn(['user', 'admin', 'moderator'])
        .withMessage('El rol debe ser: user, admin o moderator'),
];

/**
 * Validación para actualizar usuario completamente (PUT)
 */
const updateUserValidation = [
    body('name')
        .notEmpty()
        .withMessage('El nombre es requerido')
        .isString()
        .withMessage('El nombre debe ser una cadena de texto')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres')
        .trim(),

    body('email')
        .notEmpty()
        .withMessage('El email es requerido')
        .isEmail()
        .withMessage('El email no es válido')
        .normalizeEmail(),

    body('role')
        .optional()
        .isIn(['user', 'admin', 'moderator'])
        .withMessage('El rol debe ser: user, admin o moderator'),

    body('status')
        .optional()
        .isIn(['active', 'inactive', 'suspended'])
        .withMessage('El estado debe ser: active, inactive o suspended'),
];

/**
 * Validación para actualizar usuario parcialmente (PATCH)
 */
const patchUserValidation = [
    body('name')
        .optional()
        .isString()
        .withMessage('El nombre debe ser una cadena de texto')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres')
        .trim(),

    body('email')
        .optional()
        .isEmail()
        .withMessage('El email no es válido')
        .normalizeEmail(),

    body('password')
        .optional()
        .isLength({ min: 8 })
        .withMessage('La contraseña debe tener al menos 8 caracteres')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('La contraseña debe contener al menos una mayúscula, una minúscula y un número'),

    body('role')
        .optional()
        .isIn(['user', 'admin', 'moderator'])
        .withMessage('El rol debe ser: user, admin o moderator'),

    body('status')
        .optional()
        .isIn(['active', 'inactive', 'suspended'])
        .withMessage('El estado debe ser: active, inactive o suspended'),
];

module.exports = {
    userIdValidation,
    createUserValidation,
    updateUserValidation,
    patchUserValidation,
};
