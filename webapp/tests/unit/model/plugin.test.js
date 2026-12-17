/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Model / Plugin Tests
 * @tagline         Unit tests for W-045 PluginModel
 * @description     Tests plugin configuration validation
 * @file            webapp/tests/unit/model/plugin.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           90%, Cursor 3.15, Grok 4.6
 */

import { readFileSync } from 'fs';
import path from 'path';
import { describe, test, expect } from '@jest/globals';

// Mock database before importing PluginModel
import { jest } from '@jest/globals';
jest.mock('../../../database.js', () => ({
    default: {
        getDb: jest.fn(() => ({
            collection: jest.fn(() => ({
                findOne: jest.fn(),
                insertOne: jest.fn(),
                updateOne: jest.fn()
            }))
        }))
    }
}));

describe('PluginModel (W-045)', () => {
    let PluginModel;

    beforeAll(async () => {
        const { default: PluginModelModule } = await import('../../../model/plugin.js');
        PluginModel = PluginModelModule;
    });

    describe('validateConfig', () => {
        test('should pass validation with no schema', () => {
            const result = PluginModel.validateConfig('test-plugin', { foo: 'bar' }, null);

            expect(result.valid).toBe(true);
            expect(result.errors).toEqual([]);
        });

        test('should pass validation with empty schema', () => {
            const result = PluginModel.validateConfig('test-plugin', { foo: 'bar' }, []);

            expect(result.valid).toBe(true);
            expect(result.errors).toEqual([]);
        });

        test('should validate required text field', () => {
            const schema = [
                { id: 'name', label: 'Name', type: 'text', required: true }
            ];

            // Missing required field
            let result = PluginModel.validateConfig('test-plugin', {}, schema);
            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Name is required');

            // Empty string
            result = PluginModel.validateConfig('test-plugin', { name: '' }, schema);
            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Name is required');

            // Valid value
            result = PluginModel.validateConfig('test-plugin', { name: 'test' }, schema);
            expect(result.valid).toBe(true);
            expect(result.errors).toEqual([]);
        });

        test('should validate boolean field', () => {
            const schema = [
                { id: 'enabled', label: 'Enabled', type: 'boolean', default: false }
            ];

            const result = PluginModel.validateConfig('test-plugin', { enabled: true }, schema);
            expect(result.valid).toBe(true);
        });

        test('should validate number field type', () => {
            const schema = [
                { id: 'port', label: 'Port', type: 'number' }
            ];

            // Invalid type (string)
            let result = PluginModel.validateConfig('test-plugin', { port: '8080' }, schema);
            expect(result.valid).toBe(false);
            expect(result.errors[0]).toContain('must be a number');

            // Valid type
            result = PluginModel.validateConfig('test-plugin', { port: 8080 }, schema);
            expect(result.valid).toBe(true);
        });

        test('should validate select field with options', () => {
            const schema = [
                {
                    id: 'logLevel',
                    label: 'Log Level',
                    type: 'select',
                    options: [
                        { value: 'error', label: 'Error' },
                        { value: 'warn', label: 'Warning' },
                        { value: 'info', label: 'Info' }
                    ]
                }
            ];

            // Invalid value
            let result = PluginModel.validateConfig('test-plugin', { logLevel: 'invalid' }, schema);
            expect(result.valid).toBe(false);
            expect(result.errors[0]).toContain('must be one of');

            // Valid value
            result = PluginModel.validateConfig('test-plugin', { logLevel: 'error' }, schema);
            expect(result.valid).toBe(true);
        });

        test('should skip validation for undefined non-required fields', () => {
            const schema = [
                { id: 'optional', label: 'Optional', type: 'text' }
            ];

            const result = PluginModel.validateConfig('test-plugin', {}, schema);
            expect(result.valid).toBe(true);
        });

        test('should handle multiple validation errors', () => {
            const schema = [
                { id: 'name', label: 'Name', type: 'text', required: true },
                { id: 'port', label: 'Port', type: 'number', required: true }
            ];

            // Both fields missing
            let result = PluginModel.validateConfig('test-plugin', {}, schema);
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBe(2);
            expect(result.errors).toContain('Name is required');
            expect(result.errors).toContain('Port is required');

            // Type error
            result = PluginModel.validateConfig('test-plugin', { name: 'test', port: 'not a number' }, schema);
            expect(result.valid).toBe(false);
            expect(result.errors[0]).toContain('must be a number');
        });

        test('should validate textarea field', () => {
            const schema = [
                { id: 'description', label: 'Description', type: 'textarea', required: true }
            ];

            // Empty
            let result = PluginModel.validateConfig('test-plugin', {}, schema);
            expect(result.valid).toBe(false);

            // Valid
            result = PluginModel.validateConfig('test-plugin', { description: 'Test description' }, schema);
            expect(result.valid).toBe(true);
        });

        test('should ignore help field type', () => {
            const schema = [
                { type: 'help', content: 'Some help text' },
                { id: 'name', label: 'Name', type: 'text', required: true }
            ];

            const result = PluginModel.validateConfig('test-plugin', { name: 'test' }, schema);
            expect(result.valid).toBe(true);
        });

        test('should accept any JSON shape for custom field type (W-194)', () => {
            const schema = [
                { id: 'links', label: 'Links', type: 'custom', renderer: 'myPlugin.renderLinks' }
            ];

            const arrayResult = PluginModel.validateConfig('test-plugin', { links: [{ label: 'a', url: 'https://a' }] }, schema);
            expect(arrayResult.valid).toBe(true);

            const objectResult = PluginModel.validateConfig('test-plugin', { links: { nested: true } }, schema);
            expect(objectResult.valid).toBe(true);

            const stringResult = PluginModel.validateConfig('test-plugin', { links: 'not-json' }, schema);
            expect(stringResult.valid).toBe(true);
        });

        test('should skip validation regex for custom field type even when value is a string', () => {
            const schema = [
                { id: 'links', label: 'Links', type: 'custom', renderer: 'myPlugin.renderLinks', validation: '^\\d+$' }
            ];

            const result = PluginModel.validateConfig('test-plugin', { links: 'not-a-number' }, schema);
            expect(result.valid).toBe(true);
        });
    });

    describe('sensitive fields (W-210)', () => {
        const schema = [
            { id: 'apiKey', label: 'API Key', type: 'password' },
            { id: 'token', label: 'Token', type: 'text', sensitive: true },
            { id: 'legacy', label: 'Legacy', type: 'password', sensitive: false },
            { id: 'timeout', label: 'Timeout', type: 'number' }
        ];

        test('isSensitiveField honors password, explicit flag, and the false escape hatch', () => {
            expect(PluginModel.isSensitiveField({ type: 'password' })).toBe(true);
            expect(PluginModel.isSensitiveField({ type: 'text', sensitive: true })).toBe(true);
            expect(PluginModel.isSensitiveField({ type: 'password', sensitive: false })).toBe(false);
            expect(PluginModel.isSensitiveField({ type: 'text' })).toBe(false);
        });

        test('getSensitiveFieldIds returns password and sensitive ids only', () => {
            expect(PluginModel.getSensitiveFieldIds(schema)).toEqual(['apiKey', 'token']);
            expect(PluginModel.getSensitiveFieldIds(null)).toEqual([]);
        });

        test('maskSensitive replaces set secrets and leaves empty and non-secrets', () => {
            const masked = PluginModel.maskSensitive({
                apiKey: 'plain-secret',
                token: '',
                legacy: 'visible',
                timeout: 30
            }, schema);
            expect(masked.apiKey).toBe(PluginModel.SENSITIVE_MASK);
            expect(masked.token).toBe('');
            expect(masked.legacy).toBe('visible');
            expect(masked.timeout).toBe(30);
        });

        test('applySensitiveWrites keeps absent and mask, stores a new value, and clears empty', () => {
            const oldValues = { apiKey: 'stored', token: 'old-token' };

            const keep = PluginModel.applySensitiveWrites({ timeout: 5 }, oldValues, schema);
            expect(keep.apiKey).toBe('stored');
            expect(keep.token).toBe('old-token');
            expect(keep.timeout).toBe(5);

            const echo = PluginModel.applySensitiveWrites(
                { apiKey: PluginModel.SENSITIVE_MASK, token: 'new-token' },
                oldValues,
                schema
            );
            expect(echo.apiKey).toBe('stored');
            expect(echo.token).toBe('new-token');

            const clear = PluginModel.applySensitiveWrites({ apiKey: '' }, oldValues, schema);
            expect(clear.apiKey).toBe('');
        });

        test('getSecret returns the stored value or empty when unset', async () => {
            const spy = jest.spyOn(PluginModel, 'getByName');
            spy.mockResolvedValueOnce({ config: { apiKey: 'plain-secret' } });
            expect(await PluginModel.getSecret('test-plugin', 'apiKey')).toBe('plain-secret');
            spy.mockResolvedValueOnce({ config: {} });
            expect(await PluginModel.getSecret('test-plugin', 'apiKey')).toBe('');
            spy.mockResolvedValueOnce(null);
            expect(await PluginModel.getSecret('test-plugin', 'apiKey')).toBe('');
            spy.mockRestore();
        });

        test('hello-world plugin.json marks demoApiKey as a password secret', () => {
            const pluginJson = JSON.parse(readFileSync(
                path.join(process.cwd(), 'plugins/hello-world/plugin.json'),
                'utf8'
            ));
            const schema = pluginJson.config.schema;
            expect(PluginModel.getSensitiveFieldIds(schema)).toEqual(['demoApiKey']);
            const masked = PluginModel.maskSensitive(
                { demoApiKey: 'teach-me-secret', message: 'hi' },
                schema
            );
            expect(masked.demoApiKey).toBe(PluginModel.SENSITIVE_MASK);
            expect(masked.message).toBe('hi');
        });
    });
});

// EOF webapp/tests/unit/model/plugin.test.js
