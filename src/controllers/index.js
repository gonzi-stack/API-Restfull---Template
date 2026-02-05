/**
 * @fileoverview Exportación de controladores
 */

const usersController = require('./users.controller');
const authController = require('./auth.controller');
const webhooksController = require('./webhooks.controller');
const oauth2ClientController = require('./oauth2-client.controller');
const oauth2ProviderController = require('./oauth2-provider.controller');
const permissionsController = require('./permissions.controller');

module.exports = {
    usersController,
    authController,
    webhooksController,
    oauth2ClientController,
    oauth2ProviderController,
    permissionsController,
};

