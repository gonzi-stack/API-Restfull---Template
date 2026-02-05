/**
 * @fileoverview Conexión a base de datos con Prisma (MySQL/PostgreSQL)
 * Descomentar y configurar DATABASE_URL en .env
 */

const { PrismaClient } = require('@prisma/client');

let prisma = null;

/**
 * Inicializa la conexión a Prisma
 * @returns {Promise<PrismaClient>}
 */
const connectPrisma = async () => {
    if (prisma) {
        return prisma;
    }

    prisma = new PrismaClient({
        log: process.env.NODE_ENV === 'development'
            ? ['query', 'info', 'warn', 'error']
            : ['error'],
        errorFormat: 'pretty',
    });

    // Verificar conexión
    await prisma.$connect();
    console.log('✅ Conexión a base de datos (Prisma) establecida');

    return prisma;
};

/**
 * Desconecta Prisma
 * @returns {Promise<void>}
 */
const disconnectPrisma = async () => {
    if (prisma) {
        await prisma.$disconnect();
        prisma = null;
        console.log('✅ Prisma desconectado');
    }
};

/**
 * Obtiene la instancia de Prisma
 * @returns {PrismaClient}
 */
const getPrismaClient = () => {
    if (!prisma) {
        throw new Error('Prisma no está inicializado. Llama a connectPrisma() primero.');
    }
    return prisma;
};

module.exports = {
    connectPrisma,
    disconnectPrisma,
    getPrismaClient,
};
