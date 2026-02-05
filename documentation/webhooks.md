# Webhooks

Guía para recibir y procesar webhooks de servicios externos.

## 📋 Conceptos Básicos

Un webhook es una llamada HTTP que un servicio externo hace a tu API cuando ocurre un evento. Por ejemplo:
- Stripe notifica cuando un pago es completado
- GitHub notifica cuando hay un push al repositorio
- Mercado Pago notifica cambios en el estado de pagos

## 🚀 Activación

### 1. Configurar Variables de Entorno

```env
WEBHOOK_ENABLED=true
WEBHOOK_SECRET=tu_secreto_muy_seguro_aqui
```

### 2. Endpoint Disponible

La plantilla incluye un endpoint genérico:

```
POST /api/v1/webhooks/events
```

---

## 🔐 Verificación de Firmas

Es crucial verificar que los webhooks vienen del servicio esperado y no fueron modificados.

### Firma HMAC-SHA256

```javascript
// src/services/webhooks.service.js

const verifySignature = (payload, signature, secret) => {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
};
```

### En el Controlador

```javascript
const handleEvent = async (req, res, next) => {
  const signature = req.headers['x-webhook-signature'];
  
  const isValid = webhooksService.verifySignature(
    JSON.stringify(req.body),
    signature,
    process.env.WEBHOOK_SECRET
  );

  if (!isValid) {
    return res.status(401).json({ error: 'Firma inválida' });
  }

  // Procesar evento...
};
```

---

## 📝 Estructura de Evento

Formato recomendado para webhooks genéricos:

```json
{
  "type": "user.created",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "id": "user_123",
    "email": "usuario@example.com",
    "name": "Juan Pérez"
  }
}
```

---

## 🔄 Procesamiento de Eventos

### Agregar Nuevos Tipos de Eventos

Editar `src/services/webhooks.service.js`:

```javascript
const processEvent = async (event) => {
  const { type, data } = event;

  switch (type) {
    case 'order.created':
      await handleOrderCreated(data);
      break;

    case 'order.paid':
      await handleOrderPaid(data);
      break;

    case 'subscription.cancelled':
      await handleSubscriptionCancelled(data);
      break;

    default:
      logger.warn(`Evento no manejado: ${type}`);
  }
};

const handleOrderCreated = async (data) => {
  // Enviar email de confirmación
  await EmailService.sendOrderConfirmation(data.email, data.orderId);
  
  // Registrar en base de datos
  await Order.updateStatus(data.orderId, 'received');
};
```

---

## 💾 Almacenar Eventos (Auditoría)

Para debugging y auditoría, es útil guardar todos los webhooks recibidos.

### Usando Mongoose

```javascript
const WebhookEvent = require('../models/mongoose/webhookEvent.model');

const logWebhookEvent = async (source, event, headers) => {
  return WebhookEvent.create({
    source,
    type: event.type,
    eventId: event.id,
    payload: event,
    headers,
    status: 'received',
  });
};
```

### Marcar como Procesado

```javascript
const processEvent = async (event) => {
  const webhookLog = await logWebhookEvent('custom', event, req.headers);

  try {
    // Procesar evento...
    await webhookLog.markAsProcessed();
  } catch (error) {
    await webhookLog.markAsFailed(error);
    throw error;
  }
};
```

---

## 🔧 Webhooks de Pasarelas de Pago

### Stripe

#### Configuración

```env
STRIPE_ENABLED=true
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

#### Endpoint

```javascript
// routes/webhooks.routes.js
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }), // ⚠️ Importante: raw body
  webhooksController.handleStripe
);
```

#### Procesamiento

```javascript
// services/webhooks.service.js
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const processStripeWebhook = async (payload, signature) => {
  const event = stripe.webhooks.constructEvent(
    payload,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET
  );

  switch (event.type) {
    case 'payment_intent.succeeded':
      const payment = event.data.object;
      await OrderService.markAsPaid(payment.metadata.orderId);
      break;

    case 'customer.subscription.created':
      await SubscriptionService.activate(event.data.object);
      break;

    case 'customer.subscription.deleted':
      await SubscriptionService.cancel(event.data.object);
      break;
  }

  return event;
};
```

### Mercado Pago

#### Configuración

```env
MERCADOPAGO_ENABLED=true
MERCADOPAGO_ACCESS_TOKEN=xxx
```

#### Procesamiento

```javascript
const { Payment } = require('mercadopago');

const processMercadoPagoWebhook = async (type, data) => {
  if (type !== 'payment') return;

  const payment = await new Payment(mpClient).get({ id: data.id });

  switch (payment.status) {
    case 'approved':
      await OrderService.markAsPaid(payment.external_reference);
      break;
      
    case 'rejected':
      await OrderService.markAsRejected(payment.external_reference);
      break;
      
    case 'pending':
      await OrderService.markAsPending(payment.external_reference);
      break;
  }
};
```

### Pagos360

#### Configuración

```env
PAGOS360_ENABLED=true
PAGOS360_API_KEY=xxx
```

#### Procesamiento

```javascript
const processPagos360Webhook = async (notification) => {
  const { payment_request_id, status } = notification;

  switch (status) {
    case 'paid':
      await OrderService.markAsPaid(payment_request_id);
      break;
      
    case 'expired':
      await OrderService.markAsExpired(payment_request_id);
      break;
  }
};
```

---

## 🧪 Probar Webhooks Localmente

### Con Stripe CLI

```bash
# Instalar Stripe CLI
# https://stripe.com/docs/stripe-cli

# Login
stripe login

# Reenviar webhooks a tu servidor local
stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe
```

### Con ngrok

```bash
# Instalar ngrok
# https://ngrok.com/

# Exponer puerto local
ngrok http 3000

# Usar la URL generada en el servicio externo
# https://abc123.ngrok.io/api/v1/webhooks/events
```

### Manualmente con cURL

```bash
curl -X POST http://localhost:3000/api/v1/webhooks/events \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: $(echo -n '{"type":"test.event"}' | openssl dgst -sha256 -hmac 'tu_secreto')" \
  -d '{"type":"test.event","data":{"test":true}}'
```

---

## ⚠️ Mejores Prácticas

1. **Responder rápido**: Responde 200 inmediatamente, procesa en background
2. **Idempotencia**: Verifica si el evento ya fue procesado
3. **Reintentos**: Prepárate para recibir el mismo webhook múltiples veces
4. **Logging**: Registra todos los webhooks para debugging
5. **Timeouts**: Los servicios esperan respuesta en 5-30 segundos
