/**
 * @fileoverview Exportación de modelos Mongoose
 */

const User = require('./user.model');
const WebhookEvent = require('./webhookEvent.model');

module.exports = {
    User,
    WebhookEvent,
};
