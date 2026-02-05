/**
 * @fileoverview Configuración de Socket.IO
 * Descomentar en index.js para activar
 */

const { Server } = require('socket.io');
const logger = require('./logger');

let io = null;

/**
 * Inicializa Socket.IO
 * @param {http.Server} server - Servidor HTTP
 * @returns {Server}
 */
const initializeSocket = (server) => {
    io = new Server(server, {
        path: process.env.SOCKET_IO_PATH || '/socket.io',
        cors: {
            origin: process.env.SOCKET_IO_CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    // Middleware de autenticación para Socket.IO
    io.use((socket, next) => {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization;

        if (!token) {
            return next(new Error('Autenticación requerida'));
        }

        // TODO: Verificar token JWT aquí
        // try {
        //   const decoded = jwt.verify(token, process.env.JWT_SECRET);
        //   socket.userId = decoded.id;
        //   next();
        // } catch (error) {
        //   return next(new Error('Token inválido'));
        // }

        // Por defecto, permitir conexión (quitar en producción)
        next();
    });

    // Eventos de conexión
    io.on('connection', (socket) => {
        logger.info(`🔌 Cliente conectado: ${socket.id}`);

        // Unirse a una sala
        socket.on('join:room', (roomId) => {
            socket.join(roomId);
            logger.debug(`Socket ${socket.id} se unió a la sala ${roomId}`);
            socket.emit('room:joined', { roomId });
        });

        // Salir de una sala
        socket.on('leave:room', (roomId) => {
            socket.leave(roomId);
            logger.debug(`Socket ${socket.id} salió de la sala ${roomId}`);
            socket.emit('room:left', { roomId });
        });

        // Mensaje a sala
        socket.on('message:room', ({ roomId, message }) => {
            io.to(roomId).emit('message:received', {
                from: socket.id,
                message,
                timestamp: new Date().toISOString(),
            });
        });

        // Evento personalizado de ejemplo
        socket.on('custom:event', (data) => {
            logger.debug(`Evento personalizado recibido:`, data);
            socket.emit('custom:response', { received: true, data });
        });

        // Desconexión
        socket.on('disconnect', (reason) => {
            logger.info(`🔌 Cliente desconectado: ${socket.id} - Razón: ${reason}`);
        });

        // Errores
        socket.on('error', (error) => {
            logger.error(`❌ Error en socket ${socket.id}:`, error);
        });
    });

    logger.info('✅ Socket.IO inicializado');
    return io;
};

/**
 * Obtiene la instancia de Socket.IO
 * @returns {Server}
 */
const getIO = () => {
    if (!io) {
        throw new Error('Socket.IO no está inicializado');
    }
    return io;
};

/**
 * Emite un evento a todos los clientes conectados
 * @param {string} event - Nombre del evento
 * @param {any} data - Datos a enviar
 */
const emitToAll = (event, data) => {
    if (io) {
        io.emit(event, data);
    }
};

/**
 * Emite un evento a una sala específica
 * @param {string} roomId - ID de la sala
 * @param {string} event - Nombre del evento
 * @param {any} data - Datos a enviar
 */
const emitToRoom = (roomId, event, data) => {
    if (io) {
        io.to(roomId).emit(event, data);
    }
};

module.exports = {
    initializeSocket,
    getIO,
    emitToAll,
    emitToRoom,
};
