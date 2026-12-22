/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Controller / Email Controller
 * @tagline         Unit tests for Email Controller
 * @description     Minimal unit tests for EmailController basic functionality
 * @file            webapp/tests/unit/controller/email-controller.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.15, Grok 4.6
 */

import { describe, test, expect, beforeAll, beforeEach, jest } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';

// Set up global appConfig BEFORE any dynamic imports
TestUtils.setupGlobalMocksWithConsolidatedConfig();

// Mock nodemailer
jest.mock('nodemailer', () => {
    const mockTransporter = {
        sendMail: jest.fn().mockResolvedValue({
            messageId: 'test-message-id-123'
        }),
        verify: jest.fn().mockResolvedValue(true)
    };
    return {
        default: {
            createTransport: jest.fn().mockReturnValue(mockTransporter)
        }
    };
});

// Mock dependencies
jest.mock('../../../model/config.js');
jest.mock('../../../controller/config.js');
jest.mock('../../../controller/log.js');
jest.mock('../../../controller/handlebar.js');
jest.mock('../../../utils/path-resolver.js');

describe('EmailController', () => {
    let EmailController, ConfigModel, ConfigController, LogController;

    beforeAll(async () => {
        EmailController = (await import('../../../controller/email.js')).default;
        ConfigModel = (await import('../../../model/config.js')).default;
        ConfigController = (await import('../../../controller/config.js')).default;
        LogController = (await import('../../../controller/log.js')).default;
    });

    beforeEach(() => {
        // Reset EmailController state
        EmailController.transporter = null;
        EmailController.config = null;
        EmailController.initialized = false;
        EmailController.configChangeSubscribed = false;
        EmailController.metricsRegistered = false;
    });

    describe('isConfigured()', () => {
        test('should return false when not initialized', () => {
            expect(EmailController.isConfigured()).toBe(false);
        });

        test('should return false when config is missing', () => {
            EmailController.initialized = true;
            EmailController.config = null;
            EmailController.transporter = {};
            expect(EmailController.isConfigured()).toBe(false);
        });

        test('should return false when adminEmail is missing', () => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: '' };
            EmailController.transporter = {};
            expect(EmailController.isConfigured()).toBe(false);
        });

        test('should return true when properly configured', () => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: 'admin@example.com' };
            EmailController.transporter = {};
            expect(EmailController.isConfigured()).toBe(true);
        });

        test('should return boolean (not string)', () => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: 'admin@example.com' };
            EmailController.transporter = {};
            const result = EmailController.isConfigured();
            expect(typeof result).toBe('boolean');
            expect(result).toBe(true);
        });
    });

    // W-206: clearing SMTP in Admin → Site Configuration must flip isConfigured() without a restart
    describe('reinitialize()', () => {
        test('clears a previously configured transporter when initialize finds no email config', async () => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: 'admin@example.com', smtpServer: 'smtp.example.com' };
            EmailController.transporter = {};
            expect(EmailController.isConfigured()).toBe(true);

            const ConfigModel = (await import('../../../model/config.js')).default;
            const ConfigController = (await import('../../../controller/config.js')).default;
            jest.spyOn(ConfigController, 'getDefaultDocName').mockReturnValue('global');
            jest.spyOn(ConfigModel, 'getEffectiveConfig').mockResolvedValue({ data: {} });

            const result = await EmailController.reinitialize();

            expect(result).toBe(false);
            expect(EmailController.isConfigured()).toBe(false);
            expect(EmailController.transporter).toBeNull();
            expect(EmailController.config).toBeNull();
        });

        test('an empty smtpServer is not configured - no silent fallback to localhost', async () => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: 'admin@example.com', smtpServer: 'smtp.example.com' };
            EmailController.transporter = {};

            const ConfigModel = (await import('../../../model/config.js')).default;
            const ConfigController = (await import('../../../controller/config.js')).default;
            jest.spyOn(ConfigController, 'getDefaultDocName').mockReturnValue('global');
            jest.spyOn(ConfigModel, 'getEffectiveConfig').mockResolvedValue({
                data: { email: { adminEmail: 'admin@example.com', smtpServer: '', smtpPort: 587 } }
            });

            const result = await EmailController.reinitialize();

            expect(result).toBe(false);
            expect(EmailController.isConfigured()).toBe(false);
            expect(EmailController.transporter).toBeNull();
        });
    });

    // W-112: getHealthStatus() removed - replaced by getMetrics() for metrics API
    // The /api/1/health/status endpoint (for load balancers) doesn't use getHealthStatus()

    describe('sendEmail()', () => {
        let mockTransporter;

        beforeEach(() => {
            EmailController.initialized = true;
            EmailController.config = { adminEmail: 'admin@example.com', adminName: 'jPulse Admin' };
            mockTransporter = { sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id-123' }) };
            EmailController.transporter = mockTransporter;
        });

        test('passes cc/bcc through to nodemailer when given', async () => {
            await EmailController.sendEmail({
                to: 'user@example.com',
                cc: 'cc@example.com',
                bcc: 'bcc@example.com',
                subject: 'Hello',
                text: 'Body'
            });

            const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
            expect(mailOptions.cc).toBe('cc@example.com');
            expect(mailOptions.bcc).toBe('bcc@example.com');
        });

        test('leaves cc/bcc undefined when not given', async () => {
            await EmailController.sendEmail({ to: 'user@example.com', subject: 'Hello', text: 'Body' });

            const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
            expect(mailOptions.cc).toBeUndefined();
            expect(mailOptions.bcc).toBeUndefined();
        });

        test('passes a raw string "from" through as-is instead of building it from adminName/adminEmail', async () => {
            await EmailController.sendEmail({
                to: 'user@example.com',
                from: '"Custom Sender" <custom@example.com>',
                subject: 'Hello',
                text: 'Body'
            });

            const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
            expect(mailOptions.from).toBe('"Custom Sender" <custom@example.com>');
        });

        test('builds "name" <email> from a { email, name } object "from" (regression)', async () => {
            await EmailController.sendEmail({
                to: 'user@example.com',
                from: { email: 'custom@example.com', name: 'Custom Sender' },
                subject: 'Hello',
                text: 'Body'
            });

            const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
            expect(mailOptions.from).toBe('"Custom Sender" <custom@example.com>');
        });

        test('defaults replyTo to the config adminEmail when "from" is a raw string', async () => {
            await EmailController.sendEmail({
                to: 'user@example.com',
                from: '"Custom Sender" <custom@example.com>',
                subject: 'Hello',
                text: 'Body'
            });

            const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
            expect(mailOptions.replyTo).toBe('admin@example.com');
        });
    });

    describe('_resolveTestSmtpPass (W-210)', () => {
        beforeEach(() => {
            ConfigModel.SENSITIVE_MASK = '********';
        });

        test('uses a newly typed password as-is', async () => {
            EmailController.config = { smtpPass: 'stored-secret' };
            const result = await EmailController._resolveTestSmtpPass('typed-new');
            expect(result).toBe('typed-new');
        });

        test('falls back to in-memory config when submitted is empty', async () => {
            EmailController.config = { smtpPass: 'stored-secret' };
            const result = await EmailController._resolveTestSmtpPass('');
            expect(result).toBe('stored-secret');
        });

        test('falls back to in-memory config when submitted is the mask', async () => {
            EmailController.config = { smtpPass: 'stored-secret' };
            const result = await EmailController._resolveTestSmtpPass('********');
            expect(result).toBe('stored-secret');
        });

        test('apiSend test mode resolves smtpPass when Express calls the handler unbound', async () => {
            EmailController.config = { smtpPass: 'stored-secret' };
            LogController.logRequest = jest.fn();
            LogController.logInfo = jest.fn();
            LogController.logError = jest.fn();
            const resolveSpy = jest.spyOn(EmailController, '_resolveTestSmtpPass');
            const mockReq = {
                originalUrl: '/api/1/email/send',
                session: { user: { id: 'admin-1', username: 'admin' } },
                body: {
                    to: 'admin@example.com',
                    subject: 'Test',
                    message: 'Body',
                    emailConfig: {
                        smtpServer: 'smtp.example.com',
                        smtpPort: 587,
                        smtpUser: 'user@example.com',
                        smtpPass: '********',
                        useTls: true,
                        adminEmail: 'admin@example.com',
                        adminName: 'Admin'
                    }
                }
            };
            const mockRes = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn()
            };
            // Express registers the method unbound; this used to throw on `_resolveTestSmtpPass`.
            const handler = EmailController.apiSend;
            await handler(mockReq, mockRes);
            expect(resolveSpy).toHaveBeenCalledWith('********');
            expect(await resolveSpy.mock.results[0].value).toBe('stored-secret');
            expect(mockRes.json).toHaveBeenCalled();
            const payload = mockRes.json.mock.calls[0][0];
            expect(JSON.stringify(payload)).not.toMatch(/_resolveTestSmtpPass/);
            resolveSpy.mockRestore();
        });
    });

    describe('_getI18nKey()', () => {
        test('should map error codes to i18n keys', () => {
            expect(EmailController._getI18nKey('EMAIL_NOT_CONFIGURED')).toBe('controller.email.notConfigured');
            expect(EmailController._getI18nKey('EMAIL_SEND_FAILED')).toBe('controller.email.sendFailed');
            expect(EmailController._getI18nKey('MISSING_FIELDS')).toBe('controller.email.missingFields');
            expect(EmailController._getI18nKey('INVALID_RECIPIENT')).toBe('controller.email.invalidRecipient');
        });

        test('should return default i18n key for unknown error codes', () => {
            expect(EmailController._getI18nKey('UNKNOWN_ERROR')).toBe('controller.email.internalError');
        });
    });
});

// EOF webapp/tests/unit/controller/email-controller.test.js
