/**
 * @fileoverview Configuración principal de Express
 * Configura middlewares, rutas y manejo de errores
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');

// Middlewares personalizados
const { rateLimiter } = require('./middlewares/rateLimiter');
const { errorHandler } = require('./middlewares/errorHandler');
const { notFoundHandler } = require('./middlewares/notFoundHandler');
const { requestLogger } = require('./middlewares/requestLogger');

// Rutas
const apiRoutes = require('./routes');

const app = express();

// =========================================
// MIDDLEWARES DE SEGURIDAD
// =========================================

// Helmet - Configuración de headers de seguridad
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ['\'self\''],
            styleSrc: ['\'self\'', '\'unsafe-inline\''],
            scriptSrc: ['\'self\''],
            imgSrc: ['\'self\'', 'data:', 'https:'],
        },
    },
    crossOriginEmbedderPolicy: false,
}));

// CORS - Configuración de Cross-Origin Resource Sharing
const corsOptions = {
    origin: (origin, callback) => {
        const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'];

        // Permitir requests sin origin (como mobile apps o Postman)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('No permitido por CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Request-ID'],
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Per-Page'],
    maxAge: 86400, // 24 horas
};
app.use(cors(corsOptions));

// Rate Limiting
app.use(rateLimiter);

// =========================================
// MIDDLEWARES DE PARSING Y OPTIMIZACIÓN
// =========================================

// Parseo de JSON con límite de tamaño
app.use(express.json({ limit: '10mb' }));

// Parseo de URL-encoded
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compresión de respuestas
app.use(compression());

// =========================================
// MIDDLEWARES DE LOGGING
// =========================================

// Morgan para logging de requests HTTP
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined'));
}

// Logger personalizado para requests
app.use(requestLogger);

// =========================================
// ARCHIVOS ESTÁTICOS (opcional)
// =========================================
app.use('/public', express.static(path.join(__dirname, '../public')));

// =========================================
// DOCUMENTACIÓN DE LA API (Swagger)
// =========================================
try {
    const swaggerDocument = YAML.load(path.join(__dirname, '../documentation/openapi.yaml'));
    const swaggerOptions = {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'API RESTful - Documentación',
    };

    app.use(
        `/api/${process.env.API_VERSION || 'v1'}/docs`,
        swaggerUi.serve,
        swaggerUi.setup(swaggerDocument, swaggerOptions)
    );
} catch (error) {
    console.warn('⚠️ No se pudo cargar la documentación Swagger:', error.message);
}

// =========================================
// HEALTH CHECK
// =========================================
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
    });
});

// =========================================
// RUTAS DE LA API
// =========================================
const apiPrefix = process.env.API_PREFIX || '/api';
const apiVersion = process.env.API_VERSION || 'v1';

app.use(`${apiPrefix}/${apiVersion}`, apiRoutes);

// =========================================
// MANEJO DE ERRORES
// =========================================

// Ruta no encontrada (404)
app.use(notFoundHandler);

// Manejador global de errores
app.use(errorHandler);

module.exports = app;
