/**
 * @fileoverview Controlador para el recurso Users
 * Implementa la lógica de los endpoints RESTful
 */

const usersService = require('../services/users.service');
const {
    successResponse,
    createdResponse,
    noContentResponse,
    paginatedResponse
} = require('../utils/responses');
const { parsePagination, parseSort } = require('../utils/helpers');
const { NotFoundError } = require('../utils/errors');

/**
 * GET /users - Obtener lista de usuarios
 */
const getAll = async (req, res, next) => {
    try {
        const { page, perPage, skip } = parsePagination(req.query);
        const sort = parseSort(req.query.sort, ['name', 'email', 'createdAt']);
        const filters = {
            search: req.query.search,
            status: req.query.status,
            role: req.query.role,
        };

        const { users, total } = await usersService.findAll({
            skip,
            take: perPage,
            sort,
            filters
        });

        return paginatedResponse(res, users, { page, perPage, total });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /users/:id - Obtener un usuario por ID
 */
const getById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const user = await usersService.findById(id);

        if (!user) {
            throw new NotFoundError('Usuario');
        }

        return successResponse(res, user);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /users - Crear un nuevo usuario
 */
const create = async (req, res, next) => {
    try {
        const userData = req.body;
        const newUser = await usersService.create(userData);

        return createdResponse(res, newUser, 'Usuario creado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /users/:id - Actualizar usuario completamente
 */
const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userData = req.body;

        const user = await usersService.findById(id);
        if (!user) {
            throw new NotFoundError('Usuario');
        }

        const updatedUser = await usersService.update(id, userData);
        return successResponse(res, updatedUser, 'Usuario actualizado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /users/:id - Actualizar usuario parcialmente
 */
const patch = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        const user = await usersService.findById(id);
        if (!user) {
            throw new NotFoundError('Usuario');
        }

        const updatedUser = await usersService.patch(id, updateData);
        return successResponse(res, updatedUser, 'Usuario actualizado exitosamente');
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /users/:id - Eliminar un usuario
 */
const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        const user = await usersService.findById(id);
        if (!user) {
            throw new NotFoundError('Usuario');
        }

        await usersService.delete(id);
        return noContentResponse(res);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAll,
    getById,
    create,
    update,
    patch,
    delete: deleteUser,
};
