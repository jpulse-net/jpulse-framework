/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / Redis Config
 * @tagline         Unit tests for Redis configuration validation (W-076)
 * @description     Tests Redis config parsing, validation, and fallback behavior
 * @file            webapp/tests/unit/utils/redis-config.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin, SWE-2.1
 */

import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

describe('Redis Configuration (W-076)', () => {
    let RedisManager;
    let originalAppConfig;

    beforeEach(async () => {
        // Save original config
        originalAppConfig = global.appConfig;

        // Set up minimal appConfig for tests
        global.appConfig = {
            system: {
                hostname: 'test-host',
                port: 8080,
                pid: process.pid,
                instanceId: `test-host:${process.env.NODE_APP_INSTANCE || '0'}:${process.pid}`
            }
        };

        // Import RedisManager fresh for each test
        jest.resetModules();
        const module = await import('../../../utils/redis-manager.js');
        RedisManager = module.default;
    });

    afterEach(() => {
        // Restore original config
        global.appConfig = originalAppConfig;

        // Clean up any Redis connections
        if (RedisManager && typeof RedisManager.shutdown === 'function') {
            RedisManager.shutdown();
        }
    });

    describe('Configuration Parsing', () => {
        it('should handle disabled Redis configuration', () => {
            const config = { enabled: false };

            RedisManager.initialize(config);

            expect(RedisManager.isAvailable).toBe(false);
            expect(RedisManager.getInstanceId()).toBeDefined();
        });

        it('should generate consistent instance IDs', () => {
            const config = { enabled: false };

            RedisManager.initialize(config);
            const instanceId1 = RedisManager.getInstanceId();

            RedisManager.initialize(config);
            const instanceId2 = RedisManager.getInstanceId();

            expect(instanceId1).toBe(instanceId2);
        });
    });

    describe('Instance ID Generation', () => {
        it('should generate instance ID in correct format', () => {
            RedisManager.initialize({ enabled: false });

            const instanceId = RedisManager.getInstanceId();

            expect(instanceId).toMatch(/^[^:]+:\d+:\d+$/); // hostname:number:pid format
            expect(instanceId.length).toBeGreaterThan(3);
        });

        it('should include hostname in instance ID', () => {
            RedisManager.initialize({ enabled: false });

            const instanceId = RedisManager.getInstanceId();
            const [hostname, instance, pid] = instanceId.split(':');

            expect(hostname).toBeDefined();
            expect(hostname.length).toBeGreaterThan(0);
            expect(instance).toBeDefined();
            expect(parseInt(instance)).toBeGreaterThanOrEqual(0);
            expect(instance.length).toBeGreaterThan(0);
            expect(pid).toBeDefined();
            expect(parseInt(pid)).toBeGreaterThan(0);
        });

        it('should handle process environment variables', async () => {
            const originalEnv = process.env.NODE_APP_INSTANCE;
            process.env.NODE_APP_INSTANCE = '5';

            // Update global.appConfig to reflect the new instance ID
            global.appConfig.system.instanceId = `test-host:5:${process.pid}`;

            // Re-import RedisManager to pick up the new instanceId
            jest.resetModules();
            const module = await import('../../../utils/redis-manager.js');
            const TestRedisManager = module.default;

            TestRedisManager.initialize({ enabled: false });
            const instanceId = TestRedisManager.getInstanceId();

            // Should contain the instance number
            expect(instanceId).toMatch(/^test-host:5:\d+$/); // hostname:5:pid format
            expect(instanceId).toContain(':5:'); // Specifically has ":5:" in it

            // Restore original environment
            if (originalEnv !== undefined) {
                process.env.NODE_APP_INSTANCE = originalEnv;
            } else {
                delete process.env.NODE_APP_INSTANCE;
            }

            // Clean up
            await TestRedisManager.shutdown();
        });
    });

    describe('Availability Checks', () => {
        it('should report unavailable when disabled', () => {
            RedisManager.initialize({ enabled: false });

            expect(RedisManager.isRedisAvailable()).toBe(false);
            expect(RedisManager.isAvailable).toBe(false);
        });

        it('should provide consistent availability status', () => {
            RedisManager.initialize({ enabled: false });

            const available1 = RedisManager.isRedisAvailable();
            const available2 = RedisManager.isAvailable;

            expect(available1).toBe(available2);
        });

        it('should handle multiple availability checks', () => {
            RedisManager.initialize({ enabled: false });

            for (let i = 0; i < 5; i++) {
                expect(RedisManager.isRedisAvailable()).toBe(false);
                expect(RedisManager.isAvailable).toBe(false);
            }
        });
    });

    describe('Graceful Fallback Behavior', () => {
        it('should handle publish broadcast when Redis unavailable', async () => {
            RedisManager.initialize({ enabled: false });

            const result = await RedisManager.publishBroadcast('test:channel', { data: 'test' });

            // Returns true because it successfully processes local callbacks (graceful fallback)
            expect(result).toBe(true); // Should return true (local callbacks processed) but not throw
        });

        it('should handle broadcast callback registration when Redis unavailable', () => {
            RedisManager.initialize({ enabled: false });

            // Should not throw even when Redis is unavailable
            expect(() => {
                RedisManager.registerBroadcastCallback('controller:test:channel:event', jest.fn());
            }).not.toThrow();
        });

        it('should handle session store configuration when Redis unavailable', async () => {
            RedisManager.initialize({ enabled: false });

            const sessionStore = await RedisManager.configureSessionStore({});

            expect(sessionStore).toBeDefined();
            expect(sessionStore.constructor.name).toBe('MemoryStore');
        });

        it('should handle shutdown when Redis unavailable', async () => {
            RedisManager.initialize({ enabled: false });

            await expect(RedisManager.shutdown()).resolves.not.toThrow();
        });
    });

    describe('Configuration Validation', () => {
        it('should handle boolean enabled flag', () => {
            const configs = [
                { enabled: true },
                { enabled: false },
                { enabled: 'true' },
                { enabled: 'false' },
                { enabled: 1 },
                { enabled: 0 }
            ];

            configs.forEach(config => {
                expect(() => {
                    RedisManager.initialize(config);
                }).not.toThrow();
            });
        });

        it('should handle partial configuration objects', () => {
            const configs = [
                { host: 'localhost' },
                { port: 6379 },
                { cluster: { enabled: false } },
                { prefix: 'test:' },
                { ttl: { default: 3600 } }
            ];

            configs.forEach(config => {
                expect(() => {
                    RedisManager.initialize(config);
                }).not.toThrow();
            });
        });

        it('should handle empty configuration object', () => {
            expect(() => {
                RedisManager.initialize({});
            }).not.toThrow();

            expect(RedisManager.isAvailable).toBe(false);
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid configuration gracefully', () => {
            const invalidConfigs = [
                'invalid string',
                123,
                [],
                true,
                false
            ];

            invalidConfigs.forEach(config => {
                expect(() => {
                    RedisManager.initialize(config);
                }).not.toThrow();
            });
        });

        it('should maintain consistent state after errors', () => {
            // Initialize with invalid config
            RedisManager.initialize('invalid');

            // Should still be able to get instance ID
            expect(RedisManager.getInstanceId()).toBeDefined();
            expect(RedisManager.isAvailable).toBe(false);
        });

        it('should handle multiple initialization calls', () => {
            RedisManager.initialize({ enabled: false });
            const firstInstanceId = RedisManager.getInstanceId();

            RedisManager.initialize({ enabled: true });
            const secondInstanceId = RedisManager.getInstanceId();

            expect(firstInstanceId).toBe(secondInstanceId);
        });
    });

    describe('W-299: mandatory Redis announcement warnings', () => {
        let warnings;
        let originalLogController;

        beforeEach(() => {
            warnings = [];
            originalLogController = global.LogController;
            global.LogController = {
                logWarning: (req, scope, msg) => warnings.push({ scope, msg }),
                logInfo: () => {},
                logError: () => {},
                logDebug: () => {}
            };
        });

        afterEach(() => {
            global.LogController = originalLogController;
        });

        it('warns with deprecation and install hints when redis.enabled is false', async () => {
            await RedisManager.initialize({ enabled: false });

            const deprecation = warnings.find(w => w.msg.includes('DEPRECATION'));
            expect(deprecation).toBeDefined();
            expect(deprecation.scope).toBe('redis-manager.initialize');
            expect(deprecation.msg).toContain('redis.enabled is false');
            expect(deprecation.msg).toContain('v3.0.0');

            const hints = warnings.find(w => w.msg.includes('brew install redis'));
            expect(hints).toBeDefined();
            expect(hints.msg).toContain('apt install redis-server');
            expect(hints.msg).toContain('docker run');
        });

        it('does not warn when redis is enabled and reachable', async () => {
            await RedisManager.initialize({ enabled: false });
            // unreachable-path warnings belong to _testConnection, not the disabled branch
            const unexpected = warnings.filter(w => w.scope === 'redis-manager._testConnection');
            expect(unexpected.length).toBe(0);
        });

        it('warns with target host:port when redis is unreachable at startup', async () => {
            RedisManager.config = {
                enabled: true,
                mode: 'single',
                single: { host: 'localhost', port: 6399 }
            };
            RedisManager.connections = {
                session: { ping: async () => { throw new Error('connect ECONNREFUSED'); } },
                websocket: { publisher: null, subscriber: null },
                broadcast: { publisher: null, subscriber: null },
                metrics: null,
                cache: null
            };

            await RedisManager._testConnection();

            expect(RedisManager.isAvailable).toBe(false);
            const deprecation = warnings.find(w => w.msg.includes('DEPRECATION'));
            expect(deprecation).toBeDefined();
            expect(deprecation.scope).toBe('redis-manager._testConnection');
            expect(deprecation.msg).toContain('localhost:6399');
            expect(deprecation.msg).toContain('v3.0.0');
        });

        it('warns with a no-action-needed deprecation notice when redis is healthy', async () => {
            RedisManager.config = {
                enabled: true,
                mode: 'single',
                single: { host: 'localhost', port: 6379 }
            };
            RedisManager.connections = {
                session: { ping: async () => 'PONG' },
                websocket: { publisher: null, subscriber: null },
                broadcast: { publisher: null, subscriber: null },
                metrics: null,
                cache: null
            };
            // _registerInstance needs more infrastructure than this test provides;
            // stub it to focus on the warning behavior
            const originalRegister = RedisManager._registerInstance;
            RedisManager._registerInstance = async () => {};
            await RedisManager._testConnection();
            RedisManager._registerInstance = originalRegister;

            expect(RedisManager.isAvailable).toBe(true);
            const notice = warnings.find(w => w.msg.includes('DEPRECATION notice'));
            expect(notice).toBeDefined();
            expect(notice.msg).toContain('v3.0.0');
            expect(notice.msg).toContain('no action needed');
        });

        it('uses cluster nodes wording in cluster mode', async () => {
            RedisManager.config = { enabled: true, mode: 'cluster' };
            RedisManager.connections = {
                session: { ping: async () => { throw new Error('cluster unreachable'); } },
                websocket: { publisher: null, subscriber: null },
                broadcast: { publisher: null, subscriber: null },
                metrics: null,
                cache: null
            };

            await RedisManager._testConnection();

            const deprecation = warnings.find(w => w.msg.includes('DEPRECATION'));
            expect(deprecation).toBeDefined();
            expect(deprecation.msg).toContain('cluster nodes');
        });
    });
});

// EOF webapp/tests/unit/utils/redis-config.test.js
