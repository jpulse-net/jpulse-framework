/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / Bootstrap
 * @tagline         Unit Tests for Bootstrap safety-check helpers
 * @description     Tests for standalone bootstrap helper functions (not the full bootstrap sequence,
 *                   which has heavy side effects and is already exercised by the Jest global setup):
 *                   checkLocalAuthRestrictionSafety() (W-195), checkEmailVerificationSafety() (W-205),
 *                   and checkUrlFetchSafety()
 * @file            webapp/tests/unit/utils/bootstrap.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.14, Claude Sonnet 5
 */

import { describe, test, expect, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { checkLocalAuthRestrictionSafety, checkEmailVerificationSafety, checkUrlFetchSafety } from '../../../utils/bootstrap.js';

// W-195: Bootstrap safety check for localAuthRestriction: 'disabled'
describe('checkLocalAuthRestrictionSafety (W-195)', () => {
    function makeHookManager(hasHandlers) {
        return { hasHandlers: jest.fn().mockReturnValue(hasHandlers) };
    }

    test('downgrades to admins-only when disabled and no external auth plugin is enabled', () => {
        const appConfig = { controller: { auth: { localAuthRestriction: 'disabled' } } };
        const hookManager = makeHookManager(false);
        const log = jest.fn();

        checkLocalAuthRestrictionSafety(appConfig, hookManager, log);

        expect(appConfig.controller.auth.localAuthRestriction).toBe('admins-only');
        expect(hookManager.hasHandlers).toHaveBeenCalledWith('onAuthGetLoginProviders');
        expect(log).toHaveBeenCalledWith(expect.stringContaining("downgraded to 'admins-only'"), 'warning');
    });

    test('leaves disabled as-is when an external auth plugin is enabled', () => {
        const appConfig = { controller: { auth: { localAuthRestriction: 'disabled' } } };
        const hookManager = makeHookManager(true);
        const log = jest.fn();

        checkLocalAuthRestrictionSafety(appConfig, hookManager, log);

        expect(appConfig.controller.auth.localAuthRestriction).toBe('disabled');
        expect(log).not.toHaveBeenCalled();
    });

    test('does not touch admins-only regardless of plugin state', () => {
        const appConfig = { controller: { auth: { localAuthRestriction: 'admins-only' } } };
        const hookManager = makeHookManager(false);
        const log = jest.fn();

        checkLocalAuthRestrictionSafety(appConfig, hookManager, log);

        expect(appConfig.controller.auth.localAuthRestriction).toBe('admins-only');
        expect(log).not.toHaveBeenCalled();
    });

    test('does not touch none (default) regardless of plugin state', () => {
        const appConfig = { controller: { auth: { localAuthRestriction: 'none' } } };
        const hookManager = makeHookManager(false);
        const log = jest.fn();

        checkLocalAuthRestrictionSafety(appConfig, hookManager, log);

        expect(appConfig.controller.auth.localAuthRestriction).toBe('none');
        expect(log).not.toHaveBeenCalled();
    });

    test('does not throw when controller.auth config is missing entirely', () => {
        const appConfig = {};
        const hookManager = makeHookManager(false);
        const log = jest.fn();

        expect(() => checkLocalAuthRestrictionSafety(appConfig, hookManager, log)).not.toThrow();
        expect(log).not.toHaveBeenCalled();
    });
});

// W-205 Phase 6: Bootstrap safety check for emailVerification: 'required' with SMTP unconfigured
describe('checkEmailVerificationSafety (W-205)', () => {
    function makeEmailController(isConfigured) {
        return { isConfigured: jest.fn().mockReturnValue(isConfigured) };
    }

    test('warns when required and SMTP is not configured', () => {
        const appConfig = { controller: { user: { emailVerification: 'required' } } };
        const emailController = makeEmailController(false);
        const log = jest.fn();

        checkEmailVerificationSafety(appConfig, emailController, log);

        expect(emailController.isConfigured).toHaveBeenCalledTimes(1);
        expect(log).toHaveBeenCalledWith(expect.stringContaining("degraded to 'nag'"), 'warning');
        // Read-only: unlike checkLocalAuthRestrictionSafety(), this never mutates appConfig -
        // the actual degrade is evaluated live by UserModel.getEmailVerificationPolicy()
        expect(appConfig.controller.user.emailVerification).toBe('required');
    });

    test('does not warn when required and SMTP is configured', () => {
        const appConfig = { controller: { user: { emailVerification: 'required' } } };
        const emailController = makeEmailController(true);
        const log = jest.fn();

        checkEmailVerificationSafety(appConfig, emailController, log);

        expect(log).not.toHaveBeenCalled();
    });

    test('does not warn for nag regardless of SMTP state', () => {
        const appConfig = { controller: { user: { emailVerification: 'nag' } } };
        const emailController = makeEmailController(false);
        const log = jest.fn();

        checkEmailVerificationSafety(appConfig, emailController, log);

        expect(log).not.toHaveBeenCalled();
    });

    test('does not warn for off regardless of SMTP state', () => {
        const appConfig = { controller: { user: { emailVerification: 'off' } } };
        const emailController = makeEmailController(false);
        const log = jest.fn();

        checkEmailVerificationSafety(appConfig, emailController, log);

        expect(log).not.toHaveBeenCalled();
    });

    test('does not throw when controller.user config is missing entirely', () => {
        const appConfig = {};
        const emailController = makeEmailController(false);
        const log = jest.fn();

        expect(() => checkEmailVerificationSafety(appConfig, emailController, log)).not.toThrow();
        expect(log).not.toHaveBeenCalled();
    });
});

describe('checkUrlFetchSafety', () => {
    test('warns when allowPrivateAddresses is true in production', () => {
        const appConfig = {
            deployment: { mode: 'prod' },
            utils: { urlFetch: { allowPrivateAddresses: true } }
        };
        const log = jest.fn();

        checkUrlFetchSafety(appConfig, log);

        expect(log).toHaveBeenCalledWith(expect.stringContaining('allowPrivateAddresses'), 'warning');
        expect(appConfig.utils.urlFetch.allowPrivateAddresses).toBe(true);
    });

    test('does not warn when allowPrivateAddresses is true in dev', () => {
        const appConfig = {
            deployment: { mode: 'dev' },
            utils: { urlFetch: { allowPrivateAddresses: true } }
        };
        const log = jest.fn();

        checkUrlFetchSafety(appConfig, log);

        expect(log).not.toHaveBeenCalled();
    });

    test('does not warn when allowPrivateAddresses is false in production', () => {
        const appConfig = {
            deployment: { mode: 'prod' },
            utils: { urlFetch: { allowPrivateAddresses: false } }
        };
        const log = jest.fn();

        checkUrlFetchSafety(appConfig, log);

        expect(log).not.toHaveBeenCalled();
    });

    test('does not throw when urlFetch config is missing', () => {
        const log = jest.fn();
        expect(() => checkUrlFetchSafety({}, log)).not.toThrow();
        expect(log).not.toHaveBeenCalled();
    });
});

describe('bootstrap WebSocketController order', () => {
    test('global.WebSocketController is assigned before SiteControllerRegistry.initialize', () => {
        const src = fs.readFileSync(
            path.join(process.cwd(), 'webapp/utils/bootstrap.js'),
            'utf8'
        );
        const wsAssign = src.indexOf('global.WebSocketController =');
        const siteInit = src.indexOf('SiteControllerRegistryModule.default.initialize()');
        expect(wsAssign).toBeGreaterThan(-1);
        expect(siteInit).toBeGreaterThan(-1);
        expect(wsAssign).toBeLessThan(siteInit);
    });
});

// EOF webapp/tests/unit/utils/bootstrap.test.js
