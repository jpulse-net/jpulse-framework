/**
 * @name            jPulse Framework / WebApp / Model / Log
 * @tagline         Log Model for jPulse Framework WebApp
 * @description     This is the log model for the jPulse Framework WebApp using native MongoDB driver
 * @file            webapp/model/log.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Devin, SWE-2.1
 */

import database from '../database.js';
import CommonUtils from '../utils/common.js';
import ConfigModel from './config.js';
import PluginModel from './plugin.js';

/**
 * Log Model - handles logging infrastructure with native MongoDB driver
 * Tracks document changes and provides search functionality
 */
class LogModel {
    /**
     * Schema definition for validation
     */
    static schema = {
        data: {
            docId: { type: 'mixed', required: true }, // ObjectId or String
            docType: { type: 'string', required: true }, // 'config', 'user', etc.
            action: { type: 'string', required: true, enum: ['create', 'update', 'delete', 'read'] },
            changes: { type: 'array', default: [] } // array of [fieldPath, oldValue, newValue]
        },
        createdAt: { type: 'date', auto: true },
        createdBy: { type: 'string', default: '' },
        docVersion: { type: 'number', default: 1 }
    };

    /**
     * Get MongoDB collection
     * @returns {Collection} MongoDB collection instance
     */
    static getCollection() {
        const db = database.getDb();
        return db.collection('logs');
    }

    /**
     * Validate document against schema
     * @param {object} doc - Document to validate
     * @returns {object} Validation result with success flag and errors
     */
    static validate(doc) {
        const errors = [];

        // Validate required fields
        if (!doc.data) {
            errors.push('data field is required');
        } else {
            if (!doc.data.docId) {
                errors.push('data.docId is required');
            }
            if (!doc.data.docType || typeof doc.data.docType !== 'string') {
                errors.push('data.docType is required and must be a string');
            }
            if (!doc.data.action || !['create', 'update', 'delete', 'read'].includes(doc.data.action)) {
                errors.push('data.action must be one of: create, update, delete, read');
            }
        }
        return {
            success: errors.length === 0,
            errors
        };
    }

    /**
     * Apply default values to document
     * @param {object} doc - Document to process
     * @returns {object} Document with defaults applied
     */
    static applyDefaults(doc) {
        const now = new Date();
        return {
            ...doc,
            data: {
                changes: [],
                ...doc.data
            },
            createdAt: doc.createdAt || now,
            createdBy: doc.createdBy || '',
            docVersion: doc.docVersion || 1
        };
    }

    /**
     * Create changes array for document creation
     * @param {object} newDoc - New document
     * @returns {array} Array of changes showing all fields as created
     */
    static createDocumentCreatedChanges(newDoc) {
        if (!newDoc || typeof newDoc !== 'object') {
            return [];
        }

        const changes = [];

        // Add all fields from the new document as "created"
        const addFieldChanges = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                // Skip metadata fields
                if (['_id', 'createdAt', 'updatedAt', 'saveCount', 'passwordHash'].includes(key)) {
                    continue;
                }

                const fieldPath = prefix ? `${prefix}.${key}` : key;

                if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
                    // Handle nested objects
                    addFieldChanges(value, fieldPath);
                } else {
                    // Add field as created (null -> value)
                    changes.push([fieldPath, null, value]);
                }
            }
        };

        addFieldChanges(newDoc);
        return changes;
    }

    /**
     * Create changes array for document deletion
     * @param {object} oldDoc - Document being deleted
     * @returns {array} Array of changes showing all fields as deleted
     */
    static createDocumentDeletedChanges(oldDoc) {
        if (!oldDoc || typeof oldDoc !== 'object') {
            return [];
        }

        const changes = [];

        // Add all fields from the old document as "deleted"
        const addFieldChanges = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                // Skip metadata fields
                if (['_id', 'createdAt', 'updatedAt', 'saveCount', 'passwordHash'].includes(key)) {
                    continue;
                }

                const fieldPath = prefix ? `${prefix}.${key}` : key;

                if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
                    // Handle nested objects
                    addFieldChanges(value, fieldPath);
                } else {
                    // Add field as deleted (value -> null)
                    changes.push([fieldPath, value, null]);
                }
            }
        };

        addFieldChanges(oldDoc);
        return changes;
    }

    /**
     * Create field-by-field diff between two documents
     * @param {object} oldDoc - Original document
     * @param {object} newDoc - Updated document
     * @param {string} prefix - Field path prefix for nested objects
     * @returns {array} Array of changes: [[fieldPath, oldValue, newValue], ...]
     */
    static createFieldDiff(oldDoc, newDoc, prefix = '') {
        const changes = [];
        // Handle null/undefined cases
        if (!oldDoc && !newDoc) return [];
        if (!oldDoc) oldDoc = {};
        if (!newDoc) newDoc = {};
        // Get all unique keys from both documents
        const allKeys = new Set([...Object.keys(oldDoc), ...Object.keys(newDoc)]);
        for (const key of allKeys) {
            const fieldPath = prefix ? `${prefix}.${key}` : key;
            const oldValue = oldDoc[key];
            const newValue = newDoc[key];
            // Skip metadata fields that change automatically
            if (['createdAt', 'updatedAt', 'saveCount'].includes(key)) {
                continue;
            }
            // Handle nested objects
            if (typeof oldValue === 'object' && oldValue !== null &&
                typeof newValue === 'object' && newValue !== null &&
                !Array.isArray(oldValue) && !Array.isArray(newValue) &&
                !(oldValue instanceof Date) && !(newValue instanceof Date)) {
                const nestedChanges = LogModel.createFieldDiff(oldValue, newValue, fieldPath);
                if (nestedChanges.length > 0) {
                    changes.push(...nestedChanges);
                }
                continue;
            }
            // Only log actual changes (skip cases where newValue becomes undefined/null from a defined value)
            // This handles partial updates where only some fields are provided
            if (oldValue !== newValue) {
                // Skip if new value is undefined and old value was defined (partial update)
                if (newValue === undefined && oldValue !== undefined) {
                    continue;
                }
                // Skip if both are falsy but different types (e.g., null vs undefined)
                if (!oldValue && !newValue && oldValue !== newValue) {
                    continue;
                }

                changes.push([fieldPath, oldValue, newValue]);
            }
        }
        return changes;
    }

    /**
     * Format value for display in diff
     * @param {*} value - Value to format
     * @returns {string} Formatted value
     */
    static formatValue(value) {
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        if (value === '') return '""';
        if (typeof value === 'string') return `"${value}"`;
        if (value instanceof Date) return value.toISOString();
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value);
    }

    /**
     * Create a new log entry
     * @param {object} logData - Log entry data
     * @returns {Promise<object>} Created log entry with _id
     */
    static async create(logData) {
        // Validate input
        const validation = LogModel.validate(logData);
        if (!validation.success) {
            throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
        }
        // Apply defaults
        const doc = LogModel.applyDefaults(logData);
        try {
            const collection = LogModel.getCollection();
            const result = await collection.insertOne(doc);
            return {
                _id: result.insertedId,
                ...doc
            };
        } catch (error) {
            throw new Error(`Failed to create log entry: ${error.message}`);
        }
    }

    /**
     * Find log entries with optional query
     * @param {object} query - MongoDB query object
     * @param {object} options - Query options (sort, limit, skip)
     * @returns {Promise<array>} Array of log entries
     */
    static async find(query = {}, options = {}) {
        try {
            const collection = LogModel.getCollection();
            // Default sort by createdAt descending (newest first)
            const defaultOptions = {
                sort: { createdAt: -1 },
                limit: 100,
                ...options
            };
            const cursor = collection.find(query, defaultOptions);
            return await cursor.toArray();
        } catch (error) {
            throw new Error(`Failed to find log entries: ${error.message}`);
        }
    }

    /**
     * Search log entries using schema-based query building
     * W-080: Now uses CommonUtils.paginatedSearch() for cursor/offset pagination
     * @param {object} queryParams - URI query parameters
     * @param {object} options - Query options
     * @returns {Promise<object>} Search results with metadata
     */
    static async search(queryParams, options = {}) {
        try {
            // Build MongoDB query from URI parameters
            const ignoreFields = ['limit', 'offset', 'sort', 'cursor'];
            const queryResult = CommonUtils.schemaBasedQuery(LogModel.schema, queryParams, ignoreFields);

            // Delegate to CommonUtils.paginatedSearch() for pagination handling
            // paginatedSearch will auto-detect the enhanced format and apply collation if eligible
            const collection = LogModel.getCollection();
            return CommonUtils.paginatedSearch(collection, queryResult, queryParams, options);
        } catch (error) {
            throw new Error(`Failed to search log entries: ${error.message}`);
        }
    }

    /**
     * Get distinct document types from logs
     * @returns {Promise<array>} Array of distinct document types
     */
    static async getDistinctDocTypes() {
        try {
            const collection = LogModel.getCollection();
            const docTypes = await collection.distinct('data.docType');
            return docTypes.sort();
        } catch (error) {
            throw new Error(`Failed to get distinct document types: ${error.message}`);
        }
    }

    /**
     * Replace non-empty secret values in a changes array with the mask.
     * Diff first, then call this — masking both docs before createFieldDiff
     * collapses a real password change into ******** === ******** and drops it.
     * @param {string} docType - 'config' or 'plugin'
     * @param {*} docId - Document id (plugin name for plugin docs)
     * @param {array} changes - [[fieldPath, oldValue, newValue], ...]
     * @returns {array} Changes with secret values masked
     */
    static _maskSensitiveChangeValues(docType, docId, changes) {
        if (!Array.isArray(changes) || changes.length === 0) return changes;
        if (docType === 'config') {
            const paths = new Set(ConfigModel.getSensitivePaths());
            const mask = ConfigModel.SENSITIVE_MASK;
            return changes.map((entry) => {
                if (!Array.isArray(entry) || entry.length < 3) return entry;
                const [fieldPath, oldVal, newVal] = entry;
                const normalized = ConfigModel.normalizeSensitivePath(fieldPath);
                if (!paths.has(normalized)) return entry;
                return [
                    fieldPath,
                    (typeof oldVal === 'string' && oldVal !== '') ? mask : oldVal,
                    (typeof newVal === 'string' && newVal !== '') ? mask : newVal
                ];
            });
        }
        if (docType === 'plugin') {
            const plugin = (typeof global.PluginManager?.getPlugin === 'function')
                ? global.PluginManager.getPlugin(docId)
                : null;
            const ids = new Set(PluginModel.getSensitiveFieldIds(plugin?.metadata?.config?.schema));
            const mask = PluginModel.SENSITIVE_MASK;
            return changes.map((entry) => {
                if (!Array.isArray(entry) || entry.length < 3) return entry;
                const [fieldPath, oldVal, newVal] = entry;
                if (!ids.has(fieldPath)) return entry;
                return [
                    fieldPath,
                    (typeof oldVal === 'string' && oldVal !== '') ? mask : oldVal,
                    (typeof newVal === 'string' && newVal !== '') ? mask : newVal
                ];
            });
        }
        if (docType === 'user') {
            // Schema-driven: core marks passwordHash, plugins mark their own secret
            // fields in their user schema extensions (e.g. auth-mfa mfa.secret).
            // User sensitive values are not always strings (mfa.backupCodes is an
            // array of hashes and diffs atomically) - mask any non-empty value.
            const UserModel = global.UserModel;
            if (!UserModel || typeof UserModel.getSensitivePaths !== 'function') return changes;
            const paths = new Set(UserModel.getSensitivePaths());
            const mask = UserModel.SENSITIVE_MASK;
            const isEmpty = (v) => v === undefined || v === null || v === ''
                || (Array.isArray(v) && v.length === 0);
            return changes.map((entry) => {
                if (!Array.isArray(entry) || entry.length < 3) return entry;
                const [fieldPath, oldVal, newVal] = entry;
                if (!paths.has(fieldPath)) return entry;
                return [
                    fieldPath,
                    isEmpty(oldVal) ? oldVal : mask,
                    isEmpty(newVal) ? newVal : mask
                ];
            });
        }
        return changes;
    }

    /**
     * Log a document change (create, update, delete, read)
     * @param {string} docType - Type of document ('config', 'user', etc.)
     * @param {string} action - Action performed ('create', 'update', 'delete', 'read')
     * @param {*} docId - Document ID
     * @param {object} oldDoc - Original document (for updates/deletes)
     * @param {object} newDoc - New document (for creates/updates)
     * @param {string} createdBy - User who performed the action
     * @returns {Promise<object>} Created log entry
     */
    static async logChange(docType, action, docId, oldDoc = null, newDoc = null, createdBy = '') {
        // Never store sensitive values in the change log (admin log UI and console).
        // Diff updates on the raw docs, then mask the change tuples — masking both
        // documents first makes two different secrets compare equal and disappear.
        // Create/delete walk a single doc, so masking that doc first is enough.
        let safeOld = oldDoc;
        let safeNew = newDoc;
        if (action === 'create' || action === 'delete') {
            if (docType === 'config') {
                if (safeOld) safeOld = ConfigModel.maskSensitive(safeOld);
                if (safeNew) safeNew = ConfigModel.maskSensitive(safeNew);
            }
            if (docType === 'plugin') {
                const plugin = (typeof global.PluginManager?.getPlugin === 'function')
                    ? global.PluginManager.getPlugin(docId)
                    : null;
                const schema = plugin?.metadata?.config?.schema;
                if (safeOld) safeOld = PluginModel.maskSensitive(safeOld, schema);
                if (safeNew) safeNew = PluginModel.maskSensitive(safeNew, schema);
            }
            if (docType === 'user' && global.UserModel?.maskSensitive) {
                if (safeOld) safeOld = global.UserModel.maskSensitive(safeOld);
                if (safeNew) safeNew = global.UserModel.maskSensitive(safeNew);
            }
        }

        let changes = [];
        if (action === 'create') {
            changes = LogModel.createDocumentCreatedChanges(safeNew);
        } else if (action === 'delete') {
            changes = LogModel.createDocumentDeletedChanges(safeOld);
        } else if (action === 'update' && oldDoc && newDoc) {
            changes = LogModel.createFieldDiff(oldDoc, newDoc);
            changes = LogModel._maskSensitiveChangeValues(docType, docId, changes);
        }
        const logData = {
            data: {
                docId,
                docType,
                action,
                changes
            },
            createdBy
        };
        return await LogModel.create(logData);
    }

    /**
     * Log that a secret field was revealed. Stores the field path only — never the value.
     * @param {string} docType - Type of document ('config', 'plugin', …)
     * @param {*} docId - Document ID
     * @param {string} fieldPath - Display path (e.g. 'email.smtpPass')
     * @param {string} createdBy - User who revealed the field
     * @returns {Promise<object>} Created log entry
     */
    static async logReveal(docType, docId, fieldPath, createdBy = '') {
        const logData = {
            data: {
                docId,
                docType,
                action: 'read',
                changes: [[fieldPath]]
            },
            createdBy
        };
        return await LogModel.create(logData);
    }

    /**
     * Get log statistics using MongoDB aggregation
     * Efficient single-query approach for dashboard stats
     * Note: This method returns raw stats (not W-112 format)
     * For W-112 metrics format, use LogController.getMetrics()
     * @returns {Promise<object>} Log statistics
     */
    static async getLogStats() {
        try {
            const collection = this.getCollection();
            const now = new Date();
            const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

            // Single aggregation with $facet for parallel pipelines
            const result = await collection.aggregate([
                {
                    $facet: {
                        total: [{ $count: 'count' }],
                        last24h: [
                            { $match: { createdAt: { $gte: last24h } } },
                            { $count: 'count' }
                        ],
                        byAction: [
                            { $group: { _id: '$data.action', count: { $sum: 1 } } }
                        ],
                        byActionLast24h: [
                            { $match: { createdAt: { $gte: last24h } } },
                            { $group: { _id: '$data.action', count: { $sum: 1 } } }
                        ],
                        byDocType: [
                            { $group: { _id: '$data.docType', count: { $sum: 1 } } }
                        ],
                        byDocTypeLast24h: [
                            { $match: { createdAt: { $gte: last24h } } },
                            { $group: { _id: '$data.docType', count: { $sum: 1 } } }
                        ]
                    }
                }
            ]).toArray();

            const data = result[0];

            // Transform aggregation result into clean stats object
            const stats = {
                total: data.total[0]?.count || 0,
                last24h: data.last24h[0]?.count || 0,
                byAction: {},
                byActionLast24h: {},
                byDocType: {},
                byDocTypeLast24h: {}
            };

            // Convert byAction array to object
            data.byAction.forEach(item => {
                if (item._id) {
                    stats.byAction[item._id] = item.count;
                }
            });

            // Convert byActionLast24h array to object
            data.byActionLast24h.forEach(item => {
                if (item._id) {
                    stats.byActionLast24h[item._id] = item.count;
                }
            });

            // Convert byDocType array to object
            data.byDocType.forEach(item => {
                if (item._id) {
                    stats.byDocType[item._id] = item.count;
                }
            });

            // Convert byDocTypeLast24h array to object
            data.byDocTypeLast24h.forEach(item => {
                if (item._id) {
                    stats.byDocTypeLast24h[item._id] = item.count;
                }
            });

            return stats;
        } catch (error) {
            throw new Error(`Failed to get log stats: ${error.message}`);
        }
    }
}

export default LogModel;

// EOF webapp/model/log.js
