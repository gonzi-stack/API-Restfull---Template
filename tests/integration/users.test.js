/**
 * @fileoverview Tests de integración para endpoints de usuarios
 */

const request = require('supertest');
const app = require('../../src/app');

describe('Users API', () => {
    describe('GET /api/v1/users', () => {
        it('debería retornar lista de usuarios', async () => {
            const response = await request(app)
                .get('/api/v1/users')
                .expect('Content-Type', /json/)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.pagination).toBeDefined();
        });

        it('debería soportar paginación', async () => {
            const response = await request(app)
                .get('/api/v1/users?page=1&per_page=5')
                .expect(200);

            expect(response.body.pagination.page).toBe(1);
            expect(response.body.pagination.perPage).toBe(5);
        });
    });

    describe('GET /api/v1/users/:id', () => {
        it('debería retornar un usuario por ID', async () => {
            const response = await request(app)
                .get('/api/v1/users/1')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeDefined();
            expect(response.body.data.id).toBe('1');
        });

        it('debería retornar 404 si el usuario no existe', async () => {
            const response = await request(app)
                .get('/api/v1/users/999999')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('NOT_FOUND');
        });
    });
});

describe('Health Check', () => {
    it('debería retornar estado ok', async () => {
        const response = await request(app)
            .get('/health')
            .expect(200);

        expect(response.body.status).toBe('ok');
        expect(response.body.timestamp).toBeDefined();
    });
});

describe('API Info', () => {
    it('debería retornar información de la API', async () => {
        const response = await request(app)
            .get('/api/v1')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.version).toBeDefined();
        expect(response.body.endpoints).toBeDefined();
    });
});
