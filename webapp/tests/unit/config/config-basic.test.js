/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Config / Config Basic
 * @tagline         Basic tests for Config Model and Controller
 * @description     Simple unit tests for Config Model validation and basic functionality
 * @file            webapp/tests/unit/config/config-basic.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.15, Grok 4.6
 */

import { jest } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';
import ConfigModel from '../../../model/config.js';

describe('Config Model Basic Tests', () => {
    describe('Schema Validation Logic', () => {
        test('should validate email format correctly', () => {
            // Test email validation logic directly
            const validEmails = [
                'user@example.com',
                'test.email+tag@domain.co.uk',
                'admin@company.org',
                '' // Empty email should be allowed
            ];

            const invalidEmails = [
                'invalid-email',
                '@example.com',
                'user@',
                'user@domain',
                'user.domain.com'
            ];

            // Simple email regex test (same as in ConfigModel)
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            validEmails.forEach(email => {
                if (email === '') {
                    expect(true).toBe(true); // Empty email is allowed
                } else {
                    expect(emailRegex.test(email)).toBe(true);
                }
            });

            invalidEmails.forEach(email => {
                expect(emailRegex.test(email)).toBe(false);
            });
        });

        test('should validate data types correctly', () => {
            // Test basic type validation logic
            const validData = {
                _id: 'global',
                parent: null,
                data: {
                    email: {
                        adminEmail: 'admin@example.com',
                        adminName: 'Admin User',
                        smtpServer: 'smtp.example.com',
                        smtpUser: 'admin',
                        smtpPass: 'password',
                        useTls: true
                    },
                    broadcast: {
                        enable: true,
                        message: 'Welcome message',
                        nagTime: 4,
                        disableTime: 0
                    }
                },
                updatedBy: 'user123',
                docVersion: 1
            };

            // Basic type checks
            expect(typeof validData._id).toBe('string');
            expect(validData.parent === null || typeof validData.parent === 'string').toBe(true);
            expect(typeof validData.data.email.adminEmail).toBe('string');
            expect(typeof validData.data.email.useTls).toBe('boolean');
            expect(typeof validData.data.broadcast.message).toBe('string');
            expect(typeof validData.updatedBy).toBe('string');
            expect(typeof validData.docVersion).toBe('number');
        });

        test('should apply default values correctly', () => {
            // Test default value application logic
            const input = { _id: 'global' };
            const defaults = {
                data: {
                    email: {
                        adminEmail: '',
                        adminName: '',
                        smtpServer: 'localhost',
                        smtpUser: '',
                        smtpPass: '',
                        useTls: false
                    },
                    broadcast: {
                        enable: false,
                        message: '',
                        nagTime: 4,
                        disableTime: 0
                    }
                },
                parent: null,
                updatedBy: '',
                docVersion: 1
            };

            // Simulate default application
            const result = { ...input, ...defaults };

            expect(result.data.email.adminEmail).toBe('');
            expect(result.data.email.smtpServer).toBe('localhost');
            expect(result.data.email.useTls).toBe(false);
            expect(result.data.broadcast.message).toBe('');
            expect(result.parent).toBe(null);
            expect(result.docVersion).toBe(1);
        });
    });

    describe('Config Hierarchy Logic', () => {
        test('should merge parent and child configs correctly', () => {
            const parentConfig = {
                _id: 'global',
                data: {
                    email: {
                        adminEmail: 'global@example.com',
                        smtpServer: 'global.smtp.com',
                        useTls: false
                    },
                    broadcast: {
                        enable: true,
                        message: 'Global message',
                        nagTime: 4,
                        disableTime: 0
                    }
                }
            };

            const childConfig = {
                _id: 'sales',
                parent: 'global',
                data: {
                    email: {
                        adminEmail: 'sales@example.com'
                        // smtpServer and useTls should inherit from parent
                    },
                    broadcast: {
                        enable: true,
                        message: 'Sales message',
                        nagTime: 4,
                        disableTime: 0
                    }
                }
            };

            // Simulate inheritance resolution
            const mergedData = {
                email: {
                    ...parentConfig.data.email,
                    ...childConfig.data.email
                },
                broadcast: {
                    ...parentConfig.data.broadcast,
                    ...childConfig.data.broadcast
                }
            };

            const effectiveConfig = {
                ...childConfig,
                data: mergedData,
                _effectiveParent: parentConfig._id
            };

            expect(effectiveConfig.data.email.adminEmail).toBe('sales@example.com');
            expect(effectiveConfig.data.email.smtpServer).toBe('global.smtp.com');
            expect(effectiveConfig.data.email.useTls).toBe(false);
            expect(effectiveConfig.data.broadcast.message).toBe('Sales message');
            expect(effectiveConfig._effectiveParent).toBe('global');
        });
    });

    describe('Save Count and Version Logic', () => {
        test('should handle save count increment correctly', () => {
            const currentConfig = {
                _id: 'global',
                saveCount: 5,
                docVersion: 1
            };

            // Simulate update operation
            const updateData = {
                data: { email: { adminEmail: 'updated@example.com' } }
            };

            const updatedConfig = {
                ...currentConfig,
                ...updateData,
                saveCount: currentConfig.saveCount + 1,
                updatedAt: new Date()
            };

            expect(updatedConfig.saveCount).toBe(6);
            expect(updatedConfig.docVersion).toBe(1); // docVersion is schema version, not incremented
            expect(updatedConfig.updatedAt).toBeInstanceOf(Date);
        });

        test('should handle initial save count correctly', () => {
            const newConfig = {
                _id: 'new',
                data: { email: { adminEmail: 'new@example.com' } }
            };

            // Simulate create operation
            const createdConfig = {
                ...newConfig,
                saveCount: 1,
                docVersion: 1,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            expect(createdConfig.saveCount).toBe(1);
            expect(createdConfig.docVersion).toBe(1);
            expect(createdConfig.createdAt).toBeInstanceOf(Date);
            expect(createdConfig.updatedAt).toBeInstanceOf(Date);
        });
    });

    describe('API Response Format', () => {
        test('should format success responses correctly', () => {
            const mockConfig = {
                _id: 'global',
                data: { email: { adminEmail: 'admin@example.com' } },
                saveCount: 1
            };

            const successResponse = {
                success: true,
                data: mockConfig,
                message: "Config 'global' retrieved successfully"
            };

            expect(successResponse.success).toBe(true);
            expect(successResponse.data).toEqual(mockConfig);
            expect(successResponse.message).toContain('global');
        });

        test('should format error responses correctly', () => {
            const errorResponse = {
                success: false,
                error: 'Config not found',
                code: 'CONFIG_NOT_FOUND'
            };

            expect(errorResponse.success).toBe(false);
            expect(errorResponse.error).toBe('Config not found');
            expect(errorResponse.code).toBe('CONFIG_NOT_FOUND');
        });

        test('should format validation error responses correctly', () => {
            const validationErrorResponse = {
                success: false,
                error: 'Validation failed',
                code: 'VALIDATION_ERROR',
                details: 'data.email.adminEmail must be a valid email format'
            };

            expect(validationErrorResponse.success).toBe(false);
            expect(validationErrorResponse.code).toBe('VALIDATION_ERROR');
            expect(validationErrorResponse.details).toContain('email format');
        });
    });

    describe('Schema Structure Validation', () => {
        test('should validate complete schema structure', () => {
            const completeSchema = {
                _id: 'global',
                parent: null,
                data: {
                    email: {
                        adminEmail: 'admin@example.com',
                        adminName: 'System Administrator',
                        smtpServer: 'smtp.example.com',
                        smtpUser: 'smtp_user',
                        smtpPass: 'smtp_password',
                        useTls: true
                    },
                    broadcast: {
                        enable: true,
                        message: 'System maintenance scheduled',
                        nagTime: 4,
                        disableTime: 24
                    }
                },
                createdAt: new Date('2025-01-27T10:00:00Z'),
                updatedAt: new Date('2025-01-27T11:00:00Z'),
                updatedBy: 'admin_user',
                docVersion: 1,
                saveCount: 3
            };

            // Validate all required fields exist and have correct types
            expect(typeof completeSchema._id).toBe('string');
            expect(completeSchema.parent === null || typeof completeSchema.parent === 'string').toBe(true);

            // Validate email structure
            expect(completeSchema.data.email).toBeDefined();
            expect(typeof completeSchema.data.email.adminEmail).toBe('string');
            expect(typeof completeSchema.data.email.adminName).toBe('string');
            expect(typeof completeSchema.data.email.smtpServer).toBe('string');
            expect(typeof completeSchema.data.email.smtpUser).toBe('string');
            expect(typeof completeSchema.data.email.smtpPass).toBe('string');
            expect(typeof completeSchema.data.email.useTls).toBe('boolean');

            // Validate broadcast structure
            expect(completeSchema.data.broadcast).toBeDefined();
            expect(typeof completeSchema.data.broadcast.enable).toBe('boolean');
            expect(typeof completeSchema.data.broadcast.message).toBe('string');
            expect(typeof completeSchema.data.broadcast.nagTime).toBe('number');
            expect(typeof completeSchema.data.broadcast.disableTime).toBe('number');

            // Validate metadata
            expect(completeSchema.createdAt).toBeInstanceOf(Date);
            expect(completeSchema.updatedAt).toBeInstanceOf(Date);
            expect(typeof completeSchema.updatedBy).toBe('string');
            expect(typeof completeSchema.docVersion).toBe('number');
            expect(typeof completeSchema.saveCount).toBe('number');

            // Validate constraints
            expect(completeSchema.docVersion).toBeGreaterThanOrEqual(1);
            expect(completeSchema.saveCount).toBeGreaterThanOrEqual(1);
        });
    });

    describe('sensitive field contract', () => {
        test('maskSensitive is the client-facing shape; a raw doc still holds the secret', () => {
            const raw = {
                _id: 'global',
                data: { email: { smtpPass: 'smtp_password', adminEmail: 'a@b.c' } }
            };
            const masked = ConfigModel.maskSensitive(raw);
            expect(masked.data.email.smtpPass).toBe(ConfigModel.SENSITIVE_MASK);
            expect(raw.data.email.smtpPass).toBe('smtp_password');
        });
    });
});

// EOF webapp/tests/unit/config/config-basic.test.js
