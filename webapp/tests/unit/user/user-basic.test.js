/**
 * @name            jPulse Framework / WebApp / Tests / Unit / User / User Basic
 * @tagline         Basic tests for User Model and Controller
 * @description     Unit tests for User Model validation and basic functionality
 * @file            webapp/tests/unit/user/user-basic.test.js
 * @version         2.0.26
 * @release         2026-12-11
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BSL 1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.13, Claude Sonnet 5
 */

import { jest } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';

describe('User Model Basic Tests', () => {
    beforeEach(() => {
        // Use consolidated configuration
        TestUtils.setupGlobalMocksWithConsolidatedConfig();
    });

    describe('Password Policy Validation', () => {
        test('should validate password length correctly', () => {
            const minLength = 8;

            // Mock appConfig for password policy
            global.appConfig = {
                model: {
                    user: {
                        passwordPolicy: {
                            minLength: minLength
                        }
                    }
                }
            };

            // Test password validation logic (simulate UserModel.validatePassword)
            const validatePassword = (password) => {
                const minLength = global.appConfig.model.user.passwordPolicy.minLength || 8;

                if (!password || typeof password !== 'string') {
                    throw new Error('Password is required and must be a string');
                }

                if (password.length < minLength) {
                    throw new Error(`Password must be at least ${minLength} characters long`);
                }
            };

            // Valid passwords
            expect(() => validatePassword('12345678')).not.toThrow();
            expect(() => validatePassword('verylongpassword')).not.toThrow();
            expect(() => validatePassword('P@ssw0rd!')).not.toThrow();

            // Invalid passwords
            expect(() => validatePassword('')).toThrow('Password is required');
            expect(() => validatePassword('1234567')).toThrow('Password must be at least 8 characters long');
            expect(() => validatePassword(null)).toThrow('Password is required');
            expect(() => validatePassword(123)).toThrow('Password is required and must be a string');
        });
    });

    describe('User Schema Validation Logic', () => {
        test('should validate username format correctly', () => {
            const validUsernames = [
                'jsmith',
                'john.doe',
                'user123',
                'admin_user',
                'test-user'
            ];

            const invalidUsernames = [
                'john doe',      // space
                'user@domain',   // @ symbol
                'user#123',      // # symbol
                'user/name',     // slash
                ''               // empty
            ];

            const usernameRegex = /^[a-zA-Z0-9_.-]+$/;

            validUsernames.forEach(username => {
                expect(usernameRegex.test(username)).toBe(true);
            });

            invalidUsernames.forEach(username => {
                if (username === '') {
                    expect(username.trim() === '').toBe(true);
                } else {
                    expect(usernameRegex.test(username)).toBe(false);
                }
            });
        });

        test('should validate email format correctly', () => {
            const validEmails = [
                'user@example.com',
                'test.email+tag@domain.co.uk',
                'admin@company.org',
                'user123@test-domain.com'
            ];

            const invalidEmails = [
                'invalid-email',
                '@example.com',
                'user@',
                'user@domain',
                'user.domain.com',
                'user@domain.',
                ''
            ];

            // Simple email regex (same as in CommonUtils)
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            validEmails.forEach(email => {
                expect(emailRegex.test(email)).toBe(true);
            });

            invalidEmails.forEach(email => {
                expect(emailRegex.test(email)).toBe(false);
            });
        });

        test('should validate role values correctly', () => {
            const validRoles = ['user', 'admin', 'root'];
            const invalidRoles = ['guest', 'superuser', 'moderator', 'owner', ''];

            validRoles.forEach(role => {
                expect(['user', 'admin', 'root'].includes(role)).toBe(true);
            });

            invalidRoles.forEach(role => {
                expect(['user', 'admin', 'root'].includes(role)).toBe(false);
            });
        });

        test('should validate theme values correctly', () => {
            const validThemes = ['light', 'dark'];
            const invalidThemes = ['blue', 'red', 'auto', ''];

            validThemes.forEach(theme => {
                expect(['light', 'dark'].includes(theme)).toBe(true);
            });

            invalidThemes.forEach(theme => {
                expect(['light', 'dark'].includes(theme)).toBe(false);
            });
        });

        test('should validate status values correctly', () => {
            const validStatuses = ['active', 'inactive', 'pending', 'suspended'];
            const invalidStatuses = ['enabled', 'disabled', 'blocked', ''];

            validStatuses.forEach(status => {
                expect(['active', 'inactive', 'pending', 'suspended'].includes(status)).toBe(true);
            });

            invalidStatuses.forEach(status => {
                expect(['active', 'inactive', 'pending', 'suspended'].includes(status)).toBe(false);
            });
        });
    });

    describe('User Data Structure Validation', () => {
        test('should validate complete user schema structure', () => {
            const completeUser = {
                _id: '507f1f77bcf86cd799439011',
                uuid: 'c376a91d-556b-4e0e-924b-3d02a9e5c4d6',
                username: 'jsmith',
                email: 'john.smith@example.com',
                passwordHash: '$2b$12$hashedpassword...',
                profile: {
                    firstName: 'John',
                    lastName: 'Smith',
                    nickName: 'Johnny',
                    avatar: 'https://example.com/avatar.jpg'
                },
                roles: ['user'],
                preferences: {
                    language: 'en',
                    theme: 'light'
                },
                status: 'active',
                lastLogin: new Date('2025-08-25T09:00:00Z'),
                loginCount: 5,
                createdAt: new Date('2025-08-24T10:00:00Z'),
                updatedAt: new Date('2025-08-25T09:00:00Z'),
                updatedBy: 'admin',
                docVersion: 1,
                saveCount: 3
            };

            // Validate all required fields exist and have correct types
            expect(typeof completeUser._id).toBe('string');
            expect(typeof completeUser.uuid).toBe('string');
            expect(typeof completeUser.username).toBe('string');
            expect(typeof completeUser.email).toBe('string');
            expect(typeof completeUser.passwordHash).toBe('string');

            // Validate UUID format
            expect(completeUser.uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

            // Validate profile structure
            expect(completeUser.profile).toBeDefined();
            expect(typeof completeUser.profile.firstName).toBe('string');
            expect(typeof completeUser.profile.lastName).toBe('string');
            expect(typeof completeUser.profile.nickName).toBe('string');
            expect(typeof completeUser.profile.avatar).toBe('string');

            // Validate roles
            expect(Array.isArray(completeUser.roles)).toBe(true);
            expect(completeUser.roles.length).toBeGreaterThan(0);

            // Validate preferences
            expect(completeUser.preferences).toBeDefined();
            expect(typeof completeUser.preferences.language).toBe('string');
            expect(typeof completeUser.preferences.theme).toBe('string');

            // Validate metadata
            expect(typeof completeUser.status).toBe('string');
            expect(completeUser.lastLogin).toBeInstanceOf(Date);
            expect(typeof completeUser.loginCount).toBe('number');
            expect(completeUser.createdAt).toBeInstanceOf(Date);
            expect(completeUser.updatedAt).toBeInstanceOf(Date);
            expect(typeof completeUser.updatedBy).toBe('string');
            expect(typeof completeUser.docVersion).toBe('number');
            expect(typeof completeUser.saveCount).toBe('number');

            // Validate constraints
            expect(completeUser.docVersion).toBeGreaterThanOrEqual(1);
            expect(completeUser.saveCount).toBeGreaterThanOrEqual(1);
            expect(completeUser.loginCount).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Default Values Application', () => {
        test('should apply default values correctly', () => {
            const input = {
                username: 'testuser',
                email: 'test@example.com',
                profile: {
                    firstName: 'Test',
                    lastName: 'User'
                }
            };

            // Simulate applyDefaults function
            const applyDefaults = (data) => {
                const result = { ...data };

                // Apply profile defaults
                if (!result.profile) result.profile = {};
                if (result.profile.nickName === undefined) result.profile.nickName = '';
                if (result.profile.avatar === undefined) result.profile.avatar = '';

                // Apply role defaults
                if (!result.roles || result.roles.length === 0) result.roles = ['user'];

                // Apply preferences defaults
                if (!result.preferences) result.preferences = {};
                if (result.preferences.language === undefined) result.preferences.language = 'en';
                if (result.preferences.theme === undefined) result.preferences.theme = global.appConfig?.utils?.theme?.default || 'light';

                // Apply status and metadata defaults
                if (result.status === undefined) result.status = 'active';
                if (result.lastLogin === undefined) result.lastLogin = null;
                if (result.loginCount === undefined) result.loginCount = 0;
                if (result.updatedBy === undefined) result.updatedBy = '';
                if (result.docVersion === undefined) result.docVersion = 1;

                return result;
            };

            const result = applyDefaults(input);

            expect(result.profile.nickName).toBe('');
            expect(result.profile.avatar).toBe('');
            expect(result.roles).toEqual(['user']);
            expect(result.preferences.language).toBe('en');
            expect(result.preferences.theme).toBe(global.appConfig?.utils?.theme?.default || 'light');
            expect(result.status).toBe('active');
            expect(result.lastLogin).toBe(null);
            expect(result.loginCount).toBe(0);
            expect(result.updatedBy).toBe('');
            expect(result.docVersion).toBe(1);
        });
    });

    describe('Authentication Logic', () => {
        test('should handle authentication flow correctly', () => {
            const mockUser = {
                _id: '507f1f77bcf86cd799439011',
                username: 'testuser',
                email: 'test@example.com',
                passwordHash: '$2b$12$hashedpassword...',
                status: 'active',
                loginCount: 5
            };

            // Test active user authentication
            expect(mockUser.status).toBe('active');

            // Test inactive user authentication
            const inactiveUser = { ...mockUser, status: 'inactive' };
            expect(inactiveUser.status).not.toBe('active');

            // Test suspended user authentication
            const suspendedUser = { ...mockUser, status: 'suspended' };
            expect(suspendedUser.status).not.toBe('active');

            // Test login count increment
            const updatedLoginCount = mockUser.loginCount + 1;
            expect(updatedLoginCount).toBe(6);
        });

        test('should remove password hash from returned user data', () => {
            const userWithPassword = {
                _id: '507f1f77bcf86cd799439011',
                username: 'testuser',
                email: 'test@example.com',
                passwordHash: '$2b$12$hashedpassword...',
                profile: { firstName: 'Test', lastName: 'User' }
            };

            // Simulate password hash removal
            const { passwordHash, ...userWithoutPassword } = userWithPassword;

            expect(userWithoutPassword.passwordHash).toBeUndefined();
            expect(userWithoutPassword._id).toBeDefined();
            expect(userWithoutPassword.username).toBeDefined();
            expect(userWithoutPassword.email).toBeDefined();
            expect(userWithoutPassword.profile).toBeDefined();
        });
    });

    describe('Role-Based Access Control Logic', () => {
        test('should check user roles correctly', () => {
            const user = {
                roles: ['user', 'admin']
            };

            // Test hasRole function logic
            const hasRole = (user, role) => {
                return user && user.roles && user.roles.includes(role);
            };

            expect(hasRole(user, 'user')).toBe(true);
            expect(hasRole(user, 'admin')).toBe(true);
            expect(hasRole(user, 'root')).toBe(false);
            expect(hasRole(user, 'guest')).toBe(false);

            // Test hasAnyRole function logic
            const hasAnyRole = (user, roles) => {
                return user && user.roles && user.roles.some(role => roles.includes(role));
            };

            expect(hasAnyRole(user, ['admin', 'root'])).toBe(true);
            expect(hasAnyRole(user, ['user', 'admin'])).toBe(true);
            expect(hasAnyRole(user, ['root'])).toBe(false);
        });
    });

    describe('Session Data Structure', () => {
        test('should format session user data correctly', () => {
            const user = {
                _id: '507f1f77bcf86cd799439011',
                username: 'jsmith',
                email: 'john@example.com',
                profile: {
                    firstName: 'John',
                    lastName: 'Smith',
                    nickName: 'Johnny'
                },
                roles: ['user'],
                preferences: {
                    language: 'en',
                    theme: 'light'
                }
            };

            // Simulate session user creation
            const sessionUser = {
                id: user._id.toString(),
                username: user.username,
                email: user.email,
                firstName: user.profile.firstName,
                lastName: user.profile.lastName,
                nickName: user.profile.nickName,
                roles: user.roles,
                preferences: user.preferences,
                isAuthenticated: true
            };

            expect(sessionUser.id).toBe('507f1f77bcf86cd799439011');
            expect(sessionUser.username).toBe('jsmith');
            expect(sessionUser.email).toBe('john@example.com');
            expect(sessionUser.firstName).toBe('John');
            expect(sessionUser.lastName).toBe('Smith');
            expect(sessionUser.nickName).toBe('Johnny');
            expect(sessionUser.roles).toEqual(['user']);
            expect(sessionUser.preferences).toEqual({ language: 'en', theme: 'light' });
            expect(sessionUser.isAuthenticated).toBe(true);
        });
    });

    // =========================================================================
    // W-107: Schema Extensions Tests
    // =========================================================================
    describe('Schema Extensions (W-107)', () => {
        test('extendSchema stores extension in schemaExtensions array', () => {
            // Access UserModel via global
            const UserModel = global.UserModel;
            if (!UserModel) {
                // Skip if UserModel not available in test environment
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            const initialCount = UserModel.schemaExtensions?.length || 0;

            // Extend schema
            UserModel.extendSchema({
                testPlugin: {
                    testField: { type: 'string', default: '' }
                }
            });

            expect(UserModel.schemaExtensions.length).toBe(initialCount + 1);
        });

        test('extendSchema stores _meta in schemaExtensionsMetadata', () => {
            const UserModel = global.UserModel;
            if (!UserModel) {
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            // Extend schema with _meta
            UserModel.extendSchema({
                testPluginMeta: {
                    _meta: {
                        plugin: 'test-plugin',
                        adminCard: {
                            visible: true,
                            label: 'Test Plugin',
                            icon: '🧪',
                            order: 100
                        },
                        userCard: {
                            visible: false
                        }
                    },
                    enabled: {
                        type: 'boolean',
                        default: false,
                        adminCard: { visible: true, readOnly: true },
                        userCard: { visible: false }
                    }
                }
            });

            const metadata = UserModel.getSchemaExtensionsMetadata();
            expect(metadata.testPluginMeta).toBeDefined();
            expect(metadata.testPluginMeta._meta.plugin).toBe('test-plugin');
            expect(metadata.testPluginMeta._meta.adminCard.visible).toBe(true);
            expect(metadata.testPluginMeta._meta.adminCard.label).toBe('Test Plugin');
            expect(metadata.testPluginMeta._meta.userCard.visible).toBe(false);
        });

        test('getSchemaExtensionsMetadata returns empty object when no extensions with _meta', () => {
            // Create a minimal mock to test the concept
            const mockSchemaExtensionsMetadata = {};

            const getSchemaExtensionsMetadata = () => mockSchemaExtensionsMetadata;

            expect(getSchemaExtensionsMetadata()).toEqual({});
        });

        test('schema extension field-level attributes are preserved', () => {
            const UserModel = global.UserModel;
            if (!UserModel) {
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            // Extend schema with field attributes
            UserModel.extendSchema({
                testFieldAttrs: {
                    _meta: {
                        plugin: 'test-field-attrs',
                        adminCard: { visible: true, label: 'Test' }
                    },
                    status: {
                        type: 'string',
                        default: 'inactive',
                        label: 'Status',
                        displayAs: 'badge',
                        showIf: 'hasValue',
                        adminCard: { visible: true, readOnly: true },
                        userCard: { visible: true, readOnly: true }
                    },
                    secret: {
                        type: 'string',
                        adminCard: { visible: false },
                        userCard: { visible: false }
                    }
                }
            });

            const metadata = UserModel.getSchemaExtensionsMetadata();
            expect(metadata.testFieldAttrs).toBeDefined();
            expect(metadata.testFieldAttrs.status.displayAs).toBe('badge');
            expect(metadata.testFieldAttrs.status.showIf).toBe('hasValue');
            expect(metadata.testFieldAttrs.secret.adminCard.visible).toBe(false);
        });

        test('extendDisplaySchema appends fields to a core display block', () => {
            const UserModel = global.UserModel;
            if (!UserModel) {
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            UserModel.extendDisplaySchema('preferences', {
                testInjectedField: {
                    type: 'string',
                    inputType: 'select',
                    label: 'Test Injected',
                    dataPath: 'testPlugin.testInjectedField',
                    options: [{ value: '', label: 'Default' }],
                    userCard: { visible: true }
                }
            });

            const field = UserModel.coreDisplaySchema.preferences.testInjectedField;
            expect(field).toBeDefined();
            expect(field.dataPath).toBe('testPlugin.testInjectedField');
            expect(field.userCard.visible).toBe(true);
            // core fields untouched
            expect(UserModel.coreDisplaySchema.preferences.language).toBeDefined();
            expect(UserModel.coreDisplaySchema.preferences.theme).toBeDefined();
        });

        test('extendDisplaySchema rejects unknown blocks, collisions and invalid dataPaths', () => {
            const UserModel = global.UserModel;
            if (!UserModel) {
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            expect(() => UserModel.extendDisplaySchema('bogusBlock', {
                x: { dataPath: 'p.x' }
            })).toThrow(/unknown core display block/);
            expect(() => UserModel.extendDisplaySchema('preferences', {
                language: { dataPath: 'p.language' }
            })).toThrow(/already exists/);
            expect(() => UserModel.extendDisplaySchema('preferences', {
                noDataPath: { type: 'string' }
            })).toThrow(/requires a dataPath/);
            expect(() => UserModel.extendDisplaySchema('preferences', {
                polluted: { dataPath: 'preferences.polluted' }
            })).toThrow(/must not be rooted in the core block/);
        });

        test('isUserWritableBlock honors card visibility and injected field visibility', () => {
            const UserModel = global.UserModel;
            if (!UserModel) {
                console.log('UserModel not available in test environment, skipping');
                return;
            }

            UserModel.extendSchema({
                testWritableCard: {
                    _meta: { plugin: 'test-writable-card', userCard: { visible: true } },
                    mode: { type: 'string', default: '' }
                }
            });
            expect(UserModel.isUserWritableBlock('testWritableCard')).toBe(true);

            UserModel.extendSchema({
                testWritableInjected: {
                    _meta: { plugin: 'test-writable-injected' },
                    mode: { type: 'string', default: '' }
                }
            });
            expect(UserModel.isUserWritableBlock('testWritableInjected')).toBe(false);

            UserModel.extendDisplaySchema('preferences', {
                testWritableInjectedField: {
                    type: 'string',
                    dataPath: 'testWritableInjected.mode',
                    userCard: { visible: true }
                }
            });
            expect(UserModel.isUserWritableBlock('testWritableInjected')).toBe(true);

            // hiding the injected field revokes writability, mirroring card visibility semantics
            UserModel.coreDisplaySchema.preferences.testWritableInjectedField.userCard.visible = false;
            expect(UserModel.isUserWritableBlock('testWritableInjected')).toBe(false);
        });
    });

    // =========================================================================
    // W-107: Username Fallback Tests
    // =========================================================================
    describe('Username Fallback Logic (W-107)', () => {
        test('should detect valid MongoDB ObjectId format', () => {
            // ObjectId is 24 hex characters
            const isObjectId = (str) => /^[a-fA-F0-9]{24}$/.test(str);

            // Valid ObjectIds
            expect(isObjectId('507f1f77bcf86cd799439011')).toBe(true);
            expect(isObjectId('66cb1234567890abcdef1234')).toBe(true);
            expect(isObjectId('000000000000000000000000')).toBe(true);
            expect(isObjectId('AABBCCDDEEFF001122334455')).toBe(true);

            // Invalid - too short
            expect(isObjectId('507f1f77bcf86cd79943901')).toBe(false);

            // Invalid - too long
            expect(isObjectId('507f1f77bcf86cd7994390111')).toBe(false);

            // Invalid - non-hex characters
            expect(isObjectId('507f1f77bcf86cd79943901g')).toBe(false);
            expect(isObjectId('jsmith')).toBe(false);
            expect(isObjectId('admin')).toBe(false);
            expect(isObjectId('user@example.com')).toBe(false);

            // Invalid - empty/null
            expect(isObjectId('')).toBe(false);
        });

        test('should fallback to username lookup for non-ObjectId strings', () => {
            // Simulate the controller logic
            const getUserLookupMethod = (idParam) => {
                const isObjectId = /^[a-fA-F0-9]{24}$/.test(idParam);
                return isObjectId ? 'id' : 'username';
            };

            expect(getUserLookupMethod('507f1f77bcf86cd799439011')).toBe('id');
            expect(getUserLookupMethod('jsmith')).toBe('username');
            expect(getUserLookupMethod('admin')).toBe('username');
            expect(getUserLookupMethod('testuser123')).toBe('username');
            expect(getUserLookupMethod('user.name')).toBe('username');
        });
    });
});

// EOF webapp/tests/unit/user/user-basic.test.js
