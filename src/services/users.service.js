/**
 * @fileoverview Servicio para el recurso Users
 * Contiene la lógica de negocio para usuarios
 * 
 * NOTA: Este archivo contiene implementaciones de ejemplo.
 * Descomentar y adaptar según la base de datos elegida (Prisma o Mongoose).
 */

// const { getPrismaClient } = require('../config/database/prisma');
// const User = require('../models/mongoose/user.model');
const { hashPassword, cleanObject } = require('../utils/helpers');
const { ConflictError } = require('../utils/errors');

/**
 * Datos de ejemplo (reemplazar con base de datos real)
 */
let usersData = [
    {
        id: '1',
        name: 'Usuario Admin',
        email: 'admin@example.com',
        role: 'admin',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: '2',
        name: 'Usuario Normal',
        email: 'user@example.com',
        role: 'user',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    },
];

/**
 * Buscar todos los usuarios con paginación y filtros
 * @param {object} options - Opciones de búsqueda
 * @returns {Promise<{users: array, total: number}>}
 */
const findAll = async ({ skip = 0, take = 10, sort = {}, filters = {} }) => {
    // =========================================
    // IMPLEMENTACIÓN CON PRISMA
    // =========================================
    // const prisma = getPrismaClient();
    // 
    // const where = {};
    // if (filters.search) {
    //   where.OR = [
    //     { name: { contains: filters.search, mode: 'insensitive' } },
    //     { email: { contains: filters.search, mode: 'insensitive' } },
    //   ];
    // }
    // if (filters.status) where.status = filters.status;
    // if (filters.role) where.role = filters.role;
    //
    // const [users, total] = await Promise.all([
    //   prisma.user.findMany({
    //     where,
    //     skip,
    //     take,
    //     orderBy: sort,
    //     select: {
    //       id: true,
    //       name: true,
    //       email: true,
    //       role: true,
    //       status: true,
    //       createdAt: true,
    //       updatedAt: true,
    //     },
    //   }),
    //   prisma.user.count({ where }),
    // ]);
    //
    // return { users, total };

    // =========================================
    // IMPLEMENTACIÓN CON MONGOOSE
    // =========================================
    // const query = {};
    // if (filters.search) {
    //   query.$or = [
    //     { name: { $regex: filters.search, $options: 'i' } },
    //     { email: { $regex: filters.search, $options: 'i' } },
    //   ];
    // }
    // if (filters.status) query.status = filters.status;
    // if (filters.role) query.role = filters.role;
    //
    // const [users, total] = await Promise.all([
    //   User.find(query)
    //     .sort(sort)
    //     .skip(skip)
    //     .limit(take)
    //     .select('-password'),
    //   User.countDocuments(query),
    // ]);
    //
    // return { users, total };

    // Implementación de ejemplo (memoria)
    let filtered = [...usersData];

    if (filters.search) {
        const search = filters.search.toLowerCase();
        filtered = filtered.filter(
            (u) =>
                u.name.toLowerCase().includes(search) ||
                u.email.toLowerCase().includes(search)
        );
    }
    if (filters.status) {
        filtered = filtered.filter((u) => u.status === filters.status);
    }
    if (filters.role) {
        filtered = filtered.filter((u) => u.role === filters.role);
    }

    const total = filtered.length;
    const users = filtered.slice(skip, skip + take);

    return { users, total };
};

/**
 * Buscar usuario por ID
 * @param {string} id - ID del usuario
 * @returns {Promise<object|null>}
 */
const findById = async (id) => {
    // Prisma: return prisma.user.findUnique({ where: { id } });
    // Mongoose: return User.findById(id).select('-password');

    return usersData.find((u) => u.id === id) || null;
};

/**
 * Buscar usuario por email
 * @param {string} email - Email del usuario
 * @returns {Promise<object|null>}
 */
const findByEmail = async (email) => {
    // Prisma: return prisma.user.findUnique({ where: { email } });
    // Mongoose: return User.findOne({ email });

    return usersData.find((u) => u.email === email) || null;
};

/**
 * Crear un nuevo usuario
 * @param {object} userData - Datos del usuario
 * @returns {Promise<object>}
 */
const create = async (userData) => {
    // Verificar si el email ya existe
    const existing = await findByEmail(userData.email);
    if (existing) {
        throw new ConflictError('El email ya está registrado');
    }

    // Hashear contraseña si se proporciona
    if (userData.password) {
        userData.password = await hashPassword(userData.password);
    }

    // Prisma: return prisma.user.create({ data: userData });
    // Mongoose: return User.create(userData);

    const newUser = {
        id: String(Date.now()),
        ...userData,
        role: userData.role || 'user',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Eliminar password de la respuesta
    const { password, ...userWithoutPassword } = newUser;
    usersData.push(newUser);

    return userWithoutPassword;
};

/**
 * Actualizar usuario completamente (PUT)
 * @param {string} id - ID del usuario
 * @param {object} userData - Datos completos del usuario
 * @returns {Promise<object>}
 */
const update = async (id, userData) => {
    if (userData.password) {
        userData.password = await hashPassword(userData.password);
    }

    // Prisma: return prisma.user.update({ where: { id }, data: userData });
    // Mongoose: return User.findByIdAndUpdate(id, userData, { new: true });

    const index = usersData.findIndex((u) => u.id === id);
    if (index === -1) return null;

    usersData[index] = {
        ...usersData[index],
        ...userData,
        id,
        updatedAt: new Date().toISOString(),
    };

    const { password, ...userWithoutPassword } = usersData[index];
    return userWithoutPassword;
};

/**
 * Actualizar usuario parcialmente (PATCH)
 * @param {string} id - ID del usuario
 * @param {object} updateData - Datos a actualizar
 * @returns {Promise<object>}
 */
const patch = async (id, updateData) => {
    // Limpiar campos undefined
    const cleanedData = cleanObject(updateData);

    if (cleanedData.password) {
        cleanedData.password = await hashPassword(cleanedData.password);
    }

    // Prisma: return prisma.user.update({ where: { id }, data: cleanedData });
    // Mongoose: return User.findByIdAndUpdate(id, { $set: cleanedData }, { new: true });

    const index = usersData.findIndex((u) => u.id === id);
    if (index === -1) return null;

    usersData[index] = {
        ...usersData[index],
        ...cleanedData,
        updatedAt: new Date().toISOString(),
    };

    const { password, ...userWithoutPassword } = usersData[index];
    return userWithoutPassword;
};

/**
 * Eliminar usuario
 * @param {string} id - ID del usuario
 * @returns {Promise<void>}
 */
const deleteUser = async (id) => {
    // Prisma: return prisma.user.delete({ where: { id } });
    // Mongoose: return User.findByIdAndDelete(id);

    usersData = usersData.filter((u) => u.id !== id);
};

module.exports = {
    findAll,
    findById,
    findByEmail,
    create,
    update,
    patch,
    delete: deleteUser,
};
