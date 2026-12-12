# jPulse Docs / REST API Reference v2.0.27

Complete REST API documentation for the jPulse Framework `/api/1/*` endpoints with routing, authentication, and access control information.

**🎯 Live Examples:** See the [API Integration Examples](/jpulse-examples/api.shtml) page for interactive demonstrations of all API patterns with working code examples.

**💡 Using AI assistance?** The [Gen-AI Development Guide](genai-development.md) shows how to use AI coding assistants to quickly implement API endpoints following these patterns.

## 🔌 API Overview

jPulse provides a comprehensive RESTful API under the `/api/1/` prefix with the following features:

- **RESTful Design**: Standard HTTP methods (GET, POST, PUT, DELETE)
- **JSON Responses**: Consistent response format with success/error handling
- **Query Parameters**: Flexible filtering and pagination support
- **Session-Based Authentication**: User context and role-based access control
- **Error Handling**: Structured error responses with detailed messages
- **Automatic Logging**: All API calls logged with user context and performance metrics

### Base URL Structure
```
https://your-domain.com/api/1/
```

### Standard Response Format
```json
{
    "success": true|false,
    "message": "Human-readable message",
    "data": { ... },           // On success
    "error": "Error message",  // On failure
    "code": "ERROR_CODE",      // Error code for programmatic handling
    "elapsed": 15              // Response time in milliseconds (search endpoints)
}
```

## 🔐 Authentication & Authorization

> **📖 Complete Security Guide**: See [Security & Authentication](security-and-auth.md) for comprehensive documentation on authentication, authorization, session management, and security best practices.

### Middleware Stack
All API endpoints use a standardized middleware stack for security and access control:

```javascript
// Authentication middleware
AuthController.requireAuthentication(req, res, next)

// Role-based authorization
AuthController.requireRole(['admin', 'root'])(req, res, next)

// Admin role from site config
// (recommended for admin routes; roles editable in Admin → Site Configuration)
AuthController.requireAdminRole()(req, res, next)

// Utility functions for controller logic (request-based)
AuthController.isAuthenticated(req)              // Returns boolean
AuthController.isAuthorized(req, roleOrRoles)    // roleOrRoles: string or array; returns boolean
AuthController.isAdmin(req)                      // Returns boolean (config-based admin roles)

// User-object-based (for models/utilities when req not available)
AuthController.userIsAdmin(user)                  // Returns boolean
AuthController.userIsAuthorized(user, roleOrRoles) // roleOrRoles: string or array; returns boolean
```

### Access Control Levels

#### Public Endpoints (No Authentication Required)
- `POST /api/1/auth/login` - User login
- `GET /api/1/auth/status` - Session authentication status (zero DB queries)
- `GET /api/1/health/status` - System health check
- `GET /api/1/user/email-verify/confirm` - Email verification link (token proves identity on its own)
- `POST /api/1/user/password-reset` - Request a password reset link
- `GET /api/1/user/password-reset/verify` - Check whether a reset link is still usable
- `POST /api/1/user/password-reset/confirm` - Set a new password (the mailed token is the credential)

#### Authenticated Endpoints (Login Required)
- `GET /api/1/user/profile` - User profile access
- `PUT /api/1/user/profile` - Profile updates
- `PUT /api/1/user/password` - Password changes
- `POST /api/1/user/email-verify` - Verify email with code
- `POST /api/1/user/email-verify/send` - Resend email verification
- `POST /api/1/auth/logout` - User logout

#### Admin Endpoints (Admin/Root Roles Required)
Admin roles are defined in **site config** (Admin → Site Configuration → General, `/admin/config.shtml#general-tab`) and read at runtime via `ConfigModel.getEffectiveAdminRoles()`. They are not read from app.conf.

- `POST /api/1/user` - Create an invited user (no password is chosen by the admin)
- `GET /api/1/user/search` - User management and search
- `POST /api/1/user/password-reset/send` - Email a user a password reset link
- `POST /api/1/user/unlock` - Clear a brute-force account lock
- `GET /api/1/config/*` - Configuration access (bulk reads mask secrets; see [Sensitive fields](#sensitive-fields))
- `GET /api/1/config/:id/secret` - Reveal one stored secret (audited)
- `POST /api/1/config` - Configuration creation
- `PUT /api/1/config/:id` - Configuration updates
- `DELETE /api/1/config/:id` - Configuration deletion
- `GET /api/1/log/search` - System log access
- `GET /api/1/log/debug` - Read debug areas (admin)
- `PUT /api/1/log/debug` - Set debug areas (admin, ephemeral)

#### Plugin-Added Endpoints
Plugins can register additional API endpoints. See [Plugin API Reference](plugins/plugin-api-reference.md) for details.

**Examples** (when auth-mfa plugin is enabled):
- `GET /api/1/auth-mfa/status` - Get MFA status for current user
- `POST /api/1/auth-mfa/setup` - Start MFA setup
- `POST /api/1/auth-mfa/backup-codes` - Regenerate backup codes

**Discovering Plugin Endpoints:**
```bash
# Check server startup logs for registered endpoints:
# Registered: GET /api/1/auth-mfa/status → plugin:auth-mfa:mfaAuth.apiStatus
```

### Session Management
```javascript
// Session configuration
session: {
    secret: appConfig.app.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: appConfig.app.environment === 'production',
        httpOnly: true,
        maxAge: appConfig.app.sessionTimeout * 1000
    },
    store: new MongoStore({ client: Database.client })
}
```

### User Context
Authenticated requests include user context in `req.session.user`:

```javascript
{
    id: "user123",
    username: "jsmith",
    firstName: "John",
    lastName: "Smith",
    email: "john@example.com",
    roles: ["user", "admin"],
    isAuthenticated: true,
    preferences: {
        language: "en",
        theme: "light"
    }
}
```

## 🚀 Automatic API Registration

jPulse Framework automatically discovers and registers site-specific API endpoints with **zero configuration required**. Simply create a controller file and follow naming conventions!

### How It Works

1. **Auto-Discovery**: The `SiteControllerRegistry` scans `site/webapp/controller/` on startup
2. **Pattern Matching**: Detects all `static async api*()` methods using regex
3. **Method Inference**: Automatically determines HTTP method (GET/POST/PUT/DELETE) from method name
4. **Route Registration**: Creates Express routes at `/api/1/{controllerName}`
5. **Initialization**: Calls `static async initialize()` if present, in priority then alphabetical order

### Naming Conventions

#### API Method Patterns

```javascript
// Base API endpoint (GET)
static async api(req, res) { }              // → GET /api/1/myController

// Create operation (POST)
static async apiCreate(req, res) { }        // → POST /api/1/myController

// Read with ID (GET with :id parameter)
static async apiGet(req, res) { }           // → GET /api/1/myController
static async apiGetById(req, res) { }       // → GET /api/1/myController/:id

// Update operation (PUT with :id parameter)
static async apiUpdate(req, res) { }        // → PUT /api/1/myController/:id
static async apiToggle(req, res) { }        // → PUT /api/1/myController/:id/toggle

// Delete operation (DELETE with :id parameter)
static async apiDelete(req, res) { }        // → DELETE /api/1/myController/:id

// Custom endpoints (GET by default)
static async apiStats(req, res) { }         // → GET /api/1/myController/stats
static async apiSearch(req, res) { }        // → GET /api/1/myController/search
```

#### HTTP Method Inference Rules

| Pattern | HTTP Method | URL Path | Example |
|---------|-------------|----------|---------|
| `api` | GET | `/api/1/{name}` | `static async api()` |
| `apiCreate` | POST | `/api/1/{name}` | `static async apiCreate()` |
| `apiUpdate` | PUT | `/api/1/{name}/:id` | `static async apiUpdate()` |
| `apiDelete` | DELETE | `/api/1/{name}/:id` | `static async apiDelete()` |
| `apiToggle` | PUT | `/api/1/{name}/:id/toggle` | `static async apiToggle()` |
| `apiGet*` | GET | `/api/1/{name}` or `/:id` | `static async apiGetById()` |
| Other | GET | `/api/1/{name}/...` | `static async apiStats()` |

### Complete Example

Create `site/webapp/controller/product.js`:

```javascript
/**
 * Product Controller - Auto-discovered by SiteControllerRegistry
 */
import ProductModel from '../model/product.js';

export default class ProductController {
    // Optional: Called once at startup for setup
    static async initialize() {
        console.log('ProductController initialized');
    }

    // GET /api/1/product - List all products
    static async api(req, res) {
        const startTime = Date.now();
        global.LogController.logRequest(req, 'product.api', '');
        try {
            const products = await ProductModel.findAll();
            res.json({
                success: true,
                data: products
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.api', `success: data retrieved in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.api', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 500, 'Failed to fetch products', 'PRODUCT_FETCH_ERROR');
        }
    }

    // POST /api/1/product - Create new product
    static async apiCreate(req, res) {
        const startTime = Date.now();
        global.LogController.logRequest(req, 'product.apiCreate', JSON.stringify(req.body));
        try {
            const product = await ProductModel.create(req.body);
            res.json({
                success: true,
                message: 'Product created',
                data: product
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.apiCreate', `success: item created in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.apiCreate', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 400, 'Failed to create product', 'PRODUCT_CREATE_ERROR');
        }
    }

    // GET /api/1/product/:id - Get product by ID
    static async apiGetById(req, res) {
        const startTime = Date.now();
        const { id } = req.params;
        global.LogController.logRequest(req, 'product.apiGetById', id);
        try {
            const product = await ProductModel.findById(id);
            if (!product) {
                global.LogController.logError(req, 'product.apiGetById', `error: ${error.message}`);
                return global.CommonUtils.sendError(req, res, 404, 'Product not found', 'PRODUCT_FETCH_ERROR');
            }
            res.json({
                success: true,
                data: product
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.apiGetById', `success: ${id} retrieved in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.apiGetById', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 500, 'Failed to fetch product', 'PRODUCT_FETCH_ERROR');
        }
    }

    // PUT /api/1/product/:id - Update product
    static async apiUpdate(req, res) {
        const startTime = Date.now();
        const { id } = req.params;
        global.LogController.logRequest(req, 'product.apiUpdate', id);
        try {
            const product = await ProductModel.update(id, req.body);
            res.json({
                success: true,
                message: 'Product updated',
                data: product
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.apiUpdate', `success: ${id} updated in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.apiUpdate', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 500, 'Failed to update product', 'PRODUCT_UPDATE_ERROR');
        }
    }

    // DELETE /api/1/product/:id - Delete product
    static async apiDelete(req, res) {
        const startTime = Date.now();
        const { id } = req.params;
        global.LogController.logRequest(req, 'product.apiDelete', id);
        try {
            await ProductModel.delete(id);
            res.json({
                success: true,
                message: 'Product deleted'
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.apiDelete', `success: ${id} deleted in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.apiDelete', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 500, 'Failed to delete product', 'PRODUCT_DELETE_ERROR');
        }
    }

    // GET /api/1/product/stats - Custom endpoint
    static async apiStats(req, res) {
        const startTime = Date.now();
        global.LogController.logRequest(req, 'product.apiStats', '');
        try {
            const stats = await ProductModel.getStatistics();
            res.json({
                success: true,
                data: stats
            });
            const duration = Date.now() - startTime;
            global.LogController.logInfo(req, 'product.apiStats', `success: stats retrieved in ${duration}ms`);
        } catch (error) {
            global.LogController.logError(req, 'product.apiStats', `error: ${error.message}`);
            return global.CommonUtils.sendError(req, res, 500, 'Failed to fetch statistics', 'PRODUCT_STATS_ERROR');
        }
    }
}
```

**That's it!** No route registration, no imports in `routes.js`, no manual configuration. The framework automatically:
- ✅ Discovers the controller
- ✅ Detects all 6 API methods
- ✅ Infers HTTP methods (GET, POST, PUT, DELETE)
- ✅ Registers Express routes
- ✅ Calls `initialize()` on startup
- ✅ Logs all registrations for debugging

### Verification

On startup, you'll see logs like:

```
- 2025-10-26 23:12:23  info  site-controller-registry  Initialized controller: product (priority: 100)
- 2025-10-26 23:12:23  info  site-controller-registry  Discovered 1 controller(s), 1 initialized, 6 API method(s)
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: GET /api/1/product → product.api
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: POST /api/1/product → product.apiCreate
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: GET /api/1/product/:id → product.apiGetById
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: PUT /api/1/product/:id → product.apiUpdate
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: DELETE /api/1/product/:id → product.apiDelete
- 2025-10-26 23:12:23  info  site-controller-registry  Registered: GET /api/1/product/stats → product.apiStats
- 2025-10-26 23:12:23  info  routes  Auto-registered 6 site API endpoints
```

### Custom Routes (`static routes`)

When you need a custom path, an auth level, a per-route body size, or a streaming upload, declare `static routes` instead of relying on `api*` name inference. Field order does not matter.

```javascript
static routes = [
    { method: 'GET',  path: '/api/1/helloFetch/limits', handler: 'apiLimits',      auth: 'admin' },
    { method: 'POST', path: '/api/1/ai/fetch-source',   handler: 'apiFetchSource', auth: 'user', bodyLimit: '25mb' },
    { method: 'POST', path: '/api/1/files',             handler: 'apiUpload',      auth: 'user', bodyMode: 'stream', bodyLimit: '50mb' }
];
```

| Field | Required | Notes |
|---|---|---|
| `method` | yes | `GET`, `POST`, `PUT`, `DELETE`, … |
| `path` | yes | Full path, including `/api/1/…` |
| `handler` | yes | Static method name on the same class |
| `auth` | no | `'none'` \| `'user'` (default) \| `'admin'` |
| `bodyLimit` | no | size string (`'25mb'`, `'2mb'`) or a byte count — parser cap, or stream cap when `bodyMode: 'stream'` |
| `bodyMode` | no | `'stream'` leaves `req` unread so the handler can pipe the raw body |

`bodyLimit` is authoritative for that route's JSON and urlencoded parsers, in both directions — it can be larger or smaller than the global default. Routes that omit it, and every framework route, keep `middleware.bodyParser.json.limit` / `urlencoded.limit` (default `10mb`). Do not raise the global limit just to accept a large body on one endpoint.

A `bodyLimit` above 25mb logs a startup warning: a JSON body that size can consume several hundred MB per in-flight request against the production 1 GB worker heap (`max_old_space_size` / `max_memory_restart` in `ecosystem.prod.config.cjs`). Raise those together with nginx `client_max_body_size` and `client_body_timeout` if you go higher. That heap warning does not apply to `bodyMode: 'stream'` — those bytes go to the destination stream, not a buffered object. Above ~50mb, declare `bodyMode: 'stream'` instead of buffering JSON.

If the JSON body carries a base64 file, the file is about **0.72×** the `bodyLimit` (25mb of body ≈ 18mb file).

Oversize bodies on `/api/*` return HTTP 413:

```json
{ "success": false, "error": "Request body too large", "code": "PAYLOAD_TOO_LARGE", "path": "/api/1/…" }
```

Production nginx `client_max_body_size` (default `27M` in `deploy/nginx.prod.conf`) is an outer gate only — Express still defaults to 10mb per route. `27M` is enough for `bodyLimit: '25mb'` plus a little headroom so nginx is not the one that 413s first. Raise it if a route goes above 25mb. `npm start` has no nginx.

#### Streaming Routes

`bodyMode: 'stream'` skips every body parser for that method and path. `req` reaches the handler unread. `bodyLimit` is required — it is the byte cap, not a parser size. `GET` and `HEAD` cannot be streaming routes (startup throw). The body is raw bytes (`application/pdf`, `application/octet-stream`, …), not multipart.

```javascript
const dest = fs.createWriteStream(tmpPath);
const bytes = await StreamBody.pipe(req, res, dest);
if (bytes == null) {
    fs.unlink(tmpPath, () => {});
    return; // 413 PAYLOAD_TOO_LARGE already sent
}
```

`StreamBody` is `global.StreamBody` (same pattern as `CommonUtils`). The cap comes from the route; pass `{ maxBytes }` only to override. On over-cap, `pipe` destroys `req` and `dest`, sends the same 413 envelope as a parser limit, and returns `null`. `dest` may already contain a prefix of the rejected body — unlink that partial file; `pipe` does not.

nginx still buffers the request body by default, so a production upload does not stream end-to-end until a location sets `proxy_request_buffering off`. Enable the commented streaming location in `deploy/nginx.prod.conf` (see [Deployment — Streaming uploads and downloads](deployment.md#streaming-uploads-and-downloads)). `npm start` has no nginx and streams immediately.

#### Streaming Responses (`CommonUtils.sendStream`)

Use `sendStream` for bytes that have no path — GridFS, S3, a DB blob, decrypt-on-read, generated output. A plain file at a path the app controls still goes to `res.sendFile` (Express `send` already does ranges, `ETag`, `Last-Modified`, `If-Range`, and `304`).

```javascript
const result = await CommonUtils.sendStream(req, res, ({ start, end }) => {
    return bucket.openDownloadStream(fileId, { start, end: end + 1 });
}, {
    size: file.length,
    filename: file.filename,          // "Bericht München.pdf" just works
    mimeType: file.contentType,       // or omit — inferred from the filename extension
    disposition: 'inline',            // default is attachment when filename is set
    etag: `"${file._id}-${file.uploadDate.getTime()}-${file.length}"`,
    lastModified: file.uploadDate
});
if (result.aborted) {
    return; // client closed the tab; already torn down
}
```

`source` is one of three shapes:

| What you pass | Ranges | Typical use |
|---|---|---|
| `({ start, end }) => readable` | yes, when `size` is set (`end` inclusive, same as `fs.createReadStream`) | files, GridFS, S3 |
| `Buffer` | yes (`size` inferred) | small already-loaded bytes |
| `Readable` | no — `Range` ignored, no `Accept-Ranges` | you already have a stream and do not care about seek |

A `Range` the helper cannot slice is answered `200` with the full body. `Accept-Ranges: bytes` is advertised only when a range could actually be served. An over-long `end` clamps and still answers `206`; a `start` past `size` (or any range on `size: 0`) is `416` with `Content-Range: bytes */size` and an empty body — not a JSON `sendError` envelope.

`Content-Disposition` is omitted without a `filename`. With a `filename` it defaults to `attachment` and carries both the ASCII fallback and `filename*=UTF-8''…`. Pass `disposition: 'inline'` to display in the browser. Caller-supplied `inline` bytes (an uploaded SVG or HTML file) can execute script in the site's origin — `attachment` plus `nosniff` is the safe default; `inline` is an informed choice.

`X-Content-Type-Options: nosniff` is set on every `sendStream` response. Conditional requests follow RFC 7232: `If-None-Match` → `304`, `If-Modified-Since` (only when there is no `If-None-Match`) compared at whole-second granularity, `If-Range` mismatch → full `200`. A weak `etag` (`W/"…"`) never matches `If-Range`. `etag` is the caller's to compute; the helper quotes it if needed. `size` must be the exact byte length — `Content-Length` is set from it, and a source that under-delivers hangs the request.

The shipped CSP uses `frame-ancestors 'none'`, so an `<iframe>` pointing at an `inline` PDF is refused even same-origin. A site that embeds PDFs that way selects the `Content-Security-Policy-Frameable` alias in `middleware.setHeaders.headers` (see [Security and Auth](security-and-auth.md#content-security-policy-csp)). A PDF.js viewer that fetches and paints to canvas does not need it.

`sendStream` returns `{ status, aborted }`. A client disconnect resolves `aborted: true` and destroys the upstream stream; it does not reject.

`/api/`'s `proxy_read_timeout 30s` is tight for a slow first byte from GridFS or S3. The same commented streaming location sets `proxy_buffering off` and raises that timeout — copy it onto the byte-serving prefix (see [Deployment — Streaming uploads and downloads](deployment.md#streaming-uploads-and-downloads)).

### Best Practices

1. **Consistent Naming**: Follow the naming conventions for automatic HTTP method inference
2. **Error Handling**: Always wrap API logic in try-catch blocks
3. **Standard Responses**: Use the standard `{ success, data/error }` format
4. **Initialization**: Use `static async initialize()` for startup setup — schema extensions, WebSocket namespaces, cron jobs. Initializers run in priority order (`static initializePriority`, default `100`, lower first), then alphabetically by controller name; a failing one is logged and skipped without stopping startup. See [Site Customization](site-customization.md#startup-code-static-async-initialize).
5. **Type Safety**: Add JSDoc comments for better IDE support
6. **Internal Methods**: Prefix helper methods with `_` to prevent route registration

### Advanced: Internal Methods

Methods prefixed with `_` are considered internal and **not registered** as routes:

```javascript
export default class ProductController {
    // Public API - registered as GET /api/1/product
    static async api(req, res) {
        const products = await this._fetchProducts();
        res.json({ success: true, data: products });
    }

    // Internal helper - NOT registered as a route
    static async _fetchProducts() {
        return await ProductModel.findAll();
    }
}
```

## ⚡ WebSocket Controller API

> **📖 Full guide:** [WebSocket Real-Time Communication](websockets.md) — setup, patterns, client API, dynamic namespaces (path patterns, onCreate, removeNamespace), conn = { clientId, ctx }, public access (whitelist), message limits, reconnect/missed-updates handling, and [session re-validation for write handlers](websockets.md#session-security-server-side) (`WebSocketController.revalidateClientSession`).

Server-side WebSocket namespaces are created with `WebSocketController.createNamespace(path, options?)`. Handlers receive **conn** = `{ clientId, ctx }` (onMessage adds `message`, `reply`, `replyError`); pass **ctx** to `broadcast()` and `sendToClient()` for logging and Redis relay.

**Create namespace (chainable):**
```javascript
const ns = WebSocketController.createNamespace('/api/1/ws/my-app', {
    requireAuth: false,
    requireRoles: [],
    messageLimits: { maxSize: 1048576 }   // optional per-namespace override
});
ns.onConnect((conn) => {}).onMessage((conn) => {}).onDisconnect((conn) => {});
```

- **conn**: `{ clientId, ctx }` (onMessage also has `message`, `reply`, `replyError`). **ctx** = `{ username?, ip?, roles?, firstName?, lastName?, initials?, params?, isPublic? }` for identity and logging; **isPublic** is set when the client connected via public access (whitelisted namespace and `controller.websocket.publicAccess.enabled`).
- **ns.broadcast(data, ctx)**: Send to all clients. **ctx** = `conn.ctx` in handlers or `null` when broadcasting from REST.
- **ns.sendToClient(clientId, data, ctx)**: Send to one client.
- **ns.getStats()**: Namespace statistics (e.g. `clientCount`, `dropped`, `limits`).
- **conn.reply(data) / conn.replyError(error, code?)**: Answer a client `ws.request()`; echoes top-level `requestId`.
- **WebSocketController.request(clientId, path, data, { timeoutMs?, ctx? })**: Server→client request; always resolves `{ success, data?, error?, code?, requestId? }`.
- **Payload**: App payload is `{ type, data, ctx }`; framework adds ctx to wire and Redis. Optional top-level `requestId` for request/response.
- **Config** (`app.conf` → `controller.websocket`): **publicAccess** (`enabled`, `whitelisted`) for non-admin access to whitelisted namespaces with filtered stats; **messageLimits** (`maxSize`, `maxPayload`, `interval`, `maxMessages`) for DoS protection — per-namespace overrides via `createNamespace({ messageLimits })`. Rejections use codes `MESSAGE_TOO_LARGE` / `RATE_LIMIT_EXCEEDED` (not silent). See [websockets.md](websockets.md#message-limits-dos-protection).
- **Client:** `ws.request(data, { timeoutMs? })` always resolves (never rejects); `ws.reply` / `ws.replyError` answer server-initiated requests; `ws.getLimits()` returns welcome limits. See [websockets.md — Pattern 6](websockets.md#pattern-6-requestresponse).
- **Session re-validation:** `WebSocketController.revalidateClientSession(namespacePath, clientId)` returns `Promise<boolean>` — re-reads the session store from the client’s cookie (same pattern as the internal health check). Optional **before write operations** in `onMessage` when you need immediate consistency after logout in another tab; see [websockets.md — Session security](websockets.md#session-security-server-side).

**Log context:** `CommonUtils.getLogContext(reqOrContext)` returns `{ username?, ip? }` for Express `req` or plain context; use for LogController when request is not available. Redis broadcast context: `RedisManager.getBroadcastContext(req)` for server-side broadcasts from REST handlers.

## 👤 User Management API

### Authentication Endpoints

#### User Login
Authenticate user and create session.

**Route:** `POST /api/1/auth/login`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Request Body:**
```json
{
    "identifier": "jsmith",        // username or email
    "password": "securepassword123"
}
```

**Success Response (200):**
```json
{
    "success": true,
    "message": "Login successful",
    "data": {
        "id": "66cb1234567890abcdef1234",
        "username": "jsmith",
        "firstName": "John",
        "lastName": "Smith",
        "email": "john@example.com",
        "roles": ["user"],
        "authenticated": true
    }
}
```

**Error Responses:**
- **400**: Missing identifier or password (`MISSING_CREDENTIALS`)
- **401**: Invalid credentials (`INVALID_CREDENTIALS`). A password-login plugin may deny with its own `code` and status (`onAuthBeforeLogin` `context.deny`); internal auth does not run after a denial. `retryAfter` (seconds), when the plugin sets it, is returned the same way as `RATE_LIMITED`
- **403**: Login disabled (`LOGIN_DISABLED`), local auth restricted (`LOCAL_AUTH_RESTRICTED` — see [`controller.auth.localAuthRestriction`](security-and-auth.md#restricting-local-usernamepassword-login)), or account status blocks login (`ACCOUNT_PENDING_APPROVAL` / `ACCOUNT_SUSPENDED` / `ACCOUNT_TERMINATED` / `ACCOUNT_INACTIVE`)
- **403**: Account temporarily locked after too many failed attempts (`ACCOUNT_LOCKED` — see [Account Lockout](security-and-auth.md#account-lockout)); response includes `retryAfter` (seconds). An admin can lift the lock early — see [Unlock Account](#unlock-account)
- **429**: Too many requests from this IP (`RATE_LIMITED` — see [`controller.auth.loginRateLimit`](security-and-auth.md#rate-limiting)); response includes `retryAfter` (seconds)
- **500**: Internal server error

> **External auth plugins** (OAuth, LDAP, SAML) that complete login via a browser redirect rather than this AJAX endpoint should call `AuthController.completeExternalAuth(req, res, user, authMethod, redirectUrl)` instead — see [Hooks](hooks.md) for details and for the `onAuthGetLoginProviders` hook used to add a provider button to the login page.

#### User Logout
End user session and clear authentication.

**Route:** `POST /api/1/auth/logout`
**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Response (200):**
```json
{
    "success": true,
    "message": "Logout successful"
}
```

#### Authentication Status
Check whether the current session is authenticated. Pure session read — no database queries.
Designed as a lightweight polling endpoint (e.g. to detect session expiry after logout on another tab).

**Route:** `GET /api/1/auth/status`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Response — authenticated (200):**
```json
{
    "success": true,
    "data": {
        "authenticated": true,
        "username": "jsmith",
        "roles": ["user"]
    }
}
```

**Response — not authenticated (200):**
```json
{
    "success": true,
    "data": {
        "authenticated": false
    }
}
```

#### Pending Auth Status
Poll a mid-login `pendingAuth` session for "has the current step completed elsewhere" — e.g. an
email-verify link clicked on another device/tab while this one waits. Deliberately a separate
endpoint from `POST /api/1/auth/login`: a poll guesses no secret, so it shouldn't share that
endpoint's per-IP credential-guessing rate limit or nginx's stricter `login` zone (see
[Rate Limiting](security-and-auth.md#rate-limiting)) with real login attempts.

**Route:** `GET /api/1/auth/pending-status`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Response — already authenticated (200):** `{ "success": true, "nextStep": null, "warnings": [] }`.
Checked first, before `req.session.pendingAuth` — covers a same-session second tab/window (shares
the session cookie) whose login was already completed elsewhere, e.g. by clicking the confirm link
there. Without this check the poll would otherwise see no `pendingAuth` (already consumed by the
other tab) and misreport `NO_PENDING_AUTH`. `warnings` (e.g. an MFA-not-enabled nag) is drained
from `session.pendingWarnings` — this tab's own request never ran the login-completing code that
produced them, so this session-side stash is the only way it can learn about them at all.

**Response — still waiting (200):**
```json
{
    "success": true,
    "nextStep": "email-verify",
    "page": "/auth/email-verify.shtml",
    "email": "ja***@example.com"
}
```

**Response — step completed, another step follows (200):** same `{ nextStep, page, ...data }`
shape as `POST /api/1/auth/login`'s step-advance response.

**Response — all steps complete (200):** same shape as a completed `POST /api/1/auth/login` (login
finishes: session created, `nextStep` absent).

**Error Responses:**
- **400**: No pending auth in this session (`NO_PENDING_AUTH`), or the pendingAuth window expired (`AUTH_EXPIRED` — see [Email Verification](security-and-auth.md#email-verification))
- **500**: Internal server error

### User Profile Management

#### Get User Profile
Retrieve user profile information. Supports flexible user identification: ObjectId, username query parameter, username as path parameter, or current session user.

**Routes:**
- `GET /api/1/user` - Get current user (session)
- `GET /api/1/user/:id` - Get user by ObjectId or username (falls back to username if not valid ObjectId)
- `GET /api/1/user?username=jsmith` - Get user by username query parameter

**Query Parameters:**
- `includeSchema` (optional): Set to `1` or `true` to include plugin schema extensions metadata for data-driven profile rendering

**Extension data shape (v1.6.36+):** The `data` object includes **top-level** keys added via `UserModel.extendSchema()` (keys not in the framework `baseSchema`). For each such block, the server merges **schema defaults** (`type` + `default` on field definitions; `_meta` ignored) into the stored document so clients receive missing keys without a separate merge — values already in MongoDB take precedence. This applies with or without `includeSchema`. Nested extension only under core keys like `profile` is not expanded by this pass.

**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Authorization:**
- Regular users can only access their own profile
- Admins can access any user's profile

**Examples:**
```bash
# Get user by ObjectId
GET /api/1/user/66cb1234567890abcdef1234

# Get user by username (fallback)
GET /api/1/user/jsmith

# Get user with schema metadata for profile cards
GET /api/1/user/jsmith?includeSchema=1
```

**Response (200):**
```json
{
    "success": true,
    "message": "User retrieved successfully",
    "data": {
        "_id": "66cb1234567890abcdef1234",
        "username": "jsmith",
        "email": "john@example.com",
        "uuid": "550e8400-e29b-41d4-a716-446655440000",
        "profile": {
            "firstName": "John",
            "lastName": "Smith",
            "nickName": "Johnny",
            "avatar": ""
        },
        "roles": ["user"],
        "preferences": {
            "language": "en",
            "theme": "light"
        },
        "status": "active",
        "lastLogin": "2025-08-25T10:30:00.000Z",
        "loginCount": 42,
        "createdAt": "2025-08-01T08:00:00.000Z"
    },
    "elapsed": 15
}
```

**Response with `?includeSchema=1`:**
```json
{
    "success": true,
    "data": { /* user data */ },
    "schema": {
        "mfa": {
            "_meta": {
                "plugin": "auth-mfa",
                "adminCard": { "visible": true, "label": "MFA Settings", "icon": "🔐", "order": 100 },
                "userCard": { "visible": true, "label": "Two-Factor Authentication", "icon": "🔐", "order": 10 }
            },
            "enabled": { "type": "boolean", "label": "Status", "adminCard": { "visible": true }, "displayAs": "badge" }
        }
    },
    "elapsed": 18
}
```

**Error Responses:**
- **403**: Unauthorized (regular user trying to access another user)
- **404**: User not found

#### Update User Profile
Update user profile information and preferences. Supports flexible user identification.

**Routes:**
- `PUT /api/1/user` - Update current user (session)
- `PUT /api/1/user/:id` - Update user by ObjectId
- `PUT /api/1/user?username=jsmith` - Update user by username

**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Authorization:**
- Regular users can only update their own profile (profile and preferences fields)
- Admins can update any user and all fields (including email, roles, status, emailVerified)

**Request Body:**
```json
{
    "profile": {
        "firstName": "John",
        "lastName": "Smith",
        "nickName": "Johnny"
    },
    "preferences": {
        "language": "de",
        "theme": "dark"
    },
    "email": "newemail@example.com",
    "roles": ["user", "admin"],
    "status": "active",
    "emailVerified": true
}
```

Notes:
- `email` is normalized to lowercase before every read/write/comparison and is backed by a real database-level unique index (as is `username`); attempting to set it to an already-registered address returns a 409.
- `emailVerified`/`emailVerifiedAt` are admin-only; `emailVerified` defaults to `false` for new signups (accounts predating this field are backfilled once to `true`/`emailVerifiedAt: null`, i.e. grandfathered — see [Security & Authentication — Email Verification](security-and-auth.md#email-verification)). If an admin changes `email` without also explicitly sending `emailVerified: true` in the same request, both fields are reset (`false`/`null`) and the response includes `emailVerifiedReset: true` — see that same section for the full behavior and the notices sent.

**Response (200):**
```json
{
    "success": true,
    "message": "User updated successfully",
    "data": {
        "_id": "66cb1234567890abcdef1234",
        "profile": { ... },
        "preferences": { ... },
        "updatedAt": "2025-08-25T10:35:00.000Z"
    },
    "elapsed": 25
}
```

**Validation Rules (Admin Only):**
- Cannot remove last admin role
- Cannot remove own admin role
- Cannot suspend last admin

**Error Responses:**
- **400**: Validation error (last admin protection, self-removal prevention)
- **403**: Unauthorized (regular user trying to update another user)
- **404**: User not found
- **409**: Email already exists, or the request includes `password` while `passwordManagedBy` is set (`PASSWORD_MANAGED_EXTERNALLY` — the rest of that request is not saved)

#### Get User Enums
Retrieve enum values from user schema (roles, status, theme, etc.). Useful for populating dropdowns dynamically.

**Route:** `GET /api/1/user/enums`
**Query Parameters:**
- `fields` (optional): Comma-separated list of fields to retrieve (e.g., `fields=roles,status`)

**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

Notes:
- `preferences.theme` is populated from discovered themes (framework, plugins, site).
- This endpoint returns **theme IDs only**. Theme metadata and previews are documented in [Themes](/themes.md).

**Response (200):**
```json
{
    "success": true,
    "message": "Enums retrieved successfully",
    "data": {
        "roles": ["user", "admin", "root"],
        "status": ["pending", "active", "inactive", "suspended", "terminated"],
        "preferences.theme": ["light", "dark", "my-theme"]
    },
    "elapsed": 5
}
```

**Example with field filter:**
```
GET /api/1/user/enums?fields=roles,status
```

**Response:**
```json
{
    "success": true,
    "message": "Enums retrieved successfully",
    "data": {
        "roles": ["user", "admin", "root"],
        "status": ["pending", "active", "inactive", "suspended", "terminated"]
    },
    "elapsed": 3
}
```

#### Change Password
Change user's password, with current password verification (unless the user has no local password — see below).

**Route:** `PUT /api/1/user/password`
**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Request Body:**
```json
{
    "currentPassword": "oldpassword123",   // omit when hasLocalPassword === false
    "newPassword": "newsecurepassword456"
}
```

**Response (200):**
```json
{
    "success": true,
    "message": "Password changed successfully"
}
```

**Error Responses:**
- **400**: Missing passwords or validation failure (`MISSING_PASSWORDS`), incorrect current password (`INVALID_CURRENT_PASSWORD`)
- **404**: User not found (`USER_NOT_FOUND`)
- **409**: The password is owned by a directory plugin (`PASSWORD_MANAGED_EXTERNALLY`)
- **422**: New password doesn't meet requirements

**`hasLocalPassword`:** If the user's `hasLocalPassword` field is `false` (set by an external-auth plugin when it JIT-creates a user with a synthetic, unusable `passwordHash`), `currentPassword` is not required — the user's session already proves identity. `hasLocalPassword` is set/reset to `true` on any successful password change. See [Security & Authentication](security-and-auth.md#input-validation).

#### User Registration (Signup)
Create new user account with validation.

**Route:** `POST /api/1/user/signup`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Request Body:**
```json
{
    "firstName": "John",
    "lastName": "Doe",
    "username": "johndoe",
    "email": "john@example.com",
    "password": "securepassword123",
    "confirmPassword": "securepassword123",
    "acceptTerms": true
}
```

**Success Response (201):**
```json
{
    "success": true,
    "data": {
        "user": {
            "id": "60f7b3b3b3b3b3b3b3b3b3b3",
            "username": "johndoe",
            "email": "john@example.com",
            "firstName": "John",
            "lastName": "Doe"
        }
    },
    "message": "User account created successfully"
}
```

**Error Responses:**
- **400**: Missing required fields, password mismatch, or terms not accepted
- **409**: Username or email already exists
- **422**: Validation errors (weak password, invalid email format)

**Email verification:** depending on `appConfig.controller.user.emailVerification` (`'off'` /
`'nag'` / `'required'`), a new signup may be auto-sent a verification email right after account
creation — see [Security & Authentication — Email Verification](security-and-auth.md#email-verification)
and the endpoints below.

### Email Verification

See [Security & Authentication — Email Verification](security-and-auth.md#email-verification) for
the policy modes (`'off'` / `'nag'` / `'required'`), the SMTP degrade safety valve, grandfathered
accounts, and the admin email-change reset behavior these endpoints support.

#### Confirm via Link
Completes verification from the link mailed to the user. Never returns JSON — always redirects.

**Route:** `GET /api/1/user/email-verify/confirm?token=...`
**Middleware:** None (public endpoint — the token itself proves identity)
**Authentication:** Not required

**Redirect behavior:**
- Invalid or already-consumed token → `/auth/email-verify.shtml?status=invalid`
- Expired token → `/auth/email-verify.shtml?status=expired`
- Valid token, but no matching `email-verify` step waiting in *this* browser's session (e.g.
  opened on another device, or the user already has an active session) → `/auth/email-verify.shtml?status=verified`
- Valid token, and this browser has a matching login in progress waiting on the `email-verify`
  step → advances that login: redirects to the next required step's page, or — if verification was
  the last remaining step — completes the session and redirects to the original destination
  (`session.pendingAuth.redirect`, or `/` if none)

If the link is opened on a *different* device/tab than the one waiting mid-login, the waiting tab
learns of the completed verification via its own background poll — see
[Pending Auth Status](#pending-auth-status) above. If it's opened in a *different tab/window that
shares the same session cookie* (e.g. two tabs of the same browser profile), that same poll picks
up the completed login too, via the "already authenticated" check described above.

Any post-login warnings (e.g. an MFA-not-enabled nag) are carried across the final redirect as a
base64-encoded `toasts` query param via `CommonUtils.appendToastsToUrl()` — a plain `302` has no
JSON body for the client to read them from the way `POST /api/1/auth/login`'s response does. The
`toasts` param is decoded, shown, and stripped from the address bar automatically on page load.

#### Verify with Code
Self-service verification by 6-digit code (e.g. `'nag'` mode, or a session that outlived an
admin-driven reset). For the blocking login-flow step, use the existing multi-step
`POST /api/1/auth/login` endpoint's `{ step: 'email-verify', code }` payload instead — this
endpoint is for an already-authenticated session with no `pendingAuth` to ride.

**Route:** `POST /api/1/user/email-verify`
**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Request Body:**
```json
{
    "code": "123456"
}
```

**Success Response (200):**
```json
{
    "success": true,
    "message": "Email address verified successfully",
    "elapsed": 12
}
```

**Error Responses:**
- **400**: Missing code (`MISSING_CODE`), wrong or malformed code (`EMAIL_VERIFY_INVALID_CODE`),
  or expired code (`EMAIL_VERIFY_EXPIRED`)
- **429**: Too many attempts (`EMAIL_VERIFY_RATE_LIMITED` — see [Rate Limiting](security-and-auth.md#rate-limiting)); response includes `retryAfter` (seconds)

#### Resend Verification Email
Resends the verification email (self-service). Also the underlying primitive used to auto-issue
the very first email at signup and at the login-flow `email-verify` step.

**Route:** `POST /api/1/user/email-verify/send`
**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required

**Success Response (200) — email sent:**
```json
{
    "success": true,
    "message": "Verification email sent",
    "email": "ja***@example.com",
    "elapsed": 8
}
```

**Success Response (200) — already verified (no email sent):**
```json
{
    "success": true,
    "alreadyVerified": true,
    "message": "This email address is already verified"
}
```

**Error Responses:**
- **404**: User not found (`USER_NOT_FOUND`)
- **429**: Too many resend requests (`EMAIL_VERIFY_RATE_LIMITED` — see [Rate Limiting](security-and-auth.md#rate-limiting)); response includes `retryAfter` (seconds)

### Password Reset

See [Security & Authentication — Password Reset](security-and-auth.md#password-reset) for the
availability rules, who is eligible, the token's lifetime, and how the administrator-initiated
send differs from the public request.

All four endpoints refuse with **403** `PASSWORD_RESET_UNAVAILABLE` when password reset is
disabled or no SMTP server is configured, and with **403** `LOGIN_DISABLED` when
`appConfig.controller.auth.disableLogin` is set.

#### Request a Reset Link
Emails a reset link to the account matching the identifier.

**Route:** `POST /api/1/user/password-reset`
**Middleware:** None (public — whoever forgot their password has no session)
**Authentication:** Not required

**Request Body:**
```json
{
    "identifier": "jane"
}
```

`identifier` is a username or an email address.

**Success Response (200):**
```json
{
    "success": true,
    "message": "If an account matches what you entered, we have emailed a link to reset the password.",
    "elapsed": 14
}
```

This exact response is returned for **every** outcome — account found, account not found, account
ineligible, per-account send budget exhausted — so the endpoint cannot be used to discover whether
an account exists. The email send is detached rather than awaited for the same reason: an existing
account must not answer measurably later than a nonexistent one.

**Error Responses:**
- **403**: `PASSWORD_RESET_UNAVAILABLE` or `LOGIN_DISABLED`
- **429**: Too many requests from this IP (`RATE_LIMITED` — see [Rate Limiting](security-and-auth.md#rate-limiting)); response includes `retryAfter` (seconds)

#### Check a Reset Link
Read-only validity probe. Does **not** consume the token, so it is safe to repeat — the reset page
calls it on load to choose between the new-password form and the "this link has expired" state.

**Route:** `GET /api/1/user/password-reset/verify?token=...`
**Middleware:** None (public)
**Authentication:** Not required

**Success Response (200):**
```json
{
    "success": true,
    "valid": true,
    "elapsed": 9
}
```

**Error Responses:**
- **400**: `PASSWORD_RESET_INVALID_TOKEN` (malformed, wrong, or already used) or
  `PASSWORD_RESET_EXPIRED`; the response also carries `valid: false`
- **403**: `PASSWORD_RESET_UNAVAILABLE`

#### Confirm a Reset
Sets the new password, consumes the token, and signs the user in when nothing stands in the way.

**Route:** `POST /api/1/user/password-reset/confirm`
**Middleware:** None (public — the mailed token is the credential)
**Authentication:** Not required

**Request Body:**
```json
{
    "token": "6890f...c21.Ux9k...",
    "newPassword": "correct horse battery staple"
}
```

**Success Response (200) — signed in:**
```json
{
    "success": true,
    "passwordUpdated": true,
    "nextStep": null,
    "data": { "user": { "id": "...", "username": "jane" } },
    "warnings": [],
    "message": "Your password has been updated. You are now signed in.",
    "elapsed": 96
}
```

**Success Response (200) — another login step is required (e.g. MFA):**
```json
{
    "success": true,
    "passwordUpdated": true,
    "nextStep": "mfa",
    "page": "/auth/mfa-verify.shtml",
    "message": "Your password has been updated"
}
```

Access to a mailbox is not a second factor, so a required step still gates the session. The client
follows `page`.

**Success Response (200) — password updated, but no session:**
```json
{
    "success": true,
    "passwordUpdated": true,
    "accountStatus": "pending",
    "accountMessage": "Your account is pending approval. Please check back later, or contact your administrator.",
    "message": "Your password has been updated"
}
```

Returned when the account's status (or `localAuthRestriction`) would make a sign-in fail anyway.
`pending` and `inactive` are this case: the password is written, and `accountMessage` explains why
there is no session. `accountStatus` is absent for the restriction case.

**Error Responses:**
- **400**: Missing new password (`MISSING_PASSWORD`), dead link (`PASSWORD_RESET_INVALID_TOKEN` /
  `PASSWORD_RESET_EXPIRED`), an invite link submitted without accepting the terms
  (`TERMS_NOT_ACCEPTED`), or a password that fails the policy (`PASSWORD_POLICY_ERROR` — the
  token is **not** consumed, so the same link can be used again)
- **403**: `PASSWORD_RESET_UNAVAILABLE`, `LOGIN_DISABLED`, `ACCOUNT_SUSPENDED`, or
  `ACCOUNT_TERMINATED`. A suspended or terminated account is refused before any password is
  written, and the token stays valid until it expires
- **409**: The password is owned by a directory plugin (`PASSWORD_MANAGED_EXTERNALLY`); the link is consumed and no password is written
- **429**: Too many attempts (`PASSWORD_RESET_RATE_LIMITED` — see [Rate Limiting](security-and-auth.md#rate-limiting)); response includes `retryAfter` (seconds)

#### Email a User a Reset Link (Admin)
Sends a user the same link they would have requested themselves. Unlike the public request
endpoint, this one answers honestly — an administrator looking at that user's profile already
knows the account exists.

**Route:** `POST /api/1/user/password-reset/send`
**Middleware:** `AuthController.requireAdminRole()`
**Authentication:** Required (admin role)

**Request Body:**
```json
{
    "username": "jane"
}
```

Accepts `username` or `id`.

**Success Response (200):**
```json
{
    "success": true,
    "email": "ja***@example.com",
    "message": "Password reset link sent to ja***@example.com",
    "elapsed": 21
}
```

The per-account send budget is bypassed here, so an administrator helping a user in real time is
not blocked by a budget the user already spent. Unlike the public request endpoint, this call
**awaits SMTP** and only returns success after the message is accepted — a refused connection is
not reported as "sent." Every send is logged with the acting administrator's username.

**Error Responses:**
- **403**: `PASSWORD_RESET_UNAVAILABLE` or `LOGIN_DISABLED`
- **404**: User not found (`USER_NOT_FOUND`)
- **409**: The account can't use a reset link (`PASSWORD_RESET_NOT_ELIGIBLE`); the response carries
  a `reason` of `noLocalPassword`, `passwordManagedExternally`, `localAuthRestricted`,
  `accountSuspended`, or `accountTerminated`, and `error` explains what to do instead
- **503**: SMTP rejected the message (`EMAIL_SEND_FAILED`); the just-stored token is discarded

#### Unlock Account
Clear a brute-force lock on an account so the user can sign in again without waiting for the
lockout window to pass. See [Account Lockout](security-and-auth.md#account-lockout) for how the lock
is set.

**Route:** `POST /api/1/user/unlock`
**Middleware:** `AuthController.requireAdminRole()`
**Authentication:** Required (admin role)

**Request Body:**
```json
{
    "username": "jane"
}
```

Accepts `username` or `id`.

**Success Response (200):**
```json
{
    "success": true,
    "message": "Account unlocked"
}
```

Clears both the lock timestamp on the user document and the rolling failed-attempt counter. It is
idempotent — unlocking an account that isn't locked simply succeeds. Every unlock is logged with the
acting administrator's username.

**Error Responses:**
- **404**: User not found (`USER_NOT_FOUND`)
- **500**: Internal server error

### Administrative User Management

#### Create an Invited User
Creates an active account and a set-password link. The admin does not choose or see a password.

**Route:** `POST /api/1/user`
**Middleware:** `AuthController.requireAdminRole()`
**Authentication:** Required (admin role)

**Request Body:**
```json
{
    "profile": { "firstName": "Jane", "lastName": "Doe" },
    "email": "jane@example.com",
    "username": "jane",
    "role": "user"
}
```

`username` defaults to the email local-part. `role` must be one of the site's effective roles and defaults to `user`.

**Success Response (201):**
```json
{
    "success": true,
    "data": {
        "user": { "username": "jane", "email": "jane@example.com" },
        "inviteUrl": "https://example.com/auth/reset-password.shtml?token=...&invite=1",
        "emailSent": true
    }
}
```

The account cannot sign in until that link is used. The link lasts `controller.user.inviteExpiryDays` days (default 7). If mail fails, `emailSent` is false and `inviteUrl` is still returned; the token is kept. Hand the address over in a private window. Opening it in the admin's own browser signs the new person in and replaces the admin session. See [Adding a User](site-administration.md#adding-a-user).

#### Get Public User Profile
Get a public user profile by ObjectId or username with config-controlled access and field filtering.

**Route:** `GET /api/1/user/public/:id`
**Middleware:** None (access control in controller)
**Authentication:** Optional (access policy configured in `app.conf`)
**jPulse 1.4.14+:** Supports config-driven public profile visibility with field filtering

**Access Control:**
Access is controlled by `appConfig.controller.user.profile` configuration:

```javascript
controller: {
    user: {
        profile: {
            withoutAuth: {
                allowed: false,  // Deny unauthenticated access
                fields: []       // No additional fields beyond always-included
            },
            withAuth: {
                allowed: true,   // Allow authenticated users
                fields: [ 'email', 'preferences.theme' ]  // Additional fields
            }
        }
    }
}
```

**Always-Included Fields** (not configurable):
- `username` - User's login ID
- `profile.firstName` - First name
- `profile.lastName` - Last name
- `initials` - Computed from firstName/lastName (e.g., "JD")

**Configurable Additional Fields:**
Fields specified in the `fields` array use dot notation and can include any non-sensitive user field:
- `email` - Email address
- `preferences.theme` - Theme preference
- `preferences.language` - Language preference
- `status` - Account status
- Any other user model field (except `passwordHash`)

**Admin Access:**
Admins always have access regardless of policy and see all fields except `passwordHash`.

**URL Parameters:**
- `:id` (string, required): ObjectId (24 hex chars) or username

**Example Requests:**
```bash
# Get by ObjectId
GET /api/1/user/public/66cb1234567890abcdef1234

# Get by username
GET /api/1/user/public/jsmith
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "username": "jsmith",
        "profile": {
            "firstName": "John",
            "lastName": "Smith"
        },
        "initials": "JS",
        "email": "john@example.com"
    },
    "message": "User retrieved successfully",
    "elapsed": 5
}
```

**Response - Access Denied (403):**
```json
{
    "success": false,
    "error": "You do not have permission to view public profiles",
    "code": "PUBLIC_PROFILE_ACCESS_DENIED"
}
```

**Response - User Not Found (404):**
```json
{
    "success": false,
    "error": "User not found",
    "code": "USER_NOT_FOUND"
}
```

**Use Cases:**
- Public user profiles in collaboration features
- User directories with configurable visibility
- @ mention lookups in chat/comments
- Team member lists with controlled information exposure

**Configuration Examples:**

*Public access with minimal info:*
```javascript
withoutAuth: {
    allowed: true,
    fields: []  // Only username and name visible
}
```

*Authenticated users see email:*
```javascript
withAuth: {
    allowed: true,
    fields: [ 'email' ]
}
```

*Private profiles (auth required, no public):*
```javascript
withoutAuth: {
    allowed: false,
    fields: []
},
withAuth: {
    allowed: true,
    fields: [ 'email', 'preferences.theme' ]
}
```

---

#### Search Users
Search and filter users with advanced query capabilities.

**Route:** `GET /api/1/user/search`
**Middleware:** None (access control in controller)
**Authentication:** Optional (access policy configured in `app.conf`)
**jPulse 1.4.14+:** Updated to use profile access policy instead of admin-only middleware

**Query Parameters:**
- `username` (string): Login ID filter with [Advanced Search Syntax](#advanced-search-syntax)
- `email` (string): Email filter with [Advanced Search Syntax](#advanced-search-syntax)
- `profile.firstName` (string): First name filter with search syntax support
- `profile.lastName` (string): Last name filter with search syntax support
- `roles` (string): Role filter with search syntax (`guest`, `user`, `admin`, `root`)
- `status` (string): Status filter with search syntax (`pending`, `active`, `inactive`, `suspended`, `terminated`). A comma list matches any of those values (`status=active,pending`)
- `locked` (`0` or `1`): Admin only. `1` keeps accounts whose lock is still in effect; `0` keeps accounts that are not locked. Omit it to leave the lock out of the filter. Any other value is ignored, and non-admins cannot filter on it
- `createdAt` (string): Date range filter (YYYY, YYYY-MM, YYYY-MM-DD) - supports wildcards
- `lastLogin` (string): Last login date filter - supports wildcards
- `limit` (number): Maximum results to return (default: 50, max: 1000)
- `sort` (string): Sort field with optional `-` prefix for descending (e.g., `-createdAt`)

**Pagination Parameters:**

The API supports two pagination modes:

| Mode | Trigger | Best For |
|------|---------|----------|
| **Cursor** (default) | No `offset` param | Large datasets, infinite scroll, consistent results |
| **Offset** (opt-in) | `offset` param present | Jump-to-page UI, small datasets |

*Cursor mode parameters:*
- `cursor` (string): Opaque pagination token from previous response

*Offset mode parameters:*
- `offset` (number): Number of results to skip

**Example Requests:**
```bash
# Find active admin users (cursor mode - default)
GET /api/1/user/search?status=active&roles=admin

# Search users by name with wildcard (fuzzy)
GET /api/1/user/search?profile.firstName=*john*

# Exact match by username
GET /api/1/user/search?username=jsmith

# Boolean OR: active or pending users
GET /api/1/user/search?status=active,pending

# Boolean AND: users with admin role who are NOT suspended
GET /api/1/user/search?roles=admin&status=!suspended

# Cursor-based pagination - next page (use nextCursor from response)
GET /api/1/user/search?cursor=eyJ2IjoxLCJxIjp7fSwic...

# Offset-based pagination (opt-in)
GET /api/1/user/search?limit=25&offset=50&sort=-lastLogin
```

**Response - Cursor Mode (200):**
```json
{
    "success": true,
    "data": [
        {
            "username": "jsmith",
            "profile": {
                "firstName": "John",
                "lastName": "Smith"
            },
            "initials": "JS",
            "email": "john@example.com"
        }
    ],
    "count": 25,
    "pagination": {
        "mode": "cursor",
        "total": 150,
        "limit": 25,
        "hasMore": true,
        "nextCursor": "eyJ2IjoxLCJxIjp7fSwicyI6eyJsYXN0TG9naW4iOi0xLCJfaWQiOi0xfX0=",
        "prevCursor": null
    }
}
```

**Note on Field Filtering:**

Search results respect the same field filtering as `/api/1/user/public/:id`:
- Always includes: `username`, `profile.firstName`, `profile.lastName`, `initials`
- Additional fields determined by auth state and config (`withoutAuth.fields` / `withAuth.fields`)
- Admins see all fields except `passwordHash`

---

### Advanced Search Syntax

**jPulse 1.5.0+** introduces powerful boolean search operators for string-type query parameters with exact match as the new default behavior.

> **📖 Breaking Change:** Search behavior changed from fuzzy-contains to exact-match in v1.5.0. Use wildcards (`*`) for fuzzy matching.

#### Boolean Operators

String search parameters support boolean logic **within the same field**:

| Operator | Syntax | Example | Meaning |
|----------|--------|---------|---------|
| **OR** | `,` comma | `status=active,pending` | Matches "active" OR "pending" |
| **AND** | `;` semicolon | `tags=python;async` | Matches "python" AND "async" |
| **NOT** | `!` prefix | `status=!terminated` | Does NOT match "terminated" |
| **Combine** | Mix operators | `lunch=sushi;soup,pizza` | (sushi AND soup) OR pizza |

**Precedence:** AND binds tighter than OR. Use parentheses-like grouping: `a;b,c;d` = `(a AND b) OR (c AND d)`

#### Exact Match (Default)

String searches are **exact match** by default (case-insensitive, anchored):

```bash
# Exact match
GET /api/1/user/search?status=active
# Returns only users with status exactly "active"
# Does NOT match "inactive", "reactivate", "activated"
```

#### Wildcard Search

Use `*` for fuzzy/contains matching:

| Pattern | Example | Matches |
|---------|---------|---------|
| `*term*` | `username=*smith*` | Contains "smith" anywhere |
| `term*` | `username=john*` | Starts with "john" |
| `*term` | `username=*son` | Ends with "son" |

**Examples:**
```bash
# Find users with "smith" in username (fuzzy)
GET /api/1/user/search?username=*smith*

# Find users whose first name starts with "john"
GET /api/1/user/search?profile.firstName=john*

# Find emails ending with @example.com
GET /api/1/user/search?email=*@example.com
```

#### Regular Expressions

Power users can use regex with `/pattern/flags` syntax:

```bash
# Case-sensitive code pattern
GET /api/1/user/search?username=/^[A-Z]{2}\d{4}/

# Case-insensitive email pattern
GET /api/1/user/search?email=/^support@.*\.com$/i
```

**Regex Flags:**
- `i` - Case-insensitive
- `m` - Multiline
- `s` - Dot matches newline

**Security:** Regex patterns are validated and length-limited (~200 chars) to prevent ReDoS attacks.

#### Complex Query Examples

**OR Search:**
```bash
# Users with active OR pending status
GET /api/1/user/search?status=active,pending

# Users in multiple roles
GET /api/1/user/search?roles=admin,editor,moderator

# Find users with Gmail or Outlook email
GET /api/1/user/search?email=*@gmail.com,*@outlook.com
```

**AND Search:**
```bash
# Users with both admin AND root roles (if field supports multiple values)
GET /api/1/user/search?roles=admin;root

# Logs with both "database" AND "error" in message
GET /api/1/log/search?message=database;error

# Find users with "John" AND "Smith" in name
GET /api/1/user/search?username=*john*;*smith*
```

**NOT Search:**
```bash
# All users except terminated
GET /api/1/user/search?status=!terminated

# Active users who are NOT guests
GET /api/1/user/search?status=active&roles=!guest

# Logs without specific message pattern
GET /api/1/log/search?message=!*debug*

# Find all non-admin users
GET /api/1/user/search?roles=!admin
```

**Combined Boolean Logic:**
```bash
# Complex food preferences: (sushi AND miso soup) OR (pizza AND salad NOT vinegar)
GET /api/1/search?food=sushi;miso soup,pizza;salad;!vinegar

# Users: (active admins) OR (pending moderators) NOT suspended
GET /api/1/user/search?status=active;!suspended&roles=admin,moderator

# Find logs: (database AND timeout) OR (connection AND failed) NOT test
GET /api/1/log/search?message=database;timeout,connection;failed;!test
```

**Multi-Field Search:**
```bash
# AND between different fields (standard query string)
GET /api/1/user/search?status=active&roles=admin

# AND within same field, OR across fields
GET /api/1/user/search?status=active;!suspended&roles=admin,editor

# Complex: Active/pending admins/editors with specific email domains
GET /api/1/user/search?status=active,pending&roles=admin,editor&email=*@company.com,*@partner.com
```

**Real-World Scenarios:**

```bash
# Find active users who registered this month (exact status + date wildcard)
GET /api/1/user/search?status=active&createdAt=2026-01*

# Search logs for errors excluding automated test runs
GET /api/1/log/search?level=error&message=!*test*;!*automated*

# Find users by partial name match across multiple fields
GET /api/1/user/search?username=*john*,*jane*&status=active

# Complex role-based search: Find users with admin or editor role, excluding suspended
GET /api/1/user/search?roles=admin,editor&status=!suspended

# Date range + status filter for recent active/pending users
GET /api/1/user/search?createdAt=2026-01&status=active,pending

# Logs: Find authentication failures but exclude rate-limit events
GET /api/1/log/search?message=auth*;*fail*;!*rate*;!*limit*

# Power user regex: Find users with specific ID pattern (2-letter code + 4 digits)
GET /api/1/user/search?username=/^[A-Z]{2}\d{4}$/
```

#### Performance Optimization

**Collation (v1.5.0+):** Exact matches automatically use MongoDB collation for 10-100x faster queries on large collections:

- ✅ **Collation-optimized** (fast): `status=active`, `roles=admin,editor`
- ⚠️ **Regex fallback** (slower): `username=*smith*`, `email=/pattern/`, `status=!terminated`

**Best Practices:**
- Use exact match when possible (leverages collation and indexes)
- Minimize use of wildcards in high-traffic queries
- Avoid leading wildcards (`*term`) on large datasets if possible
- Use specific patterns instead of `*term*` when you know the structure

#### Migration from v1.4.x

**Breaking Change:** Default search behavior changed from fuzzy to exact:

| v1.4.x (Fuzzy) | v1.5.0 (Exact) | Migration |
|----------------|----------------|-----------|
| `status=act` matched "active", "activated" | `status=act` matches only "act" | Add wildcards: `status=*act*` |
| `username=john` matched "johndoe", "john123" | `username=john` matches only "john" | Use `username=john*` |

**Quick Fix:** Add `*` wildcards to restore fuzzy behavior:
- Before: `field=value`
- After: `field=*value*`

**Response - Offset Mode (200):**
```json
{
    "success": true,
    "data": [...],
    "count": 25,
    "pagination": {
        "mode": "offset",
        "total": 150,
        "limit": 25,
        "offset": 50,
        "hasMore": true
    }
}
```

## 🔧 Configuration Management API

### Configuration Endpoints

#### Get Configuration
Retrieve configuration by ID or default configuration.

**Route:** `GET /api/1/config/_default` or `GET /api/1/config/:id`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireRole(['admin', 'root'])`
**Authentication:** Required (Admin/Root roles only)

**Parameters:**
- `_default` (path): Reserved identifier that resolves to the configured default config document (e.g., "global")
- `id` (path): Configuration ID (e.g., "global", "americas", "emea")

**Query Parameters:**
- `includeSchema` (optional): Set to `1` or `true` to include schema and contextFilter metadata

**Special Endpoint:**
- `GET /api/1/config/_default` - Returns the default configuration document as defined in `appConfig.controller.config.defaultDocName`

**Examples:**
```bash
# Get default configuration
GET /api/1/config/_default

# Get configuration by ID
GET /api/1/config/global

# Get configuration with schema metadata
GET /api/1/config/global?includeSchema=1
```

**Response (200):**
```json
{
    "success": true,
    "message": "Config retrieved successfully",
    "data": {
        "_id": "global",
        "data": {
            "email": {
                "adminEmail": "admin@example.com",
                "adminName": "Site Administrator",
                "smtpServer": "localhost",
                "smtpUser": "",
                "smtpPass": "********",
                "useTls": false
            },
            "messages": {
                "broadcast": "Welcome to jPulse Framework!"
            }
        },
        "createdAt": "2025-08-25T08:00:00.000Z",
        "updatedAt": "2025-08-25T08:15:00.000Z",
        "updatedBy": "admin",
        "docVersion": 1
    }
}
```

**Response with `?includeSchema=1`:**
```json
{
    "success": true,
    "message": "Config retrieved successfully",
    "data": {
        "_id": "global",
        "data": { /* config data */ }
    },
    "schema": {
        "schema": {
            "_id": { "type": "string", "required": true },
            "data": {
                "email": {
                    "adminEmail": { "type": "string", "default": "", "validate": "email" },
                    "smtpServer": { "type": "string", "default": "localhost" },
                    "smtpPass": { "type": "string", "default": "" }
                }
            },
            "_meta": {
                "contextFilter": {
                    "withoutAuth": ["data.email.smtp*", "data.email.*pass"],
                    "withAuth": ["data.email.smtpPass"]
                }
            }
        },
        "contextFilter": {
            "withoutAuth": ["data.email.smtp*", "data.email.*pass"],
            "withAuth": ["data.email.smtpPass"]
        }
    },
    "elapsed": 12
}
```

**Sanitization:** Two layers apply.

1. **Sensitive fields** (as of v1.7.14) — every caller, including admins. Schema fields marked `sensitive: true`, or with `inputType: 'password'` (escape hatch: `sensitive: false`), never appear in bulk responses. Unset is `""`; set is the mask `********`. `GET`, `GET …/effective`, `GET` list, `POST`, `PUT`, and upsert all go through this layer. See [Sensitive fields](#sensitive-fields).
2. **`contextFilter`** — audience filter for non-secret fields (for example `smtpServer` for guests). For non-admin callers, paths in `contextFilter.withoutAuth` are still obfuscated with type preserved: strings → `********`, numbers → `9999`, via `CommonUtils.sanitizeObject()`. See [CommonUtils.sanitizeObject](#commonutilssanitizeobject) for use in site/plugin code.

#### Sensitive fields

Secrets in site config (`data.email.smtpPass`, `data.manifest.license.key`, and any `extendSchema()` field with `inputType: 'password'` or `sensitive: true`) follow one read/write contract for every API caller.

**Read (bulk):** `""` means unset; `********` means a value is stored. The real value is never in `GET /api/1/config`, list, effective, or create/update responses.

**Write (create / update / upsert):**

| Submitted value | Stored result |
|-----------------|---------------|
| Field omitted | Unchanged |
| `********` (the mask) | Treated as omitted — a form round-trip cannot overwrite the secret with the mask |
| `""` | Cleared |
| Any other string | Stored as submitted |

A value that is literally `********` cannot be stored in a sensitive field; treat that as a reserved presence marker.

**Internal reads:** Server code that must use a secret (SMTP, license checks) calls `ConfigModel.findById(id, true)` or `getEffectiveConfig(id, true)`. That raw document must never be sent to a client.

#### Reveal a configuration secret
Return one stored secret. Admin/root only. Writes a change-log entry with `action: "read"` (path only, never the value).

**Route:** `GET /api/1/config/:id/secret?path=email.smtpPass`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireAdminRole()`
**Authentication:** Required (Admin/Root roles only)

**Query Parameters:**
- `path` (required): Field path, `email.smtpPass` or `data.email.smtpPass`. Rejected unless the path is on the schema-derived sensitive list (`MISSING_PATH` / `INVALID_SECRET_PATH`).

**Examples:**
```bash
GET /api/1/config/_default/secret?path=email.smtpPass
GET /api/1/config/global/secret?path=data.manifest.license.key
```

**Response (200):**
```json
{
    "success": true,
    "data": {
        "path": "email.smtpPass",
        "value": "the-stored-password"
    },
    "message": "Secret retrieved",
    "elapsed": 8
}
```

The response is sent with `Cache-Control: no-store`. Application logs record the id and path only.

#### Create Configuration
Create a new configuration document.

**Route:** `POST /api/1/config`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireRole(['admin', 'root'])`
**Authentication:** Required (Admin/Root roles only)

**Request Body:**
```json
{
    "_id": "custom-config",
    "data": {
        "feature": {
            "enabled": true,
            "settings": {
                "maxItems": 100,
                "timeout": 30000
            }
        }
    }
}
```

**Response (201):**
```json
{
    "success": true,
    "message": "Config created successfully",
    "data": {
        "_id": "custom-config",
        "data": { ... },
        "createdAt": "2025-08-25T08:17:00.000Z",
        "updatedAt": "2025-08-25T08:17:00.000Z",
        "updatedBy": "admin",
        "docVersion": 1
    }
}
```

#### Update Configuration
Update an existing configuration document or default configuration.

**Route:** `PUT /api/1/config/_default` or `PUT /api/1/config/:id`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireRole(['admin', 'root'])`
**Authentication:** Required (Admin/Root roles only)

**Special Endpoint:**
- `PUT /api/1/config/_default` - Updates the default configuration document (resolves to configured default)

**Request Body:**
```json
{
    "data": {
        "email": {
            "adminEmail": "newadmin@example.com",
            "smtpServer": "smtp.example.com",
            "useTls": true
        }
    }
}
```

Sensitive fields follow the [write rules](#sensitive-fields): omit the field or send the mask to leave the stored secret unchanged; send `""` to clear it.

**Response (200):**
```json
{
    "success": true,
    "message": "Config updated successfully",
    "data": {
        "_id": "global",
        "data": { ... },
        "updatedAt": "2025-08-25T08:17:00.000Z",
        "updatedBy": "admin",
        "docVersion": 2
    }
}
```

#### Delete Configuration
Delete a configuration document.

**Route:** `DELETE /api/1/config/:id`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireRole(['admin', 'root'])`
**Authentication:** Required (Admin/Root roles only)

**Response (200):**
```json
{
    "success": true,
    "message": "Config deleted successfully"
}
```

### Config model (server-side, plugins/sites)

These methods are used by controllers, models, and plugins on the server. They are not REST endpoints.

#### Extending the config schema (tab scope)

Plugins and site code can add new **config tabs** (blocks under `data.*`) without editing framework files. Call `ConfigModel.extendSchema(extension)` from the controller's `static async initialize()` — the framework calls it at startup on every discovered plugin and site controller, before the config schema is computed. Each key in `extension` becomes a new block under `data` and a new tab in Admin → Site Configuration. Avoid block keys that conflict with framework blocks: `general`, `email`, `broadcast`, `manifest`.

```javascript
// Example: plugin adds a "Hello" tab
ConfigModel.extendSchema({
    helloWorldConfig: {
        _meta: { order: 5, tabLabel: 'Hello', description: 'Site-wide Hello settings.' },
        greetingMessage: { type: 'string', default: 'Hello!' },
        apiKey: { type: 'string', inputType: 'password', default: '' },
        showBadge: { type: 'boolean', default: true }
    }
});
```

- **When:** Call before `ConfigModel.initializeSchema()` runs — `static async initialize()` on a plugin or site controller satisfies this, since it runs before bootstrap finalizes the schema. See [Site Customization](site-customization.md#startup-code-static-async-initialize) for a site example.
- **Scope:** Tab-level only; each extension key becomes one block in `data` and one tab in the admin config UI.
- **Secrets:** Mark a field `inputType: 'password'` or `sensitive: true`. It is masked in every bulk API response, stripped from `siteConfig` in templates, and revealable only through `GET /api/1/config/:id/secret`. Server code that needs the stored value uses `ConfigModel.findById(id, true)` — never send that document to a client.

#### Effective roles (cached, sync)

Admin and assignable roles are read from the **default config document** and cached so controllers do not hit the database on every request. The cache is updated when the default config is loaded (e.g. at startup) and when the default config is updated via PUT.

- **`ConfigModel.getEffectiveAdminRoles()`**
  Returns an array of role codes that count as admin (e.g. `['admin', 'root']`). Used by `AuthController.requireAdminRole()`, admin routes, and any logic that checks “is this user an admin?”. Values are sorted; default when cache is empty: `['admin', 'root']`.

- **`ConfigModel.getEffectiveRoles()`**
  Returns an array of assignable role codes from site config (e.g. `['user', 'admin', 'root']`). Used for validation and role dropdowns. UserModel combines these with any plugin/site-extended roles. Values are sorted; default when cache is empty: `['admin', 'root', 'user']`.

Both methods are synchronous and return copies of the cached arrays. Do not use app.conf for admin or assignable roles; the config model is the single source of truth at runtime.

## 📊 Logging API

### Log Search Endpoint

#### Search Logs
Search and filter log entries with advanced query capabilities.

**Route:** `GET /api/1/log/search`
**Middleware:** `AuthController.requireAuthentication`, `AuthController.requireRole(['admin', 'root'])`
**Authentication:** Required (Admin/Root roles only)

**Query Parameters:**
- `level` (string): Log level filter (`error`, `warn`, `info`, `debug`)
- `message` (string): Text search with [Advanced Search Syntax](#advanced-search-syntax) support
- `createdAt` (string): Date range filter (YYYY, YYYY-MM, YYYY-MM-DD)
- `docType` (string): Document type filter (`config`, `user`, `log`)
- `action` (string): Action filter (`create`, `update`, `delete`, `read`)
- `createdBy` (string): User ID filter
- `limit` (number): Maximum results to return (default: 50, max: 1000)
- `sort` (string): Sort field with optional `-` prefix for descending (default: `-createdAt`)

**Search Syntax:** Log search supports the same [Advanced Search Syntax](#advanced-search-syntax) as User Search, including boolean operators (AND/OR/NOT), wildcards, and regex patterns.

**Pagination:** Same as User Search - supports cursor (default) and offset modes.
See [User Search](#search-users) for pagination parameter details.

**Example Requests:**
```bash
# Get error logs from the last month (cursor mode)
GET /api/1/log/search?level=error&createdAt=2025-01&limit=50

# Search for database-related messages (fuzzy)
GET /api/1/log/search?message=*database*

# Complex boolean search: (database AND error) OR timeout
GET /api/1/log/search?message=database;error,timeout

# Get configuration update logs, exclude automated updates
GET /api/1/log/search?docType=config&action=update&createdBy=!system

# Next page using cursor
GET /api/1/log/search?cursor=eyJ2IjoxLC4uLn0

# Offset-based pagination (opt-in)
GET /api/1/log/search?level=error&limit=50&offset=100
```

**Response (200):**
```json
{
    "success": true,
    "data": [
        {
            "_id": "66cb1234567890abcdef1234",
            "level": "error",
            "message": "Database connection failed",
            "data": {
                "docId": "global",
                "docType": "config",
                "action": "update",
                "changes": "email.adminEmail: admin@example.com → newadmin@example.com"
            },
            "createdAt": "2025-08-25T08:15:30.123Z",
            "createdBy": "admin",
            "docVersion": 1
        }
    ],
    "count": 50,
    "pagination": {
        "mode": "cursor",
        "total": 150,
        "limit": 50,
        "hasMore": true,
        "nextCursor": "eyJ2IjoxLCJxIjp7fSwic....",
        "prevCursor": null
    }
}
```

Stdout application logs use `LogController.logRequest` / `logInfo` / `logWarning` / `logError` (always printed) and `logDebug` (printed only when the area is enabled). A line that records a user-facing action with its outcome is `logInfo`; anything that fires more than once per request per method is `logDebug`. Guard expensive debug strings with `LogController.debugEnabled('myController')`. See [Server Logging](logging.md).

### Debug Areas

Live, ephemeral per-area toggle for `logDebug`. Admin only. The same state is shown on `/admin/logs.shtml`. `app.conf` `controller.log.debug` is the boot default; this API is a temporary override that expires after `controller.log.debugTtl` minutes (default 30). Clearing the set or restarting restores the boot default.

#### Get Debug Areas

**Route:** `GET /api/1/log/debug`
**Middleware:** `AuthController.requireAdminRole()`
**Authentication:** Required (admin)

**Response (200):**
```json
{
    "success": true,
    "data": {
        "areas": ["websocket"],
        "expiresAt": 1726870000000,
        "ttlMinutes": 30,
        "registry": [
            {
                "area": "websocket",
                "source": "framework",
                "label": "websocket",
                "suppressed": 12
            }
        ]
    }
}
```

#### Set Debug Areas

**Route:** `PUT /api/1/log/debug`
**Middleware:** `AuthController.requireAdminRole()`
**Authentication:** Required (admin)

**Body:**
```json
{
    "areas": ["websocket", "redis-manager"],
    "ttlMinutes": 30
}
```

`areas` accepts an array of tags, `true` / `"*"` (all), `false` / `[]` (none), or a comma-separated string. Matching is a prefix test: `redis` matches `redis-manager.cacheSet`. The override is cluster-wide when Redis is available.

**Response (200):** same shape as `GET /api/1/log/debug`.

## 📄 Markdown Documentation API

### Markdown Endpoints

#### List Markdown Files
List all markdown files in a namespace with hierarchical structure.

**Route:** `GET /api/1/markdown/:namespace/`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Parameters:**
- `namespace` (path): Documentation namespace (e.g., "jpulse", "docs", "help")

**Response (200):**
```json
{
    "success": true,
    "files": [
        {
            "path": "README.md",
            "name": "README.md",
            "title": "jPulse",
            "isDirectory": true,
            "files": [
                {
                    "path": "getting-started.md",
                    "name": "getting-started.md",
                    "title": "Getting Started",
                    "isDirectory": false
                },
                {
                    "path": "dev/README.md",
                    "name": "README.md",
                    "title": "Dev",
                    "isDirectory": true,
                    "files": [
                        {
                            "path": "dev/architecture.md",
                            "name": "architecture.md",
                            "title": "Architecture",
                            "isDirectory": false
                        }
                    ]
                }
            ]
        }
    ]
}
```

#### Get Markdown File Content
Retrieve the content of a specific markdown file.

**Route:** `GET /api/1/markdown/:namespace/:path`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Parameters:**
- `namespace` (path): Documentation namespace
- `path` (path): File path within namespace (e.g., "dev/architecture.md")

**Response (200):**
```json
{
    "success": true,
    "content": "# Architecture\n\nThis document describes...",
    "path": "dev/architecture.md",
    "options": { "math": true }
}
```

`options` is present only when the namespace `.markdown` file sets an option in its `[options]` section (currently `math = true`, which makes the docs viewer render LaTeX with KaTeX). It is omitted otherwise.

**Error Responses:**
- **400**: Namespace required
- **404**: Namespace not found or file not found
- **500**: Internal server error

### Namespace Resolution
The markdown API follows the site override pattern for namespace resolution:

1. **Site Override**: `site/webapp/static/assets/:namespace/`
2. **Framework Default**: `webapp/static/assets/:namespace/`

### File Filtering (.markdown)
The API respects `.markdown` configuration files in namespace roots to control publishing, ordering, and titles:

**Configuration File Location:** `:namespace/.markdown`

**Sections:**
- **`[publish-list]`**: Define custom order and titles for important docs
- **`[ignore]`**: Exclude files/directories from publication (gitignore-like patterns)
- **`[title-case-fix]`**: Fix auto-generated titles (e.g., "Api" → "API")
- **`[options]`**: Collection options, one `key = value` per line (`math = true` turns on LaTeX math)

**Ignore Patterns** (in `[ignore]` section):
- **Exact files**: `temp.md`
- **Wildcard patterns**: `*.backup.md`, `draft-*.md`
- **Directory patterns**: `dev/design/` (excludes entire directory)
- **Whitelist mode**: Use `*` to only publish files in `[publish-list]`
- **Comments**: Lines starting with `#`

**Example .markdown:**
```ini
[publish-list]
README.md           Welcome
getting-started.md  Getting Started
faq.md

[ignore]
# Ignore temporary development files
dev/tmp.md

# Ignore working directory with all contents
dev/design/

# Ignore backup markdown files
*.backup.md

[title-case-fix]
Api             API
CHANGELOG       Version History
```

**Precedence**: `[ignore]` takes precedence over `[publish-list]` - ignored files are excluded even if listed in `[publish-list]`.

For complete documentation, see [Markdown Documentation](markdown-docs.md#configuration-file-markdown).

### File Structure
The API returns a hierarchical structure where:
- **Root README.md** becomes the container for all other files
- **Directory READMEs** are merged up to represent their directories
- **Files are sorted** with regular files first, then directories
- **Titles are generated** from filenames with proper capitalization

### Caching
- **Directory listings** are cached when `appConfig.controller.markdown.cache` is enabled
- **File contents** are cached with timestamp tracking for invalidation
- **Cache invalidation** requires application restart (manual as designed)

### Example Requests
```bash
# List all files in jpulse namespace
GET /api/1/markdown/jpulse-docs/

# Get specific documentation file
GET /api/1/markdown/jpulse-docs/dev/architecture.md

# List files in a site's custom documentation namespace
GET /api/1/markdown/docs/
```

## 🔧 Handlebars Template Processing API

### Handlebars Expansion Endpoint

#### Expand Handlebars Template
Expand Handlebars expressions in text with server-side context and optional custom context.

**Route:** `POST /api/1/handlebar/expand`
**Middleware:** None (public endpoint)
**Authentication:** Not required (but context filtering applies based on authentication status)

**Note:** POST is used instead of GET because:
- Templates can be long (exceeding URL length limits)
- Context data can be complex nested objects (better suited for JSON body)
- Common pattern for transformation/action endpoints that don't modify server state

**Request Body:**
```json
{
    "text": "Hello {{user.firstName}}! Welcome to {{app.site.name}}.",
    "context": {
        "custom": "value"
    }
}
```

**Request Parameters:**
- `text` (string, required): Template text containing Handlebars expressions (e.g., `{{user.firstName}}`)
- `context` (object, optional): Additional context data that augments the internal server context

**Success Response (200):**
```json
{
    "success": true,
    "text": "Hello John! Welcome to My Site."
}
```

**Error Responses:**
- **400**: Missing or invalid `text` parameter
- **500**: Internal server error during template processing

**Context Available:**
The endpoint automatically provides server-side context including:
- `user` - Current user information (filtered based on authentication)
- `app` - Application metadata (jPulse and site info)
- `config` - Site configuration from MongoDB
- `appConfig` - Application configuration (filtered based on authentication)
- `url` - Current request URL information
- `i18n` - Internationalization translations — `{{i18n.path.to.leaf}}` resolves to a string; `{{i18n.path.to.subtree}}` resolves to a JSON literal of the whole subtree (v1.6.42+, see [Handlebars Reference — Subtree Embedding](handlebars.md#subtree-embedding-v1642))

**Custom Context:**
The optional `context` parameter augments the internal context. For example:
```json
{
    "text": "Hello {{user.firstName}}! Your order {{order.id}} is ready.",
    "context": {
        "order": {
            "id": "ORD-12345",
            "status": "shipped"
        }
    }
}
```

**Use Cases:**
- Client-side dynamic content generation with server context
- Email template preview in admin interfaces
- Real-time template expansion for user-generated content
- Testing Handlebars expressions without page reload

**Example Usage:**
```javascript
// Expand template with user context
const result = await jPulse.api.post('/api/1/handlebar/expand', {
    text: 'Welcome back, {{user.firstName}}! You have {{notificationCount}} new messages.',
    context: {
        notificationCount: 5
    }
});

if (result.success) {
    document.getElementById('welcome-message').innerHTML = result.text;
    // Output: "Welcome back, John! You have 5 new messages."
}
```

**Security Note:**
- Context is automatically filtered based on authentication status
- Sensitive configuration paths are removed for unauthenticated users
- See `appConfig.controller.handlebar.contextFilter` for filtering rules

### Load Components (Server-Side) {#load-components-server-side}

Load a template from the asset path and return registered components as a nested object. Does not render the template; only components are expanded and returned. Use for email templates, multi-language content, or any structured content in a single file.

**Method:** `HandlebarController.loadComponents(req, assetPath, context = {})`

**Parameters:**
- `req` (object): Express request (for context and logging).
- `assetPath` (string): Path relative to `webapp/static/` (e.g. `assets/email/welcome.tmpl`). Resolved with `PathResolver.resolveAsset(assetPath)`.
- `context` (object, optional): Additional Handlebars context (default `{}`).

**Returns:** `Promise<{ success: boolean, error?: string, components: object }>`
- On success: `{ success: true, components: { ... } }`. Component names with dots (e.g. `email.subject`) become nested keys.
- On error: `{ success: false, error: string, components: {} }`. Errors are logged; the method never throws.

**Example:**
```javascript
const result = await HandlebarController.loadComponents(
    req, 'assets/contact/email.tmpl', { name, email, message, inquiryType }
);
if (!result.success) {
    LogController.logError(req, 'contact.send', result.error);
    return;
}
const { components } = result;
await EmailController.send({
    to: adminEmail,
    subject: components.email.subject,
    text: components.email.text,
    html: components.email.html
});
```

**Related:** [Template Reference - Load Components](template-reference.md#load-components-server-side) (template format and use cases).

## 📧 Email API

### Email Sending Endpoint

#### Send Email
Send email from client-side code. Requires authentication.

**Route:** `POST /api/1/email/send`
**Middleware:** `AuthController.requireAuthentication`
**Authentication:** Required (logged-in users only)

**Request Body:**
```json
{
    "to": "recipient@example.com",
    "subject": "Email subject",
    "message": "Plain text message body",
    "html": "<p>Optional HTML body</p>",
    "emailConfig": {
        "smtpServer": "smtp.gmail.com",
        "smtpPort": 587,
        "smtpUser": "test@gmail.com",
        "smtpPass": "password",
        "useTls": true,
        "adminEmail": "test@gmail.com",
        "adminName": "Test"
    }
}
```

**Note:** `emailConfig` is optional and only used for testing. If provided, it overrides the saved configuration temporarily. If `smtpPass` is omitted, empty, or the sensitive-field mask (`********`), the send uses the stored SMTP password.

**Response (Success - 200):**
```json
{
    "success": true,
    "messageId": "message-id-from-smtp-server"
}
```

**Response (Error - 400):**
```json
{
    "success": false,
    "error": "Missing required fields",
    "code": "MISSING_FIELDS"
}
```

**Response (Error - 401):**
```json
{
    "success": false,
    "error": "Authentication required",
    "code": "UNAUTHORIZED"
}
```

**Response (Error - 500):**
```json
{
    "success": false,
    "error": "Failed to send email",
    "code": "EMAIL_SEND_FAILED",
    "details": "SMTP connection error details"
}
```

**Error Codes:**
- `UNAUTHORIZED` - Authentication required
- `MISSING_FIELDS` - Missing required fields (to, subject, message)
- `INVALID_EMAIL` - Invalid recipient email format
- `EMAIL_NOT_CONFIGURED` - Email service not configured
- `EMAIL_SEND_FAILED` - SMTP send failure

**Example Request:**
```javascript
// Client-side usage
const result = await jPulse.api.post('/api/1/email/send', {
    to: 'colleague@company.com',
    subject: 'Check out this page',
    message: 'I found something interesting...'
});

if (result.success) {
    jPulse.UI.toast.success('Email sent successfully!');
} else {
    jPulse.UI.toast.error(result.error || 'Failed to send email');
}
```

**Security Notes:**
- All email sends are logged with username and IP address
- Input validation ensures valid email format
- Rate limiting deferred to future enhancement (v2)
- Test email functionality available in admin UI (`/admin/config`)

**Related Documentation:**
- **[Sending Email Guide](sending-email.md)** - Complete email configuration and usage guide
- **[Server-Side Email](sending-email.md#server-side-usage)** - EmailController utility methods

## 🏥 System Health and Metrics API

### Health Check Endpoint

#### Get System Health
Get application health status and basic information.

**Route:** `GET /api/1/health/status`
**Middleware:** None (public endpoint)
**Authentication:** Not required

**Response (200):**
```json
{
    "success": true,
    "status": "ok",
    "data": {
        "version": "0.9.6",
        "release": "2025-10-10",
        "uptime": 3600,
        "environment": "development",
        "database": "connected",
        "timestamp": "2025-10-10T21:30:00.000Z"
    }
}
```

**Health Status Values:**
- `ok` - All systems operational
- `degraded` - Some non-critical issues
- `error` - Critical system issues

### Metrics Endpoint

#### Get System Metrics
Get comprehensive system metrics with role-based access control.

**Route:** `GET /api/1/health/metrics`
**Middleware:** None (public endpoint with role-based response)
**Authentication:** Optional (affects response detail level)

**Guest/Regular User Response (200):**
```json
{
    "success": true,
    "data": {
        "status": "ok",
        "version": "0.9.6",
        "release": "2025-10-10",
        "uptime": 3600,
        "uptimeFormatted": "1h 0m 0s",
        "environment": "development",
        "database": {
            "status": "connected",
            "name": "jp-dev"
        },
        "memory": {
            "used": 45,
            "total": 128
        },
        "timestamp": "2025-10-10T21:30:00.000Z"
    }
}
```

**Admin User Response (200):**
```json
{
    "success": true,
    "data": {
        "status": "ok",
        "version": "0.9.6",
        "release": "2025-10-10",
        "uptime": 3600,
        "uptimeFormatted": "1h 0m 0s",
        "environment": "development",
        "database": {
            "status": "connected",
            "name": "jp-dev"
        },
        "memory": {
            "used": 45,
            "total": 128
        },
        "system": {
            "platform": "darwin",
            "arch": "x64",
            "nodeVersion": "v18.17.0",
            "cpus": 8,
            "hostname": "server-01",
            "loadAverage": [0.5, 0.4, 0.3],
            "freeMemory": 2048,
            "totalMemory": 8192
        },
        "websockets": {
            "uptime": 3600000,
            "totalMessages": 1500,
            "namespaces": 3,
            "activeConnections": 12
        },
        "process": {
            "pid": 12345,
            "ppid": 1,
            "memoryUsage": {
                "rss": 67108864,
                "heapTotal": 33554432,
                "heapUsed": 16777216,
                "external": 1048576,
                "arrayBuffers": 524288
            },
            "resourceUsage": {
                "userCPUTime": 123456,
                "systemCPUTime": 78910
            }
        },
        "deployment": {
            "mode": "development",
            "config": {
                "name": "Development Environment",
                "db": "jp-dev"
            }
        },
        "timestamp": "2025-10-10T21:30:00.000Z"
    }
}
```

**Component Metrics (Admin Only, v1.3.13+):**
The metrics endpoint includes a `components` object with standardized metrics from all framework components:

```json
{
    "success": true,
    "data": {
        "statistics": {
            "components": {
                "cache": {
                    "stats": {
                        "totalCaches": 3,
                        "totalFilesCached": 4,
                        "totalDirectoriesCached": 0
                    }
                },
                "email": {
                    "stats": {
                        "configured": true,
                        "sentLast24h": 42,
                        "failedLast24h": 2
                    }
                },
                "log": {
                    "stats": {
                        "entriesLast24h": 150,
                        "docsCreated24h": 25,
                        "docsUpdated24h": 30,
                        "docsDeleted24h": 5
                    }
                }
            }
        },
        "servers": [
            {
                "instances": [
                    {
                        "components": {
                            "cache": {
                                "component": "CacheManager",
                                "status": "ok",
                                "initialized": true,
                                "stats": { ... },
                                "elapsed": 5
                            }
                        }
                    }
                ]
            }
        ]
    }
}
```

**Component Metrics Structure:**
- `component` (string) - Component display name
- `status` (string) - Component status: `'ok'`, `'error'`, `'warning'`
- `initialized` (boolean) - Whether component is initialized
- `stats` (object) - Component-specific statistics
- `meta` (object) - Metadata for aggregation, visualization, sanitization
- `timestamp` (string) - ISO timestamp of metrics collection
- `elapsed` (number) - Execution time in milliseconds (per-instance only)

**Component Metrics Features:**
- **Aggregation**: Cluster-wide aggregation with field-level rules (`sum`, `avg`, `max`, `min`, `first`, `count`)
- **Global Fields**: Database-backed stats marked as `global: true` (same across instances)
- **Sanitization**: Sensitive fields automatically sanitized for non-admin users
- **Visualization Control**: Fields with `visualize: false` hidden from UI but available in API
- **Time-Based Counters**: Activity tracking with rolling windows (last hour, last 24h, total)

**Memory Values:**
- All memory values are in megabytes (MB)
- `memory.used` and `memory.total` refer to Node.js heap memory
- `system.freeMemory` and `system.totalMemory` refer to system RAM

**Admin Status Page:**
- Human-readable status dashboard available at `/admin/status.shtml`
- Requires admin authentication
- Provides visual indicators and real-time system information
- Includes WebSocket namespace details and performance metrics

## 🗄️ Cache API

> **Complete Guide:** See [Cache Infrastructure](cache-infrastructure.md) for comprehensive documentation, patterns, and best practices.

jPulse provides two independent cache systems:
1. **File Cache** - Framework-managed (templates, i18n, markdown)
2. **Redis Cache** - Developer-controlled (application data)

### File Cache API

Admin-only endpoints for managing framework asset caches.

#### Refresh All Caches

```http
POST /api/1/cache/refresh/all
```

Refreshes all cache types (view templates, i18n translations, markdown documentation).

**Authentication:** Required (admin/root roles)

**Response:**
```json
{
    "success": true,
    "message": "All caches refreshed successfully"
}
```

#### Refresh View Templates

```http
POST /api/1/cache/refresh/view
```

Refreshes only view template cache (`.shtml` files).

**Authentication:** Required (admin/root roles)

#### Refresh i18n Translations

```http
POST /api/1/cache/refresh/i18n
```

Refreshes only i18n translation cache (`.conf` files).

**Authentication:** Required (admin/root roles)

#### Refresh Markdown Documentation

```http
POST /api/1/cache/refresh/markdown
```

Refreshes only markdown documentation cache (`.md` files).

**Authentication:** Required (admin/root roles)

#### Get Cache Statistics

```http
GET /api/1/cache/stats
```

Returns file cache statistics.

**Authentication:** Required (admin/root roles)

**Response:**
```json
{
    "success": true,
    "data": {
        "view": {
            "cached": 42,
            "served": 1250
        },
        "i18n": {
            "cached": 8,
            "languages": ["en", "de", "es", "fr"]
        },
        "markdown": {
            "cached": 35,
            "directories": 3
        }
    }
}
```

---

### Redis Cache API

User-scoped cache for application data. All endpoints require authentication and automatically scope to the authenticated user.

> **Server-Side Usage:** Controllers and models should use `RedisManager` methods directly. See [Cache Infrastructure](cache-infrastructure.md) for server-side API.

#### Set Cache Value

```http
POST /api/1/app-cluster/cache/set
```

Sets a cache value with optional TTL (time-to-live).

**Authentication:** Required (any authenticated user)

**Request Body:**
```json
{
    "category": "user-preferences",
    "key": "theme",
    "value": "dark",
    "ttl": 3600
}
```

**Parameters:**
- `category` (string, required) - Logical grouping (e.g., `'user-preferences'`, `'dashboard'`)
- `key` (string, required) - Unique identifier within category
- `value` (string, required) - Value to store (for objects, use `JSON.stringify()`)
- `ttl` (number, optional) - Time-to-live in seconds (default: no expiration)

**Response:**
```json
{
    "success": true,
    "message": "Cache value set successfully"
}
```

**Key Format:** Internally stored as `{userId}:{category}:{key}` for user isolation.

#### Get Cache Value

```http
POST /api/1/app-cluster/cache/get
```

Retrieves a cached value.

**Authentication:** Required (any authenticated user)

**Request Body:**
```json
{
    "category": "user-preferences",
    "key": "theme"
}
```

**Response (value found):**
```json
{
    "success": true,
    "data": {
        "value": "dark"
    }
}
```

**Response (cache miss):**
```json
{
    "success": true,
    "data": {
        "value": null
    }
}
```

#### Delete Cache Value

```http
POST /api/1/app-cluster/cache/delete
```

Deletes a cached value.

**Authentication:** Required (any authenticated user)

**Request Body:**
```json
{
    "category": "user-preferences",
    "key": "theme"
}
```

**Response:**
```json
{
    "success": true,
    "message": "Cache value deleted successfully"
}
```

---

### Server-Side Redis Cache Methods

For use in controllers and models. Import `RedisManager` from `../utils/redis-manager.js`.

```javascript
import RedisManager from '../utils/redis-manager.js';

// Always check availability first
if (!RedisManager.isAvailable) {
    // Handle gracefully - cache unavailable
}

// Simple value operations
await RedisManager.cacheSet(category, key, value, ttl);
const value = await RedisManager.cacheGet(category, key);  // Returns null if not found
await RedisManager.cacheDel(category, key);

// Object operations (automatic JSON serialization)
await RedisManager.cacheSetObject(category, key, object, ttl);
const object = await RedisManager.cacheGetObject(category, key);  // Returns null if not found

// Counter operations
const newValue = await RedisManager.cacheIncr(category, key, ttl);  // Increments and returns new value

// Pattern-based deletion
await RedisManager.cacheDelPattern(category, pattern);  // e.g., pattern = 'user:*'

// Get by pattern (returns array; empty when Redis unavailable or no match)
const values = await RedisManager.cacheGetByPattern(category, pattern);  // string[]
const objects = await RedisManager.cacheGetObjectsByPattern(category, pattern);  // Object[]

// Rate limiting
const result = await RedisManager.cacheCheckRateLimit(category, identifier, maxRequests, windowSeconds);
// Returns: { allowed, current, limit, remaining, retryAfter }

// Distributed locks (multi-instance coordination; no REST proxy — server-side only)
// await RedisManager.cacheLockAcquire(lockPath, resourceKey, instanceId, ttlSeconds);
// await RedisManager.cacheLockRelease(lockPath, resourceKey, instanceId);
```

**Distributed locks:** See [Cache Infrastructure — Distributed locks](cache-infrastructure.md#distributed-locks-v1638) for full behavior, graceful degradation, metrics (`stats.cache.locks`), and examples.

**Key Naming Convention:**
- Category: `'controller:name'`, `'model:name'`, or `'feature:name'`
- Key: Descriptive identifier (e.g., `'last_run'`, `'user:123:prefs'`)
- Full Redis key: `category:key` (e.g., `'controller:health:last_run'`)

**See:** [Cache Infrastructure - Server-Side API](cache-infrastructure.md#redis-cache-api---server-side) for complete documentation and patterns.

## URL Fetch

Server-side helper for a URL that a user, a saved configuration, or any other untrusted input chose. Resolves, never rejects.

```js
const fetched = await UrlFetch.fetch(url, { as: 'json', allowedHosts: ['api.example.com'], req });
if (!fetched.success) {
    return CommonUtils.sendError(req, res, 400, fetched.error, fetched.code, fetched.details);
}
```

On `global` after bootstrap (`webapp/utils/url-fetch.js`). Callers may only narrow `utils.urlFetch`. Full contract, codes, and the SSRF guard: [URL Fetch](url-fetch.md).

## 🪝 Hook Catalog API

Read-only introspection of hook definitions, handlers, and the boot audit. Admin-only. See [Hooks](hooks.md) for the definition API (`static hookDefinitions`, `static hooks`).

#### List hooks

**Route:** `GET /api/1/hook`
**Middleware:** `AuthController.requireAdminRole()`
**Query:** `owner`, `stability`, `hasHandlers` (`true`/`false`)

**Success Response (200):**
```json
{
    "success": true,
    "data": {
        "hooks": [
            {
                "name": "onAuthBeforeLogin",
                "defined": true,
                "active": true,
                "definition": { "owner": "framework", "mode": "execute", "onError": "continue" },
                "handlers": [{ "plugin": "auth-oauth", "priority": 100 }],
                "unverified": false
            }
        ],
        "audit": { "defined": 15, "handlers": 4, "findings": [] }
    }
}
```

#### Get one hook

**Route:** `GET /api/1/hook/:name`
**Middleware:** `AuthController.requireAdminRole()`

Returns the same merged object as one element of the list. **404** `HOOK_NOT_FOUND` when the name has no definition and no handlers.

## 📝 Error Handling

### Standard Error Response Format
```json
{
    "success": false,
    "error": "Detailed error message",
    "code": "ERROR_CODE",
    "details": {
        "field": "validation error details"
    }
}
```

### Common Error Codes
- `MISSING_ID` - Required ID parameter not provided
- `NOT_FOUND` - Requested resource not found
- `VALIDATION_ERROR` - Request data validation failed
- `UNAUTHORIZED` - Authentication required
- `FORBIDDEN` - Insufficient permissions
- `INTERNAL_ERROR` - Server-side error occurred

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `500` - Internal Server Error

### Smart Error Handling
The framework uses `CommonUtils.sendError()` for intelligent error responses:

**API requests (`/api/*`) get JSON responses:**
```json
{
    "success": false,
    "error": "Authentication required",
    "code": "UNAUTHORIZED",
    "path": "/api/1/user/profile"
}
```

**Web requests render error pages directly without redirecting:**
- Original URL is preserved
- Error details available via template variables

### CommonUtils.sanitizeObject

Server-side utility to sanitize an object by applying path patterns to a deep clone; sensitive leaves are obfuscated or removed. Obfuscation preserves type (string→stringPlaceholder, number→numberPlaceholder, boolean→false, null→null, object→{}, array→[]). Used by the framework for config responses and change logs. Available for site/plugin code in `webapp/utils/common.js`.

**Signature:**
```javascript
CommonUtils.sanitizeObject(obj, pathPatterns, options)
```

**Parameters:**
- `obj` (object) – Plain object to sanitize (not mutated).
- `pathPatterns` (string[]) – Dot-notation paths, e.g. `['data.email.smtp*', 'data.email.*pass', 'data.manifest.license.key']`.
- `options` (object, optional):
  - `mode` – `'obfuscate'` (default): set matched leaves to type-preserving placeholder; `'remove'`: delete matched keys.
  - `stringPlaceholder` – Value when obfuscated leaf is a string (default: `'********'`).
  - `numberPlaceholder` – Value when obfuscated leaf is a number (default: `9999`).

**Path rules:** Last segment may be a wildcard: `prefix*` (e.g. `smtp*`), `*suffix` (e.g. `*pass`), or an exact key. Matching is case-insensitive.

**Returns:** Deep clone of `obj` with patterns applied; original is unchanged.

**Example:**
```javascript
import CommonUtils from '../utils/common.js';

const doc = { data: { email: { smtpUser: 'u', smtpPort: 587, smtpPass: 'secret' } } };
const safe = CommonUtils.sanitizeObject(doc, ['data.email.smtp*', 'data.email.*pass']);
// safe.data.email.smtpUser === '********', safe.data.email.smtpPort === 9999, safe.data.email.smtpPass === '********'
// doc is unchanged
```

### CommonUtils.deepMerge

Server-side utility to recursively merge two or more configuration objects. Objects are merged key-by-key; later arguments take precedence. Arrays are **replaced** by default. Use the `{ $concat: [...] }` directive to append to an existing array instead. Available in `webapp/utils/common.js`.

**Signature:**
```javascript
CommonUtils.deepMerge(...objects)
```

**Parameters:**
- `...objects` – One or more plain objects to merge. Later objects override earlier ones. Non-object arguments are ignored.

**Returns:** A new merged object. No input is mutated.

**Array replace (default):**
```javascript
import CommonUtils from '../utils/common.js';

const base     = { roles: ['user'], level: 1 };
const override = { roles: ['admin'] };
CommonUtils.deepMerge(base, override);
// → { roles: ['admin'], level: 1 }
```

**Array append with `{ $concat: [...] }` directive:**
```javascript
const base     = { roles: ['user'], level: 1 };
const override = { roles: { $concat: ['editor'] } };
CommonUtils.deepMerge(base, override);
// → { roles: ['user', 'editor'], level: 1 }
```

**Deep object merge:**
```javascript
const base     = { db: { host: 'localhost', port: 5432, ssl: false } };
const override = { db: { host: 'prod.db', ssl: true } };
CommonUtils.deepMerge(base, override);
// → { db: { host: 'prod.db', port: 5432, ssl: true } }
```

**Notes:**
- `{ $concat: [...] }` must have exactly one key (`$concat`) whose value is an array; otherwise an error is thrown.
- If the target key does not yet exist, `$concat` creates the array from scratch.
- If the target key exists but is not an array, an error is thrown.
- Circular references are detected and skipped safely.

See also [site-customization.md — Appending to Framework Arrays](site-customization.md) for the `$concat` pattern in `site/webapp/app.conf`.

## 🚀 Usage Examples

### Configuration Management Workflow
```bash
# 1. Get current configuration
curl -X GET http://localhost:8080/api/1/config/global \
  -H "Cookie: connect.sid=your-session-cookie"

# 2. Update email settings
curl -X PUT http://localhost:8080/api/1/config/global \
  -H "Content-Type: application/json" \
  -H "Cookie: connect.sid=your-session-cookie" \
  -d '{"data": {"email": {"adminEmail": "admin@newdomain.com"}}}'

# 3. Verify the update
curl -X GET http://localhost:8080/api/1/config/global \
  -H "Cookie: connect.sid=your-session-cookie"
```

### User Management Workflow
```bash
# 1. Login to get session
curl -X POST http://localhost:8080/api/1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier": "admin", "password": "password"}' \
  -c cookies.txt

# 2. Search for users
curl -X GET "http://localhost:8080/api/1/user/search?status=active&limit=10" \
  -b cookies.txt

# 3. Update user profile
curl -X PUT http://localhost:8080/api/1/user/profile \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"preferences": {"language": "de", "theme": "dark"}}'
```

### Log Analysis Workflow
```bash
# 1. Check for recent errors
curl "http://localhost:8080/api/1/log/search?level=error&limit=10" \
  -b cookies.txt

# 2. Search for specific issues
curl "http://localhost:8080/api/1/log/search?message=database*&createdAt=2025-09" \
  -b cookies.txt

# 3. Get configuration change history
curl "http://localhost:8080/api/1/log/search?docType=config&action=update" \
  -b cookies.txt
```

## 📚 Data Schemas

### User Schema
```javascript
{
    _id: ObjectId,              // MongoDB ObjectId
    username: String,           // Unique login identifier
    email: String,              // Unique email address (validated)
    passwordHash: String,       // bcrypt hashed password (never returned in API)
    hasLocalPassword: Boolean,  // false if set by an external-auth plugin (JIT-created,
                                // no usable local password); default true, absent reads as true
    profile: {
        firstName: String,      // Required
        lastName: String,       // Required
        nickName: String,       // Optional display name
        avatar: String          // Avatar URL or path
    },
    roles: [String],           // ['guest', 'user', 'admin', 'root']
    preferences: {
        language: String,       // Default: 'en'
        theme: String          // 'light' or 'dark', default: 'light'
    },
    status: String,            // 'active', 'inactive', 'pending', 'suspended'
    lastLogin: Date,           // Last successful login timestamp
    loginCount: Number,        // Total number of successful logins
    createdAt: Date,           // Auto-generated creation timestamp
    updatedAt: Date,           // Auto-updated modification timestamp
    updatedBy: String,         // User ID who made the last change
    docVersion: Number,        // Document version for schema migrations
    saveCount: Number          // Auto-incrementing save counter
}
```

### Configuration Schema
```javascript
{
    _id: String,        // Unique identifier
    data: {             // Configuration object (schema extensible via ConfigModel.extendSchema)
        general: {      // roles and adminRoles (Admin → Site Configuration → General)
            roles: Array,      // Assignable role codes, e.g. ['user', 'admin', 'root']
            adminRoles: Array  // Admin role codes, e.g. ['admin', 'root']
        },
        email: {
            adminEmail: String,
            adminName: String,
            smtpServer: String,
            smtpUser: String,
            smtpPass: String,
            useTls: Boolean
        },
        messages: {
            broadcast: String
        }
        // ... manifest, and plugin/site-added blocks (one tab per block)
    },
    createdAt: Date,    // Auto-generated
    updatedAt: Date,    // Auto-updated
    updatedBy: String,  // User ID who made the change
    docVersion: Number  // Version counter
}
```

### Log Entry Schema
```javascript
{
    _id: ObjectId,      // MongoDB ObjectId
    level: String,      // 'error', 'warn', 'info', 'debug'
    message: String,    // Log message
    data: {             // Additional log data
        docId: String|ObjectId,  // Related document ID
        docType: String,         // 'config', 'user', 'log'
        action: String,          // 'create', 'update', 'delete', 'read'
        changes: String          // Description of changes made
    },
    createdAt: Date,    // Auto-generated timestamp
    createdBy: String,  // User ID who triggered the log
    docVersion: Number  // Version number
}
```

---

**jPulse Framework REST API** - Secure, scalable, and enterprise-ready. 🚀
