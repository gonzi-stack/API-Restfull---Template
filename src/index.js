/**
 * @fileoverview Punto de entrada principal de la API RESTful
 * Gestiona la inicialización del servidor con búsqueda automática de puerto disponible
 */

require('dotenv').config();

const http = require('http');
const app = require('./app');
const logger = require('./config/logger');

// Importación condicional de Socket.IO
// const { initializeSocket } = require('./config/socket');

// Importación de conexiones a bases de datos
// const { connectPrisma } = require('./config/database/prisma');
// const { connectMongoose } = require('./config/database/mongoose');

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 3000;
const MAX_ATTEMPTS = parseInt(process.env.PORT_MAX_ATTEMPTS, 10) || 10;

/**
 * Verifica si un puerto está disponible
 * @param {number} port - Puerto a verificar
 * @returns {Promise<boolean>} - True si el puerto está disponible
 */
const isPortAvailable = (port) => {
    return new Promise((resolve) => {
        const server = http.createServer();

        server.once('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve(false);
            } else {
                resolve(false);
            }
        });

        server.once('listening', () => {
            server.close();
            resolve(true);
        });

        server.listen(port);
    });
};

/**
 * Encuentra un puerto disponible comenzando desde el puerto base
 * @param {number} startPort - Puerto inicial
 * @param {number} maxAttempts - Número máximo de intentos
 * @returns {Promise<number>} - Puerto disponible encontrado
 */
const findAvailablePort = async (startPort, maxAttempts) => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const port = startPort + attempt;
        logger.info(`🔍 Verificando disponibilidad del puerto ${port}...`);

        const available = await isPortAvailable(port);

        if (available) {
            return port;
        }

        logger.warn(`⚠️ Puerto ${port} ocupado, intentando con el siguiente...`);
    }

    throw new Error(
        `No se encontró un puerto disponible en el rango ${startPort}-${startPort + maxAttempts - 1}`
    );
};

/**
 * Inicializa las conexiones a bases de datos
 */
const initializeDatabases = async () => {
    // =========================================
    // CONEXIÓN A PRISMA (MySQL/PostgreSQL)
    // Descomentar para usar Prisma
    // =========================================
    // try {
    //   await connectPrisma();
    //   logger.info('✅ Conexión a base de datos (Prisma) establecida');
    // } catch (error) {
    //   logger.error('❌ Error al conectar con Prisma:', error.message);
    //   throw error;
    // }

    // =========================================
    // CONEXIÓN A MONGOOSE (MongoDB)
    // Descomentar para usar Mongoose
    // =========================================
    // try {
    //   await connectMongoose();
    //   logger.info('✅ Conexión a MongoDB establecida');
    // } catch (error) {
    //   logger.error('❌ Error al conectar con MongoDB:', error.message);
    //   throw error;
    // }
};

/**
 * Inicia el servidor HTTP
 */
const startServer = async () => {
    try {
        // Inicializar conexiones a bases de datos
        await initializeDatabases();

        // Buscar puerto disponible
        const port = await findAvailablePort(DEFAULT_PORT, MAX_ATTEMPTS);

        // Crear servidor HTTP
        const server = http.createServer(app);

        // =========================================
        // INICIALIZAR SOCKET.IO
        // Descomentar para usar Socket.IO
        // =========================================
        // if (process.env.SOCKET_IO_ENABLED === 'true') {
        //   initializeSocket(server);
        //   logger.info('✅ Socket.IO inicializado');
        // }

        // Iniciar el servidor
        server.listen(port, () => {
            logger.info('═══════════════════════════════════════════════');
            logger.info(`🚀 Servidor iniciado exitosamente`);
            logger.info(`📍 URL: http://localhost:${port}`);
            logger.info(`📖 API Docs: http://localhost:${port}/api/v1/docs`);
            logger.info(`🌍 Entorno: ${process.env.NODE_ENV || 'development'}`);
            logger.info('═══════════════════════════════════════════════');
        });

        // Manejo de errores del servidor
        server.on('error', (error) => {
            logger.error('❌ Error en el servidor:', error);
            process.exit(1);
        });

        // Manejo de cierre graceful
        const gracefulShutdown = (signal) => {
            logger.info(`\n📴 Señal ${signal} recibida. Cerrando servidor...`);

            server.close(async () => {
                logger.info('✅ Servidor HTTP cerrado');

                // Cerrar conexiones a bases de datos
                // await disconnectPrisma();
                // await disconnectMongoose();

                logger.info('✅ Conexiones a bases de datos cerradas');
                process.exit(0);
            });

            // Forzar cierre después de 10 segundos
            setTimeout(() => {
                logger.error('❌ Cierre forzado después de 10 segundos');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        logger.error('❌ Error fatal al iniciar el servidor:', error);
        process.exit(1);
    }
};

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
    logger.error('❌ Excepción no capturada:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('❌ Promesa rechazada no manejada:', reason);
    process.exit(1);
});

// Iniciar servidor
startServer();
