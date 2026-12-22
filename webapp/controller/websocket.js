/**
 * @name            jPulse Framework / WebApp / Controller / WebSocket
 * @tagline         WebSocket Controller for Real-Time Communication
 * @description     Manages WebSocket namespaces, client connections, and provides admin stats
 * @file            webapp/controller/websocket.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Devin, SWE-2.1
 */

import { WebSocketServer as WSServer } from 'ws';
import AuthController from './auth.js';
import ConfigModel from '../model/config.js';

// Access global utilities
const LogController = global.LogController;
const CommonUtils = global.CommonUtils;
const ViewController = global.ViewController;

/** W-155: default context when none supplied (system / no user) */
const DEFAULT_CTX = { username: '_system', ip: '0.0.0.0', roles: [], firstName: '', lastName: '', initials: '', params: {} };

/**
 * WebSocket namespace instance (W-154/W-155). Create via WebSocketController.createNamespace(path, options).
 * Handlers receive a single conn object: onConnect(conn), onMessage(conn), onDisconnect(conn).
 * W-155: conn = { clientId, ctx } for onConnect/onDisconnect; onMessage also has conn.message.
 * ctx = { username, ip, roles, firstName, lastName, initials, params }.
 */
class WebSocketNamespace {
    constructor(path, options = {}) {
        this.path = path;
        this.requireAuth = options.requireAuth || false;
        this.requireRoles = options.requireRoles || [];
        this.onCreate = options.onCreate || null; // W-155: onCreate hook for dynamic namespaces
        // W-208: per-namespace message limits (per-field fallback to global config)
        this.messageLimits = options.messageLimits || null;
        this._onConnect = null;
        this._onMessage = null;
        this._onDisconnect = null;
        this.clients = new Map();
        this.stats = {
            totalMessages: 0,
            messagesPerHour: 0,
            lastActivity: Date.now(),
            messageTimestamps: [],
            dropped: { oversize: 0, rateLimit: 0, invalid: 0 }
        };
    }

    onConnect(fn) {
        this._onConnect = fn;
        return this;
    }

    onMessage(fn) {
        this._onMessage = fn;
        return this;
    }

    onDisconnect(fn) {
        this._onDisconnect = fn;
        return this;
    }

    broadcast(data, ctx = null) {
        return WebSocketController.broadcast(this.path, data, ctx);
    }

    sendToClient(clientId, data, ctx = null) {
        return WebSocketController.sendToClient(clientId, this.path, data, ctx);
    }

    getStats() {
        return WebSocketController._getNamespaceStats(this.path);
    }

    /**
     * W-155: Remove this namespace if it has no connected clients
     * @returns {boolean} True if namespace was removed, false if it still has clients
     */
    removeIfEmpty() {
        return WebSocketController.removeNamespace(this.path, { removeIfEmpty: true });
    }
}

/**
 * WebSocket Controller - Enterprise-grade WebSocket infrastructure
 *
 * Features:
 * - Namespace-based isolation (enforces /api/1/ws/* prefix)
 * - Optional authentication/authorization per namespace
 * - Bidirectional ping/pong with auto-reconnect
 * - Statistics tracking and admin monitoring
 * - Activity logging (ephemeral, last 100 messages)
 * - Standard API message format
 *
 * Usage (W-154):
 *   const ns = WebSocketController.createNamespace('/api/1/ws/my-app', { requireAuth: false });
 *   ns.onConnect((conn) => {}).onMessage((conn) => {}).onDisconnect((conn) => {});
 *   ns.broadcast(data); ns.sendToClient(clientId, data);
 *
 * Message payload convention: use { type, data } for event payloads (data = event-specific body).
 * Client-side (in view):
 *   const ws = jPulse.ws.connect('/api/1/ws/my-app')
 *     .onMessage((msg) => { if (msg.success) use msg.data; });
 *   ws.send({ type: 'action', data: {...} });
 */
class WebSocketController {

    // WebSocket server instance
    static wss = null;

    // Session middleware (for parsing sessions during upgrade)
    static sessionMiddleware = null;

    // Registered namespaces (path → WebSocketNamespace instance)
    static namespaces = new Map();

    // W-155: Pattern namespaces (for dynamic namespace creation)
    // Array of { pattern, regex, paramNames, templateNsObject } for path-param matching
    static patternNamespaces = [];

    // Redis clients for multi-instance coordination (optional)
    static redis = {
        publisher: null,
        subscriber: null,
        enabled: false,
        callbackRegistered: false
    };

    // Instance registry for cross-instance broadcasting when Redis is unavailable
    static instanceRegistry = new Map();
    static lastRegistryUpdate = 0;

    // Global statistics
    static stats = {
        startTime: Date.now(),
        totalMessages: 0,
        activityLog: [] // Last 100 messages
    };

    // W-208: pending server→client requests (requestId → { resolve, timer, clientId, namespacePath })
    static pendingRequests = new Map();

    // Ping/pong configuration
    static websocketConf = global.appConfig?.controller?.websocket || {};
    static {
        this.websocketConf.pingInterval ??= 30000;
        this.websocketConf.pongTimeout ??= 5000;
        this.websocketConf.reconnectBaseInterval ??= 5000;
        this.websocketConf.reconnectMaxInterval ??= 30000;
        this.websocketConf.instanceRegistryInterval ??= 30000;
        this.websocketConf.onCreateTimeoutMs ??= 5000;
    }

    /**
     * Initialize WebSocket server
     * @param {http.Server} httpServer - HTTP server instance from Express
     * @param {Function} sessionMiddleware - Express session middleware for parsing sessions
     */
    static async initialize(httpServer, sessionMiddleware) {
        try {
            // Store session middleware
            this.sessionMiddleware = sessionMiddleware;

            // Create WebSocket server attached to HTTP server
            // W-208: maxPayload is the socket-level ceiling (must be >= any namespace maxSize)
            const maxPayload = global.appConfig?.controller?.websocket?.messageLimits?.maxPayload ?? 1048576;
            this.wss = new WSServer({ noServer: true, maxPayload });

            // Handle upgrade requests (HTTP to WebSocket)
            httpServer.on('upgrade', (req, socket, head) => {
                this._handleUpgrade(req, socket, head);
            });

            // Initialize Redis pub/sub for multi-instance coordination (optional)
            await this._initializeRedis();

            // Initialize instance registry for cross-instance broadcasting
            await this._updateInstanceRegistry();

            // Register admin stats namespace
            this._registerAdminStatsNamespace();

            // Register test namespace (temporary - for testing before W-075)
            this._registerTestNamespace();

            // Register examples namespace (W-299: public echo backend for the jpulse-examples WebSocket demo)
            this._registerExamplesNamespace();

            // Start health checks
            this._startHealthChecks();

            // Register metrics provider (W-112)
            (async () => {
                try {
                    const MetricsRegistry = (await import('../utils/metrics-registry.js')).default;
                    MetricsRegistry.register('websocket', () => WebSocketController.getMetrics(), {
                        async: false,
                        category: 'controller'
                    });
                } catch (error) {
                    // MetricsRegistry might not be available yet, will be registered later
                    console.warn('WebSocketController: Failed to register metrics provider:', error.message);
                }
            })();

            LogController.logInfo(null, 'websocket.initialize', 'WebSocket server initialized successfully');

        } catch (error) {
            LogController.logError(null, 'websocket.initialize', `error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Create a WebSocket namespace (W-154/W-155).
     * Returns instance with .onConnect(fn).onMessage(fn).onDisconnect(fn) (chainable) and .broadcast()/.sendToClient()/.getStats().
     * Handlers receive single conn: onConnect(conn), onMessage(conn), onDisconnect(conn). W-155: conn = { clientId, ctx }; onMessage conn also has message.
     *
     * W-155: For dynamic namespaces, provide path with :param placeholders (e.g. /api/1/ws/bubblemap/:mapId).
     * Set options.onCreate = (req, ctx) => ctx | null | number | Promise<...> for per-connect
     * authz and ctx amendment. onCreate may be sync or async; the result is awaited before the
     * handshake. A handler that does not settle within controller.websocket.onCreateTimeoutMs
     * (default 5000) is treated as a rejection.
     *
     * @param {string} path - Namespace path (must start with /api/1/ws/). May include :param placeholders for dynamic namespaces.
     * @param {Object} options - { requireAuth?, requireRoles?, onCreate?, messageLimits? }
     * @returns {WebSocketNamespace}
     */
    static createNamespace(path, options = {}) {
        try {
            if (!path.startsWith('/api/1/ws/')) {
                throw new Error(`Namespace path must start with /api/1/ws/ (got: ${path})`);
            }

            // W-155: Check if path contains :param patterns
            const hasParams = path.includes(':');

            if (hasParams) {
                // Pattern namespace: store pattern + template namespace object for lazy creation
                // Convert Express-style :param to regex and extract param names
                const paramNames = [];
                const regexPattern = path
                    .split('/')
                    .map(segment => {
                        if (segment.startsWith(':')) {
                            paramNames.push(segment.slice(1));
                            return '([^/]+)'; // match any non-slash chars
                        }
                        return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // escape special chars
                    })
                    .join('/');
                const regex = new RegExp(`^${regexPattern}$`);

                // Create template namespace object (not yet in namespaces map)
                const templateNsObject = new WebSocketNamespace(path, options);

                // Store pattern
                this.patternNamespaces.push({
                    pattern: path,
                    regex,
                    paramNames,
                    templateNsObject
                });

                LogController.logInfo(null, 'websocket.createNamespace', `Registered pattern namespace: ${path}`);
                return templateNsObject;

            } else {
                // Literal namespace: create immediately
                if (this.namespaces.has(path)) {
                    throw new Error(`Namespace ${path} is already registered`);
                }
                const namespace = new WebSocketNamespace(path, options);
                this.namespaces.set(path, namespace);
                LogController.logInfo(null, 'websocket.createNamespace', `Registered namespace: ${path}`);
                return namespace;
            }

        } catch (error) {
            LogController.logError(null, 'websocket.createNamespace', `error: ${error.message}`);
            throw error;
        }
    }

    /**
     * W-155: Remove a namespace (optionally only if empty)
     * @param {string} path - Namespace path to remove
     * @param {Object} options - { removeIfEmpty?: boolean }
     * @returns {boolean} True if namespace was removed, false otherwise
     */
    static removeNamespace(path, options = {}) {
        try {
            const namespace = this.namespaces.get(path);
            if (!namespace) {
                LogController.logInfo(null, 'websocket.removeNamespace', `Namespace not found (already removed?): ${path}`);
                return false;
            }

            if (options.removeIfEmpty) {
                if (namespace.clients.size > 0) {
                    LogController.logInfo(null, 'websocket.removeNamespace', `Namespace ${path} still has ${namespace.clients.size} clients, not removing`);
                    return false;
                }
            }

            this.namespaces.delete(path);
            LogController.logInfo(null, 'websocket.removeNamespace', `Removed namespace: ${path}`);
            return true;

        } catch (error) {
            LogController.logError(null, 'websocket.removeNamespace', `error: ${error.message}`);
            return false;
        }
    }

    /**
     * Broadcast message to all clients in namespace (W-154 Phase 3: payload includes ctx)
     * @param {string} namespacePath - Namespace path
     * @param {Object} data - Data to broadcast ({ type, data } or similar)
     * @param {Object|null} ctx - Context { username?, ip? }; default DEFAULT_CTX if null/undefined
     */
    static async broadcast(namespacePath, data, ctx = null) {
        const namespace = this.namespaces.get(namespacePath);
        if (!namespace) {
            LogController.logError(ctx, 'websocket.broadcast', `error: Namespace not found: ${namespacePath}`);
            return;
        }

        const resolvedCtx = ctx ?? DEFAULT_CTX;
        const payload = { ...data, ctx: resolvedCtx };

        // Broadcast to local clients
        this._localBroadcast(namespacePath, payload);

        // Publish to Redis for other instances (if Redis is available)
        if (global.RedisManager?.isRedisAvailable()) {
            try {
                const channelSuffix = namespacePath.replace(/^\//, '').replace(/\//g, ':');
                const channel = `controller:websocket:broadcast:${channelSuffix}`;
                global.RedisManager.publishBroadcast(channel, payload);
                LogController.logDebug(ctx, 'websocket.broadcast', `Published to Redis channel: ${channel}`);
            } catch (error) {
                LogController.logError(ctx, 'websocket.broadcast', `Redis broadcast failed: ${error.message}`);
            }
        } else {
            LogController.logDebug(ctx, 'websocket.broadcast',
                'Redis not available - single instance mode');
        }
    }

    /**
     * Broadcast to local clients only (called by broadcast and Redis subscriber). Payload has ctx (W-154 Phase 3).
     * @private
     */
    static _localBroadcast(namespacePath, payload) {
        const namespace = this.namespaces.get(namespacePath);
        if (!namespace) {
            return;
        }

        const message = this._formatMessage(true, payload);
        const messageStr = JSON.stringify(message);

        let sentCount = 0;
        namespace.clients.forEach((client) => {
            if (client.ws.readyState === 1) { // WebSocket.OPEN
                client.ws.send(messageStr);
                sentCount++;
            }
        });

        this._recordMessage(namespace);

        if (payload.type !== 'ping' && payload.type !== 'pong' && (sentCount > 0 || this.redis.enabled)) {
            LogController.logDebug(payload.ctx, 'websocket._localBroadcast',
                `Broadcast to ${sentCount} clients in ${namespacePath} (from: ${payload.ctx?.username || 'system'})`);
        }
    }

    /**
     * Send message to specific client (W-154 Phase 3: payload includes ctx)
     * @param {string} clientId - Client ID
     * @param {string} namespacePath - Namespace path
     * @param {Object} data - Data to send
     * @param {Object|null} ctx - Context { username?, ip? }; default DEFAULT_CTX if null/undefined
     */
    static sendToClient(clientId, namespacePath, data, ctx = null) {
        const namespace = this.namespaces.get(namespacePath);
        if (!namespace) {
            LogController.logError(ctx, 'websocket.sendToClient', `error: Namespace not found: ${namespacePath}`);
            return;
        }

        const client = namespace.clients.get(clientId);
        if (!client || client.ws.readyState !== 1) {
            LogController.logError(ctx, 'websocket.sendToClient', `error: Client not found or not open: ${clientId}`);
            return;
        }

        const payload = { ...data, ctx: ctx ?? DEFAULT_CTX };
        const message = this._formatMessage(true, payload);
        client.ws.send(JSON.stringify(message));

        this._recordMessage(namespace);
    }


    /**
     * Get WebSocket metrics (standardized getMetrics() format for W-112)
     * @returns {Object} Component metrics with standardized structure
     */
    static getMetrics() {
        // Convert to seconds for consistency
        const uptime = Math.floor((Date.now() - this.stats.startTime) / 1000);
        let totalConnections = 0;
        let totalDropped = 0;
        const namespaceStats = [];

        this.namespaces.forEach((namespace, path) => {
            const clientCount = namespace.clients.size;
            totalConnections += clientCount;

            // Calculate status
            const timeSinceActivity = Date.now() - namespace.stats.lastActivity;
            let status;
            const inactiveTimeout = global.appConfig?.controller?.websocket?.statusTimeouts?.inactive || 1800000;
            const warningTimeout = global.appConfig?.controller?.websocket?.statusTimeouts?.warning || 300000;

            if (timeSinceActivity > inactiveTimeout || clientCount === 0) {
                status = 'red';
            } else if (timeSinceActivity > warningTimeout) {
                status = 'yellow';
            } else {
                status = 'green';
            }

            // Count active authenticated users (for admin status page; W-155: use ctx)
            const activeUsers = new Set();
            namespace.clients.forEach((client) => {
                if (client.ctx?.username && client.ctx.username !== '(guest)' && client.ctx.username !== '_system') {
                    activeUsers.add(client.ctx.username);
                }
            });

            const dropped = namespace.stats.dropped || { oversize: 0, rateLimit: 0, invalid: 0 };
            const limits = this.getEffectiveLimits(namespace);
            namespaceStats.push({
                path,
                status,
                clientCount,
                totalMessages: namespace.stats.totalMessages,
                lastActivity: new Date(namespace.stats.lastActivity).toISOString(),
                // Additional fields for admin status page (visualize: false)
                activeUsers: activeUsers.size,
                messagesPerMin: this._calculateMessagesPerMinute(namespace),
                dropped,
                limits
            });
            totalDropped += (dropped.oversize || 0) + (dropped.rateLimit || 0) + (dropped.invalid || 0);
        });

        // Determine overall status based on namespaces
        let overallStatus = 'ok';
        const hasRedNamespaces = namespaceStats.some(ns => ns.status === 'red');
        const hasYellowNamespaces = namespaceStats.some(ns => ns.status === 'yellow');
        if (hasRedNamespaces) {
            overallStatus = 'error';
        } else if (hasYellowNamespaces) {
            overallStatus = 'warning';
        }

        return {
            component: 'WebSocketController',
            status: overallStatus,
            initialized: this.wss !== null,
            stats: {
                uptime,
                totalConnections,
                totalMessages: this.stats.totalMessages,
                totalDropped,
                totalNamespaces: this.namespaces.size,
                namespaces: namespaceStats,
                // Additional field for admin status page (visualize: false)
                activityLog: this.stats.activityLog.slice(-(global.appConfig?.controller?.websocket?.activityLogMaxSize || 100))
            },
            meta: {
                ttl: 0,  // Fast, no caching needed
                category: 'controller',
                fields: {
                    'uptime': {
                        aggregate: 'max'  // Longest uptime across instances
                    },
                    'totalConnections': {
                        aggregate: 'sum'  // Sum connections across instances
                    },
                    'totalMessages': {
                        aggregate: 'sum'  // Sum messages across instances
                    },
                    'totalDropped': {
                        aggregate: 'sum'
                    },
                    'totalNamespaces': {
                        aggregate: 'first'  // Same across instances
                    },
                    'namespaces': {
                        aggregate: false,   // Complex object, don't aggregate
                        visualize: false    // Don't visualize in UI (too complex)
                    },
                    'activityLog': {
                        aggregate: false,   // Complex array, don't aggregate
                        visualize: false    // Only for admin status page
                    }
                }
            },
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Admin status page
     * GET /admin/websocket-status
     */
    static async websocketStatus(req, res) {
        LogController.logRequest(req, 'websocket.websocketStatus', '');

        const metrics = this.getMetrics();
        // Extract stats in format expected by websocket-status.shtml
        const stats = {
            uptime: metrics.stats.uptime,
            totalMessages: metrics.stats.totalMessages,
            namespaces: metrics.stats.namespaces,
            activityLog: metrics.stats.activityLog
        };

        return ViewController.render(req, res, 'admin/websocket-status.shtml', {
            pageTitle: 'WebSocket Status',
            stats
        });
    }

    // ===== INTERNAL METHODS =====

    /**
     * W-158: Check if namespace path is in publicAccess whitelist.
     * Whitelist entries: exact suffix (e.g. 'jpulse-ws-status') or prefix pattern (e.g. 'hello-*').
     * @param {string} path - Full path e.g. /api/1/ws/jpulse-ws-status
     * @returns {boolean}
     * @private
     */
    static _isPathWhitelisted(path) {
        const list = global.appConfig?.controller?.websocket?.publicAccess?.whitelisted;
        if (!Array.isArray(list) || list.length === 0) return false;
        const base = '/api/1/ws/';
        const suffix = path.startsWith(base) ? path.slice(base.length) : path;
        for (const entry of list) {
            if (typeof entry !== 'string' || !entry.trim()) continue;
            const t = entry.trim();
            if (t.endsWith('*')) {
                const prefix = t.slice(0, -1);
                if (suffix.startsWith(prefix)) return true;
            } else if (suffix === t || path === base + t) {
                return true;
            }
        }
        return false;
    }

    /**
     * W-158: Filter metrics stats to only whitelisted namespaces (for public clients).
     * @param {Object} metrics - Full getMetrics() result
     * @returns {Object} New object with stats.namespaces and stats.activityLog filtered
     * @private
     */
    static _filterStatsByWhitelist(metrics) {
        const list = global.appConfig?.controller?.websocket?.publicAccess?.whitelisted;
        if (!Array.isArray(list) || list.length === 0) {
            return { ...metrics, stats: { ...metrics.stats, namespaces: [], activityLog: [] } };
        }
        const isWhitelisted = (path) => this._isPathWhitelisted(path);
        const namespaces = (metrics.stats?.namespaces || []).filter(ns => isWhitelisted(ns.path));
        const activityLog = (metrics.stats?.activityLog || []).filter(entry => isWhitelisted(entry.namespace));
        return {
            ...metrics,
            stats: {
                ...metrics.stats,
                namespaces,
                activityLog
            }
        };
    }

    /**
     * Handle WebSocket upgrade request
     * W-155: Enhanced with pattern matching for dynamic namespaces
     * @private
     */
    static _handleUpgrade(req, socket, head) {
        try {
            const parsedUrl = new URL(req.url, 'http://localhost');
            const pathname = parsedUrl.pathname;
            const query = Object.fromEntries(parsedUrl.searchParams);

            // W-155: Try exact match first, then pattern match
            let namespace = this.namespaces.get(pathname);
            let patternMatch = null;
            let extractedParams = {};

            // Always try pattern matching to extract params (even if exact namespace exists)
            // This ensures params are populated on every connection, not just first creation
            for (const pattern of this.patternNamespaces) {
                const match = pathname.match(pattern.regex);
                if (match) {
                    patternMatch = pattern;
                    // Extract params from match groups
                    for (let i = 0; i < pattern.paramNames.length; i++) {
                        extractedParams[pattern.paramNames[i]] = match[i + 1];
                    }
                    if (LogController.debugEnabled('websocket')) {
                        LogController.logDebug(req, 'websocket._handleUpgrade',
                            `Pattern matched: ${pattern.pattern}, extracted params: ${JSON.stringify(extractedParams)}`);
                    }
                    break;
                }
            }

            // If no exact namespace and no pattern match, reject
            if (!namespace && !patternMatch) {
                LogController.logError(req, 'websocket._handleUpgrade', `error: Unknown namespace: ${pathname}`);
                socket.destroy();
                return;
            }

            // Parse session using middleware
            const res = {}; // Dummy response object
            this.sessionMiddleware(req, res, () => {
                // Session is now available in req.session
                const user = req.session?.user || null;
                const username = user?.username || '';

                this._completeUpgrade(req, socket, head, namespace, patternMatch, extractedParams, user, username, query, pathname)
                    .catch((error) => {
                        LogController.logError(req, 'websocket._handleUpgrade', `error: ${error.message}`);
                        if (!socket.destroyed) {
                            socket.destroy();
                        }
                    });
            });

        } catch (error) {
            LogController.logError(req, 'websocket._handleUpgrade', `error: ${error.message}`);
            socket.destroy();
        }
    }

    /**
     * Await a value and reject if it does not settle in time.
     * @param {*} value
     * @param {number} timeoutMs
     * @returns {Promise<*>}
     * @private
     */
    static _awaitWithTimeout(value, timeoutMs) {
        const ms = Number.isFinite(timeoutMs) ? timeoutMs : 5000;
        if (ms <= 0) {
            return Promise.resolve(value);
        }
        let timer;
        return Promise.race([
            Promise.resolve(value).finally(() => {
                if (timer) {
                    clearTimeout(timer);
                }
            }),
            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    const error = new Error(`onCreate timed out after ${ms}ms`);
                    error.code = 'ONCREATE_TIMEOUT';
                    reject(error);
                }, ms);
            })
        ]);
    }

    /**
     * True when the upgrade socket can still complete the handshake.
     * @param {object} socket
     * @returns {boolean}
     * @private
     */
    static _socketAcceptsUpgrade(socket) {
        if (!socket) {
            return false;
        }
        if (socket.destroyed === true) {
            return false;
        }
        if (socket.writable === false) {
            return false;
        }
        return true;
    }

    /**
     * Complete WebSocket upgrade after session is parsed
     * W-155: Enhanced with onCreate hook and dynamic namespace creation.
     * onCreate is awaited so an async handler can authorize against a database
     * before the handshake; a returned Promise is never installed as ctx.
     * @private
     */
    static async _completeUpgrade(req, socket, head, namespace, patternMatch, extractedParams, user, username, query, pathname) {
        try {

            // W-155: If pattern match, get-or-create literal namespace
            if (patternMatch) {
                // Check if literal namespace already exists
                if (!this.namespaces.has(pathname)) {
                    // Create literal namespace by copying template
                    const template = patternMatch.templateNsObject;
                    const literalNs = new WebSocketNamespace(pathname, {
                        requireAuth: template.requireAuth,
                        requireRoles: template.requireRoles,
                        onCreate: template.onCreate,
                        messageLimits: template.messageLimits
                    });
                    // Copy handlers from template
                    literalNs._onConnect = template._onConnect;
                    literalNs._onMessage = template._onMessage;
                    literalNs._onDisconnect = template._onDisconnect;
                    this.namespaces.set(pathname, literalNs);
                    LogController.logDebug(req, 'websocket._completeUpgrade', `Created literal namespace from pattern: ${pathname}`);
                }
                namespace = this.namespaces.get(pathname);
            }

            // W-158: When publicAccess.enabled and path whitelisted, allow without auth/roles
            const publicAccess = global.appConfig?.controller?.websocket?.publicAccess;
            const allowPublic = publicAccess?.enabled === true && this._isPathWhitelisted(pathname);

            if (!allowPublic) {
                if (namespace.requireAuth && !AuthController.isAuthenticated(req)) {
                    LogController.logWarning(req, 'websocket._completeUpgrade', `warning: Authentication required for ${namespace.path}`);
                    socket.destroy();
                    return;
                }
                if (namespace.requireRoles.length > 0 && !AuthController.isAuthorized(req, namespace.requireRoles)) {
                    LogController.logError(req, 'websocket._completeUpgrade', `error: Insufficient roles for ${namespace.path}`);
                    socket.destroy();
                    return;
                }
            }

            // Extract optional client-provided UUID
            const clientUUID = query.uuid || null;

            // W-155: Build ctx with all identity fields from session + request
            const commonUtils = global.CommonUtils;
            const requestContext = commonUtils ? commonUtils.getLogContext(req) : {};
            const ip = requestContext.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || '0.0.0.0';

            let ctx = {
                username: user?.username || '',
                ip,
                roles: user?.roles || [],
                firstName: user?.firstName || '',
                lastName: user?.lastName || '',
                initials: user?.initials || '',
                params: extractedParams || {}  // W-155: populated for dynamic namespaces
            };
            if (allowPublic) {
                const adminRoles = ConfigModel.getEffectiveAdminRoles();
                ctx.isPublic = !AuthController.isAuthorized(req, adminRoles);
            }

            // W-155: Call onCreate hook if present (pattern namespaces).
            // Await so an async handler's decision is honored; a Promise is an
            // object and must not be installed as ctx.
            if (namespace.onCreate) {
                try {
                    const timeoutMs = Number.isFinite(global.appConfig?.controller?.websocket?.onCreateTimeoutMs)
                        ? global.appConfig.controller.websocket.onCreateTimeoutMs
                        : (this.websocketConf.onCreateTimeoutMs ?? 5000);
                    const onCreateResult = await this._awaitWithTimeout(
                        namespace.onCreate(req, ctx),
                        timeoutMs
                    );
                    if (onCreateResult === null) {
                        // Reject with default code
                        LogController.logError(req, 'websocket._completeUpgrade', `onCreate rejected connection for ${namespace.path}`);
                        socket.destroy();
                        return;
                    } else if (typeof onCreateResult === 'number') {
                        // Reject with custom close code
                        LogController.logError(req, 'websocket._completeUpgrade', `onCreate rejected connection with code ${onCreateResult} for ${namespace.path}`);
                        socket.destroy();
                        return;
                    } else if (typeof onCreateResult === 'object' && onCreateResult !== null) {
                        // Accept and amend ctx
                        ctx = onCreateResult;
                    }
                } catch (error) {
                    LogController.logError(req, 'websocket._completeUpgrade', `onCreate error: ${error.message}`);
                    socket.destroy();
                    return;
                }
            }

            if (!this._socketAcceptsUpgrade(socket)) {
                LogController.logDebug(req, 'websocket._completeUpgrade', `Socket closed before upgrade for ${namespace.path}`);
                return;
            }

            // Complete WebSocket handshake
            this.wss.handleUpgrade(req, socket, head, (ws) => {
                this._onConnection(ws, namespace, ctx, clientUUID, req);
            });

        } catch (error) {
            LogController.logError(req, 'websocket._completeUpgrade', `error: ${error.message}`);
            socket.destroy();
        }
    }

    /**
     * Handle new WebSocket connection
     * W-155: ctx-only identity (no user/username params)
     * @private
     */
    static _onConnection(ws, namespace, ctx, clientUUID, req = null) {
        // Use client-provided UUID if available, otherwise generate one
        const clientId = clientUUID || this._generateClientId();

        // W-155: Store client with ctx only (no user, username). W-158: messageTimestamps for rate limit
        // req is stored for session re-validation during health checks (session-expiry detection)
        const client = {
            ws,
            ctx,
            req,
            lastPing: Date.now(),
            lastPong: Date.now(),
            messageTimestamps: []
        };
        namespace.clients.set(clientId, client);

        LogController.logDebug(ctx, 'websocket._onConnection', `Client ${clientId} (${ctx.username}) connected to ${namespace.path}`);

        // Send welcome message with sanitized ctx + effective limits (W-208)
        const limits = this.getEffectiveLimits(namespace);
        ws.send(JSON.stringify(this._formatMessage(true, {
            type: 'connected',
            clientId,
            namespace: namespace.path,
            limits,
            ctx: {
                username: ctx.username,
                roles: ctx.roles,
                firstName: ctx.firstName,
                lastName: ctx.lastName,
                initials: ctx.initials
                // Omit: ip (sensitive), params (internal)
            }
        })));

        // Call onConnect handler (W-155: conn = { clientId, ctx })
        if (namespace._onConnect) {
            try {
                const conn = { clientId, ctx };
                namespace._onConnect(conn);
            } catch (error) {
                LogController.logError(ctx, 'websocket._onConnection', `onConnect error: ${error.message}`);
            }
        }

        // Handle messages
        ws.on('message', (data) => {
            void this._onMessage(clientId, namespace, data);
        });

        // Handle pong responses
        ws.on('pong', () => {
            client.lastPong = Date.now();
        });

        // Handle disconnection
        ws.on('close', () => {
            this._onDisconnect(clientId, namespace);
        });

        // Handle errors
        ws.on('error', (error) => {
            LogController.logError(ctx, 'websocket._onConnection', `WebSocket error: ${error.message}`);
        });
    }

    /**
     * Resolve effective message limits for a namespace (W-208).
     * Per-field: namespace.messageLimits → global config → defaults.
     * @param {WebSocketNamespace|Object} namespace
     * @returns {{ maxSize: number, interval: number, maxMessages: number }}
     */
    static getEffectiveLimits(namespace) {
        const globalLimits = global.appConfig?.controller?.websocket?.messageLimits || {};
        const nsLimits = namespace?.messageLimits || {};
        return {
            maxSize: nsLimits.maxSize ?? globalLimits.maxSize ?? 65536,
            interval: nsLimits.interval ?? globalLimits.interval ?? 1000,
            maxMessages: nsLimits.maxMessages ?? globalLimits.maxMessages ?? 50
        };
    }

    /**
     * Ensure namespace.stats.dropped exists (tests may construct bare namespace objects).
     * @private
     */
    static _ensureDroppedStats(namespace) {
        if (!namespace.stats) {
            namespace.stats = { totalMessages: 0, lastActivity: Date.now(), messageTimestamps: [] };
        }
        if (!namespace.stats.dropped) {
            namespace.stats.dropped = { oversize: 0, rateLimit: 0, invalid: 0 };
        }
        return namespace.stats.dropped;
    }

    /**
     * Send a rejection envelope to a client (W-208).
     * @private
     */
    static _sendRejection(client, error, code, details = null, requestId = null) {
        if (!client || client.ws?.readyState !== 1) return;
        const errorMsg = this._formatMessage(false, null, error, code, details);
        errorMsg.username = '';
        if (requestId) errorMsg.requestId = requestId;
        client.ws.send(JSON.stringify(errorMsg));
    }

    /**
     * Handle incoming message
     * W-155: ctx-only (no user/username params)
     * Supports sync and async onMessage handlers; async rejections are sent to client like sync throws.
     * W-208: order is size → parse → rate limit → handler; rejections are replied (not silent);
     *        messages with requestId matching a server pending request resolve that promise.
     * @private
     */
    static async _onMessage(clientId, namespace, data) {
        const client = namespace.clients.get(clientId);
        const ctx = client?.ctx || null;
        const limits = this.getEffectiveLimits(namespace);
        const { maxSize, interval, maxMessages } = limits;
        const dropped = this._ensureDroppedStats(namespace);

        // W-208: size check before parse (cannot correlate oversized frames)
        const rawLength = Buffer.isBuffer(data) ? data.length : (typeof data === 'string' ? Buffer.byteLength(data, 'utf8') : 0);
        if (rawLength > maxSize) {
            dropped.oversize++;
            LogController.logWarning(ctx, 'websocket._onMessage', `Dropped oversized message: ${rawLength} > ${maxSize}`);
            this._sendRejection(client, `Message too large: ${rawLength} > ${maxSize}`, 'MESSAGE_TOO_LARGE', {
                size: rawLength,
                limit: maxSize
            });
            this._addActivityLog(namespace.path, 'rejected', {
                code: 'MESSAGE_TOO_LARGE',
                size: rawLength,
                limit: maxSize
            });
            return;
        }

        let message;
        try {
            message = JSON.parse(data.toString());
        } catch (error) {
            dropped.invalid++;
            LogController.logError(ctx, 'websocket._onMessage', `error: ${error.message}`);
            this._sendRejection(client, 'Invalid message format', 400);
            this._addActivityLog(namespace.path, 'rejected', { code: 400, error: 'Invalid message format' });
            return;
        }

        // W-208: reply to a server→client request — resolve pending, do not call app handler
        if (message.requestId && this.pendingRequests.has(message.requestId)) {
            const pending = this.pendingRequests.get(message.requestId);
            this.pendingRequests.delete(message.requestId);
            clearTimeout(pending.timer);
            message.username = ctx?.username || '';
            if (message.type !== 'ping' && message.type !== 'pong') {
                this._addActivityLog(namespace.path, 'received', message);
            }
            this._recordMessage(namespace);
            if (message.success === false) {
                pending.resolve({
                    success: false,
                    error: message.error || 'Error',
                    code: message.code,
                    details: message.details,
                    requestId: message.requestId
                });
            } else {
                pending.resolve({
                    success: true,
                    data: message,
                    requestId: message.requestId
                });
            }
            return;
        }

        // W-208: per-client rate limit (after parse so requestId can be echoed)
        const now = Date.now();
        const timestamps = client?.messageTimestamps || [];
        const windowStart = now - interval;
        const recent = timestamps.filter(t => t > windowStart);
        if (recent.length === 0 && client) {
            client.rateLimitNotified = false;
        }
        if (recent.length >= maxMessages) {
            dropped.rateLimit++;
            LogController.logWarning(ctx, 'websocket._onMessage', `Rate limit exceeded: ${recent.length} in ${interval}ms`);
            const requestId = message.requestId || null;
            const shouldNotify = !!requestId || !client?.rateLimitNotified;
            if (shouldNotify) {
                if (!requestId && client) client.rateLimitNotified = true;
                const oldest = recent[0] || now;
                const retryAfterMs = Math.max(0, interval - (now - oldest));
                this._sendRejection(client,
                    `Rate limit exceeded: ${maxMessages} messages per ${interval}ms`,
                    'RATE_LIMIT_EXCEEDED',
                    { maxMessages, interval, retryAfterMs },
                    requestId
                );
                this._addActivityLog(namespace.path, 'rejected', {
                    code: 'RATE_LIMIT_EXCEEDED',
                    maxMessages,
                    interval,
                    requestId
                });
            }
            return;
        }
        recent.push(now);
        if (client) client.messageTimestamps = recent;

        // Add username to incoming message
        message.username = ctx?.username || '';

        // Log activity (skip ping/pong)
        if (message.type !== 'ping' && message.type !== 'pong') {
            this._addActivityLog(namespace.path, 'received', message);
        }

        // Update stats
        this._recordMessage(namespace);

        // Call onMessage handler (W-155: conn = { clientId, message, ctx }; W-208: + reply helpers)
        if (namespace._onMessage) {
            const conn = {
                clientId,
                message,
                ctx,
                _replied: false,
                reply: (replyData) => {
                    if (conn._replied) return false;
                    const c = namespace.clients.get(clientId);
                    if (!c || c.ws.readyState !== 1) return false;
                    conn._replied = true;
                    const out = this._formatMessage(true, replyData);
                    if (message.requestId) out.requestId = message.requestId;
                    c.ws.send(JSON.stringify(out));
                    this._recordMessage(namespace);
                    return true;
                },
                replyError: (error, code = 500) => {
                    if (conn._replied) return false;
                    const c = namespace.clients.get(clientId);
                    if (!c || c.ws.readyState !== 1) return false;
                    conn._replied = true;
                    const out = this._formatMessage(false, null, error, code);
                    if (message.requestId) out.requestId = message.requestId;
                    c.ws.send(JSON.stringify(out));
                    return true;
                }
            };
            try {
                const result = namespace._onMessage(conn);
                if (result != null && typeof result.then === 'function') {
                    await result;
                }
                // W-208: fail fast if a correlated request was not answered
                if (message.requestId && !conn._replied) {
                    conn.replyError('No reply from handler', 'NO_REPLY');
                }
            } catch (error) {
                LogController.logError(ctx, 'websocket._onMessage', `onMessage error: ${error.message}`);
                if (!conn._replied) {
                    const errorMsg = this._formatMessage(false, null, error.message, 500);
                    errorMsg.username = '';
                    if (message.requestId) errorMsg.requestId = message.requestId;
                    const c = namespace.clients.get(clientId);
                    if (c && c.ws.readyState === 1) {
                        c.ws.send(JSON.stringify(errorMsg));
                    }
                    conn._replied = true;
                }
            }
        } else if (message.requestId) {
            // No handler registered — still answer correlated requests
            this._sendRejection(client, 'No reply from handler', 'NO_REPLY', null, message.requestId);
        }
    }

    /**
     * Handle client disconnection
     * W-155: ctx-only (no user param)
     * @private
     */
    static _onDisconnect(clientId, namespace) {
        const client = namespace.clients.get(clientId);
        const ctx = client?.ctx || null;

        // W-208: resolve any server→client requests still waiting on this client
        for (const [requestId, pending] of this.pendingRequests) {
            if (pending.clientId === clientId && pending.namespacePath === namespace.path) {
                clearTimeout(pending.timer);
                this.pendingRequests.delete(requestId);
                pending.resolve({
                    success: false,
                    error: 'Connection lost',
                    code: 'CONNECTION_LOST',
                    requestId
                });
            }
        }

        // Remove client first so onDisconnect handler sees correct client count (e.g. for user-left broadcast)
        namespace.clients.delete(clientId);
        LogController.logDebug(ctx, 'websocket._onDisconnect', `Client ${clientId} disconnected from ${namespace.path}`);

        if (namespace._onDisconnect) {
            try {
                const conn = { clientId, ctx };
                namespace._onDisconnect(conn);
            } catch (error) {
                LogController.logError(ctx, 'websocket._onDisconnect', `onDisconnect error: ${error.message}`);
            }
        }
    }

    /**
     * Send a request to a specific client and await its reply (W-208, server→client).
     * Always resolves (never rejects) with `{ success, data?, error?, code?, requestId? }`.
     *
     * @param {string} clientId
     * @param {string} namespacePath
     * @param {Object} data - App payload ({ type, data } convention)
     * @param {Object} [options] - { timeoutMs?, ctx? }
     * @returns {Promise<{ success: boolean, data?: Object, error?: string, code?: string, requestId?: string }>}
     */
    static request(clientId, namespacePath, data, options = {}) {
        const timeoutMs = options.timeoutMs ?? 30000;
        const namespace = this.namespaces.get(namespacePath);
        const client = namespace?.clients?.get(clientId);
        if (!client || client.ws?.readyState !== 1) {
            return Promise.resolve({
                success: false,
                error: 'Client not connected',
                code: 'NOT_CONNECTED'
            });
        }

        const requestId = global.CommonUtils.generateUuid();
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                this.pendingRequests.delete(requestId);
                resolve({
                    success: false,
                    error: 'Request timed out',
                    code: 'REQUEST_TIMEOUT',
                    requestId
                });
            }, timeoutMs);

            this.pendingRequests.set(requestId, {
                resolve,
                timer,
                clientId,
                namespacePath
            });

            const payload = { ...data, ctx: options.ctx ?? DEFAULT_CTX };
            const message = this._formatMessage(true, payload);
            message.requestId = requestId;
            try {
                client.ws.send(JSON.stringify(message));
                this._recordMessage(namespace);
            } catch (error) {
                clearTimeout(timer);
                this.pendingRequests.delete(requestId);
                resolve({
                    success: false,
                    error: error.message,
                    code: 'NOT_CONNECTED',
                    requestId
                });
            }
        });
    }

    /**
     * W-176: Re-read the session store for a connected client (cookie from stored upgrade `req`).
     * Use in application `onMessage` handlers before mutating state when you need immediate
     * consistency (e.g. user logged out in another tab). Health checks still close stale
     * connections on the next ping cycle; this closes the window for write paths only when
     * the app opts in by awaiting this helper.
     *
     * @param {string} namespacePath - Literal namespace path (same key as `this.namespaces`, e.g. `/api/1/ws/app` or a dynamic path after first client connected)
     * @param {string} clientId - Client id from `conn.clientId`
     * @returns {Promise<boolean>} `true` if `session.user.isAuthenticated` after middleware; else `false` (fail closed)
     */
    static revalidateClientSession(namespacePath, clientId) {
        const namespace = this.namespaces.get(namespacePath);
        const client = namespace?.clients?.get(clientId);
        if (!client?.req || !this.sessionMiddleware) {
            return Promise.resolve(false);
        }
        return new Promise((resolve) => {
            const cookieHeader = client.req.headers?.cookie || '';
            const fakeReq = { headers: { cookie: cookieHeader }, url: '/', originalUrl: '/' };
            const fakeRes = { setHeader: () => {}, getHeader: () => null, end: () => {} };
            try {
                this.sessionMiddleware(fakeReq, fakeRes, () => {
                    try {
                        const ok = !!fakeReq.session?.user?.isAuthenticated;
                        if (!ok) {
                            LogController.logInfo(client.ctx || null, 'websocket.revalidateClientSession',
                                `Session no longer valid for client ${clientId} (${client.ctx?.username || '?'})`);
                        }
                        resolve(ok);
                    } catch (inner) {
                        LogController.logError(client.ctx || null, 'websocket.revalidateClientSession',
                            `error in callback: ${inner.message}`);
                        resolve(false);
                    }
                });
            } catch (outer) {
                LogController.logError(client.ctx || null, 'websocket.revalidateClientSession',
                    `error: ${outer.message}`);
                resolve(false);
            }
        });
    }

    /**
     * Start periodic health checks (ping/pong)
     * @private
     */
    static _startHealthChecks() {
        setInterval(() => {
            this.namespaces.forEach((namespace) => {
                namespace.clients.forEach((client, clientId) => {
                    // Check if client is still responsive
                    const timeSincePong = Date.now() - client.lastPong;
                    if (timeSincePong > this.websocketConf.pongTimeout + this.websocketConf.pingInterval) {
                        // Client is not responding, terminate connection
                        LogController.logInfo(client.ctx || null, 'websocket._startHealthChecks', `Terminating unresponsive client ${clientId}`);
                        client.ws.terminate();
                        // Do NOT delete the client here; ws.on('close') fires asynchronously and
                        // calls _onDisconnect, which reads ctx from the map before deleting it.
                        // Premature deletion here causes ctx to be null in _onDisconnect, leading
                        // to incorrect 'user-left' broadcasts with username='guest' in a site app.
                        return;
                    }

                    // Session expiry check (Option B): re-validate session for auth-required namespaces.
                    // Uses the stored upgrade req (cookie header) to re-read the session from the store.
                    // If the session is gone or user is no longer authenticated, sends { type: 'session-expired' }
                    // and closes the socket with close code 4401 so the client can surface 'auth-required' status.
                    if (namespace.requireAuth && client.req && client.ws.readyState === 1) {
                        const cookieHeader = client.req.headers?.cookie || '';
                        // express-session requires url/originalUrl for parseUrl.original(req)
                        // and may call res.setHeader/getHeader/end when refreshing the session cookie
                        const fakeReq = { headers: { cookie: cookieHeader }, url: '/', originalUrl: '/' };
                        const fakeRes = { setHeader: () => {}, getHeader: () => null, end: () => {} };
                        this.sessionMiddleware(fakeReq, fakeRes, () => {
                            if (!fakeReq.session?.user?.isAuthenticated) {
                                LogController.logInfo(client.ctx || null, 'websocket._startHealthChecks',
                                    `Session expired for client ${clientId} (${client.ctx?.username || '?'}), closing with 4401`);
                                try {
                                    if (client.ws.readyState === 1) {
                                        client.ws.send(JSON.stringify(this._formatMessage(
                                            false, null, 'Session expired', 'SESSION_EXPIRED'
                                        )));
                                        client.ws.close(4401, 'Session expired');
                                    }
                                } catch (err) {
                                    LogController.logError(client.ctx || null, 'websocket._startHealthChecks',
                                        `Error closing expired session for ${clientId}: ${err.message}`);
                                    try { client.ws.terminate(); } catch (_) {}
                                }
                            }
                        });
                    }

                    // Send ping
                    if (client.ws.readyState === 1) { // WebSocket.OPEN
                        client.ws.ping();
                        client.lastPing = Date.now();
                    }
                });
            });
        }, this.websocketConf.pingInterval);
    }

    /**
     * Update instance registry for cross-instance broadcasting
     * @private
     */
    static async _updateInstanceRegistry() {
        try {
            // Use Redis for instance discovery when available
            if (global.RedisManager?.isRedisAvailable()) {
                await this._discoverRedisInstances();
            }

            this.lastRegistryUpdate = Date.now();

        } catch (error) {
            LogController.logError(null, 'websocket._updateInstanceRegistry',
                `Error updating instance registry: ${error.message}`);
        }
    }

    /**
     * Get current instance ID using PM2 or fallback logic
     * @private
     */
    static _getCurrentInstanceId() {
        // Use centralized instanceId from appConfig.system
        return global.appConfig.system.instanceId;
    }

    /**
     * Discover instances using Redis registration
     * @private
     */
    static async _discoverRedisInstances() {
        try {
            const instances = await global.RedisManager.getRegisteredInstances();
            const currentInstanceId = this._getCurrentInstanceId();

            // Update registry with Redis-discovered instances
            for (const instance of instances) {
                if (instance.instanceId !== currentInstanceId) {
                    this.instanceRegistry.set(instance.instanceId, {
                        url: instance.url,
                        lastSeen: instance.lastSeen,
                        status: 'online',
                        type: 'redis'
                    });
                }
            }

        } catch (error) {
            LogController.logError(null, 'websocket._discoverRedisInstances',
                `Error discovering Redis instances: ${error.message}`);
        }
    }


    /**
     * Initialize Redis pub/sub for multi-instance WebSocket coordination
     * Enables horizontal scaling with PM2 cluster mode
     * @private
     */
    static async _initializeRedis() {
        const appConfig = global.appConfig;

        // Check if Redis is enabled
        if (!appConfig.redis?.enabled) {
            LogController.logInfo(null, 'websocket._initializeRedis', 'Redis coordination disabled (single-instance mode)');
            return;
        }

        try {
            // Check if Redis is actually available before initializing
            const isRedisAvailable = global.RedisManager?.isRedisAvailable() || false;

            // W-076: Use RedisManager for WebSocket broadcasting
            // Register callback for WebSocket broadcasts from other instances (unconditionally)
            if (!this.redis.callbackRegistered) {
                const callback = (channel, data, sourceInstanceId) => {
                    // Extract namespace from channel (controller:websocket:broadcast:api:1:ws:namespace)
                    const channelSuffix = channel.replace('controller:websocket:broadcast:', '');
                    // Convert back to path format: api:1:ws:namespace -> /api/1/ws/namespace
                    const namespacePath = '/' + channelSuffix.replace(/:/g, '/');

                    // Only filter messages if Redis is available (cluster mode)
                    const currentRedisAvailable = global.RedisManager?.isRedisAvailable() || false;

                    // Process messages from other instances, or all messages if single instance
                    if (!currentRedisAvailable || sourceInstanceId !== global.appConfig.system.instanceId) {
                        this._localBroadcast(namespacePath, data);
                    }
                };

                // Register the callback with Redis manager (this also handles subscription)
                global.RedisManager.registerBroadcastCallback('controller:websocket:broadcast:*', callback);

                this.redis.callbackRegistered = true;
            }

            // Redis subscription is handled by registerBroadcastCallback above
            if (isRedisAvailable) {
                this.redis.enabled = true;
                LogController.logInfo(null, 'websocket._initializeRedis', 'Redis pub/sub initialized for multi-instance WebSocket coordination');
            } else {
                LogController.logInfo(null, 'websocket._initializeRedis', 'Redis not available - using single-instance mode');
                this.redis.enabled = false;
            }

        } catch (error) {
            LogController.logError(null, 'websocket._initializeRedis', `error: ${error.message} - falling back to single-instance mode`);
            this.redis.enabled = false;
        }
    }

    /**
     * Register /api/1/ws/jpulse-ws-status namespace for real-time stats updates
     * @private
     */
    static _registerAdminStatsNamespace() {
        const path = '/api/1/ws/jpulse-ws-status';
        const ns = this.createNamespace(path, {
            requireAuth: true,
            requireRoles: ConfigModel.getEffectiveAdminRoles()
        });
        ns.onConnect((conn) => {
            const metrics = this.getMetrics();
            const filtered = conn.ctx.isPublic ? this._filterStatsByWhitelist(metrics) : metrics;
            const stats = {
                uptime: filtered.stats.uptime,
                totalMessages: filtered.stats.totalMessages,
                namespaces: filtered.stats.namespaces,
                activityLog: filtered.stats.activityLog
            };
            ns.sendToClient(conn.clientId, { type: 'stats-update', data: stats }, conn.ctx);

            const interval = setInterval(() => {
                const namespace = this.namespaces.get(path);
                const client = namespace?.clients.get(conn.clientId);
                if (!client || client.ws.readyState !== 1) {
                    clearInterval(interval);
                    return;
                }
                const m = this.getMetrics();
                const filteredPeriodic = client.ctx?.isPublic ? this._filterStatsByWhitelist(m) : m;
                ns.sendToClient(conn.clientId, {
                    type: 'stats-update',
                    data: {
                        uptime: filteredPeriodic.stats.uptime,
                        totalMessages: filteredPeriodic.stats.totalMessages,
                        namespaces: filteredPeriodic.stats.namespaces,
                        activityLog: filteredPeriodic.stats.activityLog
                    }
                }, null);
            }, 5000);

            const namespace = this.namespaces.get(path);
            const client = namespace.clients.get(conn.clientId);
            if (client) {
                client.statsInterval = interval;
            }
        });
        ns.onMessage((conn) => {
            if (conn.message.type === 'admin-connected') {
                LogController.logDebug(conn.ctx, 'websocket._registerAdminStatsNamespace', `Admin monitoring connected: ${conn.message.message}`);
            }
        });
        ns.onDisconnect((conn) => {
            const namespace = this.namespaces.get(path);
            const c = namespace?.clients.get(conn.clientId);
            if (c && c.statsInterval) {
                clearInterval(c.statsInterval);
            }
        });
    }


    /**
     * Register /api/1/ws/jpulse-ws-test namespace for testing
     * @private
     */
    static _registerTestNamespace() {
        const ns = this.createNamespace('/api/1/ws/jpulse-ws-test', { requireAuth: true });
        ns.onConnect((conn) => {
            LogController.logDebug(conn.ctx, 'websocket._registerTestNamespace', `Test client connected: ${conn.clientId}`);
        });
        ns.onMessage((conn) => {
            LogController.logDebug(conn.ctx, 'websocket._registerTestNamespace', `Test message received: ${JSON.stringify(conn.message)}`);
            ns.broadcast({
                type: 'echo',
                data: {
                    originalMessage: conn.message,
                    serverTimestamp: new Date().toISOString(),
                    clientId: conn.clientId
                }
            }, conn.ctx);
        });
        ns.onDisconnect((conn) => {
            LogController.logDebug(conn.ctx, 'websocket._registerTestNamespace', `Test client disconnected: ${conn.clientId}`);
        });
    }

    /**
     * Register /api/1/ws/jpulse-examples namespace for the examples pages (W-299)
     * Public, minimal echo backend: deliberately mirrors the smallest useful developer
     * pattern - echo-to-sender for fire-and-forget send(), conn.reply() for ws.request().
     * Advanced patterns (broadcast, rooms, dynamic namespaces) live in hello-websocket.
     * @private
     */
    static _registerExamplesNamespace() {
        const ns = this.createNamespace('/api/1/ws/jpulse-examples', { requireAuth: false });
        ns.onConnect((conn) => {
            // Note: the infrastructure already logs every connect/disconnect at debug level
            // (websocket._onConnection/_onDisconnect); namespace handlers add app-specific detail
            LogController.logDebug(conn.ctx, 'websocket._registerExamplesNamespace', `Example client connected: ${conn.clientId}`);
        });
        ns.onDisconnect((conn) => {
            LogController.logDebug(conn.ctx, 'websocket._registerExamplesNamespace', `Example client disconnected: ${conn.clientId}`);
        });
        ns.onMessage((conn) => {
            if (conn.message?.type !== 'echo') {
                // Unknown type: without requestId ignore; with requestId the infrastructure
                // auto-replies NO_REPLY when the handler does not answer
                return;
            }
            LogController.logDebug(conn.ctx, 'websocket._registerExamplesNamespace', `Example echo from client: ${conn.clientId}`);
            const payload = {
                type: 'echo-result',
                data: {
                    text: conn.message.data?.text ?? '',
                    serverTimestamp: new Date().toISOString(),
                    clientId: conn.clientId
                }
            };
            if (conn.message.requestId) {
                // ws.request() round-trip: reply correlates via requestId
                conn.reply(payload);
            } else {
                // ws.send() fire-and-forget: echo back to the sender only
                ns.sendToClient(conn.clientId, payload, conn.ctx);
            }
        });
    }

    /**
     * Format message in standard API format
     * W-208: optional details for machine-readable rejection context
     * @private
     */
    static _formatMessage(success, data, error = null, code = null, details = null) {
        if (success) {
            return {
                success: true,
                data
            };
        } else {
            const msg = {
                success: false,
                error,
                code
            };
            if (details != null) {
                msg.details = details;
            }
            return msg;
        }
    }

    /**
     * Record message for statistics
     * @private
     */
    static _recordMessage(namespace) {
        const now = Date.now();

        // Update namespace stats
        namespace.stats.totalMessages++;
        namespace.stats.lastActivity = now;
        namespace.stats.messageTimestamps.push(now);

        // Keep only last 5 minutes of timestamps for per-minute calculation
        const fiveMinutesAgo = now - 300000; // 5 minutes
        namespace.stats.messageTimestamps = namespace.stats.messageTimestamps.filter(ts => ts > fiveMinutesAgo);

        // Update global stats
        this.stats.totalMessages++;
    }

    /**
     * Calculate messages per minute for namespace (averaged over last 5 minutes)
     * @private
     */
    static _calculateMessagesPerMinute(namespace) {
        const now = Date.now();
        const oneMinuteAgo = now - 60000;
        const messagesInLastMinute = namespace.stats.messageTimestamps.filter(ts => ts > oneMinuteAgo).length;
        return messagesInLastMinute;
    }

    /**
     * Add entry to activity log
     * @private
     */
    static _addActivityLog(namespace, direction, message) {
        const messageStr = JSON.stringify(message);
        // Truncate to 500 chars for bandwidth conservation (client displays 150 chars)
        const truncated = messageStr.length > 500 ? messageStr.substring(0, 500) : messageStr;

        this.stats.activityLog.push({
            timestamp: new Date().toISOString(),
            namespace,
            direction, // 'sent' or 'received'
            message: truncated
        });

        // Keep only configured number of entries
        const maxSize = global.appConfig?.controller?.websocket?.activityLogMaxSize || 100;
        if (this.stats.activityLog.length > maxSize) {
            this.stats.activityLog.shift();
        }
    }


    /**
     * Generate unique client ID (UUID v4)
     * @private
     */
    static _generateClientId() {
        return global.CommonUtils.generateUuid();
    }

    /**
     * Get namespace stats
     * @private
     */
    static _getNamespaceStats(path) {
        const namespace = this.namespaces.get(path);
        if (!namespace) return null;

        const dropped = namespace.stats.dropped || { oversize: 0, rateLimit: 0, invalid: 0 };
        return {
            path,
            clientCount: namespace.clients.size,
            totalMessages: namespace.stats.totalMessages,
            messagesPerMin: this._calculateMessagesPerMinute(namespace),
            lastActivity: new Date(namespace.stats.lastActivity).toISOString(),
            dropped,
            limits: this.getEffectiveLimits(namespace)
        };
    }
}

export default WebSocketController;

// EOF webapp/controller/websocket.js
