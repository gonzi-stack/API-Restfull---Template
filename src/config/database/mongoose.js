/**
 * @fileoverview Conexión a MongoDB con Mongoose
 * Descomentar y configurar MONGODB_URI en .env
 */

const mongoose = require('mongoose');

let isConnected = false;

/**
 * Opciones de conexión a MongoDB
 */
const mongooseOptions = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4, // Usar IPv4
};

/**
 * Conecta a MongoDB
 * @returns {Promise<typeof mongoose>}
 */
const connectMongoose = async () => {
    if (isConnected) {
        console.log('📦 Usando conexión existente a MongoDB');
        return mongoose;
    }

    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error('MONGODB_URI no está definida en las variables de entorno');
    }

    try {
        await mongoose.connect(mongoUri, mongooseOptions);
        isConnected = true;
        console.log('✅ Conexión a MongoDB establecida');

        // Event listeners
        mongoose.connection.on('error', (err) => {
            console.error('❌ Error en conexión MongoDB:', err);
            isConnected = false;
        });

        mongoose.connection.on('disconnected', () => {
            console.warn('⚠️ MongoDB desconectado');
            isConnected = false;
        });

        mongoose.connection.on('reconnected', () => {
            console.log('🔄 MongoDB reconectado');
            isConnected = true;
        });

        return mongoose;
    } catch (error) {
        console.error('❌ Error al conectar a MongoDB:', error.message);
        isConnected = false;
        throw error;
    }
};

/**
 * Desconecta de MongoDB
 * @returns {Promise<void>}
 */
const disconnectMongoose = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        isConnected = false;
        console.log('✅ MongoDB desconectado');
    }
};

/**
 * Verifica el estado de la conexión
 * @returns {boolean}
 */
const isMongooseConnected = () => {
    return mongoose.connection.readyState === 1;
};

module.exports = {
    connectMongoose,
    disconnectMongoose,
    isMongooseConnected,
    mongoose,
};
