/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Log / User Masking
 * @tagline         Unit tests for user secret masking in change log entries
 * @description     Tests that passwordHash and plugin-declared sensitive user fields
 *                  (mfa.secret, mfa.backupCodes) are masked in log diff tuples and
 *                  create/delete entries - regression tests for the plaintext TOTP
 *                  secret exposure fixed in v2.0.32
 * @file            webapp/tests/unit/log/log-user-masking.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.20, Grok 4.6
 */

import { describe, test, expect, beforeEach, afterAll, jest } from '@jest/globals';
import LogModel from '../../../model/log.js';
import TestUtils from '../../helpers/test-utils.js';

// Set up global mocks using the standard pattern
TestUtils.setupGlobalMocksWithConsolidatedConfig();

const MASK = '********';

describe('User Secret Masking in Change Log', () => {
    let mockCollection;
    let originalGetCollection;
    let insertedEntries;
    let UserModel;

    beforeEach(() => {
        TestUtils.cleanupGlobalMocks();
        TestUtils.setupGlobalMocksWithConsolidatedConfig();

        // Capture after mock setup - global.UserModel is (re)established there
        UserModel = global.UserModel;

        insertedEntries = [];
        mockCollection = {
            insertOne: jest.fn((doc) => {
                insertedEntries.push(doc);
                return Promise.resolve({ insertedId: 'x' });
            }),
            distinct: jest.fn(),
            find: jest.fn(),
            countDocuments: jest.fn(),
            toArray: jest.fn()
        };

        originalGetCollection = LogModel.getCollection;
        LogModel.getCollection = jest.fn(() => mockCollection);

        // Re-register the auth-mfa style extension each time (schema cache resets)
        if (!UserModel.schemaExtensionsMetadata?.length) {
            UserModel.extendSchema({
                mfa: {
                    _meta: { plugin: 'auth-mfa' },
                    secret: { type: 'string', default: '', sensitive: true },
                    backupCodes: { type: 'array', default: [], sensitive: true },
                    enabled: { type: 'boolean', default: false }
                }
            });
        }
    });

    afterAll(() => {
        LogModel.getCollection = originalGetCollection;
    });

    test('getSensitivePaths collects core and plugin extension paths', () => {
        const paths = UserModel.getSensitivePaths();
        expect(paths).toContain('passwordHash');
        expect(paths).toContain('mfa.secret');
        expect(paths).toContain('mfa.backupCodes');
        // non-sensitive neighbors must not be collected
        expect(paths).not.toContain('mfa.enabled');
        expect(paths).not.toContain('profile');
    });

    test('maskSensitive masks non-empty values, keeps empty ones', () => {
        const doc = {
            username: 'u1',
            passwordHash: '$2b$12$HASH',
            mfa: { secret: 'JBSWY3DPEHPK3PXP', backupCodes: ['h1', 'h2'], enabled: true }
        };
        const masked = UserModel.maskSensitive(doc);
        expect(masked.passwordHash).toBe(MASK);
        expect(masked.mfa.secret).toBe(MASK);
        expect(masked.mfa.backupCodes).toBe(MASK);
        expect(masked.mfa.enabled).toBe(true);
        expect(masked.username).toBe('u1');
        // original doc untouched
        expect(doc.passwordHash).toBe('$2b$12$HASH');

        // empty values stay empty ('' means unset, mask means set)
        const empty = UserModel.maskSensitive({
            passwordHash: '',
            mfa: { secret: '', backupCodes: [] }
        });
        expect(empty.passwordHash).toBe('');
        expect(empty.mfa.secret).toBe('');
        expect(empty.mfa.backupCodes).toEqual([]);
    });

    test('update diff masks secrets end-to-end through logChange', async () => {
        const oldDoc = {
            username: 'u1',
            passwordHash: '$2b$12$OLDHASH',
            email: 'u1@example.com',
            mfa: { secret: 'JBSWY3DPEHPK3PXP', backupCodes: ['hash1', 'hash2'], enabled: true }
        };
        const newDoc = {
            username: 'u1',
            passwordHash: '$2b$12$NEWHASH',
            email: 'u1@example.com',
            mfa: { secret: '', backupCodes: ['hash3'], enabled: true }
        };

        await LogModel.logChange('user', 'update', 'u1', oldDoc, newDoc, 'admin');

        expect(insertedEntries.length).toBe(1);
        const changes = insertedEntries[0].data.changes;
        const byPath = {};
        for (const [path, oldVal, newVal] of changes) {
            byPath[path] = [oldVal, newVal];
        }

        // every diffed secret is masked, raw material appears nowhere
        const serialized = JSON.stringify(changes);
        expect(serialized).not.toContain('JBSWY3DPEHPK3PXP');
        expect(serialized).not.toContain('$2b$12$OLDHASH');
        expect(serialized).not.toContain('$2b$12$NEWHASH');
        expect(serialized).not.toContain('hash1');
        expect(serialized).not.toContain('hash3');

        // old secret -> cleared: old masked, new stays empty ('' means unset)
        expect(byPath['mfa.secret']).toEqual([MASK, '']);
        // password rotated: both sides masked
        expect(byPath['passwordHash']).toEqual([MASK, MASK]);
        // array field masks atomically
        expect(byPath['mfa.backupCodes']).toEqual([MASK, MASK]);
    });

    test('unchanged secrets produce no diff entries (real diffs are not collapsed)', async () => {
        const doc = {
            username: 'u1',
            passwordHash: '$2b$12$SAMEHASH',
            mfa: { secret: 'SAMESECRET', backupCodes: ['h1'], enabled: true }
        };
        const changed = { ...doc, email: 'new@example.com' };

        await LogModel.logChange('user', 'update', 'u1', doc, changed, 'admin');

        const changes = insertedEntries[0].data.changes;
        const paths = changes.map(([p]) => p);
        // equal secrets are diffed on raw values - no phantom entries
        expect(paths).not.toContain('passwordHash');
        expect(paths).not.toContain('mfa.secret');
        expect(paths).toContain('email');
    });

    test('create entry masks the embedded document', async () => {
        const newDoc = {
            username: 'u2',
            passwordHash: '$2b$12$HASH',
            email: 'u2@example.com',
            mfa: { secret: 'TOTPSECRET', backupCodes: ['h1'], enabled: true }
        };

        await LogModel.logChange('user', 'create', 'u2', null, newDoc, 'admin');

        const serialized = JSON.stringify(insertedEntries[0].data.changes);
        expect(serialized).not.toContain('TOTPSECRET');
        expect(serialized).not.toContain('$2b$12$HASH');
        expect(serialized).not.toContain('h1');
        expect(serialized).toContain(MASK);
        // non-secret fields still recorded in the clear
        expect(serialized).toContain('u2@example.com');
    });

    test('delete entry masks the embedded document', async () => {
        const oldDoc = {
            username: 'u3',
            passwordHash: '$2b$12$HASH',
            mfa: { secret: 'TOTPSECRET', backupCodes: ['h1'], enabled: true }
        };

        await LogModel.logChange('user', 'delete', 'u3', oldDoc, null, 'admin');

        const serialized = JSON.stringify(insertedEntries[0].data.changes);
        expect(serialized).not.toContain('TOTPSECRET');
        expect(serialized).not.toContain('h1');
    });
});
