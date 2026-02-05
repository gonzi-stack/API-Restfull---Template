# OAuth2 - Autenticación

Esta guía cubre la implementación completa de OAuth2:
- **Cliente**: Login con Google, GitHub, Discord
- **Provider**: Tu API como servidor OAuth2

---

## 🔐 OAuth2 Cliente (Login con Proveedores)

Permite a los usuarios iniciar sesión usando sus cuentas de Google, GitHub o Discord.

### Configuración

#### 1. Variables de Entorno

```env
# URL base donde tu API recibe los callbacks
OAUTH_CALLBACK_BASE_URL=http://localhost:3000

# URL del frontend para redirecciones post-auth
FRONTEND_URL=http://localhost:5173
```

#### 2. Configurar Google

1. Ir a [Google Cloud Console](https://console.cloud.google.com)
2. Crear proyecto o seleccionar uno existente
3. Ir a **APIs & Services** > **Credentials**
4. Crear **OAuth 2.0 Client ID**
5. Agregar Authorized redirect URI:
   ```
   http://localhost:3000/api/v1/auth/oauth/google/callback
   ```
6. Copiar Client ID y Client Secret

```env
OAUTH_GOOGLE_ENABLED=true
OAUTH_GOOGLE_CLIENT_ID=123456789.apps.googleusercontent.com
OAUTH_GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxx
```

#### 3. Configurar GitHub

1. Ir a [GitHub Developer Settings](https://github.com/settings/developers)
2. Crear **New OAuth App**
3. Configurar callback URL:
   ```
   http://localhost:3000/api/v1/auth/oauth/github/callback
   ```
4. Generar Client Secret

```env
OAUTH_GITHUB_ENABLED=true
OAUTH_GITHUB_CLIENT_ID=Iv1.xxxxxxxxxxxx
OAUTH_GITHUB_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

#### 4. Configurar Discord

1. Ir a [Discord Developer Portal](https://discord.com/developers/applications)
2. Crear aplicación
3. En **OAuth2** > **Redirects**, agregar:
   ```
   http://localhost:3000/api/v1/auth/oauth/discord/callback
   ```
4. Copiar Client ID y Client Secret

```env
OAUTH_DISCORD_ENABLED=true
OAUTH_DISCORD_CLIENT_ID=123456789012345678
OAUTH_DISCORD_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Endpoints

#### Listar Proveedores Disponibles

```http
GET /api/v1/auth/oauth/providers
```

Respuesta:
```json
{
  "success": true,
  "data": [
    { "id": "google", "name": "Google" },
    { "id": "github", "name": "GitHub" },
    { "id": "discord", "name": "Discord" }
  ]
}
```

#### Iniciar Flujo OAuth2

```http
GET /api/v1/auth/oauth/:provider
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "provider": "google",
    "authorizationUrl": "https://accounts.google.com/o/oauth2/v2/auth?...",
    "state": "abc123..."
  }
}
```

Redirigir al usuario a `authorizationUrl`.

#### Callback (Automático)

El callback redirige al frontend con el token:
```
http://localhost:5173/auth/callback?token=eyJhbGc...&provider=google
```

### Implementación en Frontend

```javascript
// Iniciar login con OAuth
const loginWithOAuth = async (provider) => {
  const response = await fetch(`/api/v1/auth/oauth/${provider}`);
  const data = await response.json();
  
  // Redirigir al proveedor
  window.location.href = data.data.authorizationUrl;
};

// En la página de callback
const handleOAuthCallback = () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const provider = params.get('provider');
  
  if (token) {
    localStorage.setItem('authToken', token);
    // Redirigir al dashboard
    window.location.href = '/dashboard';
  }
};
```

---

## 🏢 OAuth2 Provider (Tu API como Servidor)

Tu API puede actuar como servidor OAuth2, permitiendo que aplicaciones de terceros accedan a recursos en nombre de tus usuarios.

### Flujos Soportados

| Flujo | Uso | 
|-------|-----|
| Authorization Code | Apps web y móviles |
| Client Credentials | Servidor a servidor |
| Refresh Token | Renovar access tokens |

### Registrar un Cliente OAuth2

```http
POST /api/v1/oauth/clients
Authorization: Bearer <tu_jwt_token>

{
  "name": "Mi Aplicación",
  "description": "Descripción de la app",
  "redirectUris": ["http://localhost:3001/callback"],
  "scopes": ["read", "write", "profile"],
  "grantTypes": ["authorization_code", "refresh_token"]
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "clientId": "abc123...",
    "clientSecret": "xyz789...",
    "name": "Mi Aplicación",
    "redirectUris": ["http://localhost:3001/callback"]
  }
}
```

⚠️ **Guardar el `clientSecret`**, no se puede recuperar después.

### Flujo Authorization Code

#### Paso 1: Autorización

Redirigir al usuario a:
```
GET /api/v1/oauth/authorize?
  client_id=abc123
  &redirect_uri=http://localhost:3001/callback
  &response_type=code
  &scope=read profile
  &state=random_state_string
```

El usuario verá una pantalla de consentimiento y, si acepta:
```
http://localhost:3001/callback?code=AUTHORIZATION_CODE&state=random_state_string
```

#### Paso 2: Intercambiar Código por Tokens

```http
POST /api/v1/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code=AUTHORIZATION_CODE
&redirect_uri=http://localhost:3001/callback
&client_id=abc123
&client_secret=xyz789
```

Respuesta:
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "abc123...",
  "scope": "read profile"
}
```

### Flujo Client Credentials

Para comunicación servidor a servidor, sin intervención del usuario.

```http
POST /api/v1/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&client_id=abc123
&client_secret=xyz789
&scope=read
```

### Renovar Access Token

```http
POST /api/v1/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token
&refresh_token=abc123...
&client_id=abc123
&client_secret=xyz789
```

### Revocar Token

```http
POST /api/v1/oauth/revoke
Content-Type: application/x-www-form-urlencoded

token=eyJhbGc...
&token_type_hint=access_token
```

### Introspección de Token

Verificar si un token es válido:

```http
POST /api/v1/oauth/introspect
Content-Type: application/x-www-form-urlencoded

token=eyJhbGc...
```

Respuesta:
```json
{
  "active": true,
  "client_id": "abc123",
  "sub": "user_id",
  "scope": "read profile",
  "token_type": "Bearer"
}
```

### Usar Access Token OAuth2

Los tokens OAuth2 se usan igual que los JWT:

```http
GET /api/v1/users/me
Authorization: Bearer <access_token>
```

Para endpoints que requieren OAuth2 específicamente:

```javascript
// En tus rutas
const { authenticateOAuth2Token, requireScope } = require('../middlewares/auth');

router.get('/protected',
  authenticateOAuth2Token,
  requireScope('read', 'profile'),
  (req, res) => {
    // req.oauth contiene info del token
    // req.user contiene info del usuario (si aplica)
  }
);
```

---

## 🔒 Scopes Disponibles

| Scope | Descripción |
|-------|-------------|
| `read` | Leer recursos |
| `write` | Crear y modificar recursos |
| `profile` | Acceder al perfil del usuario |
| `email` | Acceder al email del usuario |

---

## 🧪 Testing

### Con cURL

```bash
# Client Credentials
curl -X POST http://localhost:3000/api/v1/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=example-client-id" \
  -d "client_secret=example-client-secret" \
  -d "scope=read"

# Usar el token
curl http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

### Cliente de Prueba

La plantilla incluye un cliente de ejemplo:
- **Client ID**: `example-client-id`
- **Client Secret**: `example-client-secret`
- **Redirect URIs**: `http://localhost:3001/callback`, `http://localhost:5173/callback`
