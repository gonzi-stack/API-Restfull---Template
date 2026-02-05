# =============================================
# Dockerfile para API RESTful
# =============================================

# Etapa de construcción
FROM node:18-alpine AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./
COPY prisma ./prisma/

# Instalar dependencias
RUN npm ci --only=production

# Generar cliente de Prisma (descomentar si se usa Prisma)
# RUN npx prisma generate

# =============================================
# Etapa de producción
# =============================================
FROM node:18-alpine AS production

# Configurar usuario no-root para seguridad
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001

WORKDIR /app

# Copiar dependencias de la etapa de construcción
COPY --from=builder --chown=nodeuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodeuser:nodejs /app/prisma ./prisma

# Copiar código fuente
COPY --chown=nodeuser:nodejs . .

# Crear directorio de logs
RUN mkdir -p logs && chown nodeuser:nodejs logs

# Cambiar a usuario no-root
USER nodeuser

# Exponer puerto
EXPOSE 3000

# Variables de entorno por defecto
ENV NODE_ENV=production
ENV PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Comando de inicio
CMD ["node", "src/index.js"]
