/**
 * @fileoverview Servicio de pasarelas de pago
 * Configuración y métodos para Stripe, Mercado Pago y Pagos360
 * 
 * IMPORTANTE: Descomentar las secciones necesarias y configurar
 * las variables de entorno correspondientes.
 */

const axios = require('axios');
const logger = require('../config/logger');

// =========================================
// STRIPE
// =========================================
// const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

/**
 * Crear intent de pago con Stripe
 * @param {number} amount - Monto en centavos
 * @param {string} currency - Moneda (ej: 'usd', 'ars')
 * @param {object} metadata - Metadata adicional
 * @returns {Promise<object>}
 */
const createStripePaymentIntent = async (amount, currency = 'usd', metadata = {}) => {
    // if (process.env.STRIPE_ENABLED !== 'true') {
    //   throw new Error('Stripe no está habilitado');
    // }
    //
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount,
    //   currency,
    //   metadata,
    //   automatic_payment_methods: {
    //     enabled: true,
    //   },
    // });
    //
    // return {
    //   clientSecret: paymentIntent.client_secret,
    //   paymentIntentId: paymentIntent.id,
    // };

    throw new Error('Stripe no configurado');
};

/**
 * Crear suscripción con Stripe
 * @param {string} customerId - ID del cliente en Stripe
 * @param {string} priceId - ID del precio/plan
 * @returns {Promise<object>}
 */
const createStripeSubscription = async (customerId, priceId) => {
    // const subscription = await stripe.subscriptions.create({
    //   customer: customerId,
    //   items: [{ price: priceId }],
    //   payment_behavior: 'default_incomplete',
    //   expand: ['latest_invoice.payment_intent'],
    // });
    //
    // return subscription;

    throw new Error('Stripe no configurado');
};

// =========================================
// MERCADO PAGO
// =========================================
// const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
// const mpClient = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN });

/**
 * Crear preferencia de pago con Mercado Pago
 * @param {object} items - Items a pagar
 * @param {object} payer - Datos del pagador
 * @param {object} backUrls - URLs de retorno
 * @returns {Promise<object>}
 */
const createMercadoPagoPreference = async (items, payer, backUrls) => {
    // if (process.env.MERCADOPAGO_ENABLED !== 'true') {
    //   throw new Error('Mercado Pago no está habilitado');
    // }
    //
    // const preference = new Preference(mpClient);
    // 
    // const result = await preference.create({
    //   body: {
    //     items: items.map(item => ({
    //       id: item.id,
    //       title: item.title,
    //       quantity: item.quantity,
    //       unit_price: item.unitPrice,
    //       currency_id: item.currency || 'ARS',
    //     })),
    //     payer: {
    //       email: payer.email,
    //       name: payer.name,
    //     },
    //     back_urls: {
    //       success: backUrls.success,
    //       failure: backUrls.failure,
    //       pending: backUrls.pending,
    //     },
    //     auto_return: 'approved',
    //     notification_url: `${process.env.API_URL}/api/v1/webhooks/mercadopago`,
    //   },
    // });
    //
    // return {
    //   preferenceId: result.id,
    //   initPoint: result.init_point,
    //   sandboxInitPoint: result.sandbox_init_point,
    // };

    throw new Error('Mercado Pago no configurado');
};

/**
 * Obtener pago de Mercado Pago
 * @param {string} paymentId - ID del pago
 * @returns {Promise<object>}
 */
const getMercadoPagoPayment = async (paymentId) => {
    // const payment = new Payment(mpClient);
    // return payment.get({ id: paymentId });

    throw new Error('Mercado Pago no configurado');
};

// =========================================
// PAGOS360
// =========================================

const PAGOS360_API_URL = 'https://api.pagos360.com';

/**
 * Crear solicitud de pago con Pagos360
 * @param {object} paymentData - Datos del pago
 * @returns {Promise<object>}
 */
const createPagos360PaymentRequest = async (paymentData) => {
    // if (process.env.PAGOS360_ENABLED !== 'true') {
    //   throw new Error('Pagos360 no está habilitado');
    // }
    //
    // const response = await axios.post(
    //   `${PAGOS360_API_URL}/payment-request`,
    //   {
    //     payment_request: {
    //       description: paymentData.description,
    //       first_due_date: paymentData.dueDate,
    //       first_total: paymentData.amount,
    //       payer_name: paymentData.payerName,
    //       payer_email: paymentData.payerEmail,
    //       external_reference: paymentData.externalReference,
    //     },
    //   },
    //   {
    //     headers: {
    //       'Authorization': `Bearer ${process.env.PAGOS360_API_KEY}`,
    //       'Content-Type': 'application/json',
    //     },
    //   }
    // );
    //
    // return {
    //   id: response.data.id,
    //   checkoutUrl: response.data.checkout_url,
    //   barcode: response.data.barcode,
    // };

    throw new Error('Pagos360 no configurado');
};

/**
 * Obtener estado de pago en Pagos360
 * @param {string} paymentRequestId - ID de la solicitud de pago
 * @returns {Promise<object>}
 */
const getPagos360PaymentStatus = async (paymentRequestId) => {
    // const response = await axios.get(
    //   `${PAGOS360_API_URL}/payment-request/${paymentRequestId}`,
    //   {
    //     headers: {
    //       'Authorization': `Bearer ${process.env.PAGOS360_API_KEY}`,
    //     },
    //   }
    // );
    //
    // return response.data;

    throw new Error('Pagos360 no configurado');
};

module.exports = {
    // Stripe
    createStripePaymentIntent,
    createStripeSubscription,

    // Mercado Pago
    createMercadoPagoPreference,
    getMercadoPagoPayment,

    // Pagos360
    createPagos360PaymentRequest,
    getPagos360PaymentStatus,
};
