/**
 * @fileoverview Exportación de validadores
 */

const {
    userIdValidation,
    createUserValidation,
    updateUserValidation,
    patchUserValidation
} = require('./users.validator');

const {
    registerValidation,
    loginValidation
} = require('./auth.validator');

module.exports = {
    // Users
    userIdValidation,
    createUserValidation,
    updateUserValidation,
    patchUserValidation,

    // Auth
    registerValidation,
    loginValidation,
};
