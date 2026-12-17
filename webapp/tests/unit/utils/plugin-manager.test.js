/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / PluginManager
 * @tagline         Unit tests for PluginManager registry persistence & concurrency safety (W-199)
 * @description     Tests atomic writes, warn-instead-of-silent-reset on a corrupt registry, and
 *                   re-read-before-merge behavior in enablePlugin()/disablePlugin()/rescan() that
 *                   prevents one PM2 instance's stale in-memory registry from clobbering a peer
 *                   instance's more recent change
 * @file            webapp/tests/unit/utils/plugin-manager.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin, SWE-2.1
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import os from 'os';
import PluginManager from '../../../utils/plugin-manager.js';

/**
 * Write a minimal, valid plugin.json for a test plugin
 * @param {string} pluginsDir - Path to the plugins/ directory
 * @param {string} name - Plugin name
 * @param {object} overrides - Fields to override in the generated plugin.json
 * @returns {string} Path to the created plugin directory
 */
function writePluginJson(pluginsDir, name, overrides = {}) {
    const pluginDir = path.join(pluginsDir, name);
    fs.mkdirSync(pluginDir, { recursive: true });
    const pluginJson = {
        name,
        version: '1.0.0',
        description: `Test plugin ${name}`,
        author: 'Test Author',
        autoEnable: false,
        ...overrides
    };
    fs.writeFileSync(path.join(pluginDir, 'plugin.json'), JSON.stringify(pluginJson, null, 2));
    return pluginDir;
}

/**
 * Reset PluginManager's module-level static state between tests (it's a singleton class)
 */
function resetPluginManagerState() {
    PluginManager.registry = { plugins: [], loadOrder: [], lastScan: null };
    PluginManager.discovered = new Map();
    PluginManager.initialized = false;
}

describe('PluginManager (W-199 concurrency & persistence safety)', () => {
    let tmpRoot;
    let pluginsDir;
    let registryPath;
    let originalAppConfig;
    let originalLogController;

    beforeEach(() => {
        originalAppConfig = global.appConfig;
        originalLogController = global.LogController;

        tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jpulse-plugin-manager-test-'));
        pluginsDir = path.join(tmpRoot, 'plugins');
        fs.mkdirSync(pluginsDir, { recursive: true });
        registryPath = path.join(tmpRoot, '.jpulse', 'plugins.json');

        global.appConfig = {
            system: { projectRoot: tmpRoot },
            app: { jPulse: { version: '1.7.3' } }
        };

        global.LogController = {
            logInfo: jest.fn(),
            logWarning: jest.fn(),
            logError: jest.fn()
        };

        resetPluginManagerState();
    });

    afterEach(() => {
        try {
            fs.rmSync(tmpRoot, { recursive: true, force: true });
        } catch (error) {
            // ignore cleanup errors
        }
        global.appConfig = originalAppConfig;
        global.LogController = originalLogController;
        resetPluginManagerState();
    });

    describe('saveRegistry() atomic write', () => {
        test('writes plugins.json and leaves no leftover temp file', async () => {
            writePluginJson(pluginsDir, 'plugin-a');

            await PluginManager.initialize();

            expect(fs.existsSync(registryPath)).toBe(true);
            const saved = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            expect(saved.plugins.some(p => p.name === 'plugin-a')).toBe(true);

            const jpulseFiles = fs.readdirSync(path.join(tmpRoot, '.jpulse'));
            expect(jpulseFiles.some(f => f.includes('.tmp.'))).toBe(false);
        });
    });

    describe('initialize() corrupt registry handling', () => {
        test('logs a loud warning instead of silently resetting on corrupt plugins.json', async () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: false });

            fs.mkdirSync(path.join(tmpRoot, '.jpulse'), { recursive: true });
            fs.writeFileSync(registryPath, '{ this is not valid JSON');

            await PluginManager.initialize();

            expect(global.LogController.logError).toHaveBeenCalledWith(
                null,
                'plugin-manager.initialize',
                expect.stringContaining('Failed to load plugin registry')
            );

            // Still recovers by re-discovering plugins with their default autoEnable value
            const saved = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            const entry = saved.plugins.find(p => p.name === 'plugin-a');
            expect(entry).toBeDefined();
            expect(entry.enabled).toBe(false);
        });
    });

    describe('enablePlugin()/disablePlugin() re-read-before-merge (cross-instance clobber fix)', () => {
        test('enablePlugin() preserves a peer instance\'s concurrent change to a different plugin', async () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: false });
            writePluginJson(pluginsDir, 'plugin-b', { autoEnable: false });

            // This instance boots and discovers both plugins disabled
            await PluginManager.initialize();
            expect(PluginManager.registry.plugins.find(p => p.name === 'plugin-b').enabled).toBe(false);

            // Simulate a peer PM2 instance enabling plugin-b and persisting that change,
            // while THIS instance's in-memory registry still thinks plugin-b is disabled
            const onDisk = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            const peerEntry = onDisk.plugins.find(p => p.name === 'plugin-b');
            peerEntry.enabled = true;
            peerEntry.enabledAt = new Date().toISOString();
            fs.writeFileSync(registryPath, JSON.stringify(onDisk, null, 2));

            // This (stale) instance now enables plugin-a via its own admin action
            const result = await PluginManager.enablePlugin('plugin-a');
            expect(result.success).toBe(true);

            // Both plugin-a (this instance's change) and plugin-b (peer's change) must be
            // enabled in the final persisted file - the peer's change must NOT be clobbered
            // by this instance's previously-stale in-memory copy
            const final = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            expect(final.plugins.find(p => p.name === 'plugin-a').enabled).toBe(true);
            expect(final.plugins.find(p => p.name === 'plugin-b').enabled).toBe(true);
        });

        test('disablePlugin() preserves a peer instance\'s concurrent change to a different plugin', async () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: true });
            writePluginJson(pluginsDir, 'plugin-b', { autoEnable: true });

            await PluginManager.initialize();

            // Peer instance disables plugin-b and persists it
            const onDisk = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            const peerEntry = onDisk.plugins.find(p => p.name === 'plugin-b');
            peerEntry.enabled = false;
            peerEntry.status = 'disabled';
            fs.writeFileSync(registryPath, JSON.stringify(onDisk, null, 2));

            // This (stale) instance disables plugin-a via its own admin action
            const result = await PluginManager.disablePlugin('plugin-a');
            expect(result.success).toBe(true);

            const final = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            expect(final.plugins.find(p => p.name === 'plugin-a').enabled).toBe(false);
            expect(final.plugins.find(p => p.name === 'plugin-b').enabled).toBe(false);
        });
    });

    describe('_reloadRegistryFromDisk() resiliency', () => {
        test('keeps current in-memory registry and logs a warning if the on-disk file is corrupt', async () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: false });
            await PluginManager.initialize();

            fs.writeFileSync(registryPath, '{ not valid json');

            const before = JSON.stringify(PluginManager.registry);
            PluginManager._reloadRegistryFromDisk();

            expect(global.LogController.logError).toHaveBeenCalledWith(
                null,
                'plugin-manager._reloadRegistryFromDisk',
                expect.stringContaining('Failed to re-read plugin registry')
            );
            expect(JSON.stringify(PluginManager.registry)).toBe(before);
        });

        test('is a no-op when the registry file does not exist yet', () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: false });
            const before = JSON.stringify(PluginManager.registry);

            expect(() => PluginManager._reloadRegistryFromDisk()).not.toThrow();
            expect(JSON.stringify(PluginManager.registry)).toBe(before);
        });
    });

    describe('hookDefinitions lifecycle (W-209)', () => {
        let originalHookManager;

        beforeEach(() => {
            originalHookManager = global.HookManager;
            global.HookManager = {
                registerFromClass: jest.fn().mockReturnValue({ defined: 1, registered: 1 }),
                setDefinitionsActive: jest.fn(),
                unregister: jest.fn()
            };
        });

        afterEach(() => {
            global.HookManager = originalHookManager;
        });

        test('_registerControllerHooks delegates to registerFromClass', () => {
            class DemoController {
                static hookDefinitions = {
                    onDemoThing: { description: 'demo hook' }
                };
                static hooks = { onAuthAfterLogin: {} };
            }

            const count = PluginManager._registerControllerHooks('hello-world', DemoController);

            expect(global.HookManager.registerFromClass).toHaveBeenCalledWith(
                'hello-world',
                DemoController
            );
            expect(count).toBe(1);
        });

        test('unregisterPluginHooks drops handlers and marks definitions inactive', () => {
            PluginManager.unregisterPluginHooks('hello-world');

            expect(global.HookManager.unregister).toHaveBeenCalledWith('hello-world');
            expect(global.HookManager.setDefinitionsActive).toHaveBeenCalledWith(
                'hello-world',
                false
            );
        });

        test('disablePlugin unregisters hooks and marks definitions inactive', async () => {
            writePluginJson(pluginsDir, 'plugin-a', { autoEnable: true });
            await PluginManager.initialize();

            const result = await PluginManager.disablePlugin('plugin-a');

            expect(result.success).toBe(true);
            expect(global.HookManager.unregister).toHaveBeenCalledWith('plugin-a');
            expect(global.HookManager.setDefinitionsActive).toHaveBeenCalledWith(
                'plugin-a',
                false
            );
        });

        test('enablePlugin names npmPackage when a required plugin is missing', async () => {
            writePluginJson(pluginsDir, 'provider', {
                autoEnable: false,
                dependencies: {
                    plugins: {
                        'ai-core': { version: '>=1.0.0', npmPackage: '@jpulse-net/plugin-ai-core' }
                    }
                }
            });
            await PluginManager.initialize();
            const result = await PluginManager.enablePlugin('provider');
            expect(result.success).toBe(false);
            expect(result.message).toBe('Missing required dependency: ai-core (install @jpulse-net/plugin-ai-core)');
        });

        test('enablePlugin reactivates definitions and registers controller hooks', async () => {
            const pluginDir = writePluginJson(pluginsDir, 'plugin-a', { autoEnable: false });
            const controllerDir = path.join(pluginDir, 'webapp', 'controller');
            fs.mkdirSync(controllerDir, { recursive: true });
            fs.writeFileSync(path.join(controllerDir, 'demo.js'),
                'export default class DemoController {\n' +
                '    static hookDefinitions = { onDemoThing: { description: "demo" } };\n' +
                '    static hooks = {};\n' +
                '}\n'
            );

            await PluginManager.initialize();
            const result = await PluginManager.enablePlugin('plugin-a');

            expect(result.success).toBe(true);
            expect(global.HookManager.setDefinitionsActive).toHaveBeenCalledWith(
                'plugin-a',
                true
            );
            expect(global.HookManager.registerFromClass).toHaveBeenCalled();
            expect(global.HookManager.registerFromClass.mock.calls[0][0]).toBe('plugin-a');
        });
    });

    describe('discoverPlugins follows a symlink to a plugin directory', () => {
        test('a plugins/<name> symlink that points at a directory is discovered', async () => {
            const realDir = path.join(tmpRoot, 'real-ai-core');
            fs.mkdirSync(realDir, { recursive: true });
            fs.writeFileSync(path.join(realDir, 'plugin.json'), JSON.stringify({
                name: 'ai-core',
                version: '1.0.11',
                description: 'Linked checkout',
                author: 'Test Author',
                autoEnable: false
            }, null, 2));
            fs.symlinkSync(realDir, path.join(pluginsDir, 'ai-core'));

            await PluginManager.initialize();

            expect(PluginManager.discovered.has('ai-core')).toBe(true);
            expect(PluginManager.discovered.get('ai-core').path).toBe(path.join(pluginsDir, 'ai-core'));
            expect(PluginManager.registry.plugins.find((p) => p.name === 'ai-core')).toBeDefined();
        });

        test('a broken symlink is skipped', async () => {
            fs.symlinkSync(
                path.join(tmpRoot, 'missing-plugin'),
                path.join(pluginsDir, 'gone')
            );

            await PluginManager.initialize();

            expect(PluginManager.discovered.has('gone')).toBe(false);
        });

        test('resolveLoadOrder does not throw when registry errors is missing', async () => {
            writePluginJson(pluginsDir, 'hello-ai', {
                autoEnable: true,
                dependencies: {
                    plugins: {
                        'ai-core': { version: '>=1.0.0', npmPackage: '@jpulse-net/plugin-ai-core' }
                    }
                }
            });

            await PluginManager.initialize();
            const row = PluginManager.registry.plugins.find((p) => p.name === 'hello-ai');
            delete row.errors;

            expect(() => PluginManager.resolveLoadOrder()).not.toThrow();
            expect(Array.isArray(row.errors)).toBe(true);
            expect(row.errors.some((msg) => msg.includes('Missing dependency: ai-core'))).toBe(true);
            expect(row.status).toBe('error');
        });
    });

    describe('resolveLoadOrder loadPriority (W-288)', () => {
        test('equal default priorities sort alphabetically by plugin name', async () => {
            writePluginJson(pluginsDir, 'zebra', { autoEnable: true });
            writePluginJson(pluginsDir, 'alpha', { autoEnable: true });
            writePluginJson(pluginsDir, 'mike', { autoEnable: true });

            await PluginManager.initialize();
            expect(PluginManager.registry.loadOrder).toEqual(['alpha', 'mike', 'zebra']);
        });

        test('lower loadPriority loads earlier, higher loads later', async () => {
            writePluginJson(pluginsDir, 'base-floor', { autoEnable: true, loadPriority: 1 });
            writePluginJson(pluginsDir, 'normal-one', { autoEnable: true });
            writePluginJson(pluginsDir, 'on-top', { autoEnable: true, loadPriority: 200 });

            await PluginManager.initialize();
            expect(PluginManager.registry.loadOrder).toEqual(['base-floor', 'normal-one', 'on-top']);
        });

        test('dependency dominates loadPriority: dependent loads after dependency regardless', async () => {
            writePluginJson(pluginsDir, 'ai-core', { autoEnable: true, loadPriority: 200 });
            writePluginJson(pluginsDir, 'ai-anthropic', {
                autoEnable: true,
                loadPriority: 1,
                dependencies: {
                    plugins: {
                        'ai-core': { version: '>=1.0.0', npmPackage: '@jpulse-net/plugin-ai-core' }
                    }
                }
            });

            await PluginManager.initialize();
            expect(PluginManager.registry.loadOrder).toEqual(['ai-core', 'ai-anthropic']);
        });

        test('invalid loadPriority warns and falls back to the default', async () => {
            writePluginJson(pluginsDir, 'bad-priority', { autoEnable: true, loadPriority: 'high' });
            writePluginJson(pluginsDir, 'aaa-normal', { autoEnable: true });

            await PluginManager.initialize();
            expect(PluginManager.registry.loadOrder).toEqual(['aaa-normal', 'bad-priority']);
            expect(global.LogController.logWarning).toHaveBeenCalledWith(
                null,
                'plugin-manager.loadPriority',
                expect.stringContaining('bad-priority')
            );
        });

        test('priority breaks ties only among graph-free nodes in a mixed graph', async () => {
            writePluginJson(pluginsDir, 'shared-core', { autoEnable: true });
            writePluginJson(pluginsDir, 'early-base', { autoEnable: true, loadPriority: 1 });
            writePluginJson(pluginsDir, 'widget-line', {
                autoEnable: true,
                dependencies: {
                    plugins: {
                        'shared-core': { version: '>=1.0.0', npmPackage: '@jpulse-net/plugin-shared-core' }
                    }
                }
            });

            await PluginManager.initialize();
            // shared-core must precede its dependent; early-base is first by priority
            expect(PluginManager.registry.loadOrder).toEqual(['early-base', 'shared-core', 'widget-line']);
        });
    });

    describe('preventDisable', () => {
        test('parses true from plugin.json into the registry entry', async () => {
            writePluginJson(pluginsDir, 'icons-jpulse', { autoEnable: true, preventDisable: true });

            await PluginManager.initialize();

            const entry = PluginManager.registry.plugins.find(plugin => plugin.name === 'icons-jpulse');
            expect(entry.preventDisable).toBe(true);
        });

        test('missing and false values default to false', async () => {
            writePluginJson(pluginsDir, 'plain-plugin', { autoEnable: true });
            writePluginJson(pluginsDir, 'false-plugin', { autoEnable: true, preventDisable: false });

            await PluginManager.initialize();

            expect(PluginManager.registry.plugins.find(plugin => plugin.name === 'plain-plugin').preventDisable).toBe(false);
            expect(PluginManager.registry.plugins.find(plugin => plugin.name === 'false-plugin').preventDisable).toBe(false);
        });

        test('invalid value warns and falls back to false without failing discovery', async () => {
            writePluginJson(pluginsDir, 'bad-flag', { autoEnable: true, preventDisable: 'yes' });

            await PluginManager.initialize();

            const entry = PluginManager.registry.plugins.find(plugin => plugin.name === 'bad-flag');
            expect(entry.preventDisable).toBe(false);
            expect(entry.status).not.toBe('error');
            expect(global.LogController.logWarning).toHaveBeenCalledWith(
                null,
                'plugin-manager.preventDisable',
                expect.stringContaining('bad-flag')
            );
        });

        test('disablePlugin rejects a preventDisable plugin and keeps it enabled', async () => {
            writePluginJson(pluginsDir, 'icons-jpulse', { autoEnable: true, preventDisable: true });
            await PluginManager.initialize();

            const result = await PluginManager.disablePlugin('icons-jpulse');

            expect(result.success).toBe(false);
            expect(result.code).toBe('PREVENT_DISABLE');
            expect(result.message).toBe("plugin 'icons-jpulse' cannot be disabled (preventDisable)");
            const entry = PluginManager.registry.plugins.find(plugin => plugin.name === 'icons-jpulse');
            expect(entry.enabled).toBe(true);
            expect(entry.status).not.toBe('disabled');
            const saved = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
            expect(saved.plugins.find(plugin => plugin.name === 'icons-jpulse').enabled).toBe(true);
        });

        test('disablePlugin still disables a normal plugin', async () => {
            writePluginJson(pluginsDir, 'plain-plugin', { autoEnable: true, preventDisable: false });
            await PluginManager.initialize();

            const result = await PluginManager.disablePlugin('plain-plugin');

            expect(result.success).toBe(true);
            expect(PluginManager.registry.plugins.find(plugin => plugin.name === 'plain-plugin').enabled).toBe(false);
        });

        test('enablePlugin is unaffected by preventDisable', async () => {
            writePluginJson(pluginsDir, 'icons-jpulse', { autoEnable: false, preventDisable: true });
            await PluginManager.initialize();

            const result = await PluginManager.enablePlugin('icons-jpulse');

            expect(result.success).toBe(true);
            expect(PluginManager.registry.plugins.find(plugin => plugin.name === 'icons-jpulse').enabled).toBe(true);
        });
    });
});

// EOF webapp/tests/unit/utils/plugin-manager.test.js
