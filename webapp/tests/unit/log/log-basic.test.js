/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Log / Basic
 * @tagline         Unit tests for log model and controller basic functionality
 * @description     This file contains unit tests for the log model and controller
 * @file            webapp/tests/unit/log/log-basic.test.js
 * @version         2.0.29
 * @release         2026-12-14
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, Grok 4.7
 */

import { describe, test, expect, beforeEach, afterEach, beforeAll, afterAll, jest } from '@jest/globals';
import LogModel from '../../../model/log.js';
import ConfigModel from '../../../model/config.js';
import CommonUtils from '../../../utils/common.js';
import LogController from '../../../controller/log.js';
import TestUtils from '../../helpers/test-utils.js';
import CounterManager from '../../../utils/time-based-counters.js';

const suiteConfig = global.appConfig;

describe('Log Model Basic Functionality', () => {
    let mockCollection;
    let originalGetDb;

    beforeEach(() => {
        // Clean up any existing global mocks
        TestUtils.cleanupGlobalMocks();

        // Mock database collection
        mockCollection = {
            insertOne: jest.fn(),
            find: jest.fn(),
            countDocuments: jest.fn(),
            toArray: jest.fn()
        };

        // Mock database connection
        originalGetDb = LogModel.getCollection;
        LogModel.getCollection = jest.fn(() => mockCollection);
    });

    afterEach(() => {
        // Restore original methods
        if (originalGetDb) {
            LogModel.getCollection = originalGetDb;
        }
        TestUtils.cleanupGlobalMocks();
        global.appConfig = suiteConfig;
        jest.resetModules();
    });

    describe('Schema Validation', () => {
        test('should validate required fields', () => {
            const validDoc = {
                data: {
                    docId: 'test-id',
                    docType: 'config',
                    action: 'create'
                }
            };

            const result = LogModel.validate(validDoc);
            expect(result.success).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        test('should reject missing data field', () => {
            const invalidDoc = {};

            const result = LogModel.validate(invalidDoc);
            expect(result.success).toBe(false);
            expect(result.errors).toContain('data field is required');
        });

        test('should reject missing docId', () => {
            const invalidDoc = {
                data: {
                    docType: 'config',
                    action: 'create'
                }
            };

            const result = LogModel.validate(invalidDoc);
            expect(result.success).toBe(false);
            expect(result.errors).toContain('data.docId is required');
        });

        test('should reject invalid action', () => {
            const invalidDoc = {
                data: {
                    docId: 'test-id',
                    docType: 'config',
                    action: 'invalid'
                }
            };

            const result = LogModel.validate(invalidDoc);
            expect(result.success).toBe(false);
            expect(result.errors).toContain('data.action must be one of: create, update, delete, read');
        });

        test('should accept read action', () => {
            const validDoc = {
                data: {
                    docId: 'global',
                    docType: 'config',
                    action: 'read',
                    changes: [['email.smtpPass']]
                }
            };
            const result = LogModel.validate(validDoc);
            expect(result.success).toBe(true);
        });
    });

    describe('Default Values', () => {
        test('should apply default values correctly', () => {
            const doc = {
                data: {
                    docId: 'test-id',
                    docType: 'config',
                    action: 'create'
                }
            };

            const result = LogModel.applyDefaults(doc);

            expect(result.data.changes).toEqual([]);
            expect(result.createdBy).toBe('');
            expect(result.docVersion).toBe(1);
            expect(result.createdAt).toBeInstanceOf(Date);
        });

        test('should preserve existing values', () => {
            const existingDate = new Date('2025-01-01');
            const doc = {
                data: {
                    docId: 'test-id',
                    docType: 'config',
                    action: 'create',
                    changes: [['field', 'old', 'new']]
                },
                createdAt: existingDate,
                createdBy: 'testuser',
                docVersion: 2
            };

            const result = LogModel.applyDefaults(doc);

            expect(result.data.changes).toEqual([['field', 'old', 'new']]);
            expect(result.createdBy).toBe('testuser');
            expect(result.docVersion).toBe(2);
            expect(result.createdAt).toBe(existingDate);
        });
    });

    describe('Field Diff Creation', () => {
        test('should create diff for simple field changes', () => {
            const oldDoc = { name: 'John', age: 30 };
            const newDoc = { name: 'Jane', age: 30 };

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toEqual([['name', 'John', 'Jane']]);
        });

        test('should create diff for nested field changes', () => {
            const oldDoc = {
                data: {
                    email: { adminEmail: 'old@example.com' }
                }
            };
            const newDoc = {
                data: {
                    email: { adminEmail: 'new@example.com' }
                }
            };

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toEqual([['data.email.adminEmail', 'old@example.com', 'new@example.com']]);
        });

        test('should handle multiple field changes', () => {
            const oldDoc = { name: 'John', age: 30, city: 'NYC' };
            const newDoc = { name: 'Jane', age: 31, city: 'NYC' };

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toContainEqual(['name', 'John', 'Jane']);
            expect(diff).toContainEqual(['age', 30, 31]);
            expect(diff).not.toContainEqual(['city', 'NYC', 'NYC']);
        });

        test('should skip metadata fields', () => {
            const oldDoc = { name: 'John', createdAt: new Date('2025-01-01'), updatedAt: new Date('2025-01-01') };
            const newDoc = { name: 'Jane', createdAt: new Date('2025-01-02'), updatedAt: new Date('2025-01-02') };

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toEqual([['name', 'John', 'Jane']]);
        });

        test('should handle empty values correctly', () => {
            const oldDoc = { message: '' };
            const newDoc = { message: 'Hello World' };

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toEqual([['message', '', 'Hello World']]);
        });

        test('should skip undefined values in partial updates', () => {
            const oldDoc = { name: 'John', email: 'john@example.com', age: 30 };
            const newDoc = { name: 'Jane' }; // partial update

            const diff = LogModel.createFieldDiff(oldDoc, newDoc);
            expect(diff).toEqual([['name', 'John', 'Jane']]);
            // Should not include email and age becoming undefined
        });
    });

    describe('Value Formatting', () => {
        test('should format different value types', () => {
            expect(LogModel.formatValue(null)).toBe('null');
            expect(LogModel.formatValue(undefined)).toBe('undefined');
            expect(LogModel.formatValue('')).toBe('""');
            expect(LogModel.formatValue('hello')).toBe('"hello"');
            expect(LogModel.formatValue(42)).toBe('42');
            expect(LogModel.formatValue(true)).toBe('true');
            expect(LogModel.formatValue({ key: 'value' })).toBe('{"key":"value"}');
        });

        test('should format dates as ISO strings', () => {
            const date = new Date('2025-08-24T12:00:00.000Z');
            expect(LogModel.formatValue(date)).toBe('2025-08-24T12:00:00.000Z');
        });
    });

    describe('logChange config sanitization', () => {
        test('should not store raw config secrets in change log', async () => {
            const rawSecret = 'plaintext-smtp-secret';
            const oldDoc = {
                _id: 'global',
                data: {
                    email: { smtpPass: rawSecret, adminEmail: 'old@example.com' },
                    manifest: { license: { key: 'old-license' } }
                }
            };
            const newDoc = {
                _id: 'global',
                data: {
                    email: { smtpPass: 'new-secret', adminEmail: 'new@example.com' },
                    manifest: { license: { key: 'new-license' } }
                }
            };

            let insertedDoc;
            mockCollection.insertOne = jest.fn().mockImplementation((doc) => {
                insertedDoc = doc;
                return Promise.resolve({ insertedId: 'log-id' });
            });

            await LogModel.logChange('config', 'update', 'global', oldDoc, newDoc, 'testuser');

            const logEntryStr = JSON.stringify(insertedDoc);
            expect(logEntryStr).not.toContain(rawSecret);
            expect(logEntryStr).not.toContain('new-secret');
            expect(logEntryStr).not.toContain('old-license');
            expect(logEntryStr).not.toContain('new-license');
            const smtpChange = insertedDoc.data.changes.find((c) =>
                Array.isArray(c) && String(c[0]).endsWith('smtpPass'));
            expect(smtpChange).toBeDefined();
            expect(smtpChange[1]).toBe(ConfigModel.SENSITIVE_MASK);
            expect(smtpChange[2]).toBe(ConfigModel.SENSITIVE_MASK);
            const emailChange = insertedDoc.data.changes.find((c) =>
                Array.isArray(c) && String(c[0]).endsWith('adminEmail'));
            expect(emailChange).toEqual([
                'data.email.adminEmail',
                'old@example.com',
                'new@example.com'
            ]);
        });
    });

    describe('logChange plugin sanitization', () => {
        test('should not store raw plugin secrets in change log', async () => {
            const rawSecret = 'plugin-plain-secret';
            const previousPluginManager = global.PluginManager;
            global.PluginManager = {
                getPlugin: jest.fn().mockReturnValue({
                    metadata: {
                        config: {
                            schema: [{ id: 'apiKey', label: 'API Key', type: 'password' }]
                        }
                    }
                })
            };

            let insertedDoc;
            mockCollection.insertOne = jest.fn().mockImplementation((doc) => {
                insertedDoc = doc;
                return Promise.resolve({ insertedId: 'log-id' });
            });

            try {
                await LogModel.logChange(
                    'plugin',
                    'update',
                    'test-plugin',
                    { apiKey: rawSecret, timeout: 10 },
                    { apiKey: 'new-plugin-secret', timeout: 20 },
                    'testuser'
                );
                const logEntryStr = JSON.stringify(insertedDoc);
                expect(logEntryStr).not.toContain(rawSecret);
                expect(logEntryStr).not.toContain('new-plugin-secret');
                expect(logEntryStr).toContain('timeout');
                const keyChange = insertedDoc.data.changes.find((c) =>
                    Array.isArray(c) && c[0] === 'apiKey');
                expect(keyChange).toEqual(['apiKey', '********', '********']);
            } finally {
                global.PluginManager = previousPluginManager;
            }
        });
    });

    describe('logReveal (W-210)', () => {
        test('stores the field path and never the secret value', async () => {
            const secret = 'plaintext-smtp-secret';
            let insertedDoc;
            mockCollection.insertOne = jest.fn().mockImplementation((doc) => {
                insertedDoc = doc;
                return Promise.resolve({ insertedId: 'log-id' });
            });

            await LogModel.logReveal('config', 'global', 'email.smtpPass', 'testuser');

            expect(insertedDoc.data.action).toBe('read');
            expect(insertedDoc.data.docType).toBe('config');
            expect(insertedDoc.data.docId).toBe('global');
            expect(insertedDoc.data.changes).toEqual([['email.smtpPass']]);
            expect(insertedDoc.createdBy).toBe('testuser');
            expect(JSON.stringify(insertedDoc)).not.toContain(secret);
        });
    });
});

describe('Schema-Based Query Builder', () => {
    const testSchema = {
        createdAt: { type: 'date' },
        docType: { type: 'string' },
        action: { type: 'string', enum: ['create', 'update', 'delete'] },
        count: { type: 'number' },
        active: { type: 'boolean' }
    };

    test('should build date range queries', () => {
        const queryParams = { createdAt: '2025-08' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.createdAt).toHaveProperty('$gte');
        expect(result.query.createdAt).toHaveProperty('$lt');
        expect(result.query.createdAt.$gte).toEqual(new Date(2025, 7, 1)); // August 1st
        expect(result.query.createdAt.$lt).toEqual(new Date(2025, 8, 1)); // September 1st
    });

    test('should build string regex queries', () => {
        const queryParams = { docType: 'config' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        // Now returns exact match by default
        expect(result.query.docType).toBe('config');
        expect(result.useCollation).toBe(true);
    });

    test('should handle enum validation', () => {
        const queryParams = { action: 'create' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.action).toBe('create');
    });

    test('should ignore invalid enum values', () => {
        const queryParams = { action: 'invalid' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.action).toBeUndefined();
    });

    test('should handle number queries', () => {
        const queryParams = { count: '42' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.count).toBe(42);
    });

    test('should handle boolean queries', () => {
        const queryParams = { active: 'true' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.active).toBe(true);
    });

    test('should ignore fields not in schema', () => {
        const queryParams = { unknownField: 'value' };
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams);

        expect(result.query.unknownField).toBeUndefined();
    });

    test('should ignore specified fields', () => {
        const queryParams = { docType: 'config', limit: '10' };
        const ignoreFields = ['limit'];
        const result = CommonUtils.schemaBasedQuery(testSchema, queryParams, ignoreFields);

        expect(result.query.docType).toBeDefined();
        expect(result.query.limit).toBeUndefined();
    });
});

    describe('getLogStats()', () => {
        test('should return stats with correct structure', async () => {
            const mockCollection = {
                aggregate: jest.fn().mockReturnValue({
                    toArray: jest.fn().mockResolvedValue([{
                        total: [{ count: 100 }],
                        last24h: [{ count: 25 }],
                        byAction: [
                            { _id: 'create', count: 40 },
                            { _id: 'update', count: 50 },
                            { _id: 'delete', count: 10 }
                        ],
                        byActionLast24h: [
                            { _id: 'create', count: 10 },
                            { _id: 'update', count: 12 },
                            { _id: 'delete', count: 3 }
                        ],
                        byDocType: [
                            { _id: 'config', count: 30 },
                            { _id: 'user', count: 70 }
                        ],
                        byDocTypeLast24h: [
                            { _id: 'config', count: 8 },
                            { _id: 'user', count: 17 }
                        ]
                    }])
                })
            };

            const originalGetCollection = LogModel.getCollection;
            LogModel.getCollection = jest.fn(() => mockCollection);

            try {
                const stats = await LogModel.getLogStats();

                expect(stats.total).toBe(100);
                expect(stats.last24h).toBe(25);
                expect(stats.byAction.create).toBe(40);
                expect(stats.byAction.update).toBe(50);
                expect(stats.byAction.delete).toBe(10);
                expect(stats.byActionLast24h.create).toBe(10);
                expect(stats.byActionLast24h.update).toBe(12);
                expect(stats.byActionLast24h.delete).toBe(3);
                expect(stats.byDocType.config).toBe(30);
                expect(stats.byDocType.user).toBe(70);
                expect(stats.byDocTypeLast24h.config).toBe(8);
                expect(stats.byDocTypeLast24h.user).toBe(17);
            } finally {
                LogModel.getCollection = originalGetCollection;
            }
        });

        test('should handle empty results', async () => {
            const mockCollection = {
                aggregate: jest.fn().mockReturnValue({
                    toArray: jest.fn().mockResolvedValue([{
                        total: [],
                        last24h: [],
                        byAction: [],
                        byActionLast24h: [],
                        byDocType: [],
                        byDocTypeLast24h: []
                    }])
                })
            };

            const originalGetCollection = LogModel.getCollection;
            LogModel.getCollection = jest.fn(() => mockCollection);

            try {
                const stats = await LogModel.getLogStats();

                expect(stats.total).toBe(0);
                expect(stats.last24h).toBe(0);
                expect(stats.byAction).toEqual({});
                expect(stats.byActionLast24h).toEqual({});
                expect(stats.byDocType).toEqual({});
                expect(stats.byDocTypeLast24h).toEqual({});
            } finally {
                LogModel.getCollection = originalGetCollection;
            }
        });

        test('should handle database errors', async () => {
            const mockCollection = {
                aggregate: jest.fn().mockReturnValue({
                    toArray: jest.fn().mockRejectedValue(new Error('Database connection failed'))
                })
            };

            const originalGetCollection = LogModel.getCollection;
            LogModel.getCollection = jest.fn(() => mockCollection);

            try {
                await expect(LogModel.getLogStats()).rejects.toThrow('Failed to get log stats');
            } finally {
                LogModel.getCollection = originalGetCollection;
            }
        });
    });

    describe('Date Query Building', () => {
    test('should handle year-only queries', () => {
        const query = CommonUtils.buildDateQuery('2025');
        expect(query.$gte).toEqual(new Date(2025, 0, 1));
        expect(query.$lt).toEqual(new Date(2026, 0, 1));
    });

    test('should handle year-month queries', () => {
        const query = CommonUtils.buildDateQuery('2025-08');
        expect(query.$gte).toEqual(new Date(2025, 7, 1));
        expect(query.$lt).toEqual(new Date(2025, 8, 1));
    });

    test('should handle full date queries', () => {
        const query = CommonUtils.buildDateQuery('2025-08-24');
        expect(query.$gte).toEqual(new Date('2025-08-24'));
        expect(query.$lt).toEqual(new Date('2025-08-25'));
    });

    test('should handle invalid date formats', () => {
        const query = CommonUtils.buildDateQuery('invalid-date');
        expect(query).toBeNull();
    });
});

describe('Log Controller Context Extraction', () => {
    let originalConsoleLog;
    let originalConsoleError;
    let consoleLogs;
    let consoleErrors;

    beforeEach(() => {
        // Mock console to capture output
        originalConsoleLog = console.log;
        originalConsoleError = console.error;
        consoleLogs = [];
        consoleErrors = [];

        console.log = (...args) => {
            consoleLogs.push(args.join(' '));
        };

        console.error = (...args) => {
            consoleErrors.push(args.join(' '));
        };
    });

    afterEach(() => {
        // Restore console
        console.log = originalConsoleLog;
        console.error = originalConsoleError;
    });

    test('should extract context from request', () => {
        const mockReq = {
            session: { user: { username: 'testuser' } },
            ip: '192.168.1.100'
        };

        const context = CommonUtils.getLogContext(mockReq);

        expect(context.username).toBe('testuser');
        expect(context.ip).toBe('192.168.1.100');
        expect(context.vm).toBe(0); // Default when no hostname match
        expect(context.id).toBe(0); // Default when no pm2
    });

    test('should handle missing session', () => {
        const mockReq = { ip: '192.168.1.100' };

        const context = CommonUtils.getLogContext(mockReq);

        expect(context.username).toBe('(guest)');
        expect(context.ip).toBe('192.168.1.100');
    });

    test('should handle missing request', () => {
        const context = CommonUtils.getLogContext(null);

        expect(context.username).toBe('(guest)');
        expect(context.ip).toBe('0.0.0.0');
        expect(context.vm).toBe(0);
        expect(context.id).toBe(0);
    });

    test('should accept plain context object (W-154: e.g. from WebSocket)', () => {
        const ctx = { username: 'wsuser', ip: '10.0.0.1' };
        const context = CommonUtils.getLogContext(ctx);

        expect(context.username).toBe('wsuser');
        expect(context.ip).toBe('10.0.0.1');
        expect(context.vm).toBe(0);
        expect(context.id).toBe(0);
    });

    test('should accept plain context with only username (ip defaults)', () => {
        const ctx = { username: 'alice' };
        const context = CommonUtils.getLogContext(ctx);

        expect(context.username).toBe('alice');
        expect(context.ip).toBe('0.0.0.0');
    });

    test('should treat object with session as request not context', () => {
        const reqLike = { session: { user: { username: 'fromsession' } }, ip: '127.0.0.1' };
        const context = CommonUtils.getLogContext(reqLike);

        expect(context.username).toBe('fromsession');
        expect(context.ip).toBe('127.0.0.1');
    });

    test('should format logMessage with context object (W-154)', () => {
        const ctx = { username: 'wsuser', ip: '10.0.0.2' };
        const line = CommonUtils.formatLogMessage('ws.scope', 'Test message', 'info', ctx);

        expect(line).toMatch(/^-\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\tinfo\twsuser\tip:10\.0\.0\.2\tvm:0\tid:0\tws\.scope\tTest message$/);
    });

    test('collapses newlines in the message so a log line stays one row', () => {
        const line = CommonUtils.formatLogMessage(
            'log.change',
            'config update: global (data.ai.proposalClaimPhrases: undefined ==> "I\'ve proposed\nI have proposed\r\nclick Apply")',
            'info',
            { username: 'siteadmin', ip: '::1' }
        );

        expect(line).not.toMatch(/[\r\n]/);
        expect(line).toContain('I\'ve proposed I have proposed click Apply');
        expect(line).toMatch(/^-\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\tinfo\tsiteadmin\tip:::1\tvm:0\tid:0\tlog\.change\t/);
    });

    test('should format logInfo log correctly', () => {
        const mockReq = {
            session: { user: { username: 'testuser' } },
            ip: '192.168.1.100'
        };

        LogController.logInfo(mockReq, 'test.scope', 'Test message');

        expect(consoleLogs).toHaveLength(1);
        expect(consoleLogs[0]).toMatch(/^-\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\tinfo\ttestuser\tip:192\.168\.1\.100\tvm:0\tid:0\ttest\.scope\tTest message$/);
    });

    test('should format logRequest log correctly', () => {
        const mockReq = {
            session: { user: { username: 'testuser' } },
            ip: '192.168.1.100'
        };

        LogController.logRequest(mockReq, 'test.scope', 'API call');

        expect(consoleLogs).toHaveLength(1);
        expect(consoleLogs[0]).toMatch(/^====\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\t====\ttestuser\tip:192\.168\.1\.100\tvm:0\tid:0\t===test\.scope===\tAPI call$/);
    });

    test('should format logError log correctly', () => {
        const mockReq = {
            session: { user: { username: 'testuser' } },
            ip: '192.168.1.100'
        };

        LogController.logError(mockReq, 'test.scope', 'error: Error message');

        expect(consoleLogs).toHaveLength(1);
        expect(consoleLogs[0]).toMatch(/^-\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\tERROR\ttestuser\tip:192\.168\.1\.100\tvm:0\tid:0\ttest\.scope\terror: Error message$/);
    });

    test('should format logInfo with context object (W-154)', () => {
        const ctx = { username: 'wsuser', ip: '10.0.0.3' };
        LogController.logInfo(ctx, 'ws.scope', 'WebSocket message');

        expect(consoleLogs).toHaveLength(1);
        expect(consoleLogs[0]).toMatch(/^-\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\tinfo\twsuser\tip:10\.0\.0\.3\tvm:0\tid:0\tws\.scope\tWebSocket message$/);
    });

    test('should format timestamp correctly', () => {
        const timestamp = CommonUtils.formatTimestamp();
        expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });

    describe('getMetrics()', () => {
        let getLogStatsSpy, getGroupStatsSpy;
        let mockCollection;
        let originalGetCollection;

        beforeEach(() => {
            // Mock database collection for getLogStats (in case spies don't work)
            mockCollection = {
                aggregate: jest.fn().mockReturnValue({
                    toArray: jest.fn().mockResolvedValue([{
                        total: [{ count: 0 }],
                        last24h: [{ count: 0 }],
                        byAction: [],
                        byActionLast24h: [],
                        byDocType: [],
                        byDocTypeLast24h: []
                    }])
                })
            };
            originalGetCollection = LogModel.getCollection;
            LogModel.getCollection = jest.fn(() => mockCollection);
        });

        afterEach(() => {
            // Restore spies
            if (getLogStatsSpy) {
                getLogStatsSpy.mockRestore();
                getLogStatsSpy = null;
            }
            if (getGroupStatsSpy) {
                getGroupStatsSpy.mockRestore();
                getGroupStatsSpy = null;
            }
            // Restore getCollection
            if (originalGetCollection) {
                LogModel.getCollection = originalGetCollection;
            }
        });

        test('should return metrics in W-112 format', async () => {
            // Ensure methods exist before spying
            expect(typeof LogModel.getLogStats).toBe('function');
            expect(typeof CounterManager.getGroupStats).toBe('function');

            // Spy on LogModel.getLogStats - use the same instance that LogController uses
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockResolvedValue({
                total: 100,
                last24h: 25,
                byAction: {
                    create: 40,
                    update: 50,
                    delete: 10
                },
                byActionLast24h: {
                    create: 10,
                    update: 12,
                    delete: 3
                },
                byDocType: {
                    config: 30,
                    user: 70
                },
                byDocTypeLast24h: {
                    config: 8,
                    user: 17
                }
            });

            // Spy on CounterManager.getGroupStats - use the same instance that LogController uses
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 5,
                    last24h: 20,
                    total: 80
                }
            });

            const metrics = await LogController.getMetrics();

            // Verify spies were called
            expect(getLogStatsSpy).toHaveBeenCalled();
            expect(getGroupStatsSpy).toHaveBeenCalledWith('log');

            expect(metrics).toHaveProperty('component', 'LogController');
            expect(metrics).toHaveProperty('status', 'ok');
            expect(metrics).toHaveProperty('initialized', true);
            expect(metrics).toHaveProperty('stats');
            expect(metrics).toHaveProperty('meta');
            expect(metrics).toHaveProperty('timestamp');
        });

        test('should include correct stats from database', async () => {
            // Spy on LogModel.getLogStats
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockResolvedValue({
                total: 100,
                last24h: 25,
                byAction: {
                    create: 40,
                    update: 50,
                    delete: 10
                },
                byActionLast24h: {
                    create: 10,
                    update: 12,
                    delete: 3
                },
                byDocType: {
                    config: 30,
                    user: 70
                },
                byDocTypeLast24h: {
                    config: 8,
                    user: 17
                }
            });

            // Spy on CounterManager.getGroupStats
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 5,
                    last24h: 20,
                    total: 80
                }
            });

            const metrics = await LogController.getMetrics();

            expect(metrics.stats.entriesLast24h).toBe(25);
            expect(metrics.stats.entriesTotal).toBe(100);
            expect(metrics.stats.docsCreated24h).toBe(10);
            expect(metrics.stats.docsUpdated24h).toBe(12);
            expect(metrics.stats.docsDeleted24h).toBe(3);
            expect(metrics.stats.docsCreatedTotal).toBe(40);
            expect(metrics.stats.docsUpdatedTotal).toBe(50);
            expect(metrics.stats.docsDeletedTotal).toBe(10);
        });

        test('should include counter stats', async () => {
            // Spy on LogModel.getLogStats
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockResolvedValue({
                total: 100,
                last24h: 25,
                byAction: {},
                byActionLast24h: {},
                byDocType: {},
                byDocTypeLast24h: {}
            });

            // Spy on CounterManager.getGroupStats
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 5,
                    last24h: 20,
                    total: 80
                }
            });

            const metrics = await LogController.getMetrics();

            expect(metrics.stats.entriesLastHour).toBe(5);
        });

        test('should include byDocType stats', async () => {
            // Spy on LogModel.getLogStats
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockResolvedValue({
                total: 100,
                last24h: 25,
                byAction: {},
                byActionLast24h: {},
                byDocType: {
                    config: 30,
                    user: 70
                },
                byDocTypeLast24h: {
                    config: 8,
                    user: 17
                }
            });

            // Spy on CounterManager.getGroupStats
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 0,
                    last24h: 0,
                    total: 0
                }
            });

            const metrics = await LogController.getMetrics();

            expect(metrics.stats.byDocType).toEqual({
                config: 8,
                user: 17
            });
        });

        test('should have correct meta structure', async () => {
            // Spy on LogModel.getLogStats
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockResolvedValue({
                total: 100,
                last24h: 25,
                byAction: {},
                byActionLast24h: {},
                byDocType: {},
                byDocTypeLast24h: {}
            });

            // Spy on CounterManager.getGroupStats
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 0,
                    last24h: 0,
                    total: 0
                }
            });

            const metrics = await LogController.getMetrics();

            expect(metrics.meta.ttl).toBe(60000);
            expect(metrics.meta.category).toBe('controller');
            expect(metrics.meta.fields).toBeDefined();
            expect(metrics.meta.fields.entriesLast24h).toEqual({
                global: true,
                aggregate: 'first'
            });
        });

        test('should handle database errors gracefully', async () => {
            // Spy on LogModel.getLogStats to fail
            getLogStatsSpy = jest.spyOn(LogModel, 'getLogStats').mockRejectedValue(new Error('Database error'));

            // Spy on CounterManager.getGroupStats
            getGroupStatsSpy = jest.spyOn(CounterManager, 'getGroupStats').mockReturnValue({
                entries: {
                    lastHour: 5,
                    last24h: 20,
                    total: 80
                }
            });

            const metrics = await LogController.getMetrics();

            expect(metrics.status).toBe('error');
            expect(metrics.stats.entriesLastHour).toBe(5); // Counter still works
        });
    });
});

describe('Log Controller debug areas (W-243)', () => {
    let originalConsoleLog;
    let consoleLogs;
    let originalEnv;
    const mockReq = {
        session: { user: { username: 'testuser' } },
        ip: '192.168.1.100'
    };

    const createdLog = !global.appConfig.controller.log;
    if (createdLog) global.appConfig.controller.log = {};
    const logConfig = global.appConfig.controller.log;
    const savedDebug = logConfig.debug;
    const savedDebugTtl = logConfig.debugTtl;

    beforeEach(() => {
        originalEnv = process.env.JPULSE_LOG_DEBUG;
        delete process.env.JPULSE_LOG_DEBUG;
        logConfig.debug = [];
        logConfig.debugTtl = 30;
        LogController._resetDebugStateForTests();
        originalConsoleLog = console.log;
        consoleLogs = [];
        console.log = (...args) => {
            consoleLogs.push(args.join(' '));
        };
    });

    afterEach(() => {
        logConfig.debug = savedDebug;
        logConfig.debugTtl = savedDebugTtl;
        console.log = originalConsoleLog;
        LogController._resetDebugStateForTests();
        if (originalEnv === undefined) {
            delete process.env.JPULSE_LOG_DEBUG;
        } else {
            process.env.JPULSE_LOG_DEBUG = originalEnv;
        }
        jest.useRealTimers();
    });

    afterAll(() => {
        if (createdLog) delete global.appConfig.controller.log;
    });

    test('logDebug is suppressed by default and prints when its area is enabled', async () => {
        LogController.logDebug(mockReq, 'websocket._localBroadcast', 'hidden');
        expect(consoleLogs.filter((l) => l.includes('\tdebug\t'))).toHaveLength(0);

        await LogController.setDebugAreas(['websocket']);
        consoleLogs.length = 0;
        LogController.logDebug(mockReq, 'websocket._localBroadcast', 'shown');
        expect(consoleLogs.some((l) =>
            /^\-\t.+\tdebug\ttestuser\tip:192\.168\.1\.100\tvm:0\tid:0\twebsocket\._localBroadcast\tshown$/.test(l)
        )).toBe(true);
    });

    test('logRequest / logInfo / logWarning / logError print regardless of the debug set', () => {
        LogController.logRequest(mockReq, 'test.scope', 'req');
        LogController.logInfo(mockReq, 'test.scope', 'info');
        LogController.logWarning(mockReq, 'test.scope', 'warning: x');
        LogController.logError(mockReq, 'test.scope', 'error: x');
        expect(consoleLogs.some((l) => l.includes('===test.scope===') && l.includes('req'))).toBe(true);
        expect(consoleLogs.some((l) => l.includes('\tinfo\t') && l.includes('info'))).toBe(true);
        expect(consoleLogs.some((l) => l.includes('\twarning\t'))).toBe(true);
        expect(consoleLogs.some((l) => l.includes('\tERROR\t'))).toBe(true);
    });

    test('prefix matching: redis, web, handlebar.component, and *', async () => {
        await LogController.setDebugAreas(['redis']);
        expect(LogController.shouldEmitDebug('redis-manager.cacheSet')).toBe(true);
        expect(LogController.shouldEmitDebug('websocket._localBroadcast')).toBe(false);

        await LogController.setDebugAreas(['web']);
        expect(LogController.shouldEmitDebug('websocket._localBroadcast')).toBe(true);

        await LogController.setDebugAreas(['handlebar.component']);
        expect(LogController.shouldEmitDebug('handlebar.component')).toBe(true);
        expect(LogController.shouldEmitDebug('handlebar.expandHandlebars')).toBe(false);

        await LogController.setDebugAreas(['*']);
        expect(LogController.shouldEmitDebug('anything.at.all')).toBe(true);
    });

    test('debugEnabled is permissive when the query is broader than an enabled tag', async () => {
        await LogController.setDebugAreas(['handlebar.component']);
        expect(LogController.debugEnabled('handlebar')).toBe(true);
        expect(LogController.debugEnabled('handlebar.component')).toBe(true);
        expect(LogController.debugEnabled('handlebar.expandHandlebars')).toBe(false);
        expect(LogController.shouldEmitDebug('handlebar.expandHandlebars')).toBe(false);
    });

    test('config normalization: array, true, false, comma string, and env overlay', () => {
        expect(LogController.normalizeDebugAreas(['websocket'])).toEqual(['websocket']);
        expect(LogController.normalizeDebugAreas(true)).toEqual(['*']);
        expect(LogController.normalizeDebugAreas(false)).toEqual([]);
        expect(LogController.normalizeDebugAreas('websocket, redis-manager')).toEqual(['websocket', 'redis-manager']);

        global.appConfig.controller.log.debug = ['handlebar'];
        LogController.applyBootDebugAreas({ log: false });
        expect(LogController.getDebugAreas().areas).toEqual(['handlebar']);

        process.env.JPULSE_LOG_DEBUG = 'websocket,redis-manager';
        LogController.applyBootDebugAreas({ log: false });
        expect(LogController.getDebugAreas().areas).toEqual(['websocket', 'redis-manager']);
    });

    test('TTL expiry clears the set and logs the expiry line', async () => {
        jest.useFakeTimers();
        await LogController.setDebugAreas(['websocket'], 30);
        expect(LogController.getDebugAreas().areas).toEqual(['websocket']);
        consoleLogs.length = 0;
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(LogController.getDebugAreas().areas).toEqual([]);
        expect(consoleLogs.some((l) => l.includes('log.setDebug') && l.includes('Debug areas expired, all off'))).toBe(true);
    });

    test('a dotless scope is its own area', () => {
        expect(LogController.scopeToArea('hook-manager')).toBe('hook-manager');
        expect(LogController.scopeToArea('cache-manager.getFileSync')).toBe('cache-manager');
        LogController.observeScope('hook-manager');
        expect(LogController.getDebugRegistry().some((r) => r.area === 'hook-manager')).toBe(true);
    });

    test('suppressed counters increment only when the line is gated', async () => {
        LogController.logDebug(mockReq, 'cache-manager.getFileSync', 'hit');
        expect(LogController.getSuppressedCount('cache-manager')).toBe(1);
        await LogController.setDebugAreas(['cache-manager']);
        LogController.logDebug(mockReq, 'cache-manager.getFileSync', 'hit-shown');
        expect(LogController.getSuppressedCount('cache-manager')).toBe(1);
    });
});

// EOF webapp/tests/unit/log/log-basic.test.js
