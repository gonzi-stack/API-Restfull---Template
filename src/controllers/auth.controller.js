/**
 * @fileoverview Controlador de autenticación
 */

const authService = require('../services/auth.service');
const { successResponse, createdResponse } = require('../utils/responses');

/**
 * POST /auth/register - Registrar nuevo usuario
 */
const register = async (req, res, next) => {
    try {
        const { email, password, name } = req.body;
        const result = await authService.register({ email, password, name });

        return createdResponse(res, result, 'Usuario registrado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * POST /auth/login - Iniciar sesión
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await authService.login(email, password);

        return successResponse(res, result, 'Inicio de sesión exitoso');
    } catch (error) {
        next(error);
    }
};

/**
 * POST /auth/logout - Cerrar sesión
 */
const logout = async (req, res, next) => {
    try {
        // Aquí puedes invalidar el token si usas blacklist
        // await authService.logout(req.user.id);

        return successResponse(res, null, 'Sesión cerrada exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * GET /auth/me - Obtener usuario actual
 */
const me = async (req, res, next) => {
    try {
        const user = await authService.getCurrentUser(req.user.id);
        return successResponse(res, user);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /auth/refresh - Refrescar token
 */
const refreshToken = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;
        const result = await authService.refreshToken(refreshToken);

        return successResponse(res, result, 'Token refrescado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * POST /auth/forgot-password - Solicitar recuperación de contraseña
 */
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        await authService.forgotPassword(email);

        return successResponse(
            res,
            null,
            'Si el email existe, recibirás instrucciones para restablecer tu contraseña'
        );
    } catch (error) {
        next(error);
    }
};

/**
 * POST /auth/reset-password - Restablecer contraseña
 */
const resetPassword = async (req, res, next) => {
    try {
        const { token, password } = req.body;
        await authService.resetPassword(token, password);

        return successResponse(res, null, 'Contraseña restablecida exitosamente');
    } catch (error) {
        next(error);
    }
};

module.exports = {
    register,
    login,
    logout,
    me,
    refreshToken,
    forgotPassword,
    resetPassword,
};
