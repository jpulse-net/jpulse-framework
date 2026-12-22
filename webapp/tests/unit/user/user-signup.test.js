/**
 * @name            jPulse Framework / WebApp / Tests / Unit / User / User Signup
 * @tagline         Signup tests for User Model and Controller
 * @description     Unit tests for user registration/signup functionality
 * @file            webapp/tests/unit/user/user-signup.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, Grok 4.7
 */

import { jest, describe, test, expect, beforeAll, beforeEach } from '@jest/globals';
import TestUtils from '../../helpers/test-utils.js';

jest.mock('../../../model/user.js');
jest.mock('../../../controller/auth.js');
jest.mock('../../../controller/log.js');

describe('User Signup Tests', () => {
    describe('Signup Request Validation Logic', () => {
        test('should validate required fields correctly', () => {
            const validRequest = {
                firstName: 'John',
                lastName: 'Doe',
                username: 'johndoe',
                email: 'john@example.com',
                password: 'password123',
                confirmPassword: 'password123',
                acceptTerms: true
            };

            // Test missing fields
            const testCases = [
                { field: 'firstName', expected: false },
                { field: 'lastName', expected: false },
                { field: 'username', expected: false },
                { field: 'email', expected: false },
                { field: 'password', expected: false }
            ];

            testCases.forEach(testCase => {
                const requestCopy = { ...validRequest };
                delete requestCopy[testCase.field];

                const isValid = !!(
                    requestCopy.firstName &&
                    requestCopy.lastName &&
                    requestCopy.username &&
                    requestCopy.email &&
                    requestCopy.password
                );

                expect(isValid).toBe(testCase.expected);
            });

            // Test valid request
            const isValid = !!(
                validRequest.firstName &&
                validRequest.lastName &&
                validRequest.username &&
                validRequest.email &&
                validRequest.password
            );
            expect(isValid).toBe(true);
        });

        test('should validate password confirmation', () => {
            const testCases = [
                { password: 'password123', confirmPassword: 'password123', expected: true },
                { password: 'password123', confirmPassword: 'differentpassword', expected: false },
                { password: 'abc', confirmPassword: 'abc', expected: true },
                { password: '', confirmPassword: '', expected: true }
            ];

            testCases.forEach(testCase => {
                const isValid = testCase.password === testCase.confirmPassword;
                expect(isValid).toBe(testCase.expected);
            });
        });

        test('should validate terms acceptance', () => {
            const testCases = [
                { acceptTerms: true, expected: true },
                { acceptTerms: false, expected: false },
                { acceptTerms: undefined, expected: false },
                { acceptTerms: null, expected: false }
            ];

            testCases.forEach(testCase => {
                const isValid = !!testCase.acceptTerms;
                expect(isValid).toBe(testCase.expected);
            });
        });
    });

    describe('User Data Structure', () => {
        test('should structure user data correctly for creation', () => {
            const requestData = {
                firstName: 'John',
                lastName: 'Doe',
                username: 'johndoe',
                email: 'john@example.com',
                password: 'password123'
            };

            const expectedUserData = {
                loginId: requestData.username,
                email: requestData.email,
                password: requestData.password,
                profile: {
                    firstName: requestData.firstName,
                    lastName: requestData.lastName,
                    nickName: '',
                    avatar: ''
                },
                roles: ['user'],
                preferences: {
                    language: 'en',
                    theme: (global.appConfig?.utils?.theme?.default || 'light')
                },
                status: 'active'
            };

            // Verify structure
            expect(expectedUserData.loginId).toBe('johndoe');
            expect(expectedUserData.email).toBe('john@example.com');
            expect(expectedUserData.profile.firstName).toBe('John');
            expect(expectedUserData.profile.lastName).toBe('Doe');
            expect(expectedUserData.roles).toEqual(['user']);
            expect(expectedUserData.status).toBe('active');
        });

        test('should generate proper initials from user names', () => {
            const testCases = [
                { firstName: 'John', lastName: 'Doe', expected: 'JD' },
                { firstName: 'Alice', lastName: 'Smith', expected: 'AS' },
                { firstName: 'Michael', lastName: 'Edwards', expected: 'ME' },
                { firstName: 'Bob', lastName: '', expected: 'B' },
                { firstName: '', lastName: 'Wilson', expected: '?W' },
                { firstName: '', lastName: '', expected: '?' },
                { firstName: undefined, lastName: 'Test', expected: '?T' }
            ];

            testCases.forEach(testCase => {
                const initials = (testCase.firstName?.charAt(0) || '?') + (testCase.lastName?.charAt(0) || '');
                expect(initials).toBe(testCase.expected);
            });
        });
    });

    describe('Signup Form Validation', () => {
        test('should validate password requirements', () => {
            const passwords = [
                { password: 'password123', valid: true, reason: 'meets minimum requirements' },
                { password: '12345678', valid: true, reason: '8 characters minimum' },
                { password: '1234567', valid: false, reason: 'less than 8 characters' },
                { password: '', valid: false, reason: 'empty password' },
                { password: 'abc', valid: false, reason: 'too short' }
            ];

            passwords.forEach(test => {
                const isValid = test.password.length >= 8;
                expect(isValid).toBe(test.valid);
            });
        });

        test('should validate username format', () => {
            const usernames = [
                { username: 'johndoe', valid: true },
                { username: 'john.doe', valid: true },
                { username: 'john_doe', valid: true },
                { username: 'john-doe', valid: true },
                { username: 'user123', valid: true },
                { username: 'john doe', valid: false }, // space
                { username: 'john@doe', valid: false }, // @ symbol
                { username: 'john#doe', valid: false }, // # symbol
                { username: '', valid: false } // empty
            ];

            const usernameRegex = /^[a-zA-Z0-9_.-]+$/;

            usernames.forEach(test => {
                const isValid = test.username.trim() !== '' && usernameRegex.test(test.username);
                expect(isValid).toBe(test.valid);
            });
        });

        test('should validate email format', () => {
            const emails = [
                { email: 'user@example.com', valid: true },
                { email: 'test.email@domain.co.uk', valid: true },
                { email: 'user123@test-domain.com', valid: true },
                { email: 'invalid-email', valid: false },
                { email: '@example.com', valid: false },
                { email: 'user@', valid: false },
                { email: '', valid: false }
            ];

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            emails.forEach(test => {
                const isValid = emailRegex.test(test.email);
                expect(isValid).toBe(test.valid);
            });
        });
    });

    describe('Session Data with Initials', () => {
        test('should include initials in user session data', () => {
            const userData = {
                profile: {
                    firstName: 'Michael',
                    lastName: 'Edwards'
                }
            };

            const sessionUser = {
                firstName: userData.profile.firstName,
                lastName: userData.profile.lastName,
                initials: (userData.profile.firstName?.charAt(0) || '?') + (userData.profile.lastName?.charAt(0) || '')
            };

            expect(sessionUser.initials).toBe('ME');
            expect(sessionUser.initials).not.toBe('MichaelEdwards'); // Ensures we fixed the "meus" issue
        });

        test('should handle missing names for initials', () => {
            const testCases = [
                { firstName: 'John', lastName: undefined, expected: 'J' },
                { firstName: undefined, lastName: 'Doe', expected: '?D' },
                { firstName: undefined, lastName: undefined, expected: '?' },
                { firstName: '', lastName: 'Smith', expected: '?S' }
            ];

            testCases.forEach(test => {
                const initials = (test.firstName?.charAt(0) || '?') + (test.lastName?.charAt(0) || '');
                expect(initials).toBe(test.expected);
            });
        });
    });
});

describe('UserController.signup admin notice', () => {
    let UserController;
    let UserModel;
    let EmailController;
    let LogController;
    let mockReq;
    let mockRes;
    const createdAt = new Date('2026-11-30T05:27:00Z');

    function formatSignupDate(date) {
        const d = date instanceof Date ? date : new Date(date);
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    beforeAll(async () => {
        TestUtils.setupGlobalMocksWithConsolidatedConfig();
        UserController = (await import('../../../controller/user.js')).default;
        UserModel = (await import('../../../model/user.js')).default;
        EmailController = (await import('../../../controller/email.js')).default;
        LogController = (await import('../../../controller/log.js')).default;
    });

    beforeEach(() => {
        jest.clearAllMocks();

        if (!global.appConfig.app) global.appConfig.app = {};
        if (!global.appConfig.app.site) global.appConfig.app.site = {};
        global.appConfig.app.site.name = 'Example Site';
        if (!global.appConfig.controller) global.appConfig.controller = {};
        if (!global.appConfig.controller.user) global.appConfig.controller.user = {};
        global.appConfig.controller.user.disableSignup = false;

        global.i18n = { translate: jest.fn((req, key) => key) };
        global.HookManager = { execute: jest.fn(async (name, ctx) => ctx) };
        global.CommonUtils = {
            ...(global.CommonUtils || {}),
            sendError: jest.fn((req, res, status, message, code) => {
                res.status(status).json({ success: false, error: message, code });
            })
        };

        UserModel.create.mockResolvedValue({
            _id: { toString: () => 'user-1' },
            username: 'janedoe',
            email: 'jane@example.com',
            status: 'active',
            createdAt,
            profile: { firstName: 'Jane', lastName: 'Doe' }
        });
        UserModel.getEmailVerificationPolicy.mockReturnValue('off');

        EmailController.isConfigured = jest.fn().mockReturnValue(true);
        EmailController.config = {
            notifyOnSignup: false,
            adminEmail: 'admin@example.com'
        };
        EmailController.sendEmailFromTranslation = jest.fn().mockResolvedValue({
            success: true,
            messageId: 'msg-1',
            errorCode: null,
            error: null
        });

        mockReq = {
            protocol: 'https',
            get: jest.fn((header) => (header === 'host' ? 'example.com' : '')),
            session: {},
            body: {
                firstName: 'Jane',
                lastName: 'Doe',
                username: 'JaneDoe',
                email: 'jane@example.com',
                password: 'password123',
                confirmPassword: 'password123',
                acceptTerms: true
            }
        };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
    });

    test('toggle off does not send and signup still returns 201', async () => {
        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(EmailController.sendEmailFromTranslation).not.toHaveBeenCalled();
    });

    test('toggle on and email configured sends the signup notice to the admin address', async () => {
        EmailController.config.notifyOnSignup = true;

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(EmailController.sendEmailFromTranslation).toHaveBeenCalledTimes(1);
        expect(EmailController.sendEmailFromTranslation).toHaveBeenCalledWith(mockReq, {
            key: 'model.user.signupAdminNotice',
            to: 'admin@example.com',
            context: {
                firstName: 'Jane',
                lastName: 'Doe',
                username: 'janedoe',
                email: 'jane@example.com',
                signupDate: formatSignupDate(createdAt),
                status: 'active',
                profileUrl: 'https://example.com/admin/user-profile.shtml?username=janedoe',
                siteName: 'Example Site'
            }
        });
    });

    test('toggle on but email not configured does not send and signup still returns 201', async () => {
        EmailController.config.notifyOnSignup = true;
        EmailController.isConfigured.mockReturnValue(false);

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(EmailController.sendEmailFromTranslation).not.toHaveBeenCalled();
    });

    test('a thrown send is swallowed and signup still returns 201', async () => {
        EmailController.config.notifyOnSignup = true;
        EmailController.sendEmailFromTranslation.mockRejectedValue(new Error('smtp down'));

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(LogController.logError).toHaveBeenCalledWith(
            mockReq,
            'user.signup',
            'error: failed to send signup notice: smtp down'
        );
    });

    test('a failed send result is swallowed and signup still returns 201', async () => {
        EmailController.config.notifyOnSignup = true;
        EmailController.sendEmailFromTranslation.mockResolvedValue({
            success: false,
            messageId: null,
            errorCode: 'EMAIL_SEND_FAILED',
            error: 'connection refused'
        });

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(LogController.logError).toHaveBeenCalledWith(
            mockReq,
            'user.signup',
            'error: failed to send signup notice for janedoe: connection refused'
        );
    });

    test('a failed send with no error text is still swallowed', async () => {
        EmailController.config.notifyOnSignup = true;
        EmailController.sendEmailFromTranslation.mockResolvedValue({ success: false });

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(LogController.logError).toHaveBeenCalledWith(
            mockReq,
            'user.signup',
            'error: failed to send signup notice for janedoe: email send failed'
        );
    });

    test('a successful notice is logged and does not replace the 201', async () => {
        EmailController.config.notifyOnSignup = true;

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(LogController.logInfo).toHaveBeenCalledWith(
            mockReq,
            'user.signup',
            'success: signup notice sent for janedoe'
        );
    });

    test('a missing email config does not send', async () => {
        EmailController.config = null;
        EmailController.isConfigured.mockReturnValue(true);

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(EmailController.sendEmailFromTranslation).not.toHaveBeenCalled();
    });

    test('a non-boolean toggle does not send', async () => {
        EmailController.config.notifyOnSignup = 'true';

        await UserController.signup(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(EmailController.sendEmailFromTranslation).not.toHaveBeenCalled();
    });

    test('signup disabled does not send even when the toggle is on', async () => {
        global.appConfig.controller.user.disableSignup = true;
        EmailController.config.notifyOnSignup = true;

        await UserController.signup(mockReq, mockRes);

        expect(UserModel.create).not.toHaveBeenCalled();
        expect(EmailController.sendEmailFromTranslation).not.toHaveBeenCalled();
        expect(global.CommonUtils.sendError).toHaveBeenCalledWith(
            mockReq,
            mockRes,
            403,
            'controller.user.signup.signupDisabled',
            'SIGNUP_DISABLED'
        );
    });

    test('a username with a space is encoded in the profile link', async () => {
        EmailController.config.notifyOnSignup = true;
        UserModel.create.mockResolvedValue({
            _id: { toString: () => 'user-1' },
            username: 'jane doe',
            email: 'jane@example.com',
            status: 'active',
            createdAt,
            profile: { firstName: 'Jane', lastName: 'Doe' }
        });

        await UserController.signup(mockReq, mockRes);

        const context = EmailController.sendEmailFromTranslation.mock.calls[0][1].context;
        expect(context.username).toBe('jane doe');
        expect(context.profileUrl).toBe('https://example.com/admin/user-profile.shtml?username=jane%20doe');
    });

    test('a missing signup time still sends a local date', async () => {
        EmailController.config.notifyOnSignup = true;
        UserModel.create.mockResolvedValue({
            _id: { toString: () => 'user-1' },
            username: 'janedoe',
            email: 'jane@example.com',
            status: 'active',
            profile: { firstName: 'Jane', lastName: 'Doe' }
        });

        await UserController.signup(mockReq, mockRes);

        const context = EmailController.sendEmailFromTranslation.mock.calls[0][1].context;
        expect(context.signupDate).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    });

    test('an unreadable signup time is sent as an empty string', async () => {
        EmailController.config.notifyOnSignup = true;
        UserModel.create.mockResolvedValue({
            _id: { toString: () => 'user-1' },
            username: 'janedoe',
            email: 'jane@example.com',
            status: 'active',
            createdAt: 'not-a-date',
            profile: {}
        });
        delete global.appConfig.app.site.name;

        await UserController.signup(mockReq, mockRes);

        const context = EmailController.sendEmailFromTranslation.mock.calls[0][1].context;
        expect(context.signupDate).toBe('');
        expect(context.firstName).toBe('');
        expect(context.lastName).toBe('');
        expect(context.siteName).toBe('');
        expect(context.status).toBe('active');
    });
});

// EOF webapp/tests/unit/user/user-signup.test.js
