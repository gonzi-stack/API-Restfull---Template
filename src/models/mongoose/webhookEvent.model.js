/**
 * @fileoverview Modelo de Evento de Webhook para Mongoose
 * Para almacenar y auditar webhooks recibidos
 */

const mongoose = require('mongoose');

const webhookEventSchema = new mongoose.Schema(
    {
        source: {
            type: String,
            required: true,
            enum: ['stripe', 'mercadopago', 'pagos360', 'custom', 'github', 'slack'],
            index: true,
        },
        type: {
            type: String,
            required: true,
            index: true,
        },
        eventId: {
            type: String,
            unique: true,
            sparse: true, // Permite valores null
        },
        payload: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
        },
        headers: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        status: {
            type: String,
            enum: ['received', 'processing', 'processed', 'failed', 'ignored'],
            default: 'received',
            index: true,
        },
        processedAt: {
            type: Date,
            default: null,
        },
        error: {
            message: String,
            stack: String,
        },
        attempts: {
            type: Number,
            default: 1,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
    }
);

// Índices
webhookEventSchema.index({ createdAt: -1 });
webhookEventSchema.index({ source: 1, type: 1 });
webhookEventSchema.index({ status: 1, createdAt: -1 });

// TTL: Eliminar eventos procesados después de 30 días
webhookEventSchema.index(
    { processedAt: 1 },
    {
        expireAfterSeconds: 30 * 24 * 60 * 60,
        partialFilterExpression: { status: 'processed' },
    }
);

// Método: Marcar como procesado
webhookEventSchema.methods.markAsProcessed = function () {
    this.status = 'processed';
    this.processedAt = new Date();
    return this.save();
};

// Método: Marcar como fallido
webhookEventSchema.methods.markAsFailed = function (error) {
    this.status = 'failed';
    this.error = {
        message: error.message,
        stack: error.stack,
    };
    this.attempts += 1;
    return this.save();
};

const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);

module.exports = WebhookEvent;
