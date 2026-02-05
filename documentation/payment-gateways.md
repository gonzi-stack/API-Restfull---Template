# Pasarelas de Pago

Guía de integración con Stripe, Mercado Pago y Pagos360.

## 📋 Resumen

| Pasarela | Regiones | Monedas | Características |
|----------|----------|---------|-----------------|
| Stripe | Global | Multi | Suscripciones, marketplace |
| Mercado Pago | LATAM | ARS, BRL, MXN, etc. | QR, cuotas, efectivo |
| Pagos360 | Argentina | ARS | Débito automático, DEBIN |

---

## 💳 Stripe

### Configuración

```env
STRIPE_ENABLED=true
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxx
```

### Instalación

```bash
npm install stripe
```

### Uso Básico

```javascript
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Crear Payment Intent
const createPaymentIntent = async (amount, currency = 'usd') => {
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amount * 100, // Stripe usa centavos
    currency,
    automatic_payment_methods: { enabled: true },
  });

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
  };
};

// Crear Cliente
const createCustomer = async (email, name) => {
  return stripe.customers.create({ email, name });
};

// Crear Suscripción
const createSubscription = async (customerId, priceId) => {
  return stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: 'default_incomplete',
    expand: ['latest_invoice.payment_intent'],
  });
};
```

### Frontend (React)

```jsx
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe('pk_test_xxx');

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: 'http://localhost:3000/payment-success',
      },
    });

    if (error) {
      console.error(error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button type="submit" disabled={!stripe}>Pagar</button>
    </form>
  );
}

function Checkout({ clientSecret }) {
  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm />
    </Elements>
  );
}
```

### Webhook de Stripe

Ver [webhooks.md](./webhooks.md) para configuración completa.

---

## 🔵 Mercado Pago

### Configuración

```env
MERCADOPAGO_ENABLED=true
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxxxxxxxxxx
MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxxxxxxxxxx
```

### Instalación

```bash
npm install mercadopago
```

### Uso Básico

```javascript
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');

const client = new MercadoPagoConfig({ 
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN 
});

// Crear Preferencia de Pago
const createPreference = async (items, payer, orderId) => {
  const preference = new Preference(client);

  const result = await preference.create({
    body: {
      items: items.map(item => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        unit_price: item.price,
        currency_id: 'ARS',
      })),
      payer: {
        email: payer.email,
        name: payer.name,
      },
      back_urls: {
        success: `${process.env.FRONTEND_URL}/payment/success`,
        failure: `${process.env.FRONTEND_URL}/payment/failure`,
        pending: `${process.env.FRONTEND_URL}/payment/pending`,
      },
      auto_return: 'approved',
      external_reference: orderId,
      notification_url: `${process.env.API_URL}/api/v1/webhooks/mercadopago`,
    },
  });

  return {
    preferenceId: result.id,
    initPoint: result.init_point,
    sandboxInitPoint: result.sandbox_init_point,
  };
};

// Obtener Pago
const getPayment = async (paymentId) => {
  const payment = new Payment(client);
  return payment.get({ id: paymentId });
};
```

### Frontend

```html
<!-- Incluir SDK -->
<script src="https://sdk.mercadopago.com/js/v2"></script>

<script>
const mp = new MercadoPago('PUBLIC_KEY');

// Checkout Pro (Redirección)
mp.checkout({
  preference: {
    id: 'preference_id_del_backend'
  },
  autoOpen: true,
});

// Checkout Bricks (Embebido)
const bricksBuilder = mp.bricks();
const renderPaymentBrick = async (containerId) => {
  await bricksBuilder.create('payment', containerId, {
    initialization: {
      amount: 100,
      preferenceId: 'preference_id',
    },
    callbacks: {
      onReady: () => {},
      onSubmit: ({ formData }) => {
        // Enviar formData al backend
      },
      onError: (error) => {
        console.error(error);
      },
    },
  });
};
</script>
```

---

## 🇦🇷 Pagos360

### Configuración

```env
PAGOS360_ENABLED=true
PAGOS360_API_KEY=xxxxxxxxxxxx
PAGOS360_ACCOUNT_ID=xxxxxxxxxxxx
```

### Uso Básico

```javascript
const axios = require('axios');

const PAGOS360_API = 'https://api.pagos360.com';

const pagos360Api = axios.create({
  baseURL: PAGOS360_API,
  headers: {
    'Authorization': `Bearer ${process.env.PAGOS360_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

// Crear Solicitud de Pago
const createPaymentRequest = async (data) => {
  const response = await pagos360Api.post('/payment-request', {
    payment_request: {
      description: data.description,
      first_due_date: data.dueDate, // YYYY-MM-DD
      first_total: data.amount,
      payer_name: data.payerName,
      payer_email: data.payerEmail,
      external_reference: data.orderId,
      excluded_channels: [], // Canales a excluir
    },
  });

  return {
    id: response.data.id,
    checkoutUrl: response.data.checkout_url,
    barcode: response.data.barcode,
    barcodeUrl: response.data.barcode_url,
  };
};

// Consultar Estado
const getPaymentRequest = async (id) => {
  const response = await pagos360Api.get(`/payment-request/${id}`);
  return response.data;
};

// Crear Adhesión (Débito Automático)
const createAdhesion = async (data) => {
  const response = await pagos360Api.post('/adhesion', {
    adhesion: {
      external_reference: data.subscriptionId,
      cbu_number: data.cbu,
      cbu_holder_id_number: data.holderDni,
      cbu_holder_name: data.holderName,
      email: data.email,
      description: data.description,
    },
  });

  return response.data;
};
```

### Estados de Pago

| Estado | Descripción |
|--------|-------------|
| `pending` | Pendiente de pago |
| `paid` | Pagado exitosamente |
| `expired` | Vencido |
| `reverted` | Revertido/Anulado |

---

## 🔧 Implementar en un Servicio

```javascript
// src/services/payments.service.js

const createPayment = async (provider, orderData) => {
  switch (provider) {
    case 'stripe':
      return createStripePaymentIntent(orderData.total);

    case 'mercadopago':
      return createMercadoPagoPreference(
        orderData.items,
        orderData.payer,
        orderData.id
      );

    case 'pagos360':
      return createPagos360PaymentRequest({
        description: `Orden #${orderData.id}`,
        amount: orderData.total,
        dueDate: getFutureDateString(7), // 7 días
        payerName: orderData.payer.name,
        payerEmail: orderData.payer.email,
        orderId: orderData.id,
      });

    default:
      throw new Error(`Proveedor de pagos no soportado: ${provider}`);
  }
};
```

---

## 🧪 Testing

### Tarjetas de Prueba

#### Stripe
| Número | Resultado |
|--------|-----------|
| 4242 4242 4242 4242 | Éxito |
| 4000 0000 0000 9995 | Rechazada |
| 4000 0000 0000 3220 | 3D Secure |

#### Mercado Pago
| Número | Resultado |
|--------|-----------|
| 5031 7557 3453 0604 | Aprobada |
| 5031 7557 3453 0612 | Rechazada |

### Modo Sandbox

- **Stripe**: Usar claves `sk_test_` y `pk_test_`
- **Mercado Pago**: Usar credenciales de prueba
- **Pagos360**: Usar ambiente sandbox

---

## ⚠️ Seguridad

1. **Nunca exponer claves secretas** en el frontend
2. **Validar montos** en el servidor (no confiar en el frontend)
3. **Verificar webhooks** con firmas criptográficas
4. **Usar HTTPS** en producción
5. **Logs de auditoría** para todas las transacciones
