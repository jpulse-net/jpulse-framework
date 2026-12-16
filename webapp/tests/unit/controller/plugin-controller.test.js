/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Controller / Plugin Controller
 * @tagline         Unit tests for W-045 PluginController
 * @description     Tests plugin API endpoints including new public getInfo()
 * @file            webapp/tests/unit/controller/plugin-controller.test.js
 * @version         2.0.30
 * @release         2026-12-15
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           90%, Devin, SWE-2.1
 */

import { describe, test, expect, beforeEach, beforeAll, jest } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';

// Set up global appConfig BEFORE any dynamic imports
TestUtils.setupGlobalMocksWithConsolidatedConfig();

// Mock modules BEFORE importing
jest.mock('../../../utils/plugin-manager.js');
jest.mock('../../../model/plugin.js');
jest.mock('../../../controller/log.js');
jest.mock('../../../utils/common.js');
jest.mock('../../../utils/hook-manager.js');

// Declare variables for dynamically imported modules
let PluginController, PluginManager, PluginModel, LogController, CommonUtils, HookManager;

describe('PluginController (W-045)', () => {
    beforeAll(async () => {
        // Import mocked modules
        PluginManager = (await import('../../../utils/plugin-manager.js')).default;
        PluginModel = (await import('../../../model/plugin.js')).default;
        LogController = (await import('../../../controller/log.js')).default;
        CommonUtils = (await import('../../../utils/common.js')).default;
        HookManager = (await import('../../../utils/hook-manager.js')).default;

        // Set up global references (used by controller)
        global.PluginManager = PluginManager;
        global.PluginModel = PluginModel;
        global.LogController = LogController;
        global.CommonUtils = CommonUtils;
        global.HookManager = HookManager;

        // Mock i18n
        global.i18n = {
            translate: jest.fn((req, key, context = {}) => {
                const translations = {
                    'controller.plugin.get.notFound': `Plugin not found: ${context.name}`,
                    'controller.plugin.get.success': 'Plugin details retrieved successfully',
                    'controller.plugin.get.failed': 'Failed to get plugin details',
                    'controller.plugin.getInfo.success': 'Plugin information retrieved successfully',
                    'controller.plugin.getInfo.failed': 'Failed to get plugin information',
                    'controller.plugin.list.success': `${context.count} plugins listed successfully`,
                    'controller.plugin.enable.success': `Plugin ${context.name} enabled successfully. Server restart required.`,
                    'controller.plugin.enable.failed': `Failed to enable plugin: ${context.message}`,
                    'controller.plugin.disable.success': `Plugin ${context.name} disabled successfully. Server restart required.`,
                    'controller.plugin.disable.preventDisable': `Plugin "${context.name}" cannot be disabled (preventDisable)`,
                    'controller.plugin.updateConfig.success': 'Plugin configuration updated successfully',
                    'controller.plugin.updateConfig.validationFailed': `Configuration validation failed: ${context.errors}`,
                    'controller.plugin.getSecret.notFound': `Plugin not found: ${context.name}`,
                    'controller.plugin.getSecret.fieldRequired': 'Secret field name is required',
                    'controller.plugin.getSecret.fieldInvalid': 'That field is not a secret',
                    'controller.plugin.getSecret.success': `Secret field ${context.field} retrieved`,
                    'controller.plugin.getSecret.failed': 'Internal server error while retrieving secret field'
                };
                return translations[key] || key;
            })
        };

        // Import controller AFTER setting up mocks
        PluginController = (await import('../../../controller/plugin.js')).default;
    });

    let mockReq, mockRes;

    beforeEach(() => {
        // Mock request object
        mockReq = {
            params: {},
            body: {},
            query: {},
            session: {
                user: { id: 'test-user', username: 'testuser' }
            }
        };

        // Mock response object
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            send: jest.fn(),
            set: jest.fn()
        };

        // Set up mock implementations
        PluginManager.getAllPlugins.mockReturnValue([]);
        PluginManager.getPlugin.mockReturnValue(null);
        PluginManager.enablePlugin.mockResolvedValue({ success: true, message: 'Enabled' });
        PluginManager.disablePlugin.mockResolvedValue({ success: true, message: 'Disabled' });

        PluginModel.getByName.mockResolvedValue(null);
        PluginModel.validateConfig.mockReturnValue({ valid: true, errors: [] });
        PluginModel.upsert.mockResolvedValue({ modified: true });
        PluginModel.applySensitiveWrites.mockImplementation((submitted) => submitted);
        PluginModel.maskSensitive.mockImplementation((values) => values);
        PluginModel.getSensitiveFieldIds.mockReturnValue([]);
        PluginModel.getSecret.mockResolvedValue('');

        LogController.logRequest.mockImplementation(() => {});
        LogController.logInfo.mockImplementation(() => {});
        LogController.logError.mockImplementation(() => {});
        LogController.logChange.mockImplementation(() => {});
        LogController.logReveal.mockResolvedValue({ data: { action: 'read' } });

        CommonUtils.sendError.mockImplementation(() => {});

        // W-200: default no-op - echoes context back unchanged, like no handler being registered
        HookManager.executeForPlugin.mockImplementation((hookName, pluginName, context) => Promise.resolve(context));

        // Clear all mocks
        jest.clearAllMocks();
    });

    describe('getInfo (Public Endpoint)', () => {
        test('should return public plugin information', async () => {
            const mockPlugin = {
                name: 'test-plugin',
                metadata: {
                    version: '1.0.0',
                    icon: '🔌',
                    summary: 'Test plugin summary',
                    description: '<p>Test plugin description</p>',
                    author: 'Test Author <test@test.com>',
                    jpulseVersion: '>=1.3.0'
                },
                registryEntry: {
                    enabled: true,
                    autoEnable: true,
                    status: 'loaded'
                }
            };

            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            mockReq.params.name = 'test-plugin';

            await PluginController.getInfo(mockReq, mockRes);

            expect(PluginManager.getPlugin).toHaveBeenCalledWith('test-plugin');
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({
                        name: 'test-plugin',
                        version: '1.0.0',
                        icon: '🔌',
                        summary: 'Test plugin summary',
                        description: '<p>Test plugin description</p>',
                        author: 'Test Author <test@test.com>',
                        jpulseVersion: '>=1.3.0',
                        enabled: true,
                        autoEnable: true,
                        status: 'loaded'
                    }),
                    message: expect.any(String),
                    elapsed: expect.any(Number)
                })
            );

            // Verify sensitive data is NOT included
            const responseData = mockRes.json.mock.calls[0][0].data;
            expect(responseData).not.toHaveProperty('configSchema');
            expect(responseData).not.toHaveProperty('dependencies');
            expect(responseData).not.toHaveProperty('path');
            expect(responseData).not.toHaveProperty('errors');
        });

        test('should return 404 for non-existent plugin', async () => {
            PluginManager.getPlugin.mockReturnValue(null);
            mockReq.params.name = 'non-existent';

            await PluginController.getInfo(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                404,
                expect.stringContaining('non-existent'),
                'PLUGIN_NOT_FOUND'
            );
        });

        test('should handle errors gracefully', async () => {
            PluginManager.getPlugin.mockImplementation(() => {
                throw new Error('Test error');
            });
            mockReq.params.name = 'test-plugin';

            await PluginController.getInfo(mockReq, mockRes);

            expect(LogController.logError).toHaveBeenCalled();
            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                500,
                expect.any(String),
                'INTERNAL_ERROR',
                'Test error'
            );
        });
    });

    describe('list', () => {
        test('should list all plugins with metadata', async () => {
            const mockPlugins = [
                {
                    name: 'plugin1',
                    metadata: {
                        version: '1.0.0',
                        icon: '🔌',
                        summary: 'Plugin 1',
                        description: 'Description 1',
                        author: 'Author 1',
                        config: { schema: [] }
                    },
                    registryEntry: {
                        enabled: true,
                        autoEnable: true,
                        preventDisable: true,
                        status: 'loaded',
                        errors: [],
                        discoveredAt: '2025-01-01T00:00:00Z',
                        enabledAt: '2025-01-01T00:00:00Z'
                    }
                }
            ];

            PluginManager.getAllPlugins.mockReturnValue(mockPlugins);
            PluginModel.getByName.mockResolvedValue({ config: {} });

            await PluginController.list(mockReq, mockRes);

            expect(PluginManager.getAllPlugins).toHaveBeenCalled();
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.arrayContaining([
                        expect.objectContaining({
                            name: 'plugin1',
                            version: '1.0.0',
                            preventDisable: true,
                            hasConfig: expect.any(Array),
                            configStored: true
                        })
                    ]),
                    message: expect.stringContaining('1 plugins'),
                    elapsed: expect.any(Number)
                })
            );
        });

        test('lists enabled plugins in load order, then the rest by name', async () => {
            function plugin(name, enabled) {
                return {
                    name,
                    metadata: {
                        version: '1.0.0',
                        icon: 'plug',
                        summary: name,
                        description: '',
                        author: 'Author',
                        config: null
                    },
                    registryEntry: {
                        enabled,
                        autoEnable: false,
                        status: 'loaded',
                        errors: [],
                        discoveredAt: '2025-01-01T00:00:00Z',
                        enabledAt: enabled ? '2025-01-01T00:00:00Z' : null
                    }
                };
            }

            // Discovery order is not load order. err-enabled is enabled but absent
            // from loadOrder, so it sorts with the disabled plugins by name.
            PluginManager.registry = { loadOrder: ['zzz-enabled', 'aaa-enabled'] };
            PluginManager.getAllPlugins.mockReturnValue([
                plugin('aaa-enabled', true),
                plugin('zzz-enabled', true),
                plugin('mmm-disabled', false),
                plugin('err-enabled', true),
                plugin('bbb-disabled', false)
            ]);

            await PluginController.list(mockReq, mockRes);

            const data = mockRes.json.mock.calls[0][0].data;
            expect(data.map(item => item.name)).toEqual([
                'zzz-enabled',
                'aaa-enabled',
                'bbb-disabled',
                'err-enabled',
                'mmm-disabled'
            ]);
        });

        test('should return empty array when no plugins', async () => {
            PluginManager.getAllPlugins.mockReturnValue([]);

            await PluginController.list(mockReq, mockRes);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: [],
                    message: expect.stringContaining('0 plugins')
                })
            );
        });
    });

    describe('enable', () => {
        test('should enable plugin successfully', async () => {
            PluginManager.enablePlugin.mockResolvedValue({
                success: true,
                message: 'Plugin enabled'
            });
            mockReq.params.name = 'test-plugin';

            await PluginController.enable(mockReq, mockRes);

            expect(PluginManager.enablePlugin).toHaveBeenCalledWith('test-plugin');
            expect(LogController.logChange).toHaveBeenCalledWith(
                mockReq,
                'plugin',
                'update',
                'test-plugin',
                { enabled: false },
                expect.objectContaining({ enabled: true })
            );
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    restartRequired: true,
                    elapsed: expect.any(Number)
                })
            );
        });

        test('should return error if enable fails', async () => {
            PluginManager.enablePlugin.mockResolvedValue({
                success: false,
                message: 'Dependency not met'
            });
            mockReq.params.name = 'test-plugin';

            await PluginController.enable(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                400,
                expect.stringContaining('Dependency not met'),
                'ENABLE_FAILED'
            );
        });
    });

    describe('disable', () => {
        test('should disable plugin successfully', async () => {
            PluginManager.disablePlugin.mockResolvedValue({
                success: true,
                message: 'Plugin disabled'
            });
            mockReq.params.name = 'test-plugin';

            await PluginController.disable(mockReq, mockRes);

            expect(PluginManager.disablePlugin).toHaveBeenCalledWith('test-plugin');
            expect(LogController.logChange).toHaveBeenCalledWith(
                mockReq,
                'plugin',
                'update',
                'test-plugin',
                { enabled: true },
                expect.objectContaining({ enabled: false })
            );
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    restartRequired: true,
                    elapsed: expect.any(Number)
                })
            );
        });

        test('should reject preventDisable plugins with the localized reason and machine code', async () => {
            PluginManager.disablePlugin.mockResolvedValue({
                success: false,
                code: 'PREVENT_DISABLE',
                message: "plugin 'icons-jpulse' cannot be disabled (preventDisable)"
            });
            mockReq.params.name = 'icons-jpulse';

            await PluginController.disable(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                400,
                'Plugin "icons-jpulse" cannot be disabled (preventDisable)',
                'PREVENT_DISABLE'
            );
            expect(LogController.logChange).not.toHaveBeenCalled();
        });
    });

    describe('updateConfig', () => {
        test('should update plugin configuration with valid data', async () => {
            const mockPlugin = {
                name: 'test-plugin',
                metadata: {
                    config: {
                        schema: [
                            { id: 'message', label: 'Message', type: 'text' }
                        ]
                    }
                }
            };

            const configData = { message: 'Hello World' };

            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.validateConfig.mockReturnValue({
                valid: true,
                errors: []
            });
            PluginModel.getByName.mockResolvedValue({ config: { message: 'Old message' } });
            PluginModel.upsert.mockResolvedValue({ modified: true });

            mockReq.params.name = 'test-plugin';
            mockReq.body = { config: configData };

            await PluginController.updateConfig(mockReq, mockRes);

            expect(PluginModel.validateConfig).toHaveBeenCalledWith(
                'test-plugin',
                configData,
                mockPlugin.metadata.config.schema
            );
            expect(PluginModel.upsert).toHaveBeenCalledWith(
                'test-plugin',
                configData,
                'testuser'
            );
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    restartRequired: false,
                    elapsed: expect.any(Number)
                })
            );
        });

        test('should reject invalid configuration', async () => {
            const mockPlugin = {
                name: 'test-plugin',
                metadata: {
                    config: {
                        schema: [
                            { id: 'port', label: 'Port', type: 'number', required: true }
                        ]
                    }
                }
            };

            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.validateConfig.mockReturnValue({
                valid: false,
                errors: ['Port is required']
            });

            mockReq.params.name = 'test-plugin';
            mockReq.body = { config: {} };

            await PluginController.updateConfig(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                400,
                expect.stringContaining('Port is required'),
                'VALIDATION_ERROR'
            );
        });

        test('should return 404 for non-existent plugin', async () => {
            PluginManager.getPlugin.mockReturnValue(null);
            mockReq.params.name = 'non-existent';
            mockReq.body = { config: {} };

            await PluginController.updateConfig(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq,
                mockRes,
                404,
                expect.any(String),
                'PLUGIN_NOT_FOUND'
            );
        });

        // W-200: onPluginConfigBeforeSave hook
        describe('onPluginConfigBeforeSave hook (W-200)', () => {
            const mockPlugin = {
                name: 'test-plugin',
                metadata: {
                    config: {
                        schema: [
                            { id: 'apiKey', label: 'API Key', type: 'custom', renderer: 'testPlugin.renderApiKey' }
                        ]
                    }
                }
            };

            test('should call executeForPlugin with req, pluginName, configData, and oldConfig', async () => {
                const configData = { apiKey: 'plaintext-secret' };
                const oldConfigDoc = { config: { apiKey: 'encrypted:old' } };

                PluginManager.getPlugin.mockReturnValue(mockPlugin);
                PluginModel.getByName.mockResolvedValue(oldConfigDoc);

                mockReq.params.name = 'test-plugin';
                mockReq.body = { config: configData };

                await PluginController.updateConfig(mockReq, mockRes);

                expect(HookManager.executeForPlugin).toHaveBeenCalledWith(
                    'onPluginConfigBeforeSave',
                    'test-plugin',
                    expect.objectContaining({
                        req: mockReq,
                        pluginName: 'test-plugin',
                        configData,
                        oldConfig: oldConfigDoc
                    })
                );
            });

            test('should persist the handler-mutated configData, not the raw submitted value', async () => {
                const configData = { apiKey: 'plaintext-secret' };

                PluginManager.getPlugin.mockReturnValue(mockPlugin);
                PluginModel.getByName.mockResolvedValue(null);
                HookManager.executeForPlugin.mockImplementation(async (hookName, pluginName, context) => {
                    context.configData.apiKey = 'encrypted:new';
                    return context;
                });

                mockReq.params.name = 'test-plugin';
                mockReq.body = { config: configData };

                await PluginController.updateConfig(mockReq, mockRes);

                expect(PluginModel.upsert).toHaveBeenCalledWith(
                    'test-plugin',
                    { apiKey: 'encrypted:new' },
                    'testuser'
                );
            });

            test('should abort the save with 400 CONFIG_SAVE_REJECTED when the handler throws', async () => {
                PluginManager.getPlugin.mockReturnValue(mockPlugin);
                PluginModel.getByName.mockResolvedValue(null);
                HookManager.executeForPlugin.mockRejectedValue(new Error('Failed to encrypt API key'));

                mockReq.params.name = 'test-plugin';
                mockReq.body = { config: { apiKey: 'plaintext-secret' } };

                await PluginController.updateConfig(mockReq, mockRes);

                expect(PluginModel.upsert).not.toHaveBeenCalled();
                expect(CommonUtils.sendError).toHaveBeenCalledWith(
                    mockReq,
                    mockRes,
                    400,
                    'Failed to encrypt API key',
                    'CONFIG_SAVE_REJECTED'
                );
            });

            test('should still call the hook when the plugin has no config schema (hook call is unconditional, unlike schema validation)', async () => {
                PluginManager.getPlugin.mockReturnValue({ name: 'test-plugin', metadata: {} });
                PluginModel.getByName.mockResolvedValue(null);

                mockReq.params.name = 'test-plugin';
                mockReq.body = { config: {} };

                await PluginController.updateConfig(mockReq, mockRes);

                expect(HookManager.executeForPlugin).toHaveBeenCalledWith(
                    'onPluginConfigBeforeSave',
                    'test-plugin',
                    expect.objectContaining({ configData: {}, oldConfig: null })
                );
            });
        });

        test('applies absent/mask/clear before validate and the before-save hook', async () => {
            const schema = [
                { id: 'apiKey', label: 'API Key', type: 'password' },
                { id: 'timeout', label: 'Timeout', type: 'number' }
            ];
            const mockPlugin = { name: 'test-plugin', metadata: { config: { schema } } };
            const submitted = { timeout: 30 };
            const oldConfigDoc = { config: { apiKey: 'stored-secret', timeout: 10 } };

            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.getByName.mockResolvedValue(oldConfigDoc);
            PluginModel.applySensitiveWrites.mockImplementation((data, oldValues) => {
                data.apiKey = oldValues.apiKey;
                return data;
            });

            mockReq.params.name = 'test-plugin';
            mockReq.body = { config: submitted };

            await PluginController.updateConfig(mockReq, mockRes);

            expect(PluginModel.applySensitiveWrites).toHaveBeenCalledWith(
                submitted,
                oldConfigDoc.config,
                schema
            );
            expect(PluginModel.validateConfig).toHaveBeenCalledWith(
                'test-plugin',
                expect.objectContaining({ apiKey: 'stored-secret', timeout: 30 }),
                schema
            );
            expect(HookManager.executeForPlugin).toHaveBeenCalledWith(
                'onPluginConfigBeforeSave',
                'test-plugin',
                expect.objectContaining({
                    configData: expect.objectContaining({ apiKey: 'stored-secret' })
                })
            );
        });
    });

    describe('getConfig', () => {
        test('masks sensitive values in the response', async () => {
            const schema = [{ id: 'apiKey', label: 'API Key', type: 'password' }];
            const mockPlugin = { name: 'test-plugin', metadata: { config: { schema } } };
            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.getByName.mockResolvedValue({ config: { apiKey: 'plain-secret' } });
            PluginModel.maskSensitive.mockReturnValue({ apiKey: '********' });

            mockReq.params.name = 'test-plugin';
            await PluginController.getConfig(mockReq, mockRes);

            expect(PluginModel.maskSensitive).toHaveBeenCalledWith({ apiKey: 'plain-secret' }, schema);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: expect.objectContaining({
                        values: { apiKey: '********' }
                    })
                })
            );
        });
    });

    describe('getSecret', () => {
        const mockPlugin = {
            name: 'test-plugin',
            metadata: {
                config: {
                    schema: [{ id: 'apiKey', label: 'API Key', type: 'password' }]
                }
            }
        };

        test('rejects a missing field', async () => {
            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            mockReq.params.name = 'test-plugin';
            mockReq.query = {};

            await PluginController.getSecret(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq, mockRes, 400, expect.any(String), 'MISSING_FIELD'
            );
            expect(PluginModel.getSecret).not.toHaveBeenCalled();
            expect(LogController.logReveal).not.toHaveBeenCalled();
        });

        test('rejects a non-sensitive field', async () => {
            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.getSensitiveFieldIds.mockReturnValue(['apiKey']);
            mockReq.params.name = 'test-plugin';
            mockReq.query = { field: 'timeout' };

            await PluginController.getSecret(mockReq, mockRes);

            expect(CommonUtils.sendError).toHaveBeenCalledWith(
                mockReq, mockRes, 400, expect.any(String), 'INVALID_SECRET_FIELD'
            );
            expect(PluginModel.getSecret).not.toHaveBeenCalled();
            expect(LogController.logReveal).not.toHaveBeenCalled();
        });

        test('returns the stored value and audits the field id only', async () => {
            PluginManager.getPlugin.mockReturnValue(mockPlugin);
            PluginModel.getSensitiveFieldIds.mockReturnValue(['apiKey']);
            PluginModel.getSecret.mockResolvedValue('plain-secret');
            mockReq.params.name = 'test-plugin';
            mockReq.query = { field: 'general.apiKey' };

            await PluginController.getSecret(mockReq, mockRes);

            expect(PluginModel.getSecret).toHaveBeenCalledWith('test-plugin', 'apiKey');
            expect(LogController.logReveal).toHaveBeenCalledWith(mockReq, 'plugin', 'test-plugin', 'apiKey');
            expect(mockRes.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: { field: 'apiKey', value: 'plain-secret' }
                })
            );
            const logged = JSON.stringify(LogController.logRequest.mock.calls)
                + JSON.stringify(LogController.logInfo.mock.calls);
            expect(logged).not.toContain('plain-secret');
        });
    });
});

// EOF webapp/tests/unit/controller/plugin-controller.test.js
