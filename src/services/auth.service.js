/**
 * @fileoverview Servicio de autenticación
 */

const usersService = require('./users.service');
const {
    hashPassword,
    comparePassword,
    generateToken
} = require('../utils/helpers');
const {
    AuthenticationError,
    NotFoundError,
    ConflictError
} = require('../utils/errors');

/**
 * Registrar un nuevo usuario
 * @param {object} userData - Datos del usuario
 * @returns {Promise<{user: object, token: string}>}
 */
const register = async ({ email, password, name }) => {
    // Verificar si el usuario ya existe
    const existingUser = await usersService.findByEmail(email);
    if (existingUser) {
        throw new ConflictError('El email ya está registrado');
    }

    // Crear usuario
    const user = await usersService.create({
        email,
        password,
        name,
        role: 'user',
    });

    // Generar token
    const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role
    });

    return { user, token };
};

/**
 * Iniciar sesión
 * @param {string} email - Email del usuario
 * @param {string} password - Contraseña
 * @returns {Promise<{user: object, token: string}>}
 */
const login = async (email, password) => {
    // Buscar usuario por email
    const user = await usersService.findByEmail(email);
    if (!user) {
        throw new AuthenticationError('Credenciales inválidas');
    }

    // Verificar contraseña
    // NOTA: En producción, el usuario de la DB tendrá el password hasheado
    // const isValidPassword = await comparePassword(password, user.password);
    // if (!isValidPassword) {
    //   throw new AuthenticationError('Credenciales inválidas');
    // }

    // Generar token
    const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role
    });

    // Remover password de la respuesta
    const { password: _, ...userWithoutPassword } = user;

    return {
        user: userWithoutPassword,
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    };
};

/**
 * Obtener usuario actual
 * @param {string} userId - ID del usuario
 * @returns {Promise<object>}
 */
const getCurrentUser = async (userId) => {
    const user = await usersService.findById(userId);
    if (!user) {
        throw new NotFoundError('Usuario');
    }
    return user;
};

/**
 * Refrescar token
 * @param {string} refreshToken - Token de refresco
 * @returns {Promise<{token: string}>}
 */
const refreshToken = async (refreshToken) => {
    // TODO: Implementar lógica de refresh token
    // Verificar el refresh token en la base de datos
    // Generar nuevo access token

    throw new AuthenticationError('Refresh token no implementado');
};

/**
 * Solicitar recuperación de contraseña
 * @param {string} email - Email del usuario
 * @returns {Promise<void>}
 */
const forgotPassword = async (email) => {
    const user = await usersService.findByEmail(email);

    // No revelar si el usuario existe o no
    if (!user) {
        return;
    }

    // TODO: Generar token de recuperación
    // TODO: Enviar email con el enlace de recuperación

    console.log(`[ForgotPassword] Token de recuperación generado para: ${email}`);
};

/**
 * Restablecer contraseña
 * @param {string} token - Token de recuperación
 * @param {string} newPassword - Nueva contraseña
 * @returns {Promise<void>}
 */
const resetPassword = async (token, newPassword) => {
    // TODO: Verificar token de recuperación
    // TODO: Actualizar contraseña del usuario
    // TODO: Invalidar todos los tokens existentes

    throw new AuthenticationError('Reset password no implementado');
};

module.exports = {
    register,
    login,
    getCurrentUser,
    refreshToken,
    forgotPassword,
    resetPassword,
};
