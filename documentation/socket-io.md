# Socket.IO - Comunicación en Tiempo Real

Guía para activar y usar Socket.IO en la plantilla.

## 🚀 Activación

### 1. Habilitar en Variables de Entorno

```env
SOCKET_IO_ENABLED=true
SOCKET_IO_PATH=/socket.io
SOCKET_IO_CORS_ORIGIN=http://localhost:3000,http://localhost:5173
```

### 2. Descomentar en `src/index.js`

```javascript
// Importación
const { initializeSocket } = require('./config/socket');

// En startServer(), después de crear el servidor HTTP
if (process.env.SOCKET_IO_ENABLED === 'true') {
  initializeSocket(server);
  logger.info('✅ Socket.IO inicializado');
}
```

### 3. Reiniciar el Servidor

```bash
npm run dev
```

---

## 📡 Eventos Predefinidos

### Eventos del Servidor (escucha)

| Evento | Descripción | Payload |
|--------|-------------|---------|
| `join:room` | Unirse a una sala | `roomId: string` |
| `leave:room` | Salir de una sala | `roomId: string` |
| `message:room` | Enviar mensaje a sala | `{ roomId, message }` |
| `custom:event` | Evento personalizado | `any` |

### Eventos del Servidor (emite)

| Evento | Descripción | Payload |
|--------|-------------|---------|
| `room:joined` | Confirmación de unión | `{ roomId }` |
| `room:left` | Confirmación de salida | `{ roomId }` |
| `message:received` | Mensaje en sala | `{ from, message, timestamp }` |
| `custom:response` | Respuesta a evento | `{ received, data }` |

---

## 💻 Cliente JavaScript

### Instalación

```bash
npm install socket.io-client
```

### Conexión Básica

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  path: '/socket.io',
  auth: {
    token: 'tu_jwt_token_aqui'
  }
});

// Eventos de conexión
socket.on('connect', () => {
  console.log('Conectado:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('Desconectado:', reason);
});

socket.on('connect_error', (error) => {
  console.error('Error de conexión:', error.message);
});
```

### Salas (Rooms)

```javascript
// Unirse a una sala
socket.emit('join:room', 'room-123');

socket.on('room:joined', ({ roomId }) => {
  console.log('Unido a sala:', roomId);
});

// Enviar mensaje a la sala
socket.emit('message:room', {
  roomId: 'room-123',
  message: 'Hola a todos!'
});

// Recibir mensajes
socket.on('message:received', ({ from, message, timestamp }) => {
  console.log(`[${timestamp}] ${from}: ${message}`);
});

// Salir de sala
socket.emit('leave:room', 'room-123');
```

### Eventos Personalizados

```javascript
// Enviar evento personalizado
socket.emit('custom:event', { 
  action: 'update',
  data: { id: 1, name: 'Test' }
});

// Escuchar respuesta
socket.on('custom:response', ({ received, data }) => {
  if (received) {
    console.log('Datos procesados:', data);
  }
});
```

---

## 🔧 Agregar Nuevos Eventos

### En el Servidor

Editar `src/config/socket.js`:

```javascript
io.on('connection', (socket) => {
  // ... eventos existentes ...

  // Nuevo evento: Notificación de usuario
  socket.on('notification:send', async ({ userId, message }) => {
    try {
      // Guardar notificación en DB
      const notification = await NotificationService.create({
        userId,
        message,
      });

      // Emitir al usuario específico
      io.to(`user:${userId}`).emit('notification:new', notification);
    } catch (error) {
      socket.emit('notification:error', { message: error.message });
    }
  });

  // Usuario se une a su sala personal
  socket.on('user:connect', ({ userId }) => {
    socket.join(`user:${userId}`);
  });
});
```

---

## 🎯 Casos de Uso Comunes

### Chat en Tiempo Real

```javascript
// Servidor
socket.on('chat:message', async ({ roomId, message, userId }) => {
  const chatMessage = await ChatService.saveMessage({
    roomId,
    userId,
    message,
  });
  
  io.to(roomId).emit('chat:new-message', chatMessage);
});

// Cliente
socket.emit('chat:message', {
  roomId: 'chat-123',
  message: 'Hola!',
  userId: 'user-456'
});
```

### Actualizaciones en Vivo

```javascript
// En un servicio, después de actualizar un recurso
const { emitToRoom } = require('../config/socket');

const updateProduct = async (id, data) => {
  const product = await Product.update(id, data);
  
  // Notificar a todos los que estén viendo este producto
  emitToRoom(`product:${id}`, 'product:updated', product);
  
  return product;
};
```

### Presencia de Usuarios

```javascript
// Servidor
const onlineUsers = new Map();

socket.on('presence:online', ({ userId }) => {
  onlineUsers.set(socket.id, userId);
  io.emit('presence:update', Array.from(onlineUsers.values()));
});

socket.on('disconnect', () => {
  onlineUsers.delete(socket.id);
  io.emit('presence:update', Array.from(onlineUsers.values()));
});
```

---

## 🔐 Autenticación

### Configurar Verificación JWT

Editar `src/config/socket.js`:

```javascript
const jwt = require('jsonwebtoken');

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Token requerido'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    socket.userRole = decoded.role;
    next();
  } catch (error) {
    return next(new Error('Token inválido'));
  }
});
```

### En el Cliente

```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: localStorage.getItem('authToken')
  }
});

// Reconectar con nuevo token
socket.auth.token = newToken;
socket.connect();
```

---

## 📊 Monitoreo

### Logs de Conexiones

Los eventos de conexión/desconexión se registran automáticamente:

```
2024-01-15 10:30:00 [info]: 🔌 Cliente conectado: abc123
2024-01-15 10:35:00 [info]: 🔌 Cliente desconectado: abc123 - Razón: client namespace disconnect
```

### Métricas

```javascript
// Obtener número de conexiones activas
const { getIO } = require('../config/socket');

const getStats = async () => {
  const io = getIO();
  const sockets = await io.fetchSockets();
  
  return {
    connections: sockets.length,
    rooms: io.sockets.adapter.rooms.size,
  };
};
```
