/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / Site Controller Registry Tests
 * @tagline         Unit tests for W-014 SiteControllerRegistry auto-discovery utility
 * @description     Tests site controller auto-discovery and API registration functionality
 * @file            webapp/tests/unit/utils/site-controller-registry.test.js
 * @version         2.0.29
 * @release         2026-12-14
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.19, Grok 4.6
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';

// Mock dependencies before importing modules that use them
jest.mock('fs', () => ({
    existsSync: jest.fn(),
    readdirSync: jest.fn(),
    readFileSync: jest.fn()
}));

jest.mock('../../../controller/log.js', () => ({
    logInfo: jest.fn(),
    logError: jest.fn()
}));

// Mock auth controller to avoid bcrypt native module loading
jest.mock('../../../controller/auth.js', () => ({
    default: {
        requireAuthentication: jest.fn((req, res, next) => next()),
        requireRole: jest.fn(() => (req, res, next) => next()),
        isAuthenticated: jest.fn(() => false)
    }
}));

// Mock user model to avoid bcrypt native module loading
jest.mock('../../../model/user.js', () => ({
    default: {
        findById: jest.fn(),
        findByUsername: jest.fn()
    }
}));

describe('SiteControllerRegistry (W-014)', () => {
    let SiteControllerRegistry;
    let LogController;
    const mockProjectRoot = '/Users/test/jpulse-framework';

    beforeEach(async () => {
        // Clear all mocks
        jest.clearAllMocks();

        // Mock global.appConfig to provide appDir
        global.appConfig = {
            system: {
                appDir: path.join(mockProjectRoot, 'webapp'),
                siteDir: path.join(mockProjectRoot, 'site/webapp'),
                projectRoot: mockProjectRoot
            }
        };

        // Mock global.PluginManager to return no active plugins (W-045)
        global.PluginManager = {
            initialized: false,
            getActivePlugins: () => []
        };

        // Import the modules - they will use the mocked fs
        const { default: SiteControllerRegistryModule } = await import('../../../utils/site-controller-registry.js');
        SiteControllerRegistry = SiteControllerRegistryModule;
        LogController = await import('../../../controller/log.js');

        // Clear the registry to ensure clean state
        SiteControllerRegistry.registry.controllers.clear();
        SiteControllerRegistry.registry.scanPath = null;
        SiteControllerRegistry.registry.lastScan = null;
        SiteControllerRegistry.registry.initialized = 0;
        SiteControllerRegistry.registry.initFailed = 0;
    });

    afterEach(() => {
        jest.restoreAllMocks();
        // Clean up global.PluginManager
        delete global.PluginManager;
    });

    describe('Controller Discovery', () => {
        test('should discover controllers with API methods', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            // Mock directory exists and contains files
            fs.existsSync.mockImplementation((dirPath) => {
                return dirPath === controllerDir;
            });

            fs.readdirSync.mockReturnValue(['hello.js', 'admin.js', 'readme.txt']);

            // Mock file content reading
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('hello.js')) {
                    return 'class HelloController { static async api(req, res) { return { message: "Hello" }; } }';
                }
                if (filePath.includes('admin.js')) {
                    return 'class AdminController { static index() { return "admin"; } }'; // No API method
                }
                return '';
            });

            // Mock controller files with API methods
            const mockHelloController = {
                api: jest.fn().mockReturnValue({ message: 'Hello from site' })
            };
            const mockAdminController = {
                index: jest.fn(), // No API method
                dashboard: jest.fn()
            };

            // Mock dynamic imports
            jest.doMock(path.join(controllerDir, 'hello.js'), () => ({
                default: mockHelloController
            }), { virtual: true });

            jest.doMock(path.join(controllerDir, 'admin.js'), () => ({
                default: mockAdminController
            }), { virtual: true });

            await SiteControllerRegistry.initialize();

            expect(fs.existsSync).toHaveBeenCalledWith(controllerDir);
            expect(fs.readdirSync).toHaveBeenCalledWith(controllerDir);
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 2 controller(s), 0 initialized, 1 API method(s)'
            );
        });

        test('should handle missing site controller directory', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            // Mock directory does not exist
            fs.existsSync.mockReturnValue(false);

            await SiteControllerRegistry.initialize();

            expect(fs.existsSync).toHaveBeenCalledWith(controllerDir);
            expect(fs.readdirSync).not.toHaveBeenCalled();
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Site controller directory not found - no site overrides to register'
            );
        });

        test('should filter out non-JS files', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue([
                'hello.js',
                'helloTodo.js',
                'admin.ts',      // TypeScript file - should be ignored
                'readme.txt',    // Text file - should be ignored
                'config.json',   // JSON file - should be ignored
                '.DS_Store',     // Hidden file - should be ignored
                'test.js'
            ]);

            // Mock file contents for API detection
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.endsWith('hello.js')) {
                    return 'export default class HelloController { static async api(req, res) {} }';
                }
                if (filePath.endsWith('helloTodo.js')) {
                    return 'export default class HelloTodoController { static async api(req, res) {} static async apiCreate(req, res) {} }';
                }
                if (filePath.endsWith('test.js')) {
                    return 'export default class TestController { static async api(req, res) {} }';
                }
                return '';
            });

            await SiteControllerRegistry.initialize();

            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 3 controller(s), 0 initialized, 4 API method(s)'
            );
        });

        test('should handle controller import errors gracefully', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue(['broken.js', 'working.js']);

            // Mock file contents - broken.js should throw error, working.js should have API
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.endsWith('broken.js')) {
                    throw new Error('ENOENT: no such file or directory');
                }
                if (filePath.endsWith('working.js')) {
                    return 'export default class WorkingController { static async api(req, res) {} }';
                }
                return '';
            });

            await SiteControllerRegistry.initialize();

            expect(LogController.logError).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                expect.stringContaining('Failed to analyze controller broken from')
            );
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 1 controller(s), 0 initialized, 1 API method(s)'
            );
        });
    });

    describe('API Route Registration', () => {
        test('should register API routes for discovered controllers', () => {
            const mockRouter = {
                get: jest.fn(),
                post: jest.fn(),
                put: jest.fn(),
                delete: jest.fn()
            };

            // Mock discovered controllers in the registry
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/hello.js',
                relativePath: 'controller/hello.js',
                source: 'site'
            });
            SiteControllerRegistry.registry.controllers.set('helloTodo', {
                name: 'helloTodo',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' },
                    { name: 'apiCreate', method: 'POST', pathSuffix: '' },
                    { name: 'apiToggle', method: 'PUT', pathSuffix: '/:id/toggle' },
                    { name: 'apiDelete', method: 'DELETE', pathSuffix: '/:id' },
                    { name: 'apiStats', method: 'GET', pathSuffix: '/stats' }
                ],
                hasInitialize: false,
                path: '/mock/path/helloTodo.js',
                relativePath: 'controller/helloTodo.js',
                source: 'site'
            });
            SiteControllerRegistry.registry.controllers.set('admin', {
                name: 'admin',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/admin.js',
                relativePath: 'controller/admin.js',
                source: 'site'
            });

            SiteControllerRegistry.registerApiRoutes(mockRouter);

            // W-109: Routes now include auth middleware. Verify paths are registered.
            const getRegisteredPaths = mockRouter.get.mock.calls.map(call => call[0]);
            const postRegisteredPaths = mockRouter.post.mock.calls.map(call => call[0]);
            const putRegisteredPaths = mockRouter.put.mock.calls.map(call => call[0]);
            const deleteRegisteredPaths = mockRouter.delete.mock.calls.map(call => call[0]);

            expect(getRegisteredPaths).toContain('/api/1/hello');
            expect(getRegisteredPaths).toContain('/api/1/helloTodo');
            expect(postRegisteredPaths).toContain('/api/1/helloTodo');
            expect(putRegisteredPaths).toContain('/api/1/helloTodo/:id/toggle');
            expect(deleteRegisteredPaths).toContain('/api/1/helloTodo/:id');
            expect(getRegisteredPaths).toContain('/api/1/helloTodo/stats');
            expect(getRegisteredPaths).toContain('/api/1/admin');
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Registered: GET /api/1/hello → site:hello.api'
            );
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Registered: GET /api/1/admin → site:admin.api'
            );
        });

        test('should handle API route execution', async () => {
            const mockRouter = {
                get: jest.fn()
            };
            const mockController = {
                api: jest.fn().mockImplementation((req, res) => {
                    res.json({ success: true, data: 'test' });
                })
            };

            // Mock discovered controller in the registry
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/hello.js',
                relativePath: 'controller/hello.js'
            });

            // Mock _loadController to return the mock controller
            jest.spyOn(SiteControllerRegistry, '_loadController').mockResolvedValue(mockController);

            SiteControllerRegistry.registerApiRoutes(mockRouter);

            // Verify the route was registered
            // W-109: Routes include middleware, so verify path is registered
            const registeredPaths = mockRouter.get.mock.calls.map(call => call[0]);
            expect(registeredPaths).toContain('/api/1/hello');

            // Get the registered route handler (W-109: handler is at index 3 due to middleware)
            const callArgs = mockRouter.get.mock.calls.find(call => call[0] === '/api/1/hello');
            const routeHandler = callArgs[callArgs.length - 1]; // Handler is last argument

            // Mock Express req/res objects
            const mockReq = { method: 'GET', url: '/api/1/hello' };
            const mockRes = {
                json: jest.fn(),
                status: jest.fn().mockReturnThis()
            };

            // Execute the route handler
            await routeHandler(mockReq, mockRes);

            expect(mockController.api).toHaveBeenCalledWith(mockReq, mockRes);
            expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: 'test' });
        });

        test('should handle API route errors', async () => {
            const mockRouter = {
                get: jest.fn()
            };
            const mockController = {
                api: jest.fn().mockImplementation(() => {
                    throw new Error('Controller error');
                })
            };

            // Mock discovered controller in the registry
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/hello.js',
                relativePath: 'controller/hello.js'
            });

            // Mock _loadController to return the mock controller
            jest.spyOn(SiteControllerRegistry, '_loadController').mockResolvedValue(mockController);

            // Don't mock CommonUtils so it falls back to direct res.status/res.json

            SiteControllerRegistry.registerApiRoutes(mockRouter);

            // W-109: Handler is at last position due to middleware
            const callArgs = mockRouter.get.mock.calls.find(call => call[0] === '/api/1/hello');
            const routeHandler = callArgs[callArgs.length - 1];
            const mockReq = { method: 'GET', url: '/api/1/hello', originalUrl: '/api/1/hello' };
            const mockRes = {
                json: jest.fn(),
                status: jest.fn().mockReturnThis()
            };

            await routeHandler(mockReq, mockRes);

            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                success: false,
                error: 'Site API error',
                code: 'SITE_API_ERROR',
                path: '/api/1/hello',
                details: 'Controller error'
            });
        });

        test('should not register routes for controllers without API methods', () => {
            const mockRouter = {
                get: jest.fn(),
                post: jest.fn(),
                put: jest.fn(),
                delete: jest.fn()
            };

            // Mock controllers - one with API, one without
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/hello.js',
                relativePath: 'controller/hello.js'
            });
            SiteControllerRegistry.registry.controllers.set('helloTodo', {
                name: 'helloTodo',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' },
                    { name: 'apiCreate', method: 'POST', pathSuffix: '' },
                    { name: 'apiToggle', method: 'PUT', pathSuffix: '/:id/toggle' },
                    { name: 'apiDelete', method: 'DELETE', pathSuffix: '/:id' },
                    { name: 'apiStats', method: 'GET', pathSuffix: '/stats' }
                ],
                hasInitialize: false,
                path: '/mock/path/helloTodo.js',
                relativePath: 'controller/helloTodo.js'
            });
            SiteControllerRegistry.registry.controllers.set('admin', {
                name: 'admin',
                hasApi: false, // No API method
                apiMethods: [],
                hasInitialize: false,
                path: '/mock/path/admin.js',
                relativePath: 'controller/admin.js'
            });

            SiteControllerRegistry.registerApiRoutes(mockRouter);

            expect(mockRouter.get).toHaveBeenCalledTimes(3); // hello + helloTodo (with stats endpoint) + helloTodo main
            // W-109: Routes now include auth middleware. Verify paths are registered correctly.
            const registeredPaths = mockRouter.get.mock.calls.map(call => call[0]);
            expect(registeredPaths).toContain('/api/1/hello');
            expect(registeredPaths).toContain('/api/1/helloTodo');
            expect(registeredPaths).toContain('/api/1/helloTodo/stats');
        });
    });

    describe('Integration with W-014 Architecture', () => {
        test('should follow "don\'t make me think" principle', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue(['hello.js']);

            // Mock file contents for API detection
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.endsWith('hello.js')) {
                    return 'export default class HelloController { static async api(req, res) {} }';
                }
                return '';
            });

            await SiteControllerRegistry.initialize();

            const mockRouter = { get: jest.fn() };
            SiteControllerRegistry.registerApiRoutes(mockRouter);

            // Should auto-discover and register without manual configuration
            // W-109: Routes now include auth middleware. Verify path is registered.
            const registeredPaths = mockRouter.get.mock.calls.map(call => call[0]);
            expect(registeredPaths).toContain('/api/1/hello');
            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 1 controller(s), 0 initialized, 1 API method(s)'
            );
        });

        test('should support consistent API endpoint pattern', () => {
            const mockRouter = {
                get: jest.fn(),
                post: jest.fn(),
                put: jest.fn(),
                delete: jest.fn()
            };

            // Mock multiple controllers with APIs
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/hello.js',
                relativePath: 'controller/hello.js'
            });
            SiteControllerRegistry.registry.controllers.set('user-profile', {
                name: 'user-profile',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/user-profile.js',
                relativePath: 'controller/user-profile.js'
            });
            SiteControllerRegistry.registry.controllers.set('admin-dashboard', {
                name: 'admin-dashboard',
                hasApi: true,
                apiMethods: [
                    { name: 'api', method: 'GET', pathSuffix: '' }
                ],
                hasInitialize: false,
                path: '/mock/path/admin-dashboard.js',
                relativePath: 'controller/admin-dashboard.js'
            });

            SiteControllerRegistry.registerApiRoutes(mockRouter);

            // W-109: Routes now include auth middleware. Verify paths are registered.
            const registeredPaths = mockRouter.get.mock.calls.map(call => call[0]);
            expect(registeredPaths).toContain('/api/1/hello');
            expect(registeredPaths).toContain('/api/1/user-profile');
            expect(registeredPaths).toContain('/api/1/admin-dashboard');
        });

        test('should maintain clean separation between framework and site code', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            // Should only look in site directory, not framework directory
            fs.existsSync.mockImplementation((dirPath) => {
                return dirPath === controllerDir;
            });

            fs.readdirSync.mockReturnValue(['hello.js']);

            const mockController = { api: jest.fn() };
            jest.doMock(path.join(controllerDir, 'hello.js'), () => ({
                default: mockController
            }), { virtual: true });

            await SiteControllerRegistry.initialize();

            expect(fs.existsSync).toHaveBeenCalledWith(controllerDir);
            expect(fs.existsSync).not.toHaveBeenCalledWith(
                path.join(mockProjectRoot, 'webapp/controller')
            );
        });
    });

    describe('Error Handling and Edge Cases', () => {
        test('should handle empty controller directory', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue([]);

            await SiteControllerRegistry.initialize();

            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 0 controller(s), 0 initialized, 0 API method(s)'
            );
        });

        test('should handle filesystem errors gracefully', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockImplementation(() => {
                throw new Error('Permission denied');
            });

            await SiteControllerRegistry.initialize();

            expect(LogController.logError).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                expect.stringContaining('Site controller registry initialization failed:')
            );
        });

        test('should handle controllers with malformed API methods', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue(['malformed.js']);

            // Mock controller with non-function API property
            const mockController = { api: 'not a function' };
            jest.doMock(path.join(controllerDir, 'malformed.js'), () => ({
                default: mockController
            }), { virtual: true });

            await SiteControllerRegistry.initialize();

            expect(LogController.logInfo).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Discovered 1 controller(s), 0 initialized, 0 API method(s)'
            );
        });
    });

    describe('Controller Initialization (W-207)', () => {
        /**
         * Seed a discovered controller and the class _loadController() should return for it
         * @param {object} classes - Map of registry key to controller class
         * @param {Array} withoutInitialize - Registry keys that have no initialize() method
         */
        const seedControllers = (classes, withoutInitialize = []) => {
            for (const registryKey of Object.keys(classes)) {
                SiteControllerRegistry.registry.controllers.set(registryKey, {
                    name: registryKey.includes(':') ? registryKey.split(':')[1] : registryKey,
                    path: path.join(mockProjectRoot, `site/webapp/controller/${registryKey}.js`),
                    apiMethods: [],
                    hasInitialize: !withoutInitialize.includes(registryKey),
                    source: 'site'
                });
            }
            jest.spyOn(SiteControllerRegistry, '_loadController')
                .mockImplementation(async (registryKey) => classes[registryKey]);
        };

        test('should call initialize() once per controller that defines one', async () => {
            seedControllers({
                alpha: { initialize: jest.fn() },
                beta: { initialize: jest.fn() }
            });

            const result = await SiteControllerRegistry._initializeControllers();

            expect(SiteControllerRegistry.registry.controllers.get('alpha')).toBeDefined();
            expect(result.initialized).toEqual(['alpha', 'beta']);
            expect(result.failed).toEqual([]);
        });

        test('should skip controllers without an initialize() method', async () => {
            seedControllers({
                alpha: { initialize: jest.fn() },
                beta: {},                                   // scanned as having one, but does not
                gamma: { initialize: jest.fn() }
            }, ['gamma']);                                  // not detected during the scan at all

            const result = await SiteControllerRegistry._initializeControllers();

            expect(result.initialized).toEqual(['alpha']);
            expect(result.failed).toEqual([]);
        });

        test('should run initializers alphabetically by controller name', async () => {
            const order = [];
            seedControllers({
                zulu: { initialize: jest.fn(() => { order.push('zulu'); }) },
                alpha: { initialize: jest.fn(() => { order.push('alpha'); }) },
                mike: { initialize: jest.fn(() => { order.push('mike'); }) }
            });

            await SiteControllerRegistry._initializeControllers();

            expect(order).toEqual(['alpha', 'mike', 'zulu']);
        });

        test('should honor initializePriority, lower first, before alphabetical order', async () => {
            const order = [];
            seedControllers({
                alpha: { initialize: jest.fn(() => { order.push('alpha'); }) },                              // default 100
                beta: { initializePriority: 200, initialize: jest.fn(() => { order.push('beta'); }) },       // runs last
                gamma: { initializePriority: 50, initialize: jest.fn(() => { order.push('gamma'); }) },
                delta: { initializePriority: 0, initialize: jest.fn(() => { order.push('delta'); }) }        // 0 is a real priority
            });

            await SiteControllerRegistry._initializeControllers();

            expect(order).toEqual(['delta', 'gamma', 'alpha', 'beta']);
        });

        test('should fall back to the default priority when the declared value is not a number', async () => {
            const order = [];
            seedControllers({
                alpha: { initializePriority: 'soon', initialize: jest.fn(() => { order.push('alpha'); }) },
                beta: { initializePriority: 10, initialize: jest.fn(() => { order.push('beta'); }) }
            });

            await SiteControllerRegistry._initializeControllers();

            expect(SiteControllerRegistry.DEFAULT_INITIALIZE_PRIORITY).toBe(100);
            expect(order).toEqual(['beta', 'alpha']);
        });

        test('should continue with remaining controllers when one initializer throws', async () => {
            const order = [];
            seedControllers({
                alpha: { initialize: jest.fn(() => { order.push('alpha'); }) },
                beta: { initialize: jest.fn(() => { throw new Error('boom'); }) },
                gamma: { initialize: jest.fn(() => { order.push('gamma'); }) }
            });

            const result = await SiteControllerRegistry._initializeControllers();

            expect(order).toEqual(['alpha', 'gamma']);
            expect(result.initialized).toEqual(['alpha', 'gamma']);
            expect(result.failed).toEqual(['beta']);
            expect(LogController.logError).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Failed to initialize beta: boom'
            );
        });

        test('should isolate a controller that fails to load', async () => {
            SiteControllerRegistry.registry.controllers.set('alpha', {
                name: 'alpha',
                path: path.join(mockProjectRoot, 'site/webapp/controller/alpha.js'),
                apiMethods: [],
                hasInitialize: true,
                source: 'site'
            });
            SiteControllerRegistry.registry.controllers.set('broken', {
                name: 'broken',
                path: path.join(mockProjectRoot, 'site/webapp/controller/broken.js'),
                apiMethods: [],
                hasInitialize: true,
                source: 'site'
            });
            const alphaInit = jest.fn();
            jest.spyOn(SiteControllerRegistry, '_loadController').mockImplementation(async (registryKey) => {
                if (registryKey === 'broken') {
                    throw new Error('syntax error');
                }
                return { initialize: alphaInit };
            });

            const result = await SiteControllerRegistry._initializeControllers();

            expect(alphaInit).toHaveBeenCalledTimes(1);
            expect(result.initialized).toEqual(['alpha']);
            expect(result.failed).toEqual(['broken']);
            expect(LogController.logError).toHaveBeenCalledWith(
                null,
                'site-controller-registry',
                'Failed to load broken for initialization: syntax error'
            );
        });

        test('should report initializer counts in stats and metrics', async () => {
            const controllerDir = path.join(mockProjectRoot, 'site/webapp/controller');

            fs.existsSync.mockReturnValue(true);
            fs.readdirSync.mockReturnValue(['alpha.js', 'beta.js']);
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('alpha.js')) {
                    return 'class Alpha { static async initialize() {} static async api(req, res) {} }';
                }
                return 'class Beta { static async initialize() {} }';
            });
            jest.spyOn(SiteControllerRegistry, '_loadController').mockImplementation(async (registryKey) => {
                if (registryKey === 'beta') {
                    return { initialize: jest.fn(() => { throw new Error('boom'); }) };
                }
                return { initialize: jest.fn() };
            });

            const stats = await SiteControllerRegistry.initialize();

            expect(fs.readdirSync).toHaveBeenCalledWith(controllerDir);
            expect(stats.initialized).toBe(1);
            expect(stats.failedInitializers).toEqual(['beta']);
            expect(SiteControllerRegistry.getMetrics().stats).toMatchObject({
                initializedControllers: 1,
                failedInitializers: 1
            });
        });
    });

    describe('_registerSiteHooks', () => {
        test('registers site controllers only, not plugin controllers', async () => {
            const registerFromClass = jest.fn().mockReturnValue({ defined: 1, registered: 1 });
            global.HookManager = { registerFromClass };

            const siteController = { name: 'bubble' };
            const pluginController = { name: 'helloPlugin' };
            SiteControllerRegistry._loadController = jest.fn(async (key) => {
                return key === 'bubble' ? siteController : pluginController;
            });

            SiteControllerRegistry.registry.controllers.set('bubble', {
                name: 'bubble',
                source: 'site',
                path: '/tmp/bubble.js',
                apiMethods: []
            });
            SiteControllerRegistry.registry.controllers.set('hello-world:helloPlugin', {
                name: 'helloPlugin',
                source: 'plugin:hello-world',
                path: '/tmp/helloPlugin.js',
                apiMethods: []
            });

            await SiteControllerRegistry._registerSiteHooks();

            expect(registerFromClass).toHaveBeenCalledTimes(1);
            expect(registerFromClass).toHaveBeenCalledWith('site', siteController);
        });
    });

    describe('Static routes and bodyLimit (W-214)', () => {
        test('normalizes routes regardless of field order', () => {
            const routes = [
                { bodyLimit: '25mb', auth: 'admin', handler: 'apiFetch', path: '/api/1/foo', method: 'POST' },
                { method: 'GET', path: '/api/1/foo/limits', handler: 'apiLimits' }
            ];
            const normalized = SiteControllerRegistry._normalizeStaticRoutes(routes);
            expect(normalized).toHaveLength(2);
            expect(normalized[0]).toEqual({
                name: 'apiFetch',
                method: 'post',
                fullPath: '/api/1/foo',
                authLevel: 'admin',
                bodyLimit: '25mb'
            });
            expect(normalized[1]).toEqual({
                name: 'apiLimits',
                method: 'get',
                fullPath: '/api/1/foo/limits',
                authLevel: 'user'
            });
            expect(normalized[1].bodyLimit).toBeUndefined();
        });

        test('skips incomplete route objects', () => {
            const normalized = SiteControllerRegistry._normalizeStaticRoutes([
                { method: 'POST', path: '/api/1/x', handler: 'apiX' },
                { method: 'POST', path: '/api/1/y' },
                null,
                { handler: 'apiZ' }
            ]);
            expect(normalized).toHaveLength(1);
            expect(normalized[0].name).toBe('apiX');
        });

        test('getBodyLimitRoutes returns only routes that declared bodyLimit', () => {
            SiteControllerRegistry.registry.controllers.set('ai', {
                name: 'ai',
                apiMethods: [
                    { name: 'apiFetch', method: 'post', fullPath: '/api/1/ai/fetch-source', authLevel: 'user', bodyLimit: '25mb' },
                    { name: 'apiList', method: 'get', fullPath: '/api/1/ai', authLevel: 'user' }
                ]
            });
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                apiMethods: [
                    { name: 'apiCreate', method: 'post', pathSuffix: '', bodyLimit: '2mb' }
                ]
            });
            expect(SiteControllerRegistry.getBodyLimitRoutes()).toEqual([
                {
                    method: 'post',
                    path: '/api/1/ai/fetch-source',
                    bodyLimit: '25mb',
                    controller: 'ai',
                    handler: 'apiFetch'
                },
                {
                    method: 'post',
                    path: '/api/1/hello',
                    bodyLimit: '2mb',
                    controller: 'hello',
                    handler: 'apiCreate'
                }
            ]);
        });

        test('getBodyLimitRoutes is empty when no route set bodyLimit', () => {
            SiteControllerRegistry.registry.controllers.set('hello', {
                name: 'hello',
                apiMethods: [
                    { name: 'api', method: 'get', fullPath: '/api/1/hello', authLevel: 'none' }
                ]
            });
            expect(SiteControllerRegistry.getBodyLimitRoutes()).toEqual([]);
        });

        test('normalizes bodyMode regardless of field order', () => {
            const normalized = SiteControllerRegistry._normalizeStaticRoutes([
                { bodyMode: 'Stream', bodyLimit: '50mb', handler: 'apiUpload', path: '/api/1/files', method: 'POST', auth: 'user' }
            ]);
            expect(normalized[0]).toEqual({
                name: 'apiUpload',
                method: 'post',
                fullPath: '/api/1/files',
                authLevel: 'user',
                bodyLimit: '50mb',
                bodyMode: 'stream'
            });
        });

        test('getStreamBodyRoutes returns stream routes; getBodyLimitRoutes omits them', () => {
            SiteControllerRegistry.registry.controllers.set('files', {
                name: 'files',
                apiMethods: [
                    { name: 'apiUpload', method: 'post', fullPath: '/api/1/files', authLevel: 'user', bodyLimit: '50mb', bodyMode: 'stream' },
                    { name: 'apiFetch', method: 'post', fullPath: '/api/1/files/meta', authLevel: 'user', bodyLimit: '25mb' }
                ]
            });
            expect(SiteControllerRegistry.getStreamBodyRoutes()).toEqual([
                {
                    method: 'post',
                    path: '/api/1/files',
                    bodyLimit: '50mb',
                    bodyMode: 'stream',
                    controller: 'files',
                    handler: 'apiUpload'
                }
            ]);
            expect(SiteControllerRegistry.getBodyLimitRoutes()).toEqual([
                {
                    method: 'post',
                    path: '/api/1/files/meta',
                    bodyLimit: '25mb',
                    controller: 'files',
                    handler: 'apiFetch'
                }
            ]);
        });

        test('getBodyModeRoutes includes unknown bodyMode so boot validation can throw', () => {
            SiteControllerRegistry.registry.controllers.set('files', {
                name: 'files',
                apiMethods: [
                    { name: 'apiUpload', method: 'post', fullPath: '/api/1/files', authLevel: 'user', bodyMode: 'json' }
                ]
            });
            expect(SiteControllerRegistry.getBodyModeRoutes()).toEqual([
                {
                    method: 'post',
                    path: '/api/1/files',
                    bodyLimit: undefined,
                    bodyMode: 'json',
                    controller: 'files',
                    handler: 'apiUpload'
                }
            ]);
            expect(SiteControllerRegistry.getStreamBodyRoutes()).toEqual([]);
        });
    });
});

// EOF webapp/tests/unit/utils/site-controller-registry.test.js
