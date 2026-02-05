/**
 * @fileoverview Exportación de servicios
 */

const usersService = require('./users.service');
const authService = require('./auth.service');
const webhooksService = require('./webhooks.service');
const paymentsService = require('./payments.service');
const oauth2ClientService = require('./oauth2-client.service');
const oauth2ProviderService = require('./oauth2-provider.service');
const permissionsService = require('./permissions.service');

module.exports = {
    usersService,
    authService,
    webhooksService,
    paymentsService,
    oauth2ClientService,
    oauth2ProviderService,
    permissionsService,
};

