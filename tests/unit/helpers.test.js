/**
 * @fileoverview Tests unitarios para helpers
 */

const {
    hashPassword,
    comparePassword,
    generateToken,
    verifyToken,
    parsePagination,
    parseSort,
    cleanObject,
    generateSlug,
} = require('../../src/utils/helpers');

describe('Helpers', () => {
    describe('hashPassword & comparePassword', () => {
        it('debería hashear y comparar contraseñas correctamente', async () => {
            const password = 'TestPassword123';
            const hash = await hashPassword(password);

            expect(hash).not.toBe(password);
            expect(hash.length).toBeGreaterThan(0);

            const isValid = await comparePassword(password, hash);
            expect(isValid).toBe(true);

            const isInvalid = await comparePassword('WrongPassword', hash);
            expect(isInvalid).toBe(false);
        });
    });

    describe('generateToken & verifyToken', () => {
        it('debería generar y verificar tokens JWT', () => {
            const payload = { id: '123', email: 'test@test.com' };
            const token = generateToken(payload);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');

            const decoded = verifyToken(token);
            expect(decoded.id).toBe(payload.id);
            expect(decoded.email).toBe(payload.email);
        });

        it('debería lanzar error con token inválido', () => {
            expect(() => verifyToken('invalid-token')).toThrow();
        });
    });

    describe('parsePagination', () => {
        it('debería parsear parámetros de paginación', () => {
            const query = { page: '2', per_page: '20' };
            const result = parsePagination(query);

            expect(result.page).toBe(2);
            expect(result.perPage).toBe(20);
            expect(result.skip).toBe(20);
        });

        it('debería usar valores por defecto', () => {
            const result = parsePagination({});

            expect(result.page).toBe(1);
            expect(result.perPage).toBe(10);
            expect(result.skip).toBe(0);
        });

        it('debería limitar perPage a 100', () => {
            const result = parsePagination({ per_page: '500' });
            expect(result.perPage).toBe(100);
        });
    });

    describe('parseSort', () => {
        it('debería parsear parámetros de ordenamiento', () => {
            const result = parseSort('createdAt:desc', ['createdAt', 'name']);
            expect(result).toEqual({ createdAt: 'desc' });
        });

        it('debería usar ordenamiento por defecto si campo no permitido', () => {
            const result = parseSort('hackedField:desc', ['name']);
            expect(result).toEqual({ createdAt: 'desc' });
        });
    });

    describe('cleanObject', () => {
        it('debería eliminar campos undefined', () => {
            const obj = { a: 1, b: undefined, c: 'test', d: null };
            const result = cleanObject(obj);

            expect(result).toEqual({ a: 1, c: 'test', d: null });
            expect(result.b).toBeUndefined();
        });
    });

    describe('generateSlug', () => {
        it('debería generar slugs correctamente', () => {
            expect(generateSlug('Hola Mundo')).toBe('hola-mundo');
            expect(generateSlug('Café Expreso')).toBe('cafe-expreso');
            expect(generateSlug('   Espacios   ')).toBe('espacios');
            expect(generateSlug('Símbolos @#$%')).toBe('simbolos');
        });
    });
});
