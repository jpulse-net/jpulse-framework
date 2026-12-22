/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Controller / WebSocket
 * @tagline         Unit tests for WebSocket Controller
 * @description     Tests for WebSocket infrastructure, authentication, broadcasting, and lifecycle
 * @file            webapp/tests/unit/controller/websocket.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin, SWE-2.1
 */

import { describe, test, expect, beforeEach, beforeAll, afterEach, jest } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';
import WebSocketTestUtils from '../../helpers/websocket-test-utils.js';

// Set up global appConfig BEFORE any dynamic imports
TestUtils.setupGlobalMocksWithConsolidatedConfig();

// Declare variables for dynamically imported modules
let WebSocketController, AuthController, LogController;

// Mock dependencies
jest.mock('../../../controller/log.js');
jest.mock('../../../controller/auth.js');

// Mock the ws library
const mockWss = new WebSocketTestUtils.MockWebSocketServer();
jest.mock('ws', () => ({
    WebSocketServer: jest.fn(() => mockWss)
}));

describe('WebSocketController - High Priority Tests', () => {

    beforeAll(async () => {
        // LogController must be on global BEFORE websocket.js is first imported: websocket captures
        // `const LogController = global.LogController` at module load (W-176 revalidateClientSession tests).
        LogController = (await import('../../../controller/log.js')).default;
        LogController.logInfo = jest.fn();
        LogController.logDebug = jest.fn();
        LogController.logWarning = jest.fn();
        LogController.logError = jest.fn();
        global.LogController = LogController;

        WebSocketController = (await import('../../../controller/websocket.js')).default;
        AuthController = (await import('../../../controller/auth.js')).default;
    });

    beforeEach(() => {
        // Clear mock call history but keep the mock implementations
        if (LogController.logInfo) LogController.logInfo.mockClear();
        if (LogController.logDebug) LogController.logDebug.mockClear();
        if (LogController.logWarning) LogController.logWarning.mockClear();
        if (LogController.logError) LogController.logError.mockClear();
        if (AuthController.isAuthenticated) AuthController.isAuthenticated.mockClear();
        if (AuthController.isAuthorized) AuthController.isAuthorized.mockClear();

        // Reset WebSocketController state
        WebSocketController.namespaces.clear();
        WebSocketController.patternNamespaces.length = 0;
        WebSocketController.stats = {
            startTime: Date.now(),
            totalMessages: 0,
            activityLog: []
        };

        // Reset wss to null (tests will set it up as needed)
        WebSocketController.wss = null;
    });

    // =========================================================================
    // AUTHENTICATION & AUTHORIZATION TESTS (Highest Priority)
    // =========================================================================

    describe('Authentication & Authorization', () => {

        test('should use AuthController.isAuthenticated() for authentication check', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: true,
                requireRoles: [],
                clients: new Map()
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/test',
                session: WebSocketTestUtils.createAuthenticatedSession()
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController
            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);
            AuthController.isAuthorized = jest.fn().mockReturnValue(true);

            // W-155: New signature with patternMatch, extractedParams, pathname
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                mockRequest.session.user,
                mockRequest.session.user.username,
                {},
                '/api/1/ws/test' // pathname
            );

            // Assert
            expect(AuthController.isAuthenticated).toHaveBeenCalledWith(mockRequest);
        });

        test('should use AuthController.isAuthorized() for role check', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: true,
                requireRoles: ['admin'],
                clients: new Map()
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/test',
                session: WebSocketTestUtils.createAuthenticatedSession({ roles: ['admin'] })
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController
            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);
            AuthController.isAuthorized = jest.fn().mockReturnValue(true);

            // W-155: New signature
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                mockRequest.session.user,
                mockRequest.session.user.username,
                {},
                '/api/1/ws/test' // pathname
            );

            // Assert
            expect(AuthController.isAuthorized).toHaveBeenCalledWith(mockRequest, ['admin']);
        });

        test('should block connection when auth required but not present', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: true,
                requireRoles: [],
                clients: new Map()
            };

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/test',
                session: WebSocketTestUtils.createUnauthenticatedSession()
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController to reject
            AuthController.isAuthenticated = jest.fn().mockReturnValue(false);

            // Act
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null,
                '',
                {}
            );

            // Assert
            expect(mockSocket.destroyed).toBe(true);
            // Verify wss.handleUpgrade was NOT called (connection rejected)
            expect(WebSocketController.wss).toBeNull();
            expect(LogController.logWarning).toHaveBeenCalledWith(
                mockRequest,
                'websocket._completeUpgrade',
                expect.stringContaining('Authentication required')
            );
            expect(LogController.logError.mock.calls.some((call) =>
                call[1] === 'websocket._completeUpgrade'
                && String(call[2]).includes('Authentication required')
            )).toBe(false);
        });

        test('should allow connection when auth present and required', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: true,
                requireRoles: [],
                clients: new Map(),
                _onConnect: jest.fn()
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/test',
                session: WebSocketTestUtils.createAuthenticatedSession()
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController to accept
            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);

            // Mock wss.handleUpgrade
            const handleUpgradeMock = jest.fn((req, socket, head, callback) => {
                const ws = new WebSocketTestUtils.MockWebSocket();
                callback(ws);
            });
            WebSocketController.wss = {
                handleUpgrade: handleUpgradeMock
            };

            // W-155: New signature
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                mockRequest.session.user,
                mockRequest.session.user.username,
                {},
                '/api/1/ws/test' // pathname
            );

            // Assert
            expect(mockSocket.destroyed).not.toBe(true); // Should not be destroyed
            expect(handleUpgradeMock).toHaveBeenCalled();
        });

        test('should block connection when role not satisfied', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/admin',
                requireAuth: true,
                requireRoles: ['admin', 'root'],
                clients: new Map()
            };

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/admin',
                session: WebSocketTestUtils.createAuthenticatedSession({ roles: ['user'] })
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController
            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);
            AuthController.isAuthorized = jest.fn().mockReturnValue(false);

            // W-155: New signature
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                mockRequest.session.user,
                mockRequest.session.user.username,
                {},
                '/api/1/ws/admin' // pathname
            );

            // Assert
            expect(mockSocket.destroyed).toBe(true);
            // Verify wss.handleUpgrade was NOT called (connection rejected)
            expect(WebSocketController.wss).toBeNull();
            expect(LogController.logError).toHaveBeenCalledWith(
                mockRequest,
                'websocket._completeUpgrade',
                expect.stringContaining('Insufficient roles')
            );
        });

        test('should allow connection when role satisfied', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/admin',
                requireAuth: true,
                requireRoles: ['admin', 'root'],
                clients: new Map(),
                _onConnect: jest.fn()
            };
            WebSocketController.namespaces.set('/api/1/ws/admin', namespace);

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/admin',
                session: WebSocketTestUtils.createAuthenticatedSession({ roles: ['admin'] })
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock AuthController
            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);
            AuthController.isAuthorized = jest.fn().mockReturnValue(true);

            // Mock wss.handleUpgrade
            const handleUpgradeMock = jest.fn((req, socket, head, callback) => {
                const ws = new WebSocketTestUtils.MockWebSocket();
                callback(ws);
            });
            WebSocketController.wss = {
                handleUpgrade: handleUpgradeMock
            };

            // W-155: New signature
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                mockRequest.session.user,
                mockRequest.session.user.username,
                {},
                '/api/1/ws/admin' // pathname
            );

            // Assert
            expect(mockSocket.destroyed).not.toBe(true); // Should not be destroyed
            expect(handleUpgradeMock).toHaveBeenCalled();
        });

        test('should allow connection without auth when not required', async () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/public',
                requireAuth: false,
                requireRoles: [],
                clients: new Map(),
                _onConnect: jest.fn()
            };
            WebSocketController.namespaces.set('/api/1/ws/public', namespace);

            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: '/api/1/ws/public',
                session: WebSocketTestUtils.createUnauthenticatedSession()
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Mock wss.handleUpgrade
            const handleUpgradeMock = jest.fn((req, socket, head, callback) => {
                const ws = new WebSocketTestUtils.MockWebSocket();
                callback(ws);
            });
            WebSocketController.wss = {
                handleUpgrade: handleUpgradeMock
            };

            // W-155: New signature
            await WebSocketController._completeUpgrade(
                mockRequest,
                mockSocket,
                mockHead,
                namespace,
                null, // patternMatch
                {}, // extractedParams
                null, // user
                '', // username
                {},
                '/api/1/ws/public' // pathname
            );

            // Assert
            expect(mockSocket.destroyed).not.toBe(true); // Should not be destroyed
            expect(handleUpgradeMock).toHaveBeenCalled();
        });
    });

    // =========================================================================
    // onCreate AWAIT / TIMEOUT (async authorization before handshake)
    // =========================================================================

    describe('onCreate await and timeout', () => {

        afterEach(() => {
            jest.useRealTimers();
        });

        function setupOnCreateUpgrade(onCreate) {
            const namespace = {
                path: '/api/1/ws/rooms/lobby',
                requireAuth: false,
                requireRoles: [],
                clients: new Map(),
                onCreate,
                _onConnect: jest.fn()
            };
            WebSocketController.namespaces.set(namespace.path, namespace);
            const mockRequest = WebSocketTestUtils.createMockUpgradeRequest({
                url: namespace.path,
                session: WebSocketTestUtils.createAuthenticatedSession()
            });
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const handleUpgradeMock = jest.fn((req, socket, head, callback) => {
                const ws = new WebSocketTestUtils.MockWebSocket();
                callback(ws);
            });
            WebSocketController.wss = {
                handleUpgrade: handleUpgradeMock
            };
            return { namespace, mockRequest, mockSocket, handleUpgradeMock };
        }

        async function completeOnCreateUpgrade(onCreate) {
            const setup = setupOnCreateUpgrade(onCreate);
            await WebSocketController._completeUpgrade(
                setup.mockRequest,
                setup.mockSocket,
                {},
                setup.namespace,
                null,
                { roomName: 'lobby' },
                setup.mockRequest.session.user,
                setup.mockRequest.session.user.username,
                {},
                setup.namespace.path
            );
            return setup;
        }

        test('async onCreate resolving to ctx completes upgrade with resolved ctx, not a Promise', async () => {
            const setup = await completeOnCreateUpgrade(async (req, ctx) => ctx);

            expect(setup.mockSocket.destroyed).not.toBe(true);
            expect(setup.handleUpgradeMock).toHaveBeenCalled();
            expect(setup.namespace._onConnect).toHaveBeenCalled();
            const conn = setup.namespace._onConnect.mock.calls[0][0];
            expect(conn.ctx.username).toBe('testuser');
            expect(typeof conn.ctx.username).toBe('string');
            expect(conn.ctx.then).toBeUndefined();
        });

        test('async onCreate resolving null destroys the socket and never upgrades', async () => {
            const setup = await completeOnCreateUpgrade(async () => null);

            expect(setup.mockSocket.destroyed).toBe(true);
            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test('async onCreate resolving a number destroys the socket and never upgrades', async () => {
            const setup = await completeOnCreateUpgrade(async () => 1008);

            expect(setup.mockSocket.destroyed).toBe(true);
            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test('rejected onCreate Promise destroys the socket and never upgrades', async () => {
            const setup = await completeOnCreateUpgrade(() => Promise.reject(new Error('denied')));

            expect(setup.mockSocket.destroyed).toBe(true);
            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test('thrown onCreate error destroys the socket and never upgrades', async () => {
            const setup = await completeOnCreateUpgrade(async () => {
                throw new Error('boom');
            });

            expect(setup.mockSocket.destroyed).toBe(true);
            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test('onCreate that never settles is destroyed after onCreateTimeoutMs', async () => {
            jest.useFakeTimers();
            const setup = setupOnCreateUpgrade(() => new Promise(() => {}));
            const pending = WebSocketController._completeUpgrade(
                setup.mockRequest,
                setup.mockSocket,
                {},
                setup.namespace,
                null,
                { roomName: 'lobby' },
                setup.mockRequest.session.user,
                setup.mockRequest.session.user.username,
                {},
                setup.namespace.path
            );

            await jest.advanceTimersByTimeAsync(5000);
            await pending;

            expect(setup.mockSocket.destroyed).toBe(true);
            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test('socket destroyed while onCreate is pending does not reach handleUpgrade', async () => {
            let resolveOnCreate;
            const setup = setupOnCreateUpgrade(() => new Promise((resolve) => {
                resolveOnCreate = resolve;
            }));
            const pending = WebSocketController._completeUpgrade(
                setup.mockRequest,
                setup.mockSocket,
                {},
                setup.namespace,
                null,
                { roomName: 'lobby' },
                setup.mockRequest.session.user,
                setup.mockRequest.session.user.username,
                {},
                setup.namespace.path
            );

            setup.mockSocket.destroy();
            resolveOnCreate(setup.mockRequest.session ? {
                username: 'testuser',
                ip: '127.0.0.1',
                roles: ['user'],
                firstName: 'Test',
                lastName: 'User',
                initials: 'TU',
                params: { roomName: 'lobby' }
            } : {});
            await pending;

            expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
        });

        test.each([
            ['ctx', (req, ctx) => ctx, false],
            ['null', () => null, true],
            ['number', () => 1008, true],
            ['undefined', () => undefined, false]
        ])('synchronous onCreate returning %s behaves as before', async (_label, onCreate, expectDestroyed) => {
            const setup = await completeOnCreateUpgrade(onCreate);

            if (expectDestroyed) {
                expect(setup.mockSocket.destroyed).toBe(true);
                expect(setup.handleUpgradeMock).not.toHaveBeenCalled();
            } else {
                expect(setup.mockSocket.destroyed).not.toBe(true);
                expect(setup.handleUpgradeMock).toHaveBeenCalled();
            }
        });
    });

    // =========================================================================
    // BROADCASTING TESTS (High Priority)
    // =========================================================================

    describe('Broadcasting', () => {

        test('should broadcast to all connected clients in namespace', () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };

            const client1 = {
                id: 'client1',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };
            const client2 = {
                id: 'client2',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };

            namespace.clients.set('client1', client1);
            namespace.clients.set('client2', client2);
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            const testData = { type: 'notification', message: 'Hello' };

            // Act (W-154 Phase 3: broadcast(data, ctx))
            WebSocketController.broadcast('/api/1/ws/test', testData, { username: 'testuser', ip: '0.0.0.0' });

            // Assert
            const messages1 = WebSocketTestUtils.getSentMessages(client1.ws);
            const messages2 = WebSocketTestUtils.getSentMessages(client2.ws);

            expect(messages1).toHaveLength(1);
            expect(messages2).toHaveLength(1);
            expect(messages1[0].success).toBe(true);
            expect(messages1[0].data.ctx).toEqual({ username: 'testuser', ip: '0.0.0.0' });
            expect(messages1[0].data.type).toBe('notification');
            expect(messages1[0].data.message).toBe('Hello');
        });

        test('should include username in broadcast messages', () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };

            const client = {
                id: 'client1',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };

            namespace.clients.set('client1', client);
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            // Act (W-154 Phase 3: broadcast(data, ctx))
            WebSocketController.broadcast('/api/1/ws/test', { type: 'test' }, { username: 'alice', ip: '0.0.0.0' });

            // Assert
            const messages = WebSocketTestUtils.getSentMessages(client.ws);
            expect(messages[0].data.ctx.username).toBe('alice');
        });

        test('should format message with success wrapper', () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };

            const client = {
                id: 'client1',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };

            namespace.clients.set('client1', client);
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            // Act (no ctx => default ctx)
            WebSocketController.broadcast('/api/1/ws/test', { type: 'test', data: 123 });

            // Assert (payload has ctx from W-155: full DEFAULT_CTX)
            const messages = WebSocketTestUtils.getSentMessages(client.ws);
            expect(messages[0]).toHaveProperty('success', true);
            expect(messages[0]).toHaveProperty('data');
            expect(messages[0].data.type).toBe('test');
            expect(messages[0].data.data).toBe(123);
            expect(messages[0].data.ctx).toEqual({
                username: '_system',
                ip: '0.0.0.0',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            });
        });

        test('should only send to clients with readyState === 1 (OPEN)', () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };

            const client1 = {
                id: 'client1',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };
            client1.ws.readyState = 1; // OPEN

            const client2 = {
                id: 'client2',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };
            client2.ws.readyState = 0; // CONNECTING

            const client3 = {
                id: 'client3',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };
            client3.ws.readyState = 3; // CLOSED

            namespace.clients.set('client1', client1);
            namespace.clients.set('client2', client2);
            namespace.clients.set('client3', client3);
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            // Act
            WebSocketController.broadcast('/api/1/ws/test', { type: 'test' });

            // Assert
            expect(client1.ws.sentMessages).toHaveLength(1);
            expect(client2.ws.sentMessages).toHaveLength(0);
            expect(client3.ws.sentMessages).toHaveLength(0);
        });

        test('should not affect clients in other namespaces', () => {
            // Arrange
            const namespace1 = {
                path: '/api/1/ws/test1',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };
            const namespace2 = {
                path: '/api/1/ws/test2',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                }
            };

            const client1 = {
                id: 'client1',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };
            const client2 = {
                id: 'client2',
                ws: new WebSocketTestUtils.MockWebSocket(),
                lastPing: Date.now(),
                lastPong: Date.now()
            };

            namespace1.clients.set('client1', client1);
            namespace2.clients.set('client2', client2);
            WebSocketController.namespaces.set('/api/1/ws/test1', namespace1);
            WebSocketController.namespaces.set('/api/1/ws/test2', namespace2);

            // Act
            WebSocketController.broadcast('/api/1/ws/test1', { type: 'test' });

            // Assert
            expect(client1.ws.sentMessages).toHaveLength(1);
            expect(client2.ws.sentMessages).toHaveLength(0);
        });

        test('should handle non-existent namespace gracefully', () => {
            // Act & Assert - should not throw
            expect(() => {
                WebSocketController.broadcast('/api/1/ws/nonexistent', { type: 'test' });
            }).not.toThrow();

            // The key behavior is that it doesn't throw - error is logged internally
            // We've verified above that it didn't throw
        });
    });

    // =========================================================================
    // NAMESPACE REGISTRATION TESTS (High Priority)
    // =========================================================================

    describe('Namespace Registration', () => {

        test('should create namespace successfully (W-154)', () => {
            const path = '/api/1/ws/test';
            const ns = WebSocketController.createNamespace(path, { requireAuth: false });

            expect(WebSocketController.namespaces.has(path)).toBe(true);
            const namespace = WebSocketController.namespaces.get(path);
            expect(namespace.path).toBe(path);
            expect(namespace.requireAuth).toBe(false);
            expect(ns.broadcast).toBeDefined();
            expect(ns.sendToClient).toBeDefined();
            expect(ns.getStats).toBeDefined();
        });

        test('should validate /api/1/ws/* path prefix', () => {
            expect(() => {
                WebSocketController.createNamespace('/invalid/path', {});
            }).toThrow();
        });

        test('should store callbacks correctly via .onConnect/.onMessage/.onDisconnect', () => {
            const onConnect = jest.fn();
            const onMessage = jest.fn();
            const onDisconnect = jest.fn();

            const ns = WebSocketController.createNamespace('/api/1/ws/test', {})
                .onConnect(onConnect)
                .onMessage(onMessage)
                .onDisconnect(onDisconnect);

            const namespace = WebSocketController.namespaces.get('/api/1/ws/test');
            expect(namespace._onConnect).toBe(onConnect);
            expect(namespace._onMessage).toBe(onMessage);
            expect(namespace._onDisconnect).toBe(onDisconnect);
            expect(ns).toBe(namespace);
        });

        test('should handle requireAuth option', () => {
            WebSocketController.createNamespace('/api/1/ws/test-auth', { requireAuth: true });
            const namespace = WebSocketController.namespaces.get('/api/1/ws/test-auth');
            expect(namespace.requireAuth).toBe(true);
        });

        test('should handle requireRoles option', () => {
            WebSocketController.createNamespace('/api/1/ws/test-roles', {
                requireAuth: true,
                requireRoles: ['admin', 'root']
            });
            const namespace = WebSocketController.namespaces.get('/api/1/ws/test-roles');
            expect(namespace.requireRoles).toEqual(['admin', 'root']);
        });
    });

    // =========================================================================
    // ASYNC onMessage (W-149)
    // =========================================================================

    describe('Async onMessage', () => {

        test('should send error to client when async onMessage rejects', async () => {
            // Arrange
            const clientId = 'test-client-1';
            const mockWs = new WebSocketTestUtils.MockWebSocket();
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    messagesPerHour: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                },
                _onMessage: jest.fn().mockRejectedValue(new Error('async error'))
            };
            namespace.clients.set(clientId, {
                ws: mockWs,
                ctx: { username: '(guest)', ip: '0.0.0.0', roles: [], firstName: '', lastName: '', initials: '', params: {} },
                lastPing: Date.now(),
                lastPong: Date.now()
            });
            const data = Buffer.from(JSON.stringify({ type: 'test' }));

            // W-155: New signature (no user, username)
            await WebSocketController._onMessage(clientId, namespace, data);

            // Assert: client receives error message (same format as sync throw)
            expect(mockWs.sentMessages).toHaveLength(1);
            const sent = JSON.parse(mockWs.sentMessages[0]);
            expect(sent.success).toBe(false);
            expect(sent.error).toBe('async error');
            expect(sent.code).toBe(500);
            expect(sent.username).toBe('');
        });
    });

    // =========================================================================
    // CLIENT CONNECTION TESTS (High Priority)
    // =========================================================================

    describe('Client Connection', () => {

        test('should assign unique client ID', () => {
            // Arrange
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect: jest.fn()
            };
            const ws = new WebSocketTestUtils.MockWebSocket();
            const ctx = {
                username: 'testuser',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            WebSocketController._onConnection(ws, namespace, ctx, null);

            expect(namespace.clients.size).toBe(1);
            const clientId = Array.from(namespace.clients.keys())[0];
            expect(clientId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });

        test('should use client-provided UUID if valid', () => {
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect: jest.fn()
            };
            const ws = new WebSocketTestUtils.MockWebSocket();
            const clientUUID = '12345678-1234-4567-8901-123456789012';

            const ctx = {
                username: '(guest)',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            WebSocketController._onConnection(ws, namespace, ctx, clientUUID);

            expect(namespace.clients.has(clientUUID)).toBe(true);
        });

        test('should store client in namespace', () => {
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect: jest.fn()
            };
            const ws = new WebSocketTestUtils.MockWebSocket();
            const ctx = {
                username: '(guest)',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            WebSocketController._onConnection(ws, namespace, ctx, null);

            expect(namespace.clients.size).toBe(1);
            const client = Array.from(namespace.clients.values())[0];
            expect(client.ws).toBe(ws);
        });

        test('should call onConnect callback with conn (W-155: ctx-only)', () => {
            const _onConnect = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect
            };
            const ws = new WebSocketTestUtils.MockWebSocket();
            const ctx = {
                username: 'testuser',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            WebSocketController._onConnection(ws, namespace, ctx, null);

            expect(_onConnect).toHaveBeenCalledTimes(1);
            const conn = _onConnect.mock.calls[0][0];
            expect(conn.clientId).toBeDefined();
            expect(conn.user).toBeUndefined(); // W-155: no conn.user
            expect(conn.ctx).toEqual(ctx);
        });

        test('should initialize ping/pong timestamps', () => {
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect: jest.fn()
            };
            const ws = new WebSocketTestUtils.MockWebSocket();

            const ctx = {
                username: '(guest)',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            const beforeTime = Date.now();
            WebSocketController._onConnection(ws, namespace, ctx, null);
            const afterTime = Date.now();

            // Assert
            const client = Array.from(namespace.clients.values())[0];
            expect(client.lastPing).toBeGreaterThanOrEqual(beforeTime);
            expect(client.lastPing).toBeLessThanOrEqual(afterTime);
            expect(client.lastPong).toBeGreaterThanOrEqual(beforeTime);
            expect(client.lastPong).toBeLessThanOrEqual(afterTime);
        });

        test('connect and disconnect lifecycle is logDebug, handler errors stay logError', () => {
            const _onDisconnect = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                _onConnect: jest.fn(),
                _onDisconnect
            };
            const ws = new WebSocketTestUtils.MockWebSocket();
            const ctx = {
                username: 'testuser',
                ip: '127.0.0.1',
                roles: [],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };

            WebSocketController._onConnection(ws, namespace, ctx, '12345678-1234-4567-8901-123456789012');
            expect(LogController.logDebug).toHaveBeenCalledWith(
                ctx,
                'websocket._onConnection',
                expect.stringContaining('connected to /api/1/ws/test')
            );
            expect(LogController.logInfo.mock.calls.some((call) =>
                call[1] === 'websocket._onConnection'
            )).toBe(false);

            WebSocketController._onDisconnect('12345678-1234-4567-8901-123456789012', namespace);
            expect(LogController.logDebug).toHaveBeenCalledWith(
                ctx,
                'websocket._onDisconnect',
                expect.stringContaining('disconnected from /api/1/ws/test')
            );
            expect(LogController.logInfo.mock.calls.some((call) =>
                call[1] === 'websocket._onDisconnect'
            )).toBe(false);
            expect(_onDisconnect).toHaveBeenCalledTimes(1);
        });

        test('admin and test namespace lifecycle is logDebug', () => {
            WebSocketController._registerTestNamespace();
            const ns = WebSocketController.namespaces.get('/api/1/ws/jpulse-ws-test');
            expect(ns).toBeDefined();
            const ctx = {
                username: 'siteadmin',
                ip: '127.0.0.1',
                roles: ['admin'],
                firstName: '',
                lastName: '',
                initials: '',
                params: {}
            };
            ns._onConnect({ clientId: 'abc', ctx, message: {} });
            expect(LogController.logDebug).toHaveBeenCalledWith(
                ctx,
                'websocket._registerTestNamespace',
                expect.stringContaining('Test client connected')
            );
            expect(LogController.logInfo.mock.calls.some((call) =>
                call[1] === 'websocket._registerTestNamespace'
            )).toBe(false);
        });
    });

    // =========================================================================
    // SESSION INTEGRATION TESTS (High Priority)
    // =========================================================================

    describe('Session Integration', () => {

        test('should invoke sessionMiddleware during upgrade', () => {
            // Arrange
            const mockSessionMiddleware = jest.fn((req, res, next) => {
                // Simulate session being available
                req.session = WebSocketTestUtils.createAuthenticatedSession();
                next();
            });
            WebSocketController.sessionMiddleware = mockSessionMiddleware;

            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: false,
                requireRoles: [],
                clients: new Map()
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            const mockRequest = {
                url: '/api/1/ws/test',
                headers: {}
            };
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            // Act
            WebSocketController._handleUpgrade(mockRequest, mockSocket, mockHead);

            // Assert
            expect(mockSessionMiddleware).toHaveBeenCalledWith(mockRequest, {}, expect.any(Function));
        });

        test('should extract user from session', () => {
            // Arrange
            const testUser = {
                username: 'alice',
                roles: ['admin']
            };

            const mockSessionMiddleware = jest.fn((req, res, next) => {
                req.session = { user: testUser };
                next();
            });
            WebSocketController.sessionMiddleware = mockSessionMiddleware;

            const _onConnect = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: true,
                requireRoles: [],
                clients: new Map(),
                _onConnect
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            AuthController.isAuthenticated = jest.fn().mockReturnValue(true);

            WebSocketController.wss = {
                handleUpgrade: jest.fn((req, socket, head, callback) => {
                    const ws = new WebSocketTestUtils.MockWebSocket();
                    callback(ws);
                })
            };

            const mockRequest = {
                url: '/api/1/ws/test',
                headers: {}
            };
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            WebSocketController._handleUpgrade(mockRequest, mockSocket, mockHead);

            expect(_onConnect).toHaveBeenCalled();
            const conn = _onConnect.mock.calls[0][0];
            expect(conn.user).toBeUndefined(); // W-155: no conn.user
            expect(conn.ctx.username).toEqual('alice');
            expect(conn.ctx.roles).toEqual(['admin']);
        });

        test('should extract username from user object', () => {
            // Arrange
            const mockSessionMiddleware = jest.fn((req, res, next) => {
                req.session = WebSocketTestUtils.createAuthenticatedSession({ username: 'bob' });
                next();
            });
            WebSocketController.sessionMiddleware = mockSessionMiddleware;

            const _onConnect = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                requireAuth: false,
                requireRoles: [],
                clients: new Map(),
                _onConnect
            };
            WebSocketController.namespaces.set('/api/1/ws/test', namespace);

            WebSocketController.wss = {
                handleUpgrade: jest.fn((req, socket, head, callback) => {
                    const ws = new WebSocketTestUtils.MockWebSocket();
                    callback(ws);
                })
            };

            const mockRequest = {
                url: '/api/1/ws/test',
                headers: {}
            };
            const mockSocket = WebSocketTestUtils.createMockSocket();
            const mockHead = {};

            WebSocketController._handleUpgrade(mockRequest, mockSocket, mockHead);

            expect(_onConnect).toHaveBeenCalled();
        });
    });

    // =========================================================================
    // W-155: Dynamic Namespaces (low-hanging unit tests)
    // =========================================================================

    describe('W-155 Dynamic Namespaces', () => {

        test('createNamespace with :param registers pattern and does not add to namespaces', () => {
            const ns = WebSocketController.createNamespace('/api/1/ws/hello-rooms/:roomName', { requireAuth: false });
            expect(WebSocketController.namespaces.has('/api/1/ws/hello-rooms/:roomName')).toBe(false);
            expect(WebSocketController.namespaces.size).toBe(0);
            expect(WebSocketController.patternNamespaces).toHaveLength(1);
            expect(WebSocketController.patternNamespaces[0].pattern).toBe('/api/1/ws/hello-rooms/:roomName');
            expect(WebSocketController.patternNamespaces[0].paramNames).toEqual(['roomName']);
            expect(ns).toBe(WebSocketController.patternNamespaces[0].templateNsObject);
        });

        test('pattern regex matches path and extracts params', () => {
            WebSocketController.createNamespace('/api/1/ws/rooms/:roomName', {});
            const { regex, paramNames } = WebSocketController.patternNamespaces[0];
            const pathname = '/api/1/ws/rooms/amsterdam';
            const match = pathname.match(regex);
            expect(match).not.toBeNull();
            expect(match[1]).toBe('amsterdam');
            const params = {};
            paramNames.forEach((name, i) => { params[name] = match[i + 1]; });
            expect(params).toEqual({ roomName: 'amsterdam' });
        });

        test('pattern with multiple params extracts all', () => {
            WebSocketController.createNamespace('/api/1/ws/maps/:mapId/bubbles/:bubbleId', {});
            expect(WebSocketController.patternNamespaces).toHaveLength(1);
            const { regex, paramNames } = WebSocketController.patternNamespaces[0];
            expect(paramNames).toEqual(['mapId', 'bubbleId']);
            const pathname = '/api/1/ws/maps/123/bubbles/456';
            const match = pathname.match(regex);
            expect(match).not.toBeNull();
            expect(match[1]).toBe('123');
            expect(match[2]).toBe('456');
        });

        test('removeNamespace returns false when path not found', () => {
            const result = WebSocketController.removeNamespace('/api/1/ws/nonexistent', { removeIfEmpty: true });
            expect(result).toBe(false);
        });

        test('removeNamespace with removeIfEmpty true and no clients removes namespace', () => {
            WebSocketController.createNamespace('/api/1/ws/remove-me', {});
            expect(WebSocketController.namespaces.has('/api/1/ws/remove-me')).toBe(true);
            const result = WebSocketController.removeNamespace('/api/1/ws/remove-me', { removeIfEmpty: true });
            expect(result).toBe(true);
            expect(WebSocketController.namespaces.has('/api/1/ws/remove-me')).toBe(false);
        });

        test('removeNamespace with removeIfEmpty true and clients present returns false', () => {
            const ns = WebSocketController.createNamespace('/api/1/ws/has-clients', {});
            ns.clients.set('client-1', { ws: {}, ctx: {}, lastPing: 0, lastPong: 0 });
            const result = WebSocketController.removeNamespace('/api/1/ws/has-clients', { removeIfEmpty: true });
            expect(result).toBe(false);
            expect(WebSocketController.namespaces.has('/api/1/ws/has-clients')).toBe(true);
        });

        test('removeNamespace with removeIfEmpty false removes namespace even with clients', () => {
            const ns = WebSocketController.createNamespace('/api/1/ws/force-remove', {});
            ns.clients.set('client-1', { ws: {}, ctx: {}, lastPing: 0, lastPong: 0 });
            const result = WebSocketController.removeNamespace('/api/1/ws/force-remove', { removeIfEmpty: false });
            expect(result).toBe(true);
            expect(WebSocketController.namespaces.has('/api/1/ws/force-remove')).toBe(false);
        });

        test('namespace.removeIfEmpty() returns true when no clients', () => {
            const ns = WebSocketController.createNamespace('/api/1/ws/empty-room', {});
            expect(WebSocketController.namespaces.has('/api/1/ws/empty-room')).toBe(true);
            const result = ns.removeIfEmpty();
            expect(result).toBe(true);
            expect(WebSocketController.namespaces.has('/api/1/ws/empty-room')).toBe(false);
        });

        test('namespace.removeIfEmpty() returns false when clients present', () => {
            const ns = WebSocketController.createNamespace('/api/1/ws/occupied', {});
            ns.clients.set('c1', { ws: {}, ctx: {}, lastPing: 0, lastPong: 0 });
            const result = ns.removeIfEmpty();
            expect(result).toBe(false);
            expect(WebSocketController.namespaces.has('/api/1/ws/occupied')).toBe(true);
        });
    });

    // =========================================================================
    // W-158: PUBLIC ACCESS WHITELIST
    // =========================================================================

    describe('W-158: Public access whitelist', () => {

        let savedWebsocketConfig;

        beforeEach(() => {
            savedWebsocketConfig = global.appConfig?.controller?.websocket;
        });

        afterEach(() => {
            if (global.appConfig?.controller) {
                global.appConfig.controller.websocket = savedWebsocketConfig;
            }
        });

        test('_isPathWhitelisted returns true for exact suffix match', () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                publicAccess: { enabled: true, whitelisted: ['jpulse-ws-status', 'jpulse-ws-test'] }
            };
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/jpulse-ws-status')).toBe(true);
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/jpulse-ws-test')).toBe(true);
        });

        test('_isPathWhitelisted returns true for prefix pattern (hello-*)', () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                publicAccess: { enabled: true, whitelisted: ['hello-*'] }
            };
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/hello-emoji')).toBe(true);
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/hello-todo')).toBe(true);
        });

        test('_isPathWhitelisted returns false for non-whitelisted path', () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                publicAccess: { enabled: true, whitelisted: ['jpulse-ws-status', 'hello-*'] }
            };
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/internal-admin')).toBe(false);
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/other')).toBe(false);
        });

        test('_isPathWhitelisted returns false when whitelist empty or missing', () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = { publicAccess: { enabled: true, whitelisted: [] } };
            expect(WebSocketController._isPathWhitelisted('/api/1/ws/jpulse-ws-status')).toBe(false);
        });

        test('_filterStatsByWhitelist keeps only whitelisted namespaces and activity log entries', () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                publicAccess: { enabled: true, whitelisted: ['jpulse-ws-status', 'hello-*'] }
            };
            const metrics = {
                component: 'WebSocketController',
                stats: {
                    uptime: 100,
                    totalMessages: 50,
                    namespaces: [
                        { path: '/api/1/ws/jpulse-ws-status', status: 'green', clientCount: 1 },
                        { path: '/api/1/ws/hello-emoji', status: 'red', clientCount: 0 },
                        { path: '/api/1/ws/internal', status: 'red', clientCount: 0 }
                    ],
                    activityLog: [
                        { namespace: '/api/1/ws/jpulse-ws-status', message: 'a' },
                        { namespace: '/api/1/ws/internal', message: 'b' },
                        { namespace: '/api/1/ws/hello-todo', message: 'c' }
                    ]
                }
            };
            const out = WebSocketController._filterStatsByWhitelist(metrics);
            expect(out.stats.namespaces).toHaveLength(2);
            expect(out.stats.namespaces.map(n => n.path)).toEqual(['/api/1/ws/jpulse-ws-status', '/api/1/ws/hello-emoji']);
            expect(out.stats.activityLog).toHaveLength(2);
            expect(out.stats.activityLog.map(e => e.namespace)).toEqual(['/api/1/ws/jpulse-ws-status', '/api/1/ws/hello-todo']);
        });
    });

    // =========================================================================
    // W-158: MESSAGE LIMITS (RATE LIMIT AND SIZE)
    // =========================================================================

    describe('W-158: Message limits', () => {

        let savedWebsocketConfig;

        beforeEach(() => {
            savedWebsocketConfig = global.appConfig?.controller?.websocket;
        });

        afterEach(() => {
            if (global.appConfig?.controller) {
                global.appConfig.controller.websocket = savedWebsocketConfig;
            }
        });

        test('drops oversized message and does not call onMessage handler', async () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                messageLimits: { maxSize: 10, interval: 1000, maxMessages: 100 }
            };
            const clientId = 'rate-test-client';
            const mockWs = new WebSocketTestUtils.MockWebSocket();
            const onMessage = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    messagesPerHour: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                },
                _onMessage: onMessage
            };
            namespace.clients.set(clientId, {
                ws: mockWs,
                ctx: { username: 'u', ip: '0.0.0.0', roles: [], firstName: '', lastName: '', initials: '', params: {} },
                lastPing: Date.now(),
                lastPong: Date.now(),
                messageTimestamps: []
            });
            const data = Buffer.alloc(11);

            await WebSocketController._onMessage(clientId, namespace, data);

            expect(onMessage).not.toHaveBeenCalled();
            // W-208: rejection reply instead of silent drop
            expect(mockWs.sentMessages.length).toBeGreaterThanOrEqual(1);
            const sent = JSON.parse(mockWs.sentMessages[0]);
            expect(sent.success).toBe(false);
            expect(sent.code).toBe('MESSAGE_TOO_LARGE');
            expect(sent.details.limit).toBe(10);
            expect(namespace.stats.dropped.oversize).toBe(1);
        });

        test('drops message when rate limit exceeded (maxMessages per interval)', async () => {
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                messageLimits: { maxSize: 65536, interval: 10000, maxMessages: 2 }
            };
            const clientId = 'rate-test-client';
            const mockWs = new WebSocketTestUtils.MockWebSocket();
            const onMessage = jest.fn();
            const namespace = {
                path: '/api/1/ws/test',
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    messagesPerHour: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: []
                },
                _onMessage: onMessage
            };
            namespace.clients.set(clientId, {
                ws: mockWs,
                ctx: { username: 'u', ip: '0.0.0.0', roles: [], firstName: '', lastName: '', initials: '', params: {} },
                lastPing: Date.now(),
                lastPong: Date.now(),
                messageTimestamps: []
            });

            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: '1' })));
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: '2' })));
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: '3' })));

            expect(onMessage).toHaveBeenCalledTimes(2);
            const last = JSON.parse(mockWs.sentMessages[mockWs.sentMessages.length - 1]);
            expect(last.code).toBe('RATE_LIMIT_EXCEEDED');
            expect(namespace.stats.dropped.rateLimit).toBe(1);
        });
    });

    // -------------------------------------------------------------------------
    // W-208: per-namespace limits, rejection details, request/response
    // -------------------------------------------------------------------------
    describe('W-208: per-namespace limits and request helper', () => {
        let savedWebsocketConfig;

        beforeEach(() => {
            savedWebsocketConfig = global.appConfig?.controller?.websocket;
            global.appConfig = global.appConfig || {};
            global.appConfig.controller = global.appConfig.controller || {};
            global.appConfig.controller.websocket = {
                messageLimits: { maxSize: 100, interval: 1000, maxMessages: 50 }
            };
            if (!global.CommonUtils) {
                global.CommonUtils = { generateUuid: () => 'test-uuid-' + Math.random().toString(16).slice(2) };
            }
        });

        afterEach(() => {
            if (global.appConfig?.controller) {
                global.appConfig.controller.websocket = savedWebsocketConfig;
            }
            WebSocketController.pendingRequests.clear();
        });

        function makeNs(overrides = {}) {
            const mockWs = new WebSocketTestUtils.MockWebSocket();
            const namespace = {
                path: '/api/1/ws/w208',
                messageLimits: null,
                clients: new Map(),
                stats: {
                    totalMessages: 0,
                    messagesPerHour: 0,
                    lastActivity: Date.now(),
                    messageTimestamps: [],
                    dropped: { oversize: 0, rateLimit: 0, invalid: 0 }
                },
                _onMessage: null,
                ...overrides
            };
            const clientId = 'c1';
            namespace.clients.set(clientId, {
                ws: mockWs,
                ctx: { username: 'u', ip: '0.0.0.0', roles: [], firstName: '', lastName: '', initials: '', params: {} },
                lastPing: Date.now(),
                lastPong: Date.now(),
                messageTimestamps: []
            });
            return { namespace, clientId, mockWs };
        }

        test('getEffectiveLimits falls back per-field to global config', () => {
            const limits = WebSocketController.getEffectiveLimits({
                messageLimits: { maxSize: 999 }
            });
            expect(limits.maxSize).toBe(999);
            expect(limits.interval).toBe(1000);
            expect(limits.maxMessages).toBe(50);
        });

        test('createNamespace stores messageLimits and pattern template inherits them', () => {
            const template = WebSocketController.createNamespace('/api/1/ws/w208-rooms/:room', {
                requireAuth: false,
                messageLimits: { maxSize: 2048 }
            });
            expect(template.messageLimits.maxSize).toBe(2048);

            const pattern = WebSocketController.patternNamespaces.find(p => p.pattern === '/api/1/ws/w208-rooms/:room');
            expect(pattern.templateNsObject.messageLimits.maxSize).toBe(2048);
        });

        test('namespace maxSize override is used for oversize check', async () => {
            const { namespace, clientId, mockWs } = makeNs({
                messageLimits: { maxSize: 5 }
            });
            await WebSocketController._onMessage(clientId, namespace, Buffer.alloc(6));
            const sent = JSON.parse(mockWs.sentMessages[0]);
            expect(sent.code).toBe('MESSAGE_TOO_LARGE');
            expect(sent.details.limit).toBe(5);
        });

        test('rate-limit rejection echoes requestId and includes retryAfterMs', async () => {
            global.appConfig.controller.websocket = {
                messageLimits: { maxSize: 65536, interval: 10000, maxMessages: 1 }
            };
            const { namespace, clientId, mockWs } = makeNs();
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: 'a' })));
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({
                type: 'b',
                requestId: 'req-1'
            })));
            const sent = JSON.parse(mockWs.sentMessages[mockWs.sentMessages.length - 1]);
            expect(sent.code).toBe('RATE_LIMIT_EXCEEDED');
            expect(sent.requestId).toBe('req-1');
            expect(typeof sent.details.retryAfterMs).toBe('number');
        });

        test('unsolicited rate-limit notice is sent only once per window', async () => {
            global.appConfig.controller.websocket = {
                messageLimits: { maxSize: 65536, interval: 10000, maxMessages: 1 }
            };
            const { namespace, clientId, mockWs } = makeNs();
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: 'a' })));
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: 'b' })));
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({ type: 'c' })));
            const rateReplies = mockWs.sentMessages
                .map(s => JSON.parse(s))
                .filter(m => m.code === 'RATE_LIMIT_EXCEEDED');
            expect(rateReplies).toHaveLength(1);
            expect(namespace.stats.dropped.rateLimit).toBe(2);
        });

        test('conn.reply echoes requestId; handler throw echoes requestId', async () => {
            const { namespace, clientId, mockWs } = makeNs({
                _onMessage: (conn) => {
                    conn.reply({ type: 'pong-data', data: { ok: true } });
                }
            });
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({
                type: 'ping-data',
                requestId: 'r-ok'
            })));
            const sent = JSON.parse(mockWs.sentMessages[0]);
            expect(sent.success).toBe(true);
            expect(sent.requestId).toBe('r-ok');
            expect(sent.data.type).toBe('pong-data');

            const { namespace: ns2, clientId: c2, mockWs: ws2 } = makeNs({
                path: '/api/1/ws/w208-err',
                _onMessage: () => { throw new Error('boom'); }
            });
            WebSocketController.namespaces.set(ns2.path, ns2);
            await WebSocketController._onMessage(c2, ns2, Buffer.from(JSON.stringify({
                type: 'x',
                requestId: 'r-err'
            })));
            const errMsg = JSON.parse(ws2.sentMessages[0]);
            expect(errMsg.success).toBe(false);
            expect(errMsg.requestId).toBe('r-err');
            expect(errMsg.error).toBe('boom');
        });

        test('auto NO_REPLY when handler does not answer a correlated request', async () => {
            const { namespace, clientId, mockWs } = makeNs({
                _onMessage: () => { /* no reply */ }
            });
            await WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({
                type: 'need-reply',
                requestId: 'r-none'
            })));
            const sent = JSON.parse(mockWs.sentMessages[0]);
            expect(sent.code).toBe('NO_REPLY');
            expect(sent.requestId).toBe('r-none');
        });

        test('WebSocketController.request resolves on client reply', async () => {
            const { namespace, clientId, mockWs } = makeNs();
            WebSocketController.namespaces.set(namespace.path, namespace);

            const pending = WebSocketController.request(clientId, namespace.path, {
                type: 'tool-call',
                data: { name: 'x' }
            }, { timeoutMs: 2000 });

            expect(mockWs.sentMessages).toHaveLength(1);
            const outbound = JSON.parse(mockWs.sentMessages[0]);
            expect(outbound.requestId).toBeTruthy();
            expect(outbound.data.type).toBe('tool-call');

            // Simulate client reply arriving
            const replyPromise = WebSocketController._onMessage(clientId, namespace, Buffer.from(JSON.stringify({
                type: 'tool-result',
                data: { value: 42 },
                requestId: outbound.requestId
            })));
            const result = await pending;
            await replyPromise;
            expect(result.success).toBe(true);
            expect(result.data.data.value).toBe(42);
            expect(result.requestId).toBe(outbound.requestId);
        });

        test('WebSocketController.request resolves NOT_CONNECTED when client missing', async () => {
            const result = await WebSocketController.request('missing', '/api/1/ws/none', { type: 'x' });
            expect(result.success).toBe(false);
            expect(result.code).toBe('NOT_CONNECTED');
        });
    });

    // -------------------------------------------------------------------------
    // W-176: revalidateClientSession
    // -------------------------------------------------------------------------
    describe('revalidateClientSession (W-176)', () => {
        let savedSessionMiddleware;

        beforeEach(() => {
            savedSessionMiddleware = WebSocketController.sessionMiddleware;
        });

        afterEach(() => {
            WebSocketController.sessionMiddleware = savedSessionMiddleware;
        });

        test('returns false when namespace is missing', async () => {
            const r = await WebSocketController.revalidateClientSession('/api/1/ws/none', 'c1');
            expect(r).toBe(false);
        });

        test('returns false when client is missing', async () => {
            WebSocketController.namespaces.set('/api/1/ws/test', {
                path: '/api/1/ws/test',
                clients: new Map()
            });
            const r = await WebSocketController.revalidateClientSession('/api/1/ws/test', 'missing');
            expect(r).toBe(false);
        });

        test('returns false when sessionMiddleware is not set', async () => {
            WebSocketController.sessionMiddleware = null;
            const clients = new Map();
            clients.set('c1', { req: { headers: { cookie: 'a=b' } }, ctx: { username: 'u' } });
            WebSocketController.namespaces.set('/api/1/ws/test', { path: '/api/1/ws/test', clients });
            const r = await WebSocketController.revalidateClientSession('/api/1/ws/test', 'c1');
            expect(r).toBe(false);
        });

        test('returns true when middleware sets authenticated session (no success log)', async () => {
            WebSocketController.sessionMiddleware = (req, res, next) => {
                req.session = { user: { isAuthenticated: true, username: 'alice' } };
                next();
            };
            const clients = new Map();
            clients.set('c1', { req: { headers: { cookie: 'sid=abc' } }, ctx: { username: 'alice' } });
            WebSocketController.namespaces.set('/api/1/ws/test', { path: '/api/1/ws/test', clients });
            const r = await WebSocketController.revalidateClientSession('/api/1/ws/test', 'c1');
            expect(r).toBe(true);
            expect(LogController.logInfo).not.toHaveBeenCalled();
        });

        test('returns false and logs info when session not authenticated', async () => {
            WebSocketController.sessionMiddleware = (req, res, next) => {
                req.session = { user: { isAuthenticated: false } };
                next();
            };
            const clients = new Map();
            clients.set('c1', { req: { headers: { cookie: 'sid=abc' } }, ctx: { username: 'bob' } });
            WebSocketController.namespaces.set('/api/1/ws/test', { path: '/api/1/ws/test', clients });
            const r = await WebSocketController.revalidateClientSession('/api/1/ws/test', 'c1');
            expect(r).toBe(false);
            expect(LogController.logInfo).toHaveBeenCalled();
        });
    });

    describe('Examples namespace /api/1/ws/jpulse-examples (W-299)', () => {

        test('registers as public namespace (requireAuth false)', () => {
            WebSocketController._registerExamplesNamespace();
            const ns = WebSocketController.namespaces.get('/api/1/ws/jpulse-examples');
            expect(ns).toBeDefined();
            expect(ns.requireAuth).toBe(false);
        });

        test('echo without requestId echoes to sender via sendToClient', () => {
            WebSocketController._registerExamplesNamespace();
            const ns = WebSocketController.namespaces.get('/api/1/ws/jpulse-examples');
            const sendSpy = jest.spyOn(ns, 'sendToClient').mockImplementation(() => {});
            const conn = {
                clientId: 'c1',
                ctx: { username: 'guest' },
                message: { type: 'echo', data: { text: 'hi' } },
                reply: jest.fn(),
                replyError: jest.fn()
            };

            ns._onMessage(conn);

            expect(sendSpy).toHaveBeenCalledTimes(1);
            const [clientId, payload] = sendSpy.mock.calls[0];
            expect(clientId).toBe('c1');
            expect(payload.type).toBe('echo-result');
            expect(payload.data.text).toBe('hi');
            expect(payload.data.clientId).toBe('c1');
            expect(payload.data.serverTimestamp).toBeDefined();
            expect(conn.reply).not.toHaveBeenCalled();
        });

        test('echo with requestId uses conn.reply for round-trip correlation', () => {
            WebSocketController._registerExamplesNamespace();
            const ns = WebSocketController.namespaces.get('/api/1/ws/jpulse-examples');
            const sendSpy = jest.spyOn(ns, 'sendToClient').mockImplementation(() => {});
            const conn = {
                clientId: 'c2',
                ctx: { username: 'guest' },
                message: { type: 'echo', data: { text: 'round trip' }, requestId: 'req-1' },
                reply: jest.fn(),
                replyError: jest.fn()
            };

            ns._onMessage(conn);

            expect(conn.reply).toHaveBeenCalledTimes(1);
            const payload = conn.reply.mock.calls[0][0];
            expect(payload.type).toBe('echo-result');
            expect(payload.data.text).toBe('round trip');
            expect(sendSpy).not.toHaveBeenCalled();
        });

        test('ignores unknown message types (infrastructure handles NO_REPLY)', () => {
            WebSocketController._registerExamplesNamespace();
            const ns = WebSocketController.namespaces.get('/api/1/ws/jpulse-examples');
            const sendSpy = jest.spyOn(ns, 'sendToClient').mockImplementation(() => {});
            const conn = {
                clientId: 'c3',
                ctx: { username: 'guest' },
                message: { type: 'something-else', data: {}, requestId: 'req-2' },
                reply: jest.fn(),
                replyError: jest.fn()
            };

            ns._onMessage(conn);

            expect(sendSpy).not.toHaveBeenCalled();
            expect(conn.reply).not.toHaveBeenCalled();
            expect(conn.replyError).not.toHaveBeenCalled();
        });
    });
});

// EOF webapp/tests/unit/controller/websocket.test.js
