/**
 * @fileoverview Utilidades generales
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * Hashea una contraseña
 * @param {string} password - Contraseña en texto plano
 * @returns {Promise<string>} - Contraseña hasheada
 */
const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(password, salt);
};

/**
 * Compara una contraseña con su hash
 * @param {string} password - Contraseña en texto plano
 * @param {string} hash - Hash almacenado
 * @returns {Promise<boolean>} - True si coinciden
 */
const comparePassword = async (password, hash) => {
    return bcrypt.compare(password, hash);
};

/**
 * Genera un token JWT
 * @param {object} payload - Datos a incluir en el token
 * @param {string} expiresIn - Tiempo de expiración (default: 7d)
 * @returns {string} - Token JWT
 */
const generateToken = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

/**
 * Verifica un token JWT
 * @param {string} token - Token a verificar
 * @returns {object} - Payload decodificado
 */
const verifyToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Parsea parámetros de paginación
 * @param {object} query - Query parameters
 * @returns {object} - { page, perPage, skip }
 */
const parsePagination = (query) => {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(query.per_page || query.limit, 10) || 10));
    const skip = (page - 1) * perPage;

    return { page, perPage, skip };
};

/**
 * Parsea parámetros de ordenamiento
 * @param {string} sortParam - Parámetro de ordenamiento (ej: "created_at:desc")
 * @param {array} allowedFields - Campos permitidos para ordenar
 * @param {object} defaultSort - Ordenamiento por defecto
 * @returns {object} - Objeto de ordenamiento para query
 */
const parseSort = (sortParam, allowedFields = [], defaultSort = { createdAt: 'desc' }) => {
    if (!sortParam) return defaultSort;

    const [field, order] = sortParam.split(':');

    if (!allowedFields.includes(field)) {
        return defaultSort;
    }

    return { [field]: order === 'asc' ? 'asc' : 'desc' };
};

/**
 * Elimina campos undefined de un objeto
 * @param {object} obj - Objeto a limpiar
 * @returns {object} - Objeto sin campos undefined
 */
const cleanObject = (obj) => {
    return Object.fromEntries(
        Object.entries(obj).filter(([_, value]) => value !== undefined)
    );
};

/**
 * Genera un slug a partir de un texto
 * @param {string} text - Texto a convertir
 * @returns {string} - Slug
 */
const generateSlug = (text) => {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

module.exports = {
    hashPassword,
    comparePassword,
    generateToken,
    verifyToken,
    parsePagination,
    parseSort,
    cleanObject,
    generateSlug,
};
