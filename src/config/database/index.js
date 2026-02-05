/**
 * @fileoverview Exportación de configuraciones de bases de datos
 */

const { connectPrisma, disconnectPrisma, getPrismaClient } = require('./prisma');
const { connectMongoose, disconnectMongoose, isMongooseConnected, mongoose } = require('./mongoose');

module.exports = {
    // Prisma (MySQL/PostgreSQL)
    connectPrisma,
    disconnectPrisma,
    getPrismaClient,

    // Mongoose (MongoDB)
    connectMongoose,
    disconnectMongoose,
    isMongooseConnected,
    mongoose,
};
