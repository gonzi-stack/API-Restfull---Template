# Configuración de Bases de Datos

Esta guía explica cómo configurar las diferentes bases de datos soportadas: MySQL, PostgreSQL (con Prisma) y MongoDB (con Mongoose).

## 🔷 Opción 1: PostgreSQL con Prisma

### Instalación (Docker)

```bash
# Descomentar servicio postgres en docker-compose.yml
docker-compose up -d postgres
```

### Configuración

1. Editar `.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/api_db?schema=public"
```

2. Generar cliente de Prisma:
```bash
npm run prisma:generate
```

3. Crear tablas (migraciones):
```bash
npm run prisma:migrate
```

4. Descomentar en `src/index.js`:
```javascript
const { connectPrisma } = require('./config/database/prisma');

// En initializeDatabases():
await connectPrisma();
```

5. Usar Prisma en servicios:
```javascript
const { getPrismaClient } = require('../config/database/prisma');

const findAll = async () => {
  const prisma = getPrismaClient();
  return prisma.user.findMany();
};
```

### Comandos Útiles de Prisma

```bash
# Ver base de datos con interfaz gráfica
npm run prisma:studio

# Resetear base de datos
npx prisma migrate reset

# Ver estado de migraciones
npx prisma migrate status

# Generar migración sin aplicar
npx prisma migrate dev --create-only
```

---

## 🔷 Opción 2: MySQL con Prisma

### Instalación (Docker)

```bash
# Descomentar servicio mysql en docker-compose.yml
docker-compose up -d mysql
```

### Configuración

1. Editar `prisma/schema.prisma`:
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

2. Editar `.env`:
```env
DATABASE_URL="mysql://root:password@localhost:3306/api_db"
```

3. Seguir pasos 2-5 de PostgreSQL

### Diferencias con PostgreSQL

- Usar `@db.VarChar` en lugar de `@db.Text` para strings cortos
- Los enums se crean como tablas separadas en MySQL
- Índices de texto completo se definen diferente

---

## 🔷 Opción 3: MongoDB con Mongoose

### Instalación (Docker)

```bash
# Descomentar servicio mongo en docker-compose.yml
docker-compose up -d mongo
```

### Configuración

1. Editar `.env`:
```env
MONGODB_URI="mongodb://localhost:27017/api_db"

# O con autenticación:
MONGODB_URI="mongodb://root:password@localhost:27017/api_db?authSource=admin"
```

2. Descomentar en `src/index.js`:
```javascript
const { connectMongoose } = require('./config/database/mongoose');

// En initializeDatabases():
await connectMongoose();
```

3. Usar modelos en servicios:
```javascript
const User = require('../models/mongoose/user.model');

const findAll = async () => {
  return User.find().select('-password');
};
```

### Definir un Nuevo Modelo

```javascript
// src/models/mongoose/product.model.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
  }
}, {
  timestamps: true,
});

module.exports = mongoose.model('Product', productSchema);
```

---

## 🔄 Migrar de una Base de Datos a Otra

### De Mongoose a Prisma

1. Crear esquema equivalente en `schema.prisma`
2. Exportar datos de MongoDB:
```bash
mongoexport --db api_db --collection users --out users.json
```

3. Transformar JSON a formato SQL
4. Importar en PostgreSQL/MySQL

### De Prisma a Mongoose

1. Crear modelos equivalentes en `/models/mongoose/`
2. Usar Prisma Studio para exportar datos
3. Importar con `mongoimport`

---

## 📊 Comparación

| Característica | Prisma (SQL) | Mongoose (MongoDB) |
|---------------|--------------|-------------------|
| Esquema | Estático (migraciones) | Flexible |
| Relaciones | Llaves foráneas | Referencias/Embeddeds |
| Transacciones | Nativas | Limitadas |
| Escalabilidad | Vertical | Horizontal |
| Consultas complejas | SQL potente | Aggregation Pipeline |
| Tipado | Generado automático | Manual/TypeScript |

---

## 🐳 Usar con Docker

```bash
# Iniciar base de datos específica
docker-compose up -d postgres  # PostgreSQL
docker-compose up -d mysql     # MySQL
docker-compose up -d mongo     # MongoDB

# Ver logs
docker-compose logs -f postgres

# Acceder a consola
docker exec -it postgres-db psql -U postgres
docker exec -it mysql-db mysql -u root -p
docker exec -it mongo-db mongosh

# Detener
docker-compose down

# Eliminar volúmenes (⚠️ borra datos)
docker-compose down -v
```

---

## 🔧 Troubleshooting

### Error: "Connection refused"
- Verificar que el contenedor esté corriendo: `docker ps`
- Verificar puerto correcto en `.env`
- Esperar unos segundos después de iniciar el contenedor

### Error: "Access denied"
- Verificar credenciales en `.env`
- Para MongoDB con auth, incluir `?authSource=admin`

### Error: "Database does not exist"
- Crear la base de datos manualmente
- O ejecutar migraciones de Prisma

### Prisma: "Schema drift detected"
```bash
npx prisma db push --accept-data-loss  # ⚠️ puede perder datos
# O
npx prisma migrate reset               # ⚠️ borra todo
```
