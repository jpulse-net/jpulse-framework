/*
 * @name            jPulse Framework / WebApp / View / jPulse Common JavaScript
 * @tagline         Common JavaScript utilities for the jPulse Framework
 * @description     This is the common JavaScript utilities for the jPulse Framework
 * @file            webapp/view/jpulse-common.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           60%, Devin, SWE-2.1
 */

window.jPulse = {

    // ============================================================
    // jPulse.events: Client-side event system for single-tab UI events (W-068)
    // ============================================================

    /**
     * Simple event system for client-side, single-tab communication
     * Use this for ephemeral UI events that don't involve server state changes
     *
     * For cross-tab or cross-user events, use jPulse.appCluster.broadcast instead
     *
     * @example
     * // Subscribe to an event
     * jPulse.events.on('content-changed', (data) => {
     *     console.log('Content changed:', data);
     * });
     *
     * // Emit an event
     * jPulse.events.emit('content-changed', { source: 'docs', path: '/installation' });
     *
     * // Unsubscribe
     * jPulse.events.off('content-changed', handlerFunction);
     */
    events: {
        /**
         * Emit a client-side event
         * @param {string} eventName - Name of the event (will be prefixed with 'jpulse:')
         * @param {Object} detail - Event data payload
         */
        emit: (eventName, detail = {}) => {
            document.dispatchEvent(new CustomEvent(`jpulse:${eventName}`, { detail }));
        },

        /**
         * Subscribe to a client-side event
         * @param {string} eventName - Name of the event (without 'jpulse:' prefix)
         * @param {Function} handler - Event handler function
         */
        on: (eventName, handler) => {
            const wrappedHandler = (e) => handler(e.detail);
            handler._wrappedHandler = wrappedHandler;
            document.addEventListener(`jpulse:${eventName}`, wrappedHandler);
        },

        /**
         * Unsubscribe from a client-side event
         * @param {string} eventName - Name of the event (without 'jpulse:' prefix)
         * @param {Function} handler - Event handler function to remove
         */
        off: (eventName, handler) => {
            const wrappedHandler = handler._wrappedHandler;
            if (wrappedHandler) {
                document.removeEventListener(`jpulse:${eventName}`, wrappedHandler);
                delete handler._wrappedHandler;
            }
        }
    },

    // ============================================================
    // jPulse.api: API helper methods for common HTTP verbs
    // ============================================================

    api: {
        /**
         * Standardized API call with consistent error handling
         * @param {string} endpoint - API endpoint URL
         * @param {Object} options - Fetch options (method, body, headers, etc.)
         * @returns {Object} { success: boolean, data: any, error: string, response: Response }
         */
        call: async (endpoint, options = {}) => {
            const defaultOptions = {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'same-origin'  // Include cookies for session auth
            };

            const config = { ...defaultOptions, ...options };

            // Auto-stringify body if it's an object
            if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
                config.body = JSON.stringify(config.body);
            }

            try {
                const response = await fetch(endpoint, config);
                let result;

                // Try to parse JSON response
                try {
                    result = await response.json();
                } catch (parseError) {
                    // If not JSON, get text content
                    result = { message: await response.text() };
                }

                if (!response.ok) {
                    // For non-OK responses, if the result already has error structure, return it
                    // Otherwise, create a standardized error response
                    if (result && typeof result === 'object' && 'success' in result) {
                        return result; // Controller already returned proper error format
                    } else {
                        const errorMessage = result.error || result.message || `HTTP ${response.status}: ${response.statusText}`;
                        return {
                            success: false,
                            error: errorMessage,
                            code: 'HTTP_ERROR'
                        };
                    }
                }

                // For successful responses, return the controller response directly
                // Controllers already return { success, data, message } format
                return result;

            } catch (networkError) {
                return {
                    success: false,
                    error: `Network error: ${networkError.message}`,
                    code: 'NETWORK_ERROR'
                };
            }
        },

        /**
         * GET request
         * @param {string} endpoint - API endpoint
         * @param {Object} options - Additional fetch options
         */
        get: (endpoint, options = {}) => {
            return jPulse.api.call(endpoint, { ...options, method: 'GET' });
        },

        /**
         * POST request
         * @param {string} endpoint - API endpoint
         * @param {Object|FormData} data - Request body data
         * @param {Object} options - Additional fetch options
         */
        post: (endpoint, data = null, options = {}) => {
            return jPulse.api.call(endpoint, { ...options, method: 'POST', body: data });
        },

        /**
         * PUT request
         * @param {string} endpoint - API endpoint
         * @param {Object|FormData} data - Request body data
         * @param {Object} options - Additional fetch options
         */
        put: (endpoint, data = null, options = {}) => {
            return jPulse.api.call(endpoint, { ...options, method: 'PUT', body: data });
        },

        /**
         * DELETE request
         * @param {string} endpoint - API endpoint
         * @param {Object} options - Additional fetch options
         */
        delete: (endpoint, options = {}) => {
            return jPulse.api.call(endpoint, { ...options, method: 'DELETE' });
        },

        /**
         * Handle API errors with user-friendly messages
         * @param {Error} error - The error object from API call
         * @param {string} action - User-friendly description of the action (e.g., 'save to-do', 'load data')
         * @param {Object} options - Optional configuration
         * @param {boolean} options.showMessage - Whether to show slide-down message (default: true)
         * @param {boolean} options.logError - Whether to log to console (default: true)
         * @returns {void}
         */
        handleError: (error, action, options = {}) => {
            const { showMessage = true, logError = true } = options;

            // Log error to console
            if (logError) {
                console.error(`- jPulse.api: API error during ${action}:`, error);
            }

            // Show user-friendly message
            if (showMessage) {
                const message = `Could not ${action}. Please try again or check your connection.`;
                jPulse.UI.toast.show(message, 'error');
            }
        }
    },

    // ============================================================
    // jPulse.form: Form Handling & Validation
    // ============================================================

    form: {
        /**
         * Binds the comprehensive form submission handler to a form's submit event.
         * A convenience wrapper for simple forms that don't need custom pre-submission logic.
         * @param {HTMLFormElement} formElement - The form to bind
         * @param {string} endpoint - API endpoint URL
         * @param {Object} options - Submission options
         */
        bindSubmission: (formElement, endpoint, options = {}) => {
            formElement.addEventListener('submit', async (event) => {
                event.preventDefault();
                await jPulse.form.handleSubmission(formElement, endpoint, options);
            });
        },

        /**
         * Executes the comprehensive form submission logic immediately.
         * Intended to be called from within a custom `submit` event listener.
         * @param {HTMLFormElement} formElement - The form to submit
         * @param {string} endpoint - API endpoint URL
         * @param {Object} options - Submission options
         * @returns {Promise<Object>} API result object
         */
        handleSubmission: async (formElement, endpoint, options = {}) => {
            const defaultOptions = {
                method: 'POST',
                successMessage: null,
                errorMessage: null,
                redirectUrl: null,
                redirectDelay: 1000,
                loadingText: 'Submitting...',
                clearOnSuccess: false,
                onSuccess: null,
                onError: null,
                beforeSubmit: null,
                afterSubmit: null,
                validateBeforeSubmit: true
            };

            const config = { ...defaultOptions, ...options };

            // Find submit button
            const submitButton = formElement.querySelector('button[type="submit"]') ||
                               formElement.querySelector('input[type="submit"]') ||
                               formElement.querySelector('.jp-btn-submit');

            // Clear previous errors
            jPulse.form.clearErrors(formElement);

            // Pre-submission callback
            if (config.beforeSubmit && typeof config.beforeSubmit === 'function') {
                const shouldContinue = await config.beforeSubmit(formElement);
                if (shouldContinue === false) {
                    return { success: false, error: 'Submission cancelled by beforeSubmit callback' };
                }
            }

            // Basic validation
            if (config.validateBeforeSubmit) {
                const requiredFields = formElement.querySelectorAll('[required]');
                let hasErrors = false;

                requiredFields.forEach(field => {
                    if (!field.value.trim()) {
                        field.classList.add('jp-field-error');
                        hasErrors = true;
                    }
                });

                if (hasErrors) {
                    jPulse.UI.toast.error('Please fill in all required fields.');
                    return { success: false, error: 'Required fields missing' };
                }
            }

            // Set loading state
            if (submitButton) {
                jPulse.form.setLoadingState(submitButton, true, config.loadingText);
            }

            try {
                // Serialize form data
                const formData = jPulse.form.serialize(formElement);

                // Make API call
                const result = await jPulse.api.call(endpoint, {
                    method: config.method,
                    body: formData
                });

                if (result.success) {
                    // Success handling
                    if (config.successMessage) {
                        jPulse.UI.toast.success(config.successMessage);
                    }

                    if (config.clearOnSuccess) {
                        formElement.reset();
                    }

                    if (config.onSuccess && typeof config.onSuccess === 'function') {
                        await config.onSuccess(result.data, formElement);
                    }

                    if (config.redirectUrl) {
                        setTimeout(() => {
                            window.location.href = config.redirectUrl;
                        }, config.redirectDelay);
                    }

                } else {
                    // Error handling
                    // If a custom onError handler is provided, let it handle the message display.
                    if (config.onError && typeof config.onError === 'function') {
                        await config.onError(result.error, formElement);
                    } else {
                        // Otherwise, show the default error message.
                        const errorMessage = config.errorMessage || result.error || 'Submission failed';
                        jPulse.UI.toast.error(errorMessage);
                    }

                    // Handle field-specific errors if provided by API
                    if (result.data && result.data.fieldErrors) {
                        jPulse.form.showFieldErrors(formElement, result.data.fieldErrors);
                    }
                }

                // Post-submission callback
                if (config.afterSubmit && typeof config.afterSubmit === 'function') {
                    await config.afterSubmit(result, formElement);
                }

                return result;

            } catch (error) {
                const errorMessage = `Submission error: ${error.message}`;
                jPulse.UI.toast.error(errorMessage);
                return { success: false, error: errorMessage };

            } finally {
                // Always restore button state
                if (submitButton) {
                    jPulse.form.setLoadingState(submitButton, false);
                }
            }
        },

        /**
         * Serialize form data to a plain object
         * @param {HTMLFormElement} formElement - The form to serialize
         * @returns {Object} Form data as key-value pairs
         */
        serialize: (formElement) => {
            const formData = new FormData(formElement);
            const data = {};

            for (let [key, value] of formData.entries()) {
                // Handle checkboxes and multiple values
                if (data[key]) {
                    // Convert to array if multiple values exist
                    if (Array.isArray(data[key])) {
                        data[key].push(value);
                    } else {
                        data[key] = [data[key], value];
                    }
                } else {
                    data[key] = value;
                }
            }

            return data;
        },

        /**
         * Set loading state for form submission buttons
         * @param {HTMLButtonElement} button - The submit button
         * @param {boolean} loading - Whether to show loading state
         * @param {string} loadingText - Text to show during loading
         */
        setLoadingState: (button, loading = true, loadingText = 'Loading...') => {
            if (loading) {
                // Store original state
                button.dataset.originalText = button.textContent;
                button.dataset.originalDisabled = button.disabled;

                // Set loading state
                button.textContent = loadingText;
                button.disabled = true;
                button.classList.add('jp-btn-loading');
            } else {
                // Restore original state
                button.textContent = button.dataset.originalText || 'Submit';
                button.disabled = button.dataset.originalDisabled === 'true';
                button.classList.remove('jp-btn-loading');

                // Clean up data attributes
                delete button.dataset.originalText;
                delete button.dataset.originalDisabled;
            }
        },

        /**
         * Clear form validation errors
         * @param {HTMLFormElement} formElement - The form to clear errors from
         */
        clearErrors: (formElement) => {
            // Remove error classes from form fields
            formElement.querySelectorAll('input, select, textarea').forEach(field => {
                field.classList.remove('jp-field-error', 'error');
            });

            // Clear any existing alerts in the form
            jPulse.UI.toast.clearAll();
        },

        /**
         * Mark form fields with errors
         * @param {HTMLFormElement} formElement - The form element
         * @param {Object} errors - Object with field names as keys and error messages as values
         */
        showFieldErrors: (formElement, errors = {}) => {
            Object.keys(errors).forEach(fieldName => {
                const field = formElement.querySelector(`[name="${fieldName}"]`);
                if (field) {
                    field.classList.add('jp-field-error');
                }
            });
        },

        /**
         * Simple form validation helpers
         */
        validate: {
            email: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
            password: (password, minLength = 8) => password.length >= minLength,
            required: (value) => value && value.toString().trim().length > 0,
            match: (value1, value2) => value1 === value2
        }
    },

    // ============================================================
    // jPulse.dom: DOM Utilities & Helpers
    // ============================================================

    dom: {
        ready: (callback) => {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', callback);
            } else {
                callback();
            }
        },

        createElement: (tag, className = '', textContent = '') => {
            const element = document.createElement(tag);
            if (className) element.className = className;
            if (textContent) element.textContent = textContent;
            return element;
        },

        hide: (element) => element.classList.add('jp-hidden'),
        show: (element) => element.classList.remove('jp-hidden'),
        toggle: (element) => element.classList.toggle('jp-hidden')
    },

    // ============================================================
    // jPulse.date: Date formatting utilities
    // ============================================================

    date: {
        /**
         * Format date to local YYYY-MM-DD format
         * @param {Date|string|number} date - Date to format (Date object, ISO string, or timestamp)
         * @returns {string} Formatted date string (YYYY-MM-DD)
         *
         * @example
         * jPulse.date.formatLocalDate(new Date());           // Returns: "2025-12-11"
         * jPulse.date.formatLocalDate('2025-12-11T10:30:00Z'); // Returns: "2025-12-11"
         */
        formatLocalDate: (date) => {
            const d = date instanceof Date ? date : new Date(date);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        },

        /**
         * Format date and time to local YYYY-MM-DD HH:MM format
         * @param {Date|string|number} date - Date to format (Date object, ISO string, or timestamp)
         * @returns {string} Formatted date and time string (YYYY-MM-DD HH:MM)
         *
         * @example
         * jPulse.date.formatLocalDateAndTime(new Date());           // Returns: "2025-12-11 10:30"
         * jPulse.date.formatLocalDateAndTime('2025-12-11T10:30:00Z'); // Returns: "2025-12-11 10:30"
         */
        formatLocalDateAndTime: (date) => {
            const d = date instanceof Date ? date : new Date(date);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const hours = String(d.getHours()).padStart(2, '0');
            const minutes = String(d.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day} ${hours}:${minutes}`;
        },

        /**
         * Format time to local HH:MM:SS format
         * @param {Date|string|number} date - Date to format (Date object, ISO string, or timestamp)
         * @param {boolean} includeSeconds - Whether to include seconds (default: true)
         * @returns {string} Formatted time string (HH:MM:SS or HH:MM)
         *
         * @example
         * jPulse.date.formatLocalTime(new Date());           // Returns: "10:30:45"
         * jPulse.date.formatLocalTime('2025-12-11T10:30:45Z'); // Returns: "10:30:45"
         */
        formatLocalTime: (date, includeSeconds = true) => {
            const d = date instanceof Date ? date : new Date(date);
            const hours = String(d.getHours()).padStart(2, '0');
            const minutes = String(d.getMinutes()).padStart(2, '0');
            const seconds = includeSeconds ? ':' + String(d.getSeconds()).padStart(2, '0') : '';
            return `${hours}:${minutes}${seconds}`;
        },

        /**
         * W-185: i18n translations for relative-time formatting (client mirror of `{{date.fromNow}}`)
         * The whole `controller.handlebar.date.fromNow` subtree is embedded once at serve time via
         * the i18n subtree-embed syntax (v1.6.42+), so `formatFromNow` does not do per-call i18n
         * lookups. Values use `%VALUE%` / `%RANGE%` placeholders which `formatFromNow` substitutes
         * at runtime. See docs/template-reference.md — *Embedding a Translation Subtree*.
         * @private
         */
        _i18nFromNow: {{i18n.controller.handlebar.date.fromNow}},

        /**
         * Format a date as relative time from now (client-side mirror of the server
         * `{{date.fromNow}}` Handlebars helper). Uses the same `controller.handlebar.date.fromNow.*`
         * subtree as the server: unit strings (`long` / `short`), `separator`, `pastRange` /
         * `futureRange` (`%RANGE%`). **Long:** |Δ| ≤ 1s → `thisMoment`; (1s, 5s] → `pastMoment` /
         * `futureMoment`; else unit strings. **Short:** always `short.*` units + range templates
         * (e.g. `7s` / `in 3s`).
         *
         * @param {Date|string|number} date - Date to format (Date object, ISO string, numeric string,
         *                                    or timestamp)
         * @param {Date|string|number|object|null} [arg2] - Reference "now", or options object, or
         *                                                  null/undefined
         * @param {Date|string|number} [arg2.now] - Reference "now" date (default: `Date.now()`)
         * @param {string} [arg2.format='long 2'] - `'long N'` or `'short N'` where N is 1..3 (number
         *                                          of units to show)
         * @param {string} [arg2.style] - `'long'` or `'short'` (overrides style from `format`)
         * @param {number} [arg2.units] - 1..3 units to show (overrides units from `format`)
         * @returns {string} Formatted relative-time string; `''` when `date` is invalid
         *
         * @example
         * jPulse.date.formatFromNow(nowMs - 2 * 60 * 1000, { format: 'short 1' });
         *     // "2m ago" (en)
         * jPulse.date.formatFromNow(nowMs - 2 * 3600 * 1000 - 5 * 60 * 1000);
         *     // "2 hours, 5 minutes ago"
         * jPulse.date.formatFromNow('2026-04-20T10:00:00Z', new Date('2026-04-20T12:00:00Z'));
         *     // "2 hours ago"
         */
        formatFromNow: (date, arg2) => {
            const parseDate = (v) => {
                if (v === null || v === undefined || v === '') return null;
                if (v instanceof Date) return v;
                if (typeof v === 'number') return new Date(v);
                if (typeof v === 'string') {
                    const s = v.trim();
                    if (s === '') return null;
                    // ISO 8601 calendar date / date-time (YYYY-MM-DD…): parse explicitly so date-only
                    // and offset forms are first-class (also trims accidental whitespace).
                    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
                        const d = new Date(s);
                        return isNaN(d.getTime()) ? null : d;
                    }
                    // Epoch milliseconds as decimal string (e.g. "1737212000000")
                    if (/^\d+$/.test(s)) {
                        const d = new Date(parseInt(s, 10));
                        return isNaN(d.getTime()) ? null : d;
                    }
                    const d = new Date(s);
                    return isNaN(d.getTime()) ? null : d;
                }
                return null;
            };

            const d = parseDate(date);
            if (!d || isNaN(d.getTime())) return '';

            let opts = {};
            let nowDate;
            if (arg2 && typeof arg2 === 'object' && !(arg2 instanceof Date)) {
                opts = arg2;
                nowDate = parseDate(opts.now);
            } else {
                nowDate = parseDate(arg2);
            }
            const nowMs = nowDate ? nowDate.getTime() : Date.now();

            const fmt = (opts.format || 'long 2').trim().split(/\s+/);
            const style = opts.style || fmt[0] || 'long';
            const units = opts.units || parseInt(fmt[1] || '2', 10) || 2;

            const diff = d.getTime() - nowMs;
            const isFuture = diff > 0;
            const absDiff = Math.abs(diff);

            /** Long: |diff| ≤ 1s → thisMoment; (1s, 5s] → pastMoment / futureMoment (before unit decomposition). Short: always units + range. */
            const THIS_MOMENT_MS = 1000;
            const MOMENT_BAND_MAX_MS = 5000;

            const i18n = jPulse.date._i18nFromNow || {};

            if (style === 'long') {
                if (absDiff <= THIS_MOMENT_MS) {
                    return i18n.thisMoment || 'just now';
                }
                if (absDiff <= MOMENT_BAND_MAX_MS) {
                    return isFuture
                        ? (i18n.futureMoment || 'in a moment')
                        : (i18n.pastMoment || 'moments ago');
                }
            }

            let remaining = absDiff;

            const MS = {
                year:   365 * 24 * 60 * 60 * 1000,
                month:   30 * 24 * 60 * 60 * 1000,
                week:     7 * 24 * 60 * 60 * 1000,
                day:          24 * 60 * 60 * 1000,
                hour:              60 * 60 * 1000,
                minute:                 60 * 1000,
                second:                      1000
            };

            const parts = [];
            for (const uk of ['year', 'month', 'week', 'day', 'hour', 'minute', 'second']) {
                if (parts.length >= units) break;
                if (remaining >= MS[uk]) {
                    parts.push({ value: Math.floor(remaining / MS[uk]), unitKey: uk });
                    remaining = remaining % MS[uk];
                }
            }

            const sep = style === 'short' ? ' ' : (i18n.separator || ', ');

            const applyPastFutureRange = (range) => {
                const tpl = isFuture
                    ? (i18n.futureRange || 'in %RANGE%')
                    : (i18n.pastRange   || '%RANGE% ago');
                return tpl.replace('%RANGE%', range);
            };

            const translateFromNowUnit = (part) => {
                let unitKey;
                if (style === 'short') {
                    unitKey = part.unitKey;
                } else {
                    unitKey = part.value === 1 ? part.unitKey : (part.unitKey + 's');
                }
                const dict = style === 'short' ? i18n.short : i18n.long;
                const tpl = dict && dict[unitKey];
                if (tpl) {
                    return tpl.replace('%VALUE%', String(part.value));
                }
                return null;
            };

            const fallbackAbbrev = { year:'y', month:'mo', week:'w', day:'d', hour:'h', minute:'m', second:'s' };

            // Short: <1 whole unit → short.second @ 0 + range. Long empty: emergency thisMoment only.
            if (parts.length === 0) {
                if (style === 'short') {
                    let zSeg = translateFromNowUnit({ value: 0, unitKey: 'second' });
                    if (!zSeg) {
                        zSeg = `0${fallbackAbbrev.second}`;
                    }
                    return applyPastFutureRange(zSeg);
                }
                return i18n.thisMoment || 'just now';
            }

            const segs = [];
            for (const p of parts) {
                let translatedUnit = translateFromNowUnit(p);
                if (!translatedUnit) {
                    const fb = style === 'short'
                        ? fallbackAbbrev[p.unitKey] || p.unitKey.charAt(0)
                        : (p.value === 1 ? p.unitKey : p.unitKey + 's');
                    translatedUnit = style === 'short'
                        ? `${p.value}${fb}`
                        : `${p.value} ${fb}`;
                }
                segs.push(translatedUnit);
            }

            const range = segs.join(sep);
            return applyPastFutureRange(range);
        }
    },

    // ============================================================
    // jPulse.string: String manipulation utilities
    // ============================================================

    string: {
        escapeHtml: (text) => {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * Sanitize HTML from trusted sources (framework, plugin, site). Use for schema descriptions, config text, etc.
         * @param {string} html - HTML string
         * @param {boolean} [strict=false] - If true, whitelist only a, strong, em, br (and href/target on <a>). If false, strip only dangerous content (script, iframe, object, embed, form, style, on* attributes, javascript: URLs).
         * @returns {string} Sanitized HTML string
         */
        sanitizeHtml: (html, strict) => {
            if (!html || typeof html !== 'string') return '';
            const div = document.createElement('div');
            div.innerHTML = html;
            const dangerousTags = ['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'STYLE'];
            const strictAllowed = { A: ['href', 'target'], STRONG: [], EM: [], BR: [] };

            const stripDangerous = (parent) => {
                const nodes = Array.from(parent.childNodes);
                nodes.forEach((node) => {
                    if (node.nodeType === Node.TEXT_NODE) return;
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // foreign-namespace elements (SVG, MathML) report tagName in
                        // authored case (e.g. "script"), not uppercased like HTML elements - without
                        // toUpperCase() here, <svg><script>...</script></svg> would slip through.
                        const tag = node.tagName.toUpperCase();
                        if (dangerousTags.indexOf(tag) !== -1) {
                            parent.replaceChild(document.createTextNode(node.textContent || ''), node);
                            return;
                        }
                        Array.from(node.attributes).forEach((attr) => {
                            const name = attr.name.toLowerCase();
                            if (name.startsWith('on')) {
                                node.removeAttribute(attr.name);
                                return;
                            }
                            const val = (attr.value || '').trim().toLowerCase();
                            if ((name === 'href' || name === 'src') && (val.startsWith('javascript:') || val.startsWith('data:'))) {
                                node.removeAttribute(attr.name);
                            }
                        });
                        stripDangerous(node);
                    }
                });
            };

            const strictWhitelist = (parent) => {
                const nodes = Array.from(parent.childNodes);
                nodes.forEach((node) => {
                    if (node.nodeType === Node.TEXT_NODE) return;
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // see stripDangerous() - normalize case for foreign-namespace elements
                        const tag = node.tagName.toUpperCase();
                        if (!strictAllowed[tag]) {
                            parent.replaceChild(document.createTextNode(node.textContent || ''), node);
                            return;
                        }
                        const keepAttrs = strictAllowed[tag];
                        Array.from(node.attributes).forEach((attr) => {
                            const name = attr.name.toLowerCase();
                            if (keepAttrs.indexOf(name) === -1) {
                                node.removeAttribute(attr.name);
                                return;
                            }
                            // A whitelisted attribute name must not whitelist dangerous values:
                            // a javascript: href executes on click even in strict mode
                            const val = (attr.value || '').trim().toLowerCase();
                            if ((name === 'href' || name === 'src') && (val.startsWith('javascript:') || val.startsWith('data:'))) {
                                node.removeAttribute(attr.name);
                            }
                        });
                        strictWhitelist(node);
                    }
                });
            };

            if (strict) {
                strictWhitelist(div);
            } else {
                stripDangerous(div);
            }
            return div.innerHTML;
        },

        capitalize: (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : str,

        // Client-side mirror of the server-side {{string.titlecase}} handlebars helper:
        // smart English title case - small words stay lowercase, first/last word always capitalized
        titleCase: (str) => {
            if (!str) return str;
            const smallWords = /^(a|an|and|as|at|but|by|for|in|nor|of|on|or|so|the|to|up|yet)$/i;
            const splitRegex = /([ \.:\/'"\(\[\<]+)/;
            return str
                .toLowerCase()
                .split(splitRegex)
                .map((word, index, array) => {
                    if (splitRegex.test(word)) {
                        return word;
                    }
                    if (index === 0 || index === array.length - 1 || !smallWords.test(word)) {
                        return word.charAt(0).toUpperCase() + word.slice(1);
                    }
                    return word;
                })
                .join('');
        },

        slugify: (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    },

    // ============================================================
    // jPulse.url: URL utilities
    // ============================================================

    url: {
        getParams: () => {
            const params = {};
            new URLSearchParams(window.location.search).forEach((value, key) => {
                params[key] = value;
            });
            return params;
        },

        getParam: (name) => new URLSearchParams(window.location.search).get(name),

        /**
         * Redirect to URL with optional toast messages and delay
         * Client-driven redirect only - queues toasts via sessionStorage. For a redirect
         * issued from Node (a plain res.redirect(), e.g. an email confirm-link or an
         * OAuth/LDAP/SAML callback), use CommonUtils.appendToastsToUrl() server-side instead -
         * this bootstrap's dom.ready() handler picks either delivery mechanism up on load.
         * @param {string} url - Target URL
         * @param {object} options - Optional settings
         *   - delay: ms to wait before redirect (default: 0)
         *   - toasts: array of toast objects to show after redirect
         *     Format: [{ toastType, message, link?, linkText?, duration? }]
         * @example
         * jPulse.url.redirect('/dashboard', {
         *     delay: 500,
         *     toasts: [{ toastType: 'success', message: 'Changes saved!' }]
         * });
         */
        redirect: (url, options = {}) => {
            const { delay = 0, toasts } = options;

            // Check if URL is internal (same origin) or external
            const isInternal = jPulse.url.isInternal(url);

            if (isInternal) {
                // Queue toasts for display after redirect
                if (toasts && toasts.length > 0) {
                    sessionStorage.setItem('jpulse_toast_queue', JSON.stringify(toasts));
                }
            } else {
                // External redirect - clear any existing toast queue
                sessionStorage.removeItem('jpulse_toast_queue');
            }

            // Redirect with optional delay
            if (delay > 0) {
                setTimeout(() => {
                    window.location.href = url;
                }, delay);
            } else {
                window.location.href = url;
            }
        },

        /**
         * Check if URL is internal (same origin)
         * @param {string} url - URL to check
         * @returns {boolean} True if internal, false if external
         */
        isInternal: (url) => {
            // Relative URLs are internal
            if (!url || url.startsWith('/') || url.startsWith('#') || url.startsWith('?')) {
                return true;
            }
            // Check if same origin
            try {
                const targetUrl = new URL(url, window.location.origin);
                return targetUrl.origin === window.location.origin;
            } catch {
                // Invalid URL - treat as internal (relative path)
                return true;
            }
        }
    },

    // ============================================================
    // jPulse.device: Device and browser detection utilities
    // ============================================================

    device: {
        /**
         * W-285: whether the client platform is macOS/iOS (uses ⌘⌥⇧ shortcut glyphs).
         * userAgentData.platform with navigator.platform fallback - more reliable than
         * the UA-string sniffing of detectOs().
         * @returns {boolean}
         */
        isMac: () => {
            const platform = navigator.userAgentData ? navigator.userAgentData.platform : navigator.platform;
            return /Mac|iPhone|iPod|iPad/i.test(platform || '');
        },

        isMobile: () => window.innerWidth <= 768,
        isTablet: () => window.innerWidth > 768 && window.innerWidth <= 1024,
        isDesktop: () => window.innerWidth > 1024,
        isTouchDevice: () => 'ontouchstart' in window || navigator.maxTouchPoints > 0,

        getViewportSize: () => ({
            width: window.innerWidth,
            height: window.innerHeight
        }),

        detectBrowser: () => {
            const ua = navigator.userAgent;
            if (ua.includes('Chrome') && !ua.includes('Edg')) return 'chrome';
            if (ua.includes('Firefox')) return 'firefox';
            if (ua.includes('Safari') && !ua.includes('Chrome')) return 'safari';
            if (ua.includes('Edg')) return 'edge';
            return 'unknown';
        },

        detectOs: () => {
            const ua = navigator.userAgent;
            if (ua.includes('Windows')) return 'windows';
            if (ua.includes('Mac')) return 'mac';
            if (ua.includes('Linux')) return 'linux';
            if (ua.includes('Android')) return 'android';
            if (ua.includes('iPhone') || ua.includes('iPad')) return 'ios';
            return 'unknown';
        },

        /**
         * W-285: localized keyboard key names, embedded once at serve time as a JSON
         * literal via the i18n subtree-embed syntax (same pattern as `_i18nFromNow`).
         * Consumed by `jPulse.device.kbdLabel`; English fallbacks are baked into
         * the label logic, so a missing embed degrades to English rather than breaking.
         * @private
         */
        _keyNames: {{i18n.keyNames}},

        /**
         * W-285: render a keyboard shortcut for the client platform and UI language,
         * e.g. 'ctrl+shift+1' → '⌘⇧1' on macOS, 'Ctrl+Shift+1' / 'Strg+Umschalt+1'
         * elsewhere. Client mirror of the server `%DYNAMIC{kbd}%` generator: same
         * canonical modifier order (control, ctrl, alt, shift), same glyph and arrow
         * substitution, same keyNames localization. Use for tooltips and menu labels;
         * use `%DYNAMIC{kbd}%` in markdown docs.
         * @param {string} keys - e.g. 'ctrl+b', 'ctrl+shift+alt+1', 'enter'
         * @returns {string} Plain-text label (no markup)
         */
        kbdLabel: (keys) => {
            if (!keys || typeof keys !== 'string') {
                return '';
            }
            const MODS = {
                control: { mac: '\u2303', en: 'Ctrl' }, // ⌃ literal Control
                ctrl:    { mac: '\u2318', en: 'Ctrl' }, // ⌘ the "mod" key
                alt:     { mac: '\u2325', en: 'Alt' },  // ⌥
                shift:   { mac: '\u21E7', en: 'Shift' } // ⇧
            };
            const ORDER = ['control', 'ctrl', 'alt', 'shift'];
            const ARROWS = { up: '\u2191', down: '\u2193', left: '\u2190', right: '\u2192' };
            const EN = {
                enter: 'Enter', esc: 'Esc', tab: 'Tab', space: 'Space', backspace: 'Backspace',
                delete: 'Delete', home: 'Home', end: 'End', pageup: 'PageUp', pagedown: 'PageDown'
            };
            const names = (jPulse.device._keyNames && typeof jPulse.device._keyNames === 'object')
                ? jPulse.device._keyNames : {};

            const parts = keys.toLowerCase().split('+').map(part => part.trim());
            if (parts.length > 1 && parts[parts.length - 1] === '') {
                parts.pop();
                parts.push('plus');
            }
            const mods = [];
            const plainKeys = [];
            for (const part of parts) {
                if (!part) {
                    continue;
                }
                if (MODS[part] && !mods.includes(part)) {
                    mods.push(part);
                } else {
                    plainKeys.push(part);
                }
            }
            mods.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

            const renderKey = (key) => {
                if (ARROWS[key]) {
                    return ARROWS[key];
                }
                if (key === 'plus') {
                    return '+';
                }
                if (EN[key]) {
                    return names[key] || EN[key];
                }
                if (/^[a-z]$/.test(key)) {
                    return key.toUpperCase();
                }
                return key.charAt(0).toUpperCase() + key.slice(1);
            };

            if (jPulse.device.isMac()) {
                return mods.map(mod => MODS[mod].mac).join('') + plainKeys.map(renderKey).join('');
            }
            const textualMods = mods.map(mod => names[mod === 'control' ? 'ctrl' : mod] || MODS[mod].en);
            return [...textualMods, ...plainKeys.map(renderKey)].join('+');
        }
    },

    // ============================================================
    // jPulse.cookies: Cookie management utilities
    // ============================================================

    cookies: {
        get: (name) => {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop().split(';').shift();
            return null;
        },

        set: (name, value, days = 30) => {
            const expires = new Date(Date.now() + days * 864e5).toUTCString();
            document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
        },

        delete: (name) => {
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        }
    },

    // ============================================================
    // jPulse.plugins: Plugin namespace (W-045: Plugin Infrastructure)
    // ============================================================
    // Plugins add their code here, e.g., window.jPulse.plugins.helloWorld = { ... }
    plugins: {},

    // ============================================================
    // jPulse.UI: UI Widgets
    // ============================================================

    UI: {
        // Dialog management. Alert and confirm share one floor.
        // A layer owns offsets 0–49. The next layer starts at +50.
        _dialogStack: [],
        _baseZIndex: 5000,
        _alertZIndex: 5000,
        _layerStride: 50,
        _menuOffset: 40,
        _chromeZIndex: 1000,
        _dropdownZIndex: 4500,

        /**
         * Base z-index of the panel or dialog that contains el.
         * Page chrome is 1000 when the node is in neither.
         * @param {Element} el
         * @returns {number}
         */
        _layerBase: (el) => {
            if (!el || typeof el.closest !== 'function') {
                return jPulse.UI._chromeZIndex;
            }
            const layer = el.closest('.jp-float-panel, .jp-dialog-overlay');
            if (!layer) {
                return jPulse.UI._chromeZIndex;
            }
            const z = parseInt(layer.style.zIndex, 10);
            return Number.isFinite(z) ? z : jPulse.UI._chromeZIndex;
        },

        /**
         * Z-index for a menu portaled to body.
         * A menu opened from a panel or dialog uses offset 40 of that layer.
         * A menu opened from the page sits above float panels and below dialogs.
         * @param {Element} el
         * @returns {number}
         */
        _menuZIndex: (el) => {
            const inLayer = el && typeof el.closest === 'function'
                && el.closest('.jp-float-panel, .jp-dialog-overlay');
            if (!inLayer) {
                return jPulse.UI._dropdownZIndex;
            }
            return jPulse.UI._layerBase(el) + jPulse.UI._menuOffset;
        },
        _previousFocus: null, // Store previous focus to restore on dialog close
        /** When non-null, body/html scroll is locked while a modal is open (wheel / touch pad). */
        _dialogBodyScrollLockSnapshot: null,

        // Toast notification queue management
        _toastQueue: [],

        /**
         * Toast notification methods (formerly slide-down messages)
         */
        toast: {
            /**
             * Show non-blocking toast notification with consistent styling
             * @param {string} message - The message to display
             * @param {string} type - Message type: 'info', 'error', 'success', 'warning'
             * @param {object|number} options - Options object or duration in ms
             *   - duration: Auto-hide duration in ms (0 = no auto-hide, uses config if not specified)
             *   - link: Optional URL for a link
             *   - linkText: Optional text for the link (defaults to 'Learn more')
             * @returns {Element} The created toast message element
             */
            show: (message, type = 'info', options = null) => {
                // Support legacy signature: show(message, type, duration)
                let duration = null;
                let link = null;
                let linkText = null;
                if (typeof options === 'number') {
                    duration = options;
                } else if (options) {
                    duration = options.duration ?? null;  // Convert undefined to null
                    link = options.link;
                    linkText = options.linkText || 'Learn more';
                }

                // Get duration from config if not specified
                if (duration === null) {
                    // Read from view.jPulse.UI.toast.duration (consolidated config location)
                    const durations = {
                        info:     Number('{{appConfig.view.jPulse.UI.toast.duration.info}}') || 3000,
                        warning:  Number('{{appConfig.view.jPulse.UI.toast.duration.warning}}') || 5000,
                        error:    Number('{{appConfig.view.jPulse.UI.toast.duration.error}}') || 8000,
                        success:  Number('{{appConfig.view.jPulse.UI.toast.duration.success}}') || 3000
                    };
                    duration = durations[type] || type === 'error' ? durations.error : durations.info;
                }

                const messageDiv = document.createElement('div');
                messageDiv.className = `jp-toast jp-toast-${type}`;
                messageDiv.dataset.type = type;
                messageDiv.dataset.duration = duration;

                const contentDiv = document.createElement('div');
                contentDiv.className = 'jp-toast-content';
                if (link) {
                    const textSpan = document.createElement('span');
                    textSpan.textContent = message + ' ';
                    const linkEl = document.createElement('a');
                    linkEl.href = link;
                    linkEl.textContent = linkText;
                    linkEl.style.color = 'inherit';
                    linkEl.style.textDecoration = 'underline';
                    linkEl.style.fontWeight = 'bold';
                    contentDiv.appendChild(textSpan);
                    contentDiv.appendChild(linkEl);
                } else {
                    contentDiv.textContent = message;
                }
                messageDiv.appendChild(contentDiv);

                const closeBtn = document.createElement('button');
                closeBtn.className = 'jp-toast-close';
                closeBtn.setAttribute('type', 'button');
                closeBtn.setAttribute('aria-label', 'Dismiss');
                closeBtn.textContent = '\u00D7';
                closeBtn.addEventListener('click', () => { jPulse.UI.toast._hideToast(messageDiv); });
                messageDiv.appendChild(closeBtn);

                // Add to queue
                jPulse.UI._toastQueue.push(messageDiv);

                // Process only the new message
                jPulse.UI.toast._processToast(messageDiv);

                return messageDiv;
            },

            /**
             * Show error toast notification (red styling)
             * @param {string} message - The message to display
             * @param {object} options - Optional: { duration, link, linkText }
             */
            error: (message, options) => {
                return jPulse.UI.toast.show(message, 'error', options);
            },

            /**
             * Show success toast notification (green styling)
             * @param {string} message - The message to display
             * @param {object} options - Optional: { duration, link, linkText }
             */
            success: (message, options) => {
                return jPulse.UI.toast.show(message, 'success', options);
            },

            /**
             * Show info toast notification (blue styling)
             * @param {string} message - The message to display
             * @param {object} options - Optional: { duration, link, linkText }
             */
            info: (message, options) => {
                return jPulse.UI.toast.show(message, 'info', options);
            },

            /**
             * Show warning toast notification (yellow styling)
             * @param {string} message - The message to display
             * @param {object} options - Optional: { duration, link, linkText }
             */
            warning: (message, options) => {
                return jPulse.UI.toast.show(message, 'warning', options);
            },

            /**
             * Clear all toast notifications
             */
            clearAll: () => {
                // Clear all messages in queue
                jPulse.UI._toastQueue.forEach(messageDiv => {
                    jPulse.UI.toast._hideToast(messageDiv);
                });
                jPulse.UI._toastQueue = [];
            },

            /**
             * Process a single new toast notification (internal)
             * @param {Element} messageDiv - The message element to process
             */
            _processToast: (messageDiv) => {
                const index = jPulse.UI._toastQueue.indexOf(messageDiv);

                // Add to DOM first so we can measure height
                document.body.appendChild(messageDiv);

                // Force reflow to ensure styles are applied
                messageDiv.offsetHeight;

                // Calculate dynamic stacking based on actual heights of previous messages
                let stackOffset = 0;
                if (index > 0) {
                    for (let i = 0; i < index; i++) {
                        const prevMessage = jPulse.UI._toastQueue[i];
                        if (prevMessage && prevMessage.parentNode) {
                            stackOffset += prevMessage.offsetHeight + 5; // 5px gap between messages
                        }
                    }
                }

                // Stack messages below header
                messageDiv.dataset.stackIndex = index;
                messageDiv.style.setProperty('--stack-offset', `${stackOffset}px`);

                // Trigger slide-down animation
                setTimeout(() => {
                    messageDiv.classList.add('jp-toast-show');
                }, 100);

                // Auto-hide after duration
                const duration = parseInt(messageDiv.dataset.duration);
                if (duration > 0) {
                    setTimeout(() => {
                        jPulse.UI.toast._hideToast(messageDiv);
                    }, duration);
                }
            },

            /**
             * Hide toast notification with slide-up animation (internal)
             * @param {Element} messageDiv - Message element to hide
             */
            _hideToast: (messageDiv) => {
                if (!messageDiv || !messageDiv.parentNode) return;

                // Trigger slide-up animation (back behind header)
                messageDiv.classList.remove('jp-toast-show');
                messageDiv.classList.add('jp-toast-hide');

                // Remove from DOM after animation
                setTimeout(() => {
                    if (messageDiv.parentNode) {
                        messageDiv.remove();
                    }
                    // Remove from queue
                    const index = jPulse.UI._toastQueue.indexOf(messageDiv);
                    if (index > -1) {
                        jPulse.UI._toastQueue.splice(index, 1);
                    }
                }, 600); // Match the longer animation time
            }
        },

        // ========================================
        // jPulse.UI.input: form input widgets (W-148)
        // ========================================
        input: {
            /**
             * Init all input widget types in container (e.g. [data-taginput] -> tagInput).
             * @param {Element|string} container - Container element or selector (optional; default document)
             */
            initAll: (container = null) => {
                const root = container ? (typeof container === 'string' ? document.querySelector(container) : container) : document;
                if (!root) return;
                root.querySelectorAll('[data-taginput]').forEach((el) => {
                    try {
                        jPulse.UI.input.tagInput.init(el);
                    } catch (_) {
                        // Skip element if init fails (e.g. invalid data-pattern, DOM issue)
                    }
                });
                root.querySelectorAll('select[data-jpselect]:not([data-jp-defer-init])').forEach((el) => {
                    try {
                        const opts = jPulse.UI.tabs._widgetOptionsFromDataAttrs(el);
                        jPulse.UI.input.jpSelect.init(el, opts);
                    } catch (_) {
                        // Skip element if init fails
                    }
                });
                root.querySelectorAll('select[data-jpcombo]:not([data-jp-defer-init])').forEach((el) => {
                    try {
                        const opts = jPulse.UI.tabs._widgetOptionsFromDataAttrs(el);
                        jPulse.UI.input.jpCombo.init(el, opts);
                    } catch (_) {
                        // Skip element if init fails
                    }
                });
                root.querySelectorAll('input[data-slider]').forEach((el) => {
                    try {
                        jPulse.UI.input.slider.init(el);
                    } catch (_) {
                        // Skip element if init fails
                    }
                });
                root.querySelectorAll('input[data-field-grid]:not([data-field-grid-inited])').forEach((hiddenEl) => {
                    try {
                        hiddenEl.dataset.fieldGridInited = '1';
                        const wrapEl = document.getElementById(hiddenEl.dataset.fieldGrid);
                        if (!wrapEl) return;
                        const tableEl = wrapEl.querySelector('table.jp-field-grid');
                        if (!tableEl) return;
                        const tbodyEl = tableEl.querySelector('tbody');
                        if (!tbodyEl) return;

                        const emptyRows = Math.max(1, parseInt(wrapEl.dataset.emptyRows, 10) || 2);
                        const maxRows = Math.max(emptyRows, parseInt(wrapEl.dataset.maxRows, 10) || 16);
                        let columns = [];
                        try { columns = JSON.parse(tableEl.dataset.columns || '[]'); } catch (_) { columns = []; }

                        const isRowEmpty = function(tr) {
                            let empty = true;
                            tr.querySelectorAll('[data-col-id]').forEach(function(cell) {
                                if (cell.type !== 'checkbox' && cell.tagName !== 'SELECT') {
                                    if (cell.value !== '') empty = false;
                                }
                            });
                            return empty;
                        };

                        const buildRow = function(rowIdx) {
                            const tr = document.createElement('tr');
                            tr.dataset.rowIdx = String(rowIdx);
                            columns.forEach(function(col) {
                                const td = document.createElement('td');
                                let cell;
                                const colInputType = col.inputType || 'text';
                                if (colInputType === 'select') {
                                    cell = document.createElement('select');
                                    (col.options || []).forEach(function(opt) {
                                        const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : String(opt);
                                        const ol = (opt && typeof opt === 'object' && opt.label !== undefined) ? opt.label : ov;
                                        const o = document.createElement('option');
                                        o.value = ov;
                                        o.textContent = ol;
                                        cell.appendChild(o);
                                    });
                                    // New (auto-appended) rows start blank, matching the server-rendered
                                    // empty rows that the init pass blanks via cell.value = ''. Keeps a
                                    // column default from leaking in as data on otherwise-empty rows.
                                    cell.value = '';
                                } else if (colInputType === 'checkbox') {
                                    cell = document.createElement('input');
                                    cell.type = 'checkbox';
                                } else {
                                    cell = document.createElement('input');
                                    cell.type = colInputType === 'number' ? 'number' : 'text';
                                    if (col.placeholder) cell.placeholder = String(col.placeholder);
                                }
                                cell.dataset.colId = String(col.id || '');
                                td.appendChild(cell);
                                tr.appendChild(td);
                            });
                            return tr;
                        };

                        const reindexRows = function() {
                            tbodyEl.querySelectorAll('tr[data-row-idx]').forEach(function(tr, i) {
                                tr.dataset.rowIdx = String(i);
                            });
                        };

                        const adjustRows = function() {
                            const allRows = Array.from(tbodyEl.querySelectorAll('tr[data-row-idx]'));
                            let tail = allRows.length - 1;
                            while (tail >= 0 && isRowEmpty(allRows[tail])) tail--;
                            const dataCount = tail + 1;
                            const currentTotal = allRows.length;
                            let targetTotal = dataCount + emptyRows;
                            if (targetTotal > maxRows) targetTotal = maxRows;
                            if (targetTotal < emptyRows) targetTotal = emptyRows;
                            if (currentTotal > targetTotal) {
                                for (let i = currentTotal - 1; i >= targetTotal; i--) {
                                    allRows[i].remove();
                                }
                            } else if (currentTotal < targetTotal) {
                                for (let i = currentTotal; i < targetTotal; i++) {
                                    tbodyEl.appendChild(buildRow(i));
                                }
                            }
                            reindexRows();
                        };

                        const serializeRows = function() {
                            const result = [];
                            tbodyEl.querySelectorAll('tr[data-row-idx]').forEach(function(tr) {
                                if (isRowEmpty(tr)) return;
                                const rowData = {};
                                tr.querySelectorAll('[data-col-id]').forEach(function(cell) {
                                    rowData[cell.dataset.colId] = (cell.type === 'checkbox') ? cell.checked : cell.value;
                                });
                                result.push(rowData);
                            });
                            hiddenEl.value = JSON.stringify(result);
                            hiddenEl.dispatchEvent(new Event('change', { bubbles: true }));
                        };

                        // Init phase: parse JSON, grow rows, populate cells
                        let rows = [];
                        try { rows = JSON.parse(hiddenEl.value || '[]'); } catch (_) { rows = []; }
                        if (!Array.isArray(rows)) rows = [];

                        const neededRows = Math.min(rows.length + emptyRows, maxRows);
                        const existingRows = tbodyEl.querySelectorAll('tr[data-row-idx]').length;
                        for (let i = existingRows; i < neededRows; i++) {
                            tbodyEl.appendChild(buildRow(i));
                        }
                        reindexRows();

                        tbodyEl.querySelectorAll('tr[data-row-idx]').forEach(function(tr) {
                            const idx = parseInt(tr.dataset.rowIdx, 10);
                            const rowData = (rows[idx] && typeof rows[idx] === 'object') ? rows[idx] : {};
                            tr.querySelectorAll('[data-col-id]').forEach(function(cell) {
                                const colId = cell.dataset.colId;
                                const v = rowData[colId] !== undefined ? rowData[colId] : '';
                                if (cell.type === 'checkbox') cell.checked = v === true || v === 'true';
                                else cell.value = String(v);
                            });
                        });

                        // Ongoing phase: wire events
                        wrapEl.addEventListener('input', function() { adjustRows(); serializeRows(); });
                        wrapEl.addEventListener('change', function(e) {
                            if (e.target === hiddenEl) return;
                            adjustRows();
                            serializeRows();
                        });
                    } catch (_) {}
                });
                jPulse.UI.input.segment.initAll(root);
                jPulse.UI.input.initSensitiveFields(root);
            },

            /**
             * Placeholder returned by the server in place of a set sensitive value.
             * Empty string means unset. Must match ConfigModel.SENSITIVE_MASK.
             */
            SENSITIVE_MASK: '********',

            /**
             * True when a schema field is a secret: `sensitive: true` or
             * `inputType: 'password'`. `sensitive: false` is the escape hatch.
             * @param {Object} fieldDef - Schema field definition
             * @returns {boolean}
             */
            isSensitiveField: (fieldDef) => {
                if (!fieldDef || typeof fieldDef !== 'object') return false;
                if (fieldDef.sensitive === false) return false;
                if (fieldDef.sensitive === true) return true;
                const inputType = fieldDef.inputType
                    || (jPulse.UI.tabs && jPulse.UI.tabs._resolveInputType
                        ? jPulse.UI.tabs._resolveInputType(fieldDef).inputType
                        : '');
                return inputType === 'password';
            },

            /**
             * True when value is the sensitive-field mask (echoed read, must not be stored).
             * @param {*} value
             * @returns {boolean}
             */
            isSensitiveMask: (value) => {
                return value === jPulse.UI.input.SENSITIVE_MASK;
            },

            /**
             * i18n label for the sensitive-field widget. Tokens resolve at page render;
             * the English fallback is for tests that load this file raw.
             * @param {string} key - configured | notConfigured | reveal | revealFailed | showPassword | hidePassword
             * @returns {string}
             */
            _sensitiveLabel: (key) => {
                const labels = {
                    configured: '{{i18n.view.ui.input.sensitive.configured}}' || 'Configured',
                    notConfigured: '{{i18n.view.ui.input.sensitive.notConfigured}}' || 'Not configured',
                    reveal: '{{i18n.view.ui.input.sensitive.reveal}}' || 'Reveal',
                    revealFailed: '{{i18n.view.ui.input.sensitive.revealFailed}}' || 'Could not reveal this value',
                    showPassword: '{{i18n.view.ui.input.sensitive.showPassword}}' || 'Show password',
                    hidePassword: '{{i18n.view.ui.input.sensitive.hidePassword}}' || 'Hide password'
                };
                return labels[key] || key;
            },

            /**
             * Show or hide Reveal / eye buttons to match the field's current state.
             * @param {HTMLInputElement} el
             */
            _syncSensitiveButtons: (el) => {
                if (!el) return;
                const wrap = el.closest('.jp-password-field');
                if (!wrap) return;
                const revealBtn = wrap.querySelector('.jp-sensitive-reveal');
                const eyeBtn = wrap.querySelector('.jp-password-toggle');
                const isSensitive = el.dataset.jpSensitive === '1';
                const state = el.dataset.jpSensitiveState || '';
                if (isSensitive && revealBtn) {
                    if (state === 'masked') revealBtn.classList.remove('jp-hidden');
                    else revealBtn.classList.add('jp-hidden');
                }
                if (eyeBtn) {
                    if (isSensitive) {
                        const showEye = state === 'plain' || state === 'revealed' || state === 'editing';
                        if (showEye) eyeBtn.classList.remove('jp-hidden');
                        else eyeBtn.classList.add('jp-hidden');
                    }
                    if (el.type === 'text') {
                        eyeBtn.textContent = '🙈';
                        eyeBtn.title = jPulse.UI.input._sensitiveLabel('hidePassword');
                    } else {
                        eyeBtn.textContent = '👁️';
                        eyeBtn.title = jPulse.UI.input._sensitiveLabel('showPassword');
                    }
                }
            },

            /**
             * Apply a loaded or revealed value to a sensitive input without marking it dirty.
             * Mask → empty input + "Configured"; empty → "Not configured"; anything else → value.
             * @param {HTMLInputElement} el
             * @param {*} value
             * @param {{ reset?: boolean, revealed?: boolean }} [options]
             */
            _applySensitiveValue: (el, value, options) => {
                if (!el) return;
                const reset = options && options.reset;
                const revealed = options && options.revealed;
                const str = value !== undefined && value !== null ? String(value) : '';
                const isMask = jPulse.UI.input.isSensitiveMask(str);
                if (reset) {
                    el.dataset.jpSensitiveInitial = isMask ? jPulse.UI.input.SENSITIVE_MASK : str;
                    el.dataset.jpSensitiveTouched = '';
                }
                if (isMask) {
                    el.value = '';
                    el.placeholder = jPulse.UI.input._sensitiveLabel('configured');
                    el.dataset.jpSensitiveState = 'masked';
                    el.type = 'password';
                } else if (str === '') {
                    el.value = '';
                    el.placeholder = jPulse.UI.input._sensitiveLabel('notConfigured');
                    el.dataset.jpSensitiveState = revealed ? 'revealed' : 'empty';
                    el.type = revealed ? 'text' : 'password';
                } else {
                    el.value = str;
                    el.placeholder = el.dataset.jpSensitivePlaceholder || '';
                    el.dataset.jpSensitiveState = revealed ? 'revealed' : 'plain';
                    el.type = revealed ? 'text' : 'password';
                }
                jPulse.UI.input._syncSensitiveButtons(el);
            },

            /**
             * Wire reveal + show/hide for sensitive password fields in a container.
             * Reveal fetches one value and does not mark the field touched (not dirty).
             * A form may set `data-jp-secret-reveal` to a URL template with `{path}`
             * (display path, e.g. email.smtpPass) and `{field}` (last path segment).
             * @param {Element} root - Form or container
             * @param {{ revealUrl?: function, revealUrlTemplate?: string }} [options]
             */
            initSensitiveFields: (root, options) => {
                if (!root || !root.querySelectorAll) return;
                const opts = options || {};
                root.querySelectorAll('[data-jp-sensitive="1"]').forEach((el) => {
                    const state = el.dataset.jpSensitiveState || '';
                    if (el.dataset.jpSensitiveTouched === '1' || state === 'revealed' || state === 'editing') {
                        jPulse.UI.input._syncSensitiveButtons(el);
                        return;
                    }
                    const current = el.value;
                    const initial = el.dataset.jpSensitiveInitial;
                    const source = (current === '' && initial) ? initial : current;
                    jPulse.UI.input._applySensitiveValue(el, source, { reset: true });
                });
                if (root.dataset.jpSensitiveInited === '1') return;
                root.dataset.jpSensitiveInited = '1';

                root.addEventListener('input', (e) => {
                    const el = e.target && e.target.closest && e.target.closest('[data-jp-sensitive="1"]');
                    if (!el || !root.contains(el)) return;
                    el.dataset.jpSensitiveTouched = '1';
                    el.dataset.jpSensitiveState = 'editing';
                    el.placeholder = el.dataset.jpSensitivePlaceholder || '';
                    jPulse.UI.input._syncSensitiveButtons(el);
                });

                root.addEventListener('click', (e) => {
                    const from = (e.target && e.target.closest) ? e.target : (e.target && e.target.parentElement);
                    if (!from || !from.closest) return;
                    const eyeBtn = from.closest('.jp-password-toggle');
                    if (eyeBtn && root.contains(eyeBtn)) {
                        const inputId = eyeBtn.getAttribute('data-password-for');
                        const field = inputId ? document.getElementById(inputId) : null;
                        if (field) {
                            if (field.type === 'password') {
                                field.type = 'text';
                            } else {
                                field.type = 'password';
                            }
                            jPulse.UI.input._syncSensitiveButtons(field);
                        }
                        return;
                    }
                    const revealBtn = from.closest('.jp-sensitive-reveal');
                    if (!revealBtn || !root.contains(revealBtn)) return;
                    const inputId = revealBtn.getAttribute('data-password-for');
                    const el = inputId ? document.getElementById(inputId) : null;
                    if (!el || el.dataset.jpSensitive !== '1') return;
                    e.preventDefault();
                    jPulse.UI.input._revealSensitiveField(el, root, opts);
                });
            },

            /**
             * Fetch one sensitive value into the input. Does not set touched.
             * @param {HTMLInputElement} el
             * @param {Element} root
             * @param {{ revealUrl?: function, revealUrlTemplate?: string }} options
             */
            _revealSensitiveField: async (el, root, options) => {
                const path = (el.dataset.path || el.getAttribute('data-path') || '').trim();
                const field = path.split('.').pop() || path;
                const form = (el.closest && el.closest('form')) || root;
                const template = (options && options.revealUrlTemplate)
                    || (form && form.getAttribute && form.getAttribute('data-jp-secret-reveal'))
                    || '/api/1/config/_default/secret?path={path}';
                let url;
                if (options && typeof options.revealUrl === 'function') {
                    url = options.revealUrl(path, el);
                } else {
                    url = String(template)
                        .replace(/\{path\}/g, encodeURIComponent(path))
                        .replace(/\{field\}/g, encodeURIComponent(field));
                }
                if (!url) return;
                const wrap = el.closest('.jp-password-field');
                const revealBtn = wrap && wrap.querySelector('.jp-sensitive-reveal');
                if (revealBtn) {
                    revealBtn.disabled = true;
                    revealBtn.classList.add('jp-btn-loading');
                }
                try {
                    const result = await jPulse.api.get(url);
                    if (result && result.success && result.data) {
                        const value = result.data.value !== undefined && result.data.value !== null
                            ? String(result.data.value)
                            : '';
                        jPulse.UI.input._applySensitiveValue(el, value, { revealed: true });
                    } else {
                        const message = (result && result.error) || jPulse.UI.input._sensitiveLabel('revealFailed');
                        if (jPulse.UI.toast && jPulse.UI.toast.error) jPulse.UI.toast.error(message);
                    }
                } catch (err) {
                    if (jPulse.UI.toast && jPulse.UI.toast.error) {
                        jPulse.UI.toast.error(jPulse.UI.input._sensitiveLabel('revealFailed'));
                    }
                } finally {
                    if (revealBtn) {
                        revealBtn.disabled = false;
                        revealBtn.classList.remove('jp-btn-loading');
                    }
                }
            },

            /**
             * Get value from object by dotted path (e.g. 'general.roles' -> obj.general.roles).
             * @param {Object} obj - Source object
             * @param {string} path - Dotted path
             * @returns {*}
             */
            getByPath: (obj, path) => {
                if (!obj || !path || typeof path !== 'string') return undefined;
                const parts = path.trim().split('.');
                let cur = obj;
                for (let i = 0; i < parts.length; i++) {
                    if (cur == null) return undefined;
                    cur = cur[parts[i]];
                }
                return cur;
            },

            /**
             * Set value on object by dotted path (e.g. 'general.roles' -> obj.general.roles = value).
             * @param {Object} obj - Target object
             * @param {string} path - Dotted path
             * @param {*} value - Value to set
             */
            setByPath: (obj, path, value) => {
                if (!obj || !path || typeof path !== 'string') return;
                const parts = path.trim().split('.');
                let cur = obj;
                for (let i = 0; i < parts.length - 1; i++) {
                    const key = parts[i];
                    if (cur[key] == null || typeof cur[key] !== 'object') cur[key] = {};
                    cur = cur[key];
                }
                if (parts.length > 0) cur[parts[parts.length - 1]] = value;
            },

            /**
             * Set form field values from a data object. Fields with data-path are set from data by path;
             * fields with data-taginput get tagInput.formatValue(value) before setting.
             * @param {HTMLFormElement|Element} form - Form or container element
             * @param {Object} data - Data object (e.g. { general: { roles: [], adminRoles: [] } })
             */
            setAllValues: (form, data) => {
                const root = form && (form.nodeName === 'FORM' ? form : form);
                if (!root || !data || typeof data !== 'object') return;
                root.querySelectorAll('[data-path]').forEach((el) => {
                    const path = (el.dataset.path || el.getAttribute('data-path') || '').trim();
                    if (!path) return;
                    const value = jPulse.UI.input.getByPath(data, path);
                    if (el.type === 'radio') {
                        const nm = el.getAttribute('name');
                        if (nm) {
                            const safeNm = nm.replace(/"/g, '\\"');
                            const target = value !== undefined && value !== null ? String(value) : '';
                            root.querySelectorAll('input[type="radio"][name="' + safeNm + '"]').forEach((rb) => {
                                rb.checked = rb.value === target;
                            });
                        }
                        return;
                    }
                    if (el.type === 'checkbox') {
                        const nm = el.getAttribute('name') || '';
                        if (nm.endsWith('[]')) {
                            const safeNm = nm.replace(/"/g, '\\"');
                            const arr = Array.isArray(value) ? value.map(String) : (value != null ? [String(value)] : []);
                            const set = new Set(arr);
                            root.querySelectorAll('input[type="checkbox"][name="' + safeNm + '"]').forEach((cb) => {
                                cb.checked = set.has(cb.value);
                            });
                            return;
                        }
                        el.checked = value === true || value === 'true';
                        return;
                    }
                    if (el.tagName === 'SELECT') {
                        if (el.multiple && Array.isArray(value)) {
                            const set = new Set(value.map((v) => String(v)));
                            Array.from(el.options).forEach((opt) => {
                                opt.selected = set.has(opt.value);
                            });
                        } else if (typeof el._jpComboSetValue === 'function') {
                            // jpCombo: adds extra option if value is not in original list
                            el._jpComboSetValue(value !== undefined && value !== null ? String(value) : '');
                        } else {
                            el.value = value !== undefined && value !== null ? String(value) : '';
                        }
                        if (typeof el._jpSelectUpdateCaption === 'function') el._jpSelectUpdateCaption();
                        return;
                    }
                    const isTagInput = el.hasAttribute('data-taginput');
                    const displayValue = isTagInput && Array.isArray(value)
                        ? jPulse.UI.input.tagInput.formatValue(value)
                        : (value !== undefined && value !== null ? String(value) : '');
                    el.value = displayValue;
                    if (el.dataset.jpSensitive === '1') {
                        jPulse.UI.input._applySensitiveValue(el, displayValue, { reset: true });
                    }
                    if (el.hasAttribute('data-slider') && typeof el._jpSliderSetValue === 'function') {
                        el._jpSliderSetValue(displayValue);
                    }
                });
            },

            /**
             * Build a data object from form fields. Fields with data-path are read; fields with
             * data-taginput get tagInput.parseValue(el.value). Result is nested by path.
             * @param {HTMLFormElement|Element} form - Form or container element
             * @returns {Object} Data object (e.g. { general: { roles: [], adminRoles: [] } })
             */
            getAllValues: (form) => {
                const root = form && (form.nodeName === 'FORM' ? form : form);
                const result = {};
                if (!root) return result;
                root.querySelectorAll('[data-path]').forEach((el) => {
                    const path = (el.dataset.path || el.getAttribute('data-path') || '').trim();
                    if (!path) return;
                    let value;
                    if (el.type === 'radio') {
                        const nm = el.getAttribute('name');
                        if (nm) {
                            const safeNm = nm.replace(/"/g, '\\"');
                            const checked = root.querySelector('input[type="radio"][name="' + safeNm + '"]:checked');
                            value = checked ? checked.value : '';
                        } else {
                            value = '';
                        }
                    } else if (el.type === 'checkbox') {
                        const nm = el.getAttribute('name') || '';
                        if (nm.endsWith('[]')) {
                            const safeNm = nm.replace(/"/g, '\\"');
                            value = Array.from(root.querySelectorAll('input[type="checkbox"][name="' + safeNm + '"]'))
                                .filter((cb) => cb.checked).map((cb) => cb.value);
                        } else {
                            value = el.checked;
                        }
                    } else if (el.tagName === 'SELECT' && el.multiple) {
                        value = Array.from(el.selectedOptions).map((o) => o.value);
                    } else if (el.hasAttribute('data-taginput')) {
                        value = jPulse.UI.input.tagInput.parseValue(el.value);
                    } else {
                        value = el.value;
                    }
                    jPulse.UI.input.setByPath(result, path, value);
                });
                return result;
            },

            /**
             * Walk schema and collect (path, fieldDef) for every leaf field.
             * @param {Object} block - Schema block (e.g. schema.data or nested block)
             * @param {string} prefix - Dotted path prefix (e.g. 'general', 'manifest.license')
             * @param {string} [context] - 'view' (form render: skip scope ['model'] only) or 'data' (getFormData/setFormData: skip scope ['view'] only); omit = include all
             * @returns {Array<{path: string, fieldDef: Object}>}
             */
            _walkSchemaFields: (block, prefix, context) => {
                const out = [];
                if (!block || typeof block !== 'object') return out;
                for (const [k, v] of Object.entries(block)) {
                    if (k === '_meta') continue;
                    const path = prefix ? prefix + '.' + k : k;
                    if (v && typeof v === 'object' && (v.type !== undefined || v.inputType !== undefined)) {
                        if (context === 'view' && v.scope && Array.isArray(v.scope) && !v.scope.includes('view')) continue;
                        if (context === 'data' && v.scope && Array.isArray(v.scope) && !v.scope.includes('model')) continue;
                        // Display-only types have no backing form input; skip in data context.
                        if (context === 'data' && (v.inputType === 'help' || v.inputType === 'separator' || v.inputType === 'button')) continue;
                        out.push({ path, fieldDef: v });
                    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
                        out.push(...jPulse.UI.input._walkSchemaFields(v, path, context));
                    }
                }
                return out;
            },

            /**
             * Set form from data using schema: apply defaults and normalize, then setAllValues.
             * Use when you have a complete schema (e.g. from API with includeSchema). One-line populate.
             * @param {HTMLFormElement|Element} form - Form or container element
             * @param {Object} data - Data object (e.g. config.data)
             * @param {Object} schema - Schema with schema.data (complete; no framework/extension distinction)
             */
            setFormData: (form, data, schema) => {
                if (!form || !schema || !schema.data) {
                    if (form && data && typeof data === 'object') jPulse.UI.input.setAllValues(form, data);
                    return;
                }
                const fields = jPulse.UI.input._walkSchemaFields(schema.data, '', 'data');
                const result = {};
                for (const { path, fieldDef } of fields) {
                    let value = jPulse.UI.input.getByPath(data, path);
                    if (value === undefined) value = fieldDef.default;
                    if (fieldDef.normalize === 'lowercase') {
                        if (Array.isArray(value)) value = (value || []).map((v) => String(v).trim().toLowerCase()).filter(Boolean);
                        else if (typeof value === 'string') value = value.trim().toLowerCase();
                    }
                    if (fieldDef.inputType === 'fieldGrid') {
                        if (typeof value !== 'string') {
                            const arr = Array.isArray(value) ? value : [];
                            const maxRowsCount = Math.max(1, parseInt(fieldDef.maxRows, 10) || 16);
                            value = JSON.stringify(arr.slice(0, maxRowsCount));
                        }
                    }
                    if (fieldDef.inputType === 'custom' && typeof value !== 'string') {
                        // W-194: serialize the opaque value into the hidden proxy field;
                        // the post-render pipeline hands the *parsed* value to the renderer.
                        value = JSON.stringify(value !== undefined ? value : null);
                    }
                    jPulse.UI.input.setByPath(result, path, value);
                }
                jPulse.UI.input.setAllValues(form, result);
            },

            /**
             * Get data from form using schema: getAllValues, then coerce by schema.type and apply normalize.
             * Use when you have a complete schema. Returns { data: result } for API payload.
             *
             * W-189: hidden fields (wrappers with `.jp-schema-field-hidden` from `showWhen`) still
             * have their values serialized into the result. The browser's native required-validation
             * is automatically skipped because `_setFieldVisibility` removes the `required` attribute
             * (cached on `data-jp-required-cache`) when the wrapper is hidden. Site code may ignore
             * stale values, or use them when the watched field flips back.
             * @param {HTMLFormElement|Element} form - Form or container element
             * @param {Object} schema - Schema with schema.data (complete)
             * @returns {Object} { data: Object } suitable for API (e.g. config update)
             */
            getFormData: (form, schema) => {
                const raw = jPulse.UI.input.getAllValues(form);
                if (!schema || !schema.data) return { data: raw };
                const fields = jPulse.UI.input._walkSchemaFields(schema.data, '', 'data');
                const result = {};
                for (const { path, fieldDef } of fields) {
                    if (jPulse.UI.input.isSensitiveField(fieldDef)) {
                        const safe = path.replace(/"/g, '\\"');
                        const el = form.querySelector('[data-path="' + safe + '"]');
                        if (el && el.dataset.jpSensitive === '1' && el.dataset.jpSensitiveTouched !== '1') {
                            const initial = el.dataset.jpSensitiveInitial || '';
                            if (jPulse.UI.input.isSensitiveMask(initial) || initial === '') {
                                continue;
                            }
                        }
                    }
                    let value = jPulse.UI.input.getByPath(raw, path);
                    if (fieldDef.type === 'number') {
                        const n = parseInt(value, 10);
                        value = isNaN(n) ? (fieldDef.default !== undefined ? fieldDef.default : 0) : n;
                    } else if (fieldDef.type === 'boolean') {
                        value = value === true || value === 'true';
                    }
                    if (fieldDef.normalize === 'lowercase') {
                        if (Array.isArray(value)) value = (value || []).map((v) => String(v).trim().toLowerCase()).filter(Boolean);
                        else if (typeof value === 'string') value = value.trim().toLowerCase();
                    }
                    if (fieldDef.inputType === 'fieldGrid') {
                        if (typeof value === 'string') {
                            try { value = JSON.parse(value); } catch (_) { value = []; }
                        }
                        if (!Array.isArray(value)) value = [];
                    }
                    if (fieldDef.inputType === 'custom' && typeof value === 'string') {
                        // W-194: parse the hidden proxy field's JSON back to the plugin's opaque value.
                        try { value = JSON.parse(value); } catch (_) { value = fieldDef.default !== undefined ? fieldDef.default : null; }
                    }
                    jPulse.UI.input.setByPath(result, path, value);
                }
                return { data: result };
            },

            tagInput: {
                /**
                 * Parse comma/newline-separated string to array (split, trim, filter empty, dedupe, sort).
                 * @param {string} str - Value string
                 * @returns {string[]}
                 */
                parseValue: (str) => {
                    if (!str || typeof str !== 'string') return [];
                    const parts = str.split(/[\n\r,]+/).map(s => s.trim()).filter(Boolean);
                    const unique = [...new Set(parts)];
                    return unique.sort();
                },

                /**
                 * Format array to comma-space string (sort, then join).
                 * @param {string[]} arr - Array of tag strings
                 * @returns {string}
                 */
                formatValue: (arr) => {
                    if (!Array.isArray(arr)) return '';
                    const sorted = [...arr].filter(Boolean).sort();
                    return sorted.join(', ');
                },

                /**
                 * Enhance an input to behave as tag input (type + Enter -> tag, x to remove). Element remains value store.
                 * @param {string|Element} selectorOrElement - Input element or selector
                 */
                init: (selectorOrElement) => {
                    const el = typeof selectorOrElement === 'string'
                        ? document.querySelector(selectorOrElement)
                        : selectorOrElement;
                    if (!el || el.tagName !== 'INPUT') return;
                    if (el.dataset.taginputInited) return;
                    el.dataset.taginputInited = '1';

                    const maxChars = Number('{{appConfig.view.jPulse.UI.input.tagInput.maxChars}}') || 32;
                    const patternAttr = (el.dataset.pattern || el.getAttribute('data-pattern') || '').trim();
                    let allowedRe = null;
                    if (patternAttr) {
                        try {
                            allowedRe = new RegExp('^' + patternAttr + '$');
                        } catch (_) {
                            allowedRe = null;
                        }
                    }

                    // Real-time character filter: data-pattern (HTML pattern syntax, anchored per-char)
                    const filterChars = (str) => {
                        if (!str || typeof str !== 'string') return '';
                        if (!allowedRe) return str;
                        return str.split('').filter(c => allowedRe.test(c)).join('');
                    };

                    const parseDisplay = (str) => {
                        if (!str || typeof str !== 'string') return [];
                        return str.split(/[\n\r,]+/).map(s => s.trim()).filter(Boolean);
                    };

                    let tags = parseDisplay(el.value);

                    const wrap = document.createElement('div');
                    wrap.className = 'jp-taginput-wrap';
                    wrap.setAttribute('data-taginput-wrapper', '1');
                    el.parentNode.insertBefore(wrap, el);
                    wrap.appendChild(el);
                    el.classList.add('jp-taginput-value');
                    el.setAttribute('aria-hidden', 'true');
                    el.setAttribute('autocomplete', 'off');
                    el.tabIndex = -1;

                    const typingInput = document.createElement('input');
                    typingInput.type = 'text';
                    // Do not copy jp-edit-field: only the hidden el is the value store for snapshot/getFormData
                    typingInput.className = (el.className || '').replace(/\s*jp-taginput-value\s*/g, '').replace(/\s*jp-edit-field\s*/g, ' ').trim();
                    if (el.placeholder) typingInput.placeholder = el.placeholder;
                    typingInput.setAttribute('data-taginput-typing', '1');
                    typingInput.setAttribute('autocomplete', 'off');
                    typingInput.setAttribute('data-lpignore', 'true');
                    typingInput.setAttribute('data-1p-ignore', 'true');
                    typingInput.maxLength = maxChars;

                    // Filter by preventing invalid keys (keypress) and filtering paste only; never overwrite value on normal key input (fixes every-second-key lost)
                    if (allowedRe) {
                        typingInput.addEventListener('keypress', (e) => {
                            if (e.key && e.key.length === 1 && !allowedRe.test(e.key)) {
                                e.preventDefault();
                            }
                        });
                        typingInput.addEventListener('paste', () => {
                            setTimeout(() => {
                                const val = typingInput.value;
                                const filtered = filterChars(val);
                                if (filtered !== val) {
                                    const start = typingInput.selectionStart;
                                    const newStart = filterChars(val.slice(0, start)).length;
                                    typingInput.value = filtered;
                                    typingInput.setSelectionRange(newStart, newStart);
                                }
                            }, 0);
                        });
                    }

                    const renderTags = () => {
                        const existing = wrap.querySelectorAll('.jp-taginput-tag');
                        existing.forEach(n => n.remove());
                        tags.forEach((text) => {
                            const tag = document.createElement('span');
                            tag.className = 'jp-taginput-tag';
                            tag.setAttribute('data-taginput-tag', '1');
                            const label = document.createElement('span');
                            label.className = 'jp-taginput-tag-label';
                            label.textContent = text;
                            const remove = document.createElement('button');
                            remove.type = 'button';
                            remove.className = 'jp-taginput-tag-remove';
                            remove.setAttribute('aria-label', 'Remove');
                            remove.textContent = '\u00D7';
                            remove.addEventListener('click', () => {
                                tags = tags.filter(t => t !== text);
                                renderTags();
                                el.value = tags.join(', ');
                                el.dispatchEvent(new Event('input', { bubbles: true }));
                            });
                            tag.appendChild(label);
                            tag.appendChild(remove);
                            wrap.insertBefore(tag, typingInput);
                        });
                    };

                    const syncValue = () => {
                        el.value = tags.join(', ');
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                    };

                    /**
                     * Add one tag from raw typing (trim, pattern filter, maxChars, dedupe). Clears typing input.
                     * Exposed for tagInput.setSuggestions() and tests.
                     * @param {string} raw - Raw string (e.g. typing buffer or suggestion label)
                     */
                    const addTag = (raw) => {
                        let t = (raw || '').trim();
                        if (allowedRe) t = filterChars(t);
                        if (!t) return;
                        const tag = t.length > maxChars ? t.slice(0, maxChars) : t;
                        if (tags.indexOf(tag) === -1) tags.push(tag);
                        typingInput.value = '';
                        renderTags();
                        syncValue();
                    };
                    el._tagInputAddTag = addTag;

                    typingInput.addEventListener('keydown', (e) => {
                        if (e.key !== 'Enter') return;
                        let raw = (typingInput.value || '').trim();
                        if (allowedRe) raw = filterChars(raw);
                        if (!raw) return;
                        e.preventDefault();
                        addTag(typingInput.value);
                    });

                    wrap.appendChild(typingInput);
                    el.addEventListener('focus', () => typingInput.focus());
                    wrap.addEventListener('click', (e) => {
                        if (e.target === wrap || e.target.closest('.jp-taginput-tag')) {
                            typingInput.focus();
                        }
                    });
                    renderTags();
                    el.value = tags.join(', ');
                },

                /**
                 * Attach or replace a suggestion pool on an initialized tagInput; dropdown is body-portal (W-178).
                 * Call after init() / initAll(). Pass null or [] to remove suggestions and teardown listeners.
                 * Optional: data-suggest-min on the value input (default 2) — min trimmed chars before input-filtered list opens.
                 * While open: wrap has data-suggest-open="1" for dialog key handlers.
                 * @param {string|Element} selectorOrElement - Value store input (same as init)
                 * @param {string[]|null} [suggestions] - Pool of tag strings, or null/[] to clear
                 */
                setSuggestions: (selectorOrElement, suggestions) => {
                    const el = typeof selectorOrElement === 'string'
                        ? document.querySelector(selectorOrElement)
                        : selectorOrElement;
                    if (!el || el.tagName !== 'INPUT' || !el.dataset.taginputInited) return;

                    const wrap = el.closest('.jp-taginput-wrap');
                    const typingInput = wrap && wrap.querySelector('[data-taginput-typing]');
                    const addTag = el._tagInputAddTag;
                    if (!wrap || !typingInput || typeof addTag !== 'function') return;

                    const clearPool = !suggestions || !Array.isArray(suggestions) || suggestions.length === 0;
                    if (clearPool) {
                        if (typeof wrap._tagInputSuggestTeardown === 'function') {
                            wrap._tagInputSuggestTeardown();
                        }
                        return;
                    }

                    const poolNormalized = [...new Set(suggestions.map((s) => String(s).trim()).filter(Boolean))];
                    wrap._tagInputSuggestPool = poolNormalized;

                    if (wrap._tagInputSuggestInited) {
                        const dd = wrap._tagInputSuggestDropdown;
                        if (dd && dd.classList.contains('jp-taginput-suggest-open')) {
                            typingInput.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                        return;
                    }

                    wrap._tagInputSuggestInited = true;

                    const dropdown = document.createElement('div');
                    dropdown.className = 'jp-taginput-suggest-dropdown jp-taginput-suggest-dropdown-portal';
                    dropdown.setAttribute('data-taginput-suggest', '1');
                    dropdown.setAttribute('role', 'listbox');
                    document.body.appendChild(dropdown);
                    wrap._tagInputSuggestDropdown = dropdown;

                    let highlightIdx = -1;

                    const getAdded = () => new Set(jPulse.UI.input.tagInput.parseValue(el.value || ''));

                    const getPoolFilteredByInput = () => {
                        const added = getAdded();
                        const base = wrap._tagInputSuggestPool.filter((s) => !added.has(s));
                        const typed = (typingInput.value || '').trim().toLowerCase();
                        const min = Number(el.dataset.suggestMin) || 2;
                        if (typed.length < min) return [];
                        return base.filter((s) => s.toLowerCase().includes(typed));
                    };

                    const getPoolFullMinusAdded = () => {
                        const added = getAdded();
                        return wrap._tagInputSuggestPool.filter((s) => !added.has(s));
                    };

                    const positionDropdown = () => {
                        const rect = wrap.getBoundingClientRect();
                        const zIndex = jPulse.UI._menuZIndex(wrap);
                        dropdown.style.position = 'fixed';
                        dropdown.style.left = rect.left + 'px';
                        dropdown.style.width = Math.max(rect.width, 120) + 'px';
                        dropdown.style.zIndex = String(zIndex);
                        const spaceBelow = window.innerHeight - rect.bottom;
                        const spaceAbove = rect.top;
                        const minSpace = 200;
                        const openUp = spaceBelow < minSpace && spaceAbove > spaceBelow;
                        dropdown.classList.toggle('jp-taginput-suggest-open-up', openUp);
                        if (openUp) {
                            dropdown.style.top = 'auto';
                            dropdown.style.bottom = (window.innerHeight - rect.top + 2) + 'px';
                        } else {
                            dropdown.style.bottom = 'auto';
                            dropdown.style.top = (rect.bottom + 2) + 'px';
                        }
                    };

                    const buildList = (items) => {
                        dropdown.innerHTML = '';
                        items.forEach((text) => {
                            const item = document.createElement('div');
                            item.className = 'jp-taginput-suggest-item';
                            item.setAttribute('role', 'option');
                            item.textContent = text;
                            item.addEventListener('mousedown', (e) => {
                                e.preventDefault();
                                addTag(text);
                                closeDropdown();
                            });
                            dropdown.appendChild(item);
                        });
                    };

                    const updateHighlight = () => {
                        const children = Array.from(dropdown.children);
                        children.forEach((child, i) => {
                            child.classList.toggle('jp-taginput-suggest-item-highlighted', i === highlightIdx);
                        });
                        const hi = children[highlightIdx];
                        if (hi && typeof hi.scrollIntoView === 'function') {
                            hi.scrollIntoView({ block: 'nearest' });
                        }
                    };

                    const closeDropdown = () => {
                        dropdown.classList.remove('jp-taginput-suggest-open', 'jp-taginput-suggest-open-up');
                        dropdown.innerHTML = '';
                        highlightIdx = -1;
                        wrap.removeAttribute('data-suggest-open');
                    };

                    const isOpen = () => dropdown.classList.contains('jp-taginput-suggest-open');

                    const openDropdown = (items) => {
                        if (!items.length) {
                            closeDropdown();
                            return;
                        }
                        buildList(items);
                        highlightIdx = -1;
                        positionDropdown();
                        dropdown.classList.add('jp-taginput-suggest-open');
                        wrap.setAttribute('data-suggest-open', '1');
                        updateHighlight();
                    };

                    const openDropdownHighlightFirst = (items) => {
                        if (!items.length) {
                            closeDropdown();
                            return;
                        }
                        buildList(items);
                        highlightIdx = 0;
                        positionDropdown();
                        dropdown.classList.add('jp-taginput-suggest-open');
                        wrap.setAttribute('data-suggest-open', '1');
                        updateHighlight();
                    };

                    const onInput = () => {
                        const items = getPoolFilteredByInput();
                        if (items.length) {
                            openDropdown(items);
                        } else {
                            closeDropdown();
                        }
                    };

                    const onKeydown = (e) => {
                        const open = isOpen();
                        const n = dropdown.children.length;

                        if (e.key === 'ArrowDown') {
                            const full = getPoolFullMinusAdded();
                            if (!open && full.length) {
                                e.preventDefault();
                                e.stopImmediatePropagation();
                                openDropdownHighlightFirst(full);
                                return;
                            }
                            if (open && n) {
                                e.preventDefault();
                                e.stopImmediatePropagation();
                                highlightIdx = highlightIdx < 0 ? 0 : (highlightIdx + 1) % n;
                                updateHighlight();
                            }
                            return;
                        }

                        if (e.key === 'ArrowUp' && open && n) {
                            e.preventDefault();
                            e.stopImmediatePropagation();
                            highlightIdx = highlightIdx <= 0 ? n - 1 : highlightIdx - 1;
                            updateHighlight();
                            return;
                        }

                        if (e.key === 'Enter' && open && highlightIdx >= 0) {
                            const hi = dropdown.children[highlightIdx];
                            if (hi) {
                                e.preventDefault();
                                e.stopImmediatePropagation();
                                addTag(hi.textContent || '');
                                closeDropdown();
                            }
                            return;
                        }

                        if (e.key === 'Escape' && open) {
                            e.preventDefault();
                            e.stopImmediatePropagation();
                            closeDropdown();
                            return;
                        }
                    };

                    let blurTimer = null;
                    const onBlur = () => {
                        blurTimer = setTimeout(() => {
                            blurTimer = null;
                            if (document.activeElement === typingInput) return;
                            closeDropdown();
                        }, 150);
                    };

                    const onFocusTyping = () => {
                        if (blurTimer) {
                            clearTimeout(blurTimer);
                            blurTimer = null;
                        }
                    };

                    const onScrollOrResize = () => {
                        if (isOpen()) positionDropdown();
                    };

                    typingInput.addEventListener('input', onInput);
                    typingInput.addEventListener('keydown', onKeydown, true);
                    typingInput.addEventListener('blur', onBlur);
                    typingInput.addEventListener('focus', onFocusTyping);
                    window.addEventListener('scroll', onScrollOrResize, true);
                    window.addEventListener('resize', onScrollOrResize);

                    wrap._tagInputSuggestTeardown = () => {
                        typingInput.removeEventListener('input', onInput);
                        typingInput.removeEventListener('keydown', onKeydown, true);
                        typingInput.removeEventListener('blur', onBlur);
                        typingInput.removeEventListener('focus', onFocusTyping);
                        window.removeEventListener('scroll', onScrollOrResize, true);
                        window.removeEventListener('resize', onScrollOrResize);
                        closeDropdown();
                        if (dropdown.parentNode) dropdown.parentNode.removeChild(dropdown);
                        delete wrap._tagInputSuggestDropdown;
                        delete wrap._tagInputSuggestPool;
                        delete wrap._tagInputSuggestInited;
                        delete wrap._tagInputSuggestTeardown;
                    };
                }
            },

            jpSelect: {
                /**
                 * Enhance a native <select> (single or multiple) with dropdown UI, optional search, select all/clear all.
                 * Native select remains in DOM and is the value source for setAllValues/getAllValues.
                 * @param {string|Element} selectorOrElement - Select element or selector
                 * @param {Object} [options] - search, searchPlaceholder, selectAll, placeholder, captionFormatSome, captionFormatAll, onOptionPreview
                 */
                init: (selectorOrElement, options = {}) => {
                    const sel = typeof selectorOrElement === 'string'
                        ? document.querySelector(selectorOrElement)
                        : selectorOrElement;
                    if (!sel || sel.tagName !== 'SELECT') return;
                    if (sel.dataset.jpselectInited) return;
                    sel.dataset.jpselectInited = '1';

                    const multi = sel.multiple;
                    const defaults = {
                        search: false,
                        searchPlaceholder: '{{i18n.view.ui.input.jpSelect.searchPlaceholder}}' || 'Search…',
                        selectAll: false,
                        placeholder: (sel.getAttribute('placeholder') || '{{i18n.view.ui.input.jpSelect.placeholder}}' || '').trim(),
                        captionFormatSome: '{{i18n.view.ui.input.jpSelect.captionFormatSome}}' || '%NUM% selected',
                        captionFormatAll: '{{i18n.view.ui.input.jpSelect.captionFormatAll}}' || 'All selected',
                        separator: '{{i18n.view.ui.input.jpSelect.separator}}' || ', ',
                        minDropdownWidth: 0
                    };
                    const opts = { ...defaults, ...options };

                    const wrap = document.createElement('div');
                    wrap.className = 'jp-jpselect-wrap';
                    wrap.setAttribute('data-jpselect-wrapper', '1');
                    sel.parentNode.insertBefore(wrap, sel);
                    wrap.appendChild(sel);
                    sel.classList.add('jp-jpselect-native');
                    sel.setAttribute('aria-hidden', 'true');
                    sel.tabIndex = -1;

                    const trigger = document.createElement('button');
                    trigger.type = 'button';
                    trigger.className = 'jp-jpselect-trigger jp-form-input jp-edit-field';
                    trigger.setAttribute('data-jpselect-trigger', '1');
                    trigger.setAttribute('aria-haspopup', 'listbox');
                    trigger.setAttribute('aria-expanded', 'false');
                    if (sel.id) trigger.setAttribute('aria-labelledby', sel.id);
                    wrap.appendChild(trigger);

                    const dropdown = document.createElement('div');
                    dropdown.className = 'jp-jpselect-dropdown jp-jpselect-dropdown-portal';
                    dropdown.setAttribute('data-jpselect-dropdown', '1');
                    dropdown.setAttribute('role', 'listbox');
                    dropdown.setAttribute('aria-multiselectable', multi ? 'true' : 'false');
                    document.body.appendChild(dropdown);
                    wrap._jpSelectDropdown = dropdown;

                    let searchInput = null;
                    let listEl = null;
                    let selectAllBtn = null;
                    let highlightedIndex = -1;

                    const getSelectedValues = () => Array.from(sel.selectedOptions).map((o) => o.value);
                    const getOptionLabels = () => Array.from(sel.options).map((o) => ({ value: o.value, label: o.textContent.trim() }));

                    const updateCaption = () => {
                        const values = getSelectedValues();
                        const labels = getOptionLabels();
                        const count = values.length;
                        if (count === 0) {
                            trigger.textContent = opts.placeholder || '';
                        } else if (multi) {
                            const total = sel.options.length;
                            const sep = opts.separator || ', ';
                            const commaList = values.map((v) => (labels.find((l) => l.value === v) || {}).label).filter(Boolean).join(sep);
                            const availableWidth = trigger.clientWidth - 45;
                            let useShortCaption = commaList.length === 0;
                            if (!useShortCaption && availableWidth > 0) {
                                const style = trigger.ownerDocument.defaultView.getComputedStyle(trigger);
                                const clone = trigger.ownerDocument.createElement('span');
                                clone.style.cssText = 'position:absolute;left:-9999px;visibility:hidden;white-space:nowrap;font:' + style.font + ';';
                                clone.textContent = commaList;
                                trigger.ownerDocument.body.appendChild(clone);
                                useShortCaption = clone.offsetWidth > availableWidth;
                                trigger.ownerDocument.body.removeChild(clone);
                            }
                            if (useShortCaption) {
                                if (count === total) {
                                    trigger.textContent = opts.captionFormatAll.replace('%NUM%', String(count));
                                } else {
                                    trigger.textContent = opts.captionFormatSome.replace('%NUM%', String(count));
                                }
                            } else {
                                trigger.textContent = commaList;
                            }
                        } else {
                            const opt = sel.options[sel.selectedIndex];
                            trigger.textContent = opt ? opt.textContent.trim() : opts.placeholder;
                        }
                    };

                    sel._jpSelectUpdateCaption = updateCaption;

                    const buildList = (filterText) => {
                        const items = getOptionLabels();
                        const lower = (filterText || '').trim().toLowerCase();
                        const filtered = lower
                            ? items.filter((i) => i.label.toLowerCase().includes(lower))
                            : items;
                        listEl.innerHTML = '';
                        filtered.forEach((item) => {
                            const selected = getSelectedValues().indexOf(item.value) !== -1;
                            const div = document.createElement('div');
                            div.className = 'jp-jpselect-option' + (selected ? ' jp-jpselect-option-selected' : '');
                            div.setAttribute('data-value', item.value);
                            div.setAttribute('role', 'option');
                            div.setAttribute('aria-selected', selected ? 'true' : 'false');
                            if (multi) {
                                const cb = document.createElement('input');
                                cb.type = 'checkbox';
                                cb.checked = selected;
                                cb.setAttribute('aria-hidden', 'true');
                                div.appendChild(cb);
                            }
                            const label = document.createElement('span');
                            label.className = 'jp-jpselect-option-label';
                            label.textContent = item.label;
                            div.appendChild(label);
                            // mousedown, not click: a touch on an option blurs the search
                            // input first, and that focusout used to hide the list before click.
                            div.addEventListener('mousedown', (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                chooseOption(div);
                            });
                            listEl.appendChild(div);
                        });
                        highlightedIndex = Math.max(-1, Math.min(highlightedIndex, listEl.children.length - 1));
                        updateHighlight();
                    };

                    const getOptionAt = (idx) => listEl && idx >= 0 && idx < listEl.children.length ? listEl.children[idx] : null;

                    const updateHighlight = () => {
                        const opts_list = listEl ? Array.from(listEl.querySelectorAll('.jp-jpselect-option')) : [];
                        opts_list.forEach((opt, i) => {
                            opt.classList.toggle('jp-jpselect-option-highlighted', i === highlightedIndex);
                        });
                        if (typeof opts.onOptionPreview === 'function' && opts_list[highlightedIndex]) {
                            const opt = opts_list[highlightedIndex];
                            const value = opt.getAttribute('data-value');
                            const labelEl = opt.querySelector('.jp-jpselect-option-label');
                            const label = labelEl ? labelEl.textContent.trim() : '';
                            opts.onOptionPreview(value, label);
                        }
                    };

                    const scrollOptionIntoView = (idx) => {
                        const opt = getOptionAt(idx);
                        if (opt) opt.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                    };

                    const chooseOption = (div) => {
                        if (!div) return;
                        const value = div.getAttribute('data-value');
                        if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                        const opt = Array.from(sel.options).find((o) => o.value === value);
                        if (!opt) return;
                        if (multi) {
                            opt.selected = !opt.selected;
                            div.classList.toggle('jp-jpselect-option-selected', opt.selected);
                            div.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
                            const c = div.querySelector('input[type="checkbox"]');
                            if (c) c.checked = opt.selected;
                            updateSelectAllButton();
                        } else {
                            sel.selectedIndex = Array.from(sel.options).indexOf(opt);
                            updateCaption();
                            closeDropdown();
                        }
                        updateCaption();
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                    };

                    const selectHighlightedOption = () => {
                        chooseOption(getOptionAt(highlightedIndex));
                    };

                    const updateSelectAllButton = () => {
                        if (!selectAllBtn || !multi) return;
                        const total = sel.options.length;
                        const count = getSelectedValues().length;
                        if (count === total) {
                            selectAllBtn.textContent = '{{i18n.view.ui.input.jpSelect.clearAll}}' || 'Clear all';
                            selectAllBtn.dataset.jpselectAction = 'clearAll';
                        } else {
                            selectAllBtn.textContent = '{{i18n.view.ui.input.jpSelect.selectAll}}' || 'Select all';
                            selectAllBtn.dataset.jpselectAction = 'selectAll';
                        }
                    };

                    const openDropdown = () => {
                        if (dropdown.classList.contains('jp-jpselect-open')) return;
                        // Close any other open jpSelect dropdown so only one is open at a time
                        document.querySelectorAll('.jp-jpselect-dropdown.jp-jpselect-open').forEach((el) => {
                            if (el === dropdown) return;
                            el.classList.remove('jp-jpselect-open');
                            const otherWrap = el.closest('.jp-jpselect-wrap');
                            if (otherWrap) {
                                const otherTrigger = otherWrap.querySelector('[data-jpselect-trigger="1"]');
                                if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
                            }
                        });
                        // Position dropdown in viewport (W-173: always in body).
                        // Offset 40 of the layer that opened it.
                        const triggerRect = trigger.getBoundingClientRect();
                        const dropdownZIndex = jPulse.UI._menuZIndex(wrap);
                        const dropdownWidth = Math.max(triggerRect.width, Number(opts.minDropdownWidth) || 0);
                        let dropdownLeft = triggerRect.left;
                        if (dropdownLeft + dropdownWidth > window.innerWidth - 8) {
                            dropdownLeft = Math.max(8, window.innerWidth - 8 - dropdownWidth);
                        }
                        dropdown.style.position = 'fixed';
                        dropdown.style.left = dropdownLeft + 'px';
                        dropdown.style.width = dropdownWidth + 'px';
                        dropdown.style.zIndex = String(dropdownZIndex);
                        const spaceBelow = window.innerHeight - triggerRect.bottom;
                        const spaceAbove = triggerRect.top;
                        const minSpace = 200;
                        const openUp = spaceBelow < minSpace && spaceAbove > spaceBelow;
                        dropdown.classList.toggle('jp-jpselect-dropdown-open-up', openUp);
                        if (openUp) {
                            dropdown.style.top = 'auto';
                            dropdown.style.bottom = (window.innerHeight - triggerRect.top + 2) + 'px';
                        } else {
                            dropdown.style.bottom = 'auto';
                            dropdown.style.top = (triggerRect.bottom + 2) + 'px';
                        }
                        dropdown.classList.add('jp-jpselect-open');
                        trigger.setAttribute('aria-expanded', 'true');
                        buildList(searchInput ? searchInput.value : '');
                        updateSelectAllButton();
                        highlightedIndex = listEl.children.length > 0 ? 0 : -1;
                        updateHighlight();
                        if (searchInput) {
                            searchInput.value = '';
                            searchInput.focus();
                        } else {
                            listEl.focus();
                        }
                    };

                    const closeDropdown = () => {
                        if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                        highlightedIndex = -1;
                        dropdown.classList.remove('jp-jpselect-open', 'jp-jpselect-dropdown-open-up');
                        trigger.setAttribute('aria-expanded', 'false');
                    };

                    if (opts.search) {
                        searchInput = document.createElement('input');
                        searchInput.type = 'text';
                        searchInput.className = 'jp-jpselect-search';
                        searchInput.placeholder = opts.searchPlaceholder;
                        searchInput.setAttribute('data-jpselect-search', '1');
                        searchInput.setAttribute('aria-label', opts.searchPlaceholder);
                        dropdown.appendChild(searchInput);
                        searchInput.addEventListener('input', () => buildList(searchInput.value));
                        searchInput.addEventListener('keydown', (e) => {
                            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                e.preventDefault();
                                e.stopPropagation();
                                highlightedIndex = listEl.children.length > 0 ? (e.key === 'ArrowDown' ? 0 : listEl.children.length - 1) : -1;
                                updateHighlight();
                                scrollOptionIntoView(highlightedIndex);
                                listEl.focus();
                            } else {
                                e.stopPropagation();
                            }
                        });
                    }

                    if (multi && opts.selectAll) {
                        selectAllBtn = document.createElement('button');
                        selectAllBtn.type = 'button';
                        selectAllBtn.className = 'jp-jpselect-select-all';
                        selectAllBtn.setAttribute('data-jpselect-select-all', '1');
                        dropdown.appendChild(selectAllBtn);
                        updateSelectAllButton();
                        selectAllBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const action = selectAllBtn.dataset.jpselectAction;
                            if (action === 'clearAll') {
                                Array.from(sel.options).forEach((o) => { o.selected = false; });
                            } else {
                                Array.from(sel.options).forEach((o) => { o.selected = true; });
                            }
                            buildList(searchInput ? searchInput.value : '');
                            updateSelectAllButton();
                            updateCaption();
                            sel.dispatchEvent(new Event('change', { bubbles: true }));
                        });
                    }

                    listEl = document.createElement('div');
                    listEl.className = 'jp-jpselect-list';
                    listEl.setAttribute('data-jpselect-list', '1');
                    listEl.setAttribute('tabindex', '0');
                    dropdown.appendChild(listEl);

                    listEl.addEventListener('focus', () => {
                        if (highlightedIndex === -1 && listEl.children.length > 0) {
                            highlightedIndex = 0;
                            updateHighlight();
                        }
                    });

                    listEl.addEventListener('keydown', (e) => {
                        const opts_list = Array.from(listEl.querySelectorAll('.jp-jpselect-option'));
                        const n = opts_list.length;
                        if (n === 0) return;
                        if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            highlightedIndex = (highlightedIndex + 1) % n;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            highlightedIndex = highlightedIndex <= 0 ? n - 1 : highlightedIndex - 1;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'Home') {
                            e.preventDefault();
                            highlightedIndex = 0;
                            updateHighlight();
                            scrollOptionIntoView(0);
                        } else if (e.key === 'End') {
                            e.preventDefault();
                            highlightedIndex = n - 1;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectHighlightedOption();
                        } else if (e.key === 'Escape') {
                            e.preventDefault();
                            closeDropdown();
                            trigger.focus();
                        } else if (e.key === 'Tab') {
                            closeDropdown();
                        }
                    });

                    listEl.addEventListener('mouseover', (e) => {
                        const opt = e.target.closest('.jp-jpselect-option');
                        if (opt) {
                            const opts_list = Array.from(listEl.querySelectorAll('.jp-jpselect-option'));
                            highlightedIndex = opts_list.indexOf(opt);
                            updateHighlight();
                            if (typeof opts.onOptionPreview === 'function') {
                                const value = opt.getAttribute('data-value');
                                const labelEl = opt.querySelector('.jp-jpselect-option-label');
                                const label = labelEl ? labelEl.textContent.trim() : '';
                                opts.onOptionPreview(value, label);
                            }
                        }
                    });
                    listEl.addEventListener('mouseleave', () => {
                        if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                    });

                    trigger.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                        else openDropdown();
                    });

                    document.addEventListener('click', (e) => {
                        if (!wrap.contains(e.target) && !dropdown.contains(e.target)) closeDropdown();
                    });

                    document.addEventListener('mousedown', (e) => {
                        if (dropdown.classList.contains('jp-jpselect-open') && !wrap.contains(e.target) && !dropdown.contains(e.target)) {
                            closeDropdown();
                        }
                    });

                    window.addEventListener('scroll', () => {
                        if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                    }, { passive: true });

                    const closeOnFocusLoss = (e) => {
                        const next = e.relatedTarget;
                        if (!dropdown.classList.contains('jp-jpselect-open')) return;
                        // A touch on a non-focusable option blurs the search input with a
                        // null relatedTarget. Leave the list up so the option mousedown can select.
                        if (!next) return;
                        if (wrap.contains(next)) return;
                        if (dropdown.contains(next)) return;
                        closeDropdown();
                    };
                    wrap.addEventListener('focusout', closeOnFocusLoss);
                    dropdown.addEventListener('focusout', closeOnFocusLoss);

                    trigger.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                            else openDropdown();
                        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            if (!dropdown.classList.contains('jp-jpselect-open')) {
                                openDropdown();
                            } else if (document.activeElement === trigger) {
                                if (searchInput) searchInput.focus();
                                else listEl.focus();
                            }
                        }
                    });

                    updateCaption();
                }
            },

            /**
             * Combo-box widget (W-187): enhance a native <select> so users can pick from the dropdown list,
             * pick and modify, or type a value from scratch. Native select stays in DOM as value source.
             * Extra-option state machine: value not in original options → add [data-jpcombo-extra] option
             * and select it; value in original options → remove extra option.
             * @param {string|Element} selectorOrElement - Select element or selector
             * @param {Object} [options] - search, searchPlaceholder, allowCustom, onOptionPreview, onCustomValue
             */
            jpCombo: {
                init: (selectorOrElement, options = {}) => {
                    const sel = typeof selectorOrElement === 'string'
                        ? document.querySelector(selectorOrElement)
                        : selectorOrElement;
                    if (!sel || sel.tagName !== 'SELECT') return;
                    if (sel.dataset.jpcomboInited) return;
                    sel.dataset.jpcomboInited = '1';

                    const defaults = {
                        search: false,
                        searchPlaceholder: '{{i18n.view.ui.input.jpSelect.searchPlaceholder}}' || 'Search…',
                        allowCustom: true,
                        onOptionPreview: null,
                        onCustomValue: null
                    };
                    const opts = { ...defaults, ...options };

                    // Return only original (non-extra) options
                    const getOriginalOptions = () =>
                        Array.from(sel.options).filter((o) => !o.hasAttribute('data-jpcombo-extra'));

                    const isInOriginalList = (value) =>
                        getOriginalOptions().some((o) => o.value === value);

                    const removeExtraOption = () => {
                        const extra = sel.querySelector('[data-jpcombo-extra]');
                        if (extra) sel.removeChild(extra);
                    };

                    const setExtraOption = (value) => {
                        let extra = sel.querySelector('[data-jpcombo-extra]');
                        if (!extra) {
                            extra = document.createElement('option');
                            extra.setAttribute('data-jpcombo-extra', '1');
                            sel.appendChild(extra);
                        }
                        extra.value = value;
                        extra.textContent = value;
                        sel.value = value;
                    };

                    // Core value setter — used by setAllValues hook and internal commits
                    const setComboValue = (value) => {
                        if (isInOriginalList(value)) {
                            removeExtraOption();
                            sel.value = value;
                        } else {
                            setExtraOption(value);
                        }
                        if (textInput) textInput.value = value;
                    };

                    sel._jpComboSetValue = setComboValue;

                    // Build DOM: wrap > (native select, text input, arrow button)
                    const wrap = document.createElement('div');
                    wrap.className = 'jp-jpcombo-wrap';
                    wrap.setAttribute('data-jpcombo-wrapper', '1');
                    sel.parentNode.insertBefore(wrap, sel);
                    wrap.appendChild(sel);
                    sel.classList.add('jp-jpselect-native');
                    sel.setAttribute('aria-hidden', 'true');
                    sel.tabIndex = -1;

                    const textInput = document.createElement('input');
                    textInput.type = 'text';
                    textInput.className = 'jp-jpcombo-input jp-form-input jp-edit-field';
                    textInput.setAttribute('data-jpcombo-input', '1');
                    textInput.setAttribute('autocomplete', 'off');
                    textInput.setAttribute('role', 'combobox');
                    textInput.setAttribute('aria-haspopup', 'listbox');
                    textInput.setAttribute('aria-expanded', 'false');
                    if (sel.id) textInput.setAttribute('aria-labelledby', sel.id);
                    const placeholder = (sel.getAttribute('placeholder') || '').trim();
                    if (placeholder) textInput.placeholder = placeholder;
                    const initialOption = sel.options[sel.selectedIndex];
                    textInput.value = initialOption ? initialOption.value : '';
                    wrap.appendChild(textInput);

                    const arrowBtn = document.createElement('button');
                    arrowBtn.type = 'button';
                    arrowBtn.className = 'jp-jpcombo-arrow';
                    arrowBtn.setAttribute('data-jpcombo-arrow', '1');
                    arrowBtn.setAttribute('aria-hidden', 'true');
                    arrowBtn.tabIndex = -1;
                    wrap.appendChild(arrowBtn);

                    // Dropdown portal — reuse jpselect dropdown CSS for list, options, search
                    const dropdown = document.createElement('div');
                    dropdown.className = 'jp-jpselect-dropdown jp-jpselect-dropdown-portal';
                    dropdown.setAttribute('data-jpcombo-dropdown', '1');
                    dropdown.setAttribute('role', 'listbox');
                    dropdown.setAttribute('aria-multiselectable', 'false');
                    document.body.appendChild(dropdown);
                    wrap._jpComboDropdown = dropdown;

                    let searchInput = null;
                    let listEl = null;
                    let highlightedIndex = -1;
                    let lastCommittedValue = textInput.value;

                    const getOptionItems = () =>
                        getOriginalOptions().map((o) => ({ value: o.value, label: o.textContent.trim() }));

                    const buildList = (filterText) => {
                        const items = getOptionItems();
                        const lower = (filterText || '').trim().toLowerCase();
                        const filtered = lower
                            ? items.filter((i) => i.label.toLowerCase().includes(lower))
                            : items;
                        listEl.innerHTML = '';
                        filtered.forEach((item) => {
                            const isSelected = textInput.value === item.value;
                            const div = document.createElement('div');
                            div.className = 'jp-jpselect-option' + (isSelected ? ' jp-jpselect-option-selected' : '');
                            div.setAttribute('data-value', item.value);
                            div.setAttribute('role', 'option');
                            div.setAttribute('aria-selected', isSelected ? 'true' : 'false');
                            const labelSpan = document.createElement('span');
                            labelSpan.className = 'jp-jpselect-option-label';
                            labelSpan.textContent = item.label;
                            div.appendChild(labelSpan);
                            // Use mousedown rather than click so selection wins over the
                            // text-input blur / focusout close path for this body-portal list.
                            div.addEventListener('mousedown', (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                                setComboValue(item.value);
                                lastCommittedValue = item.value;
                                closeDropdown();
                                sel.dispatchEvent(new Event('change', { bubbles: true }));
                            });
                            listEl.appendChild(div);
                        });
                        highlightedIndex = Math.max(-1, Math.min(highlightedIndex, listEl.children.length - 1));
                        updateHighlight();
                    };

                    const getOptionAt = (idx) => listEl && idx >= 0 && idx < listEl.children.length ? listEl.children[idx] : null;

                    const updateHighlight = () => {
                        const opts_list = listEl ? Array.from(listEl.querySelectorAll('.jp-jpselect-option')) : [];
                        opts_list.forEach((opt, i) => {
                            opt.classList.toggle('jp-jpselect-option-highlighted', i === highlightedIndex);
                        });
                        if (typeof opts.onOptionPreview === 'function' && opts_list[highlightedIndex]) {
                            const opt = opts_list[highlightedIndex];
                            const value = opt.getAttribute('data-value');
                            const labelEl = opt.querySelector('.jp-jpselect-option-label');
                            const label = labelEl ? labelEl.textContent.trim() : '';
                            opts.onOptionPreview(value, label);
                            textInput.value = value;
                        }
                    };

                    const scrollOptionIntoView = (idx) => {
                        const opt = getOptionAt(idx);
                        if (opt) opt.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                    };

                    const selectHighlightedOption = () => {
                        const opt = getOptionAt(highlightedIndex);
                        if (opt) opt.click();
                    };

                    const openDropdown = () => {
                        if (dropdown.classList.contains('jp-jpselect-open')) return;
                        // Close any other open jpSelect/jpCombo dropdowns
                        document.querySelectorAll('.jp-jpselect-dropdown.jp-jpselect-open').forEach((el) => {
                            if (el === dropdown) return;
                            el.classList.remove('jp-jpselect-open');
                            const otherWrap = el.closest('.jp-jpselect-wrap');
                            if (otherWrap) {
                                const otherTrigger = otherWrap.querySelector('[data-jpselect-trigger="1"]');
                                if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
                            }
                        });
                        const wrapRect = wrap.getBoundingClientRect();
                        const dropdownZIndex = jPulse.UI._menuZIndex(wrap);
                        dropdown.style.position = 'fixed';
                        dropdown.style.left = wrapRect.left + 'px';
                        dropdown.style.width = wrapRect.width + 'px';
                        dropdown.style.zIndex = String(dropdownZIndex);
                        const spaceBelow = window.innerHeight - wrapRect.bottom;
                        const spaceAbove = wrapRect.top;
                        const minSpace = 200;
                        const openUp = spaceBelow < minSpace && spaceAbove > spaceBelow;
                        dropdown.classList.toggle('jp-jpselect-dropdown-open-up', openUp);
                        if (openUp) {
                            dropdown.style.top = 'auto';
                            dropdown.style.bottom = (window.innerHeight - wrapRect.top + 2) + 'px';
                        } else {
                            dropdown.style.bottom = 'auto';
                            dropdown.style.top = (wrapRect.bottom + 2) + 'px';
                        }
                        dropdown.classList.add('jp-jpselect-open');
                        textInput.setAttribute('aria-expanded', 'true');
                        buildList(searchInput ? searchInput.value : '');
                        highlightedIndex = listEl.children.length > 0 ? 0 : -1;
                        updateHighlight();
                        if (searchInput) {
                            searchInput.value = '';
                            searchInput.focus();
                        } else {
                            // Keep focus on textInput so the dialog focus-trap (which knows
                            // nothing about the portal listEl) does not close/redirect focus.
                            // Keyboard nav (ArrowDown/Up) on textInput already routes into
                            // the dropdown list via textInput.keydown handler.
                            textInput.focus();
                        }
                    };

                    const closeDropdown = () => {
                        if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                        // Restore actual committed value (preview may have filled a different value)
                        textInput.value = sel.value;
                        highlightedIndex = -1;
                        dropdown.classList.remove('jp-jpselect-open', 'jp-jpselect-dropdown-open-up');
                        textInput.setAttribute('aria-expanded', 'false');
                    };

                    // Commit current text input value to the native select
                    const commitInputValue = () => {
                        const value = textInput.value.trim();
                        if (!opts.allowCustom && !isInOriginalList(value)) {
                            setComboValue(lastCommittedValue);
                            return;
                        }
                        if (value === sel.value) return;
                        const wasCustom = !isInOriginalList(value);
                        setComboValue(value);
                        if (wasCustom && typeof opts.onCustomValue === 'function') {
                            opts.onCustomValue(value);
                        }
                        lastCommittedValue = value;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                    };

                    if (opts.search) {
                        searchInput = document.createElement('input');
                        searchInput.type = 'text';
                        searchInput.className = 'jp-jpselect-search';
                        searchInput.placeholder = opts.searchPlaceholder;
                        searchInput.setAttribute('data-jpcombo-search', '1');
                        searchInput.setAttribute('aria-label', opts.searchPlaceholder);
                        dropdown.appendChild(searchInput);
                        searchInput.addEventListener('input', () => buildList(searchInput.value));
                        searchInput.addEventListener('keydown', (e) => {
                            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                e.preventDefault();
                                e.stopPropagation();
                                highlightedIndex = listEl.children.length > 0 ? (e.key === 'ArrowDown' ? 0 : listEl.children.length - 1) : -1;
                                updateHighlight();
                                scrollOptionIntoView(highlightedIndex);
                                listEl.focus();
                            } else {
                                e.stopPropagation();
                            }
                        });
                    }

                    listEl = document.createElement('div');
                    listEl.className = 'jp-jpselect-list';
                    listEl.setAttribute('data-jpcombo-list', '1');
                    listEl.setAttribute('tabindex', '0');
                    dropdown.appendChild(listEl);

                    listEl.addEventListener('focus', () => {
                        if (highlightedIndex === -1 && listEl.children.length > 0) {
                            highlightedIndex = 0;
                            updateHighlight();
                        }
                    });

                    listEl.addEventListener('keydown', (e) => {
                        const opts_list = Array.from(listEl.querySelectorAll('.jp-jpselect-option'));
                        const n = opts_list.length;
                        if (n === 0) return;
                        if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            highlightedIndex = (highlightedIndex + 1) % n;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            highlightedIndex = highlightedIndex <= 0 ? n - 1 : highlightedIndex - 1;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'Home') {
                            e.preventDefault();
                            highlightedIndex = 0;
                            updateHighlight();
                            scrollOptionIntoView(0);
                        } else if (e.key === 'End') {
                            e.preventDefault();
                            highlightedIndex = n - 1;
                            updateHighlight();
                            scrollOptionIntoView(highlightedIndex);
                        } else if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectHighlightedOption();
                        } else if (e.key === 'Escape') {
                            e.preventDefault();
                            closeDropdown();
                            textInput.focus();
                        } else if (e.key === 'Tab') {
                            closeDropdown();
                        }
                    });

                    listEl.addEventListener('mouseover', (e) => {
                        const opt = e.target.closest('.jp-jpselect-option');
                        if (opt) {
                            const opts_list = Array.from(listEl.querySelectorAll('.jp-jpselect-option'));
                            highlightedIndex = opts_list.indexOf(opt);
                            updateHighlight();
                            if (typeof opts.onOptionPreview === 'function') {
                                const value = opt.getAttribute('data-value');
                                const labelEl = opt.querySelector('.jp-jpselect-option-label');
                                const label = labelEl ? labelEl.textContent.trim() : '';
                                opts.onOptionPreview(value, label);
                                textInput.value = value;
                            }
                        }
                    });
                    listEl.addEventListener('mouseleave', () => {
                        if (typeof opts.onOptionPreview === 'function') opts.onOptionPreview(null, null);
                        textInput.value = sel.value;
                    });

                    // Clicking anywhere in the text area also opens the dropdown.
                    textInput.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (!dropdown.classList.contains('jp-jpselect-open')) openDropdown();
                    });

                    // Toggle on mousedown so opening wins over any blur/focusout side effects
                    // from clicking a body-portal widget inside dialogs.
                    arrowBtn.addEventListener('mousedown', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                        else openDropdown();
                        textInput.focus();
                    });
                    arrowBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    });

                    textInput.addEventListener('keydown', (e) => {
                        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            if (!dropdown.classList.contains('jp-jpselect-open')) openDropdown();
                        } else if (e.key === 'Enter') {
                            e.preventDefault();
                            if (dropdown.classList.contains('jp-jpselect-open') && highlightedIndex >= 0) {
                                selectHighlightedOption();
                            } else {
                                commitInputValue();
                                if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                            }
                        } else if (e.key === 'Escape') {
                            if (dropdown.classList.contains('jp-jpselect-open')) {
                                closeDropdown();
                            } else {
                                setComboValue(lastCommittedValue);
                            }
                        }
                    });

                    textInput.addEventListener('blur', () => {
                        // Delay so dropdown item clicks register before blur fires
                        setTimeout(() => {
                            if (!dropdown.contains(document.activeElement) && !wrap.contains(document.activeElement)) {
                                commitInputValue();
                                if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                            }
                        }, 150);
                    });

                    // Commit synchronously on mousedown outside the widget so sel.value is up to date
                    // before any external button's click handler (e.g. Save) runs. mousedown fires
                    // before blur, so the 150ms blur timer becomes a harmless no-op for this path.
                    document.addEventListener('mousedown', (e) => {
                        if (!wrap.contains(e.target) && !dropdown.contains(e.target)) {
                            if (document.activeElement === textInput) commitInputValue();
                            if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                        }
                    });

                    document.addEventListener('click', (e) => {
                        if (!wrap.contains(e.target) && !dropdown.contains(e.target)) {
                            if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                        }
                    });

                    window.addEventListener('scroll', () => {
                        if (dropdown.classList.contains('jp-jpselect-open')) closeDropdown();
                    }, { passive: true });

                    const closeOnFocusLoss = (e) => {
                        const next = e.relatedTarget;
                        if (!dropdown.classList.contains('jp-jpselect-open')) return;
                        // Mouse interaction with non-focusable portal options can produce a
                        // null relatedTarget; let the explicit mousedown/click handlers decide.
                        if (!next) return;
                        if (next && wrap.contains(next)) return;
                        if (next && dropdown.contains(next)) return;
                        closeDropdown();
                    };
                    wrap.addEventListener('focusout', closeOnFocusLoss);
                    dropdown.addEventListener('focusout', closeOnFocusLoss);

                    lastCommittedValue = textInput.value;
                }
            },

            /**
             * Horizontal slider for a single integer value (W-168). Value in thumb; optional default tick on track.
             * @param {string|Element} selectorOrElement - Input element or selector (type="number", data-slider)
             * @param {Object} [options] - min, max, step (default 1), default (optional; for reset + tick), showValue (default true)
             */
            slider: {
                init: (selectorOrElement, options = {}) => {
                    const el = typeof selectorOrElement === 'string'
                        ? document.querySelector(selectorOrElement)
                        : selectorOrElement;
                    if (!el || el.tagName !== 'INPUT') return;
                    if (el.dataset.sliderInited) return;
                    el.dataset.sliderInited = '1';

                    const min = Number(el.getAttribute('data-slider-min')) ?? options.min ?? 0;
                    const max = Number(el.getAttribute('data-slider-max')) ?? options.max ?? 100;
                    let step = Number(el.getAttribute('data-slider-step')) ?? options.step ?? 1;
                    if (!step || isNaN(step)) step = 1;
                    const defaultVal = el.hasAttribute('data-slider-default')
                        ? Number(el.getAttribute('data-slider-default'))
                        : (options.default !== undefined ? Number(options.default) : undefined);
                    const showValue = options.showValue !== false;
                    const suffix = (el.getAttribute('data-slider-suffix') ?? options.suffix ?? '');

                    const clamp = (v) => Math.min(max, Math.max(min, v));
                    const toInt = (v) => {
                        const n = typeof v === 'number' ? v : parseInt(v, 10);
                        return isNaN(n) ? min : clamp(Math.round((n - min) / step) * step + min);
                    };

                    let current = toInt(el.value || el.getAttribute('value') || min);
                    el.value = String(current);

                    const wrap = document.createElement('div');
                    wrap.className = 'jp-slider-wrap';
                    wrap.setAttribute('data-slider-wrapper', '1');
                    el.parentNode.insertBefore(wrap, el);
                    wrap.appendChild(el);
                    el.classList.add('jp-slider-value-input');
                    el.setAttribute('aria-hidden', 'true');
                    el.tabIndex = -1;

                    const track = document.createElement('div');
                    track.className = 'jp-slider-track';
                    track.setAttribute('role', 'slider');
                    track.setAttribute('aria-valuemin', min);
                    track.setAttribute('aria-valuemax', max);
                    track.setAttribute('aria-valuenow', current);
                    track.setAttribute('tabindex', '0');
                    if (el.id) track.setAttribute('aria-labelledby', el.id);

                    const fill = document.createElement('div');
                    fill.className = 'jp-slider-fill';

                    let defaultTick = null;
                    if (defaultVal !== undefined && !isNaN(defaultVal)) {
                        defaultTick = document.createElement('div');
                        defaultTick.className = 'jp-slider-default-tick';
                        defaultTick.setAttribute('aria-hidden', 'true');
                        track.appendChild(defaultTick);
                    }

                    track.appendChild(fill);

                    const thumb = document.createElement('div');
                    thumb.className = 'jp-slider-thumb';
                    thumb.setAttribute('aria-hidden', 'true');
                    const valueLabel = document.createElement('span');
                    valueLabel.className = 'jp-slider-value';
                    const setLabel = (v) => { valueLabel.textContent = showValue ? String(v) + suffix : ''; };
                    setLabel(current);
                    thumb.appendChild(valueLabel);
                    track.appendChild(thumb);

                    wrap.appendChild(track);

                    let defaultTickRefThumbW = null;

                    const updateUI = (val) => {
                        current = clamp(toInt(val));
                        el.value = String(current);
                        track.setAttribute('aria-valuenow', current);
                        setLabel(current);
                        // Use offsetWidth (CSS layout px, transform-invariant) so thumb.style.left
                        // and fill.style.width are set in the same coordinate space as the CSS.
                        // getBoundingClientRect() returns screen-space px affected by scale() on an
                        // ancestor (e.g. the dialog open animation), causing wrong positioning.
                        const trackW = track.offsetWidth;
                        const thumbW = thumb.offsetWidth;
                        if (trackW > 0 && defaultTickRefThumbW === null) {
                            defaultTickRefThumbW = thumbW;
                        }
                        const usableTrack = Math.max(0, trackW - thumbW);
                        const cutoff = usableTrack > 0 ? (thumbW * (max - min)) / usableTrack : 0;
                        let thumbLeftEdge;
                        if (current <= min + cutoff) {
                            thumbLeftEdge = 0;
                        } else if (current >= max - cutoff) {
                            thumbLeftEdge = trackW - thumbW;
                        } else {
                            const midRange = max - min - 2 * cutoff;
                            const t = midRange > 0 ? (current - min - cutoff) / midRange : 0;
                            thumbLeftEdge = usableTrack * t;
                        }
                        const thumbCenter = thumbLeftEdge + thumbW / 2;
                        fill.style.width = thumbCenter + 'px';
                        thumb.style.left = thumbCenter + 'px';
                        if (defaultTick != null && defaultVal !== undefined) {
                            const refW = defaultTickRefThumbW ?? thumbW;
                            const usableTrackRef = Math.max(0, trackW - refW);
                            const cutoffRef = usableTrackRef > 0 ? (refW * (max - min)) / usableTrackRef : 0;
                            const defVal = clamp(defaultVal);
                            if (defVal <= min + cutoffRef) {
                                defaultTick.style.left = (refW / 2) + 'px';
                            } else if (defVal >= max - cutoffRef) {
                                defaultTick.style.left = (trackW - refW / 2) + 'px';
                            } else {
                                const midRangeRef = max - min - 2 * cutoffRef;
                                const defT = midRangeRef > 0 ? (defVal - min - cutoffRef) / midRangeRef : 0;
                                defaultTick.style.left = (refW / 2 + usableTrackRef * defT) + 'px';
                            }
                        }
                    };

                    const commit = () => {
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                    };

                    const setValue = (val) => {
                        const v = toInt(val);
                        if (v === current) return;
                        updateUI(v);
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                    };

                    el._jpSliderSetValue = (val) => {
                        updateUI(val);
                    };

                    const getPositionPercent = (e) => {
                        const rect = track.getBoundingClientRect();
                        const thumbW = thumb.getBoundingClientRect().width;
                        const trackW = rect.width;
                        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                        const x = clientX - rect.left;
                        const usableTrack = Math.max(0, trackW - thumbW);
                        const cutoff = usableTrack > 0 ? (thumbW * (max - min)) / usableTrack : 0;
                        const thumbLeftEdge = x - thumbW / 2;
                        if (thumbLeftEdge <= 0) return min;
                        if (thumbLeftEdge >= usableTrack) return max;
                        const midRange = max - min - 2 * cutoff;
                        const t = thumbLeftEdge / usableTrack;
                        return min + cutoff + t * midRange;
                    };

                    const onPointerDown = (e) => {
                        track.focus();        // focus before preventDefault — modal dialogs block same-cycle focus() after preventDefault
                        e.preventDefault();
                        setValue(getPositionPercent(e));
                        const onMove = (e2) => setValue(getPositionPercent(e2));
                        const onUp = () => {
                            document.removeEventListener('mousemove', onMove);
                            document.removeEventListener('mouseup', onUp);
                            document.removeEventListener('touchmove', onMove, { passive: false });
                            document.removeEventListener('touchend', onUp);
                            commit();
                        };
                        document.addEventListener('mousemove', onMove);
                        document.addEventListener('mouseup', onUp);
                        document.addEventListener('touchmove', onMove, { passive: false });
                        document.addEventListener('touchend', onUp);
                    };

                    track.addEventListener('mousedown', onPointerDown);
                    track.addEventListener('touchstart', onPointerDown, { passive: false });

                    track.addEventListener('keydown', (e) => {
                        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                            e.preventDefault();
                            setValue(current - step);
                            commit();
                        } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            setValue(current + step);
                            commit();
                        }
                    });

                    updateUI(current);
                    // Deferred retries handle sliders initialised inside display:none panels
                    // (offsetWidth === 0 until the panel is shown).
                    const runWhenConnected = (fn) => {
                        if (!track.isConnected) return;
                        fn();
                    };
                    setTimeout(() => runWhenConnected(() => updateUI(current)), 100);
                    setTimeout(() => runWhenConnected(() => updateUI(current)), 250);
                    setTimeout(() => runWhenConnected(() => updateUI(current)), 450);
                }
            },

            /**
             * Single-choice segment track. The radios are the value. The page owns any localStorage.
             * @param {string|Element} element - .jp-segment element or selector
             */
            segment: {
                _seq: 0,

                _resolve: (element) => {
                    if (!element) return null;
                    const el = typeof element === 'string' ? document.querySelector(element) : element;
                    if (!el || el.nodeType !== 1 || !el.classList || !el.classList.contains('jp-segment')) return null;
                    return el;
                },

                _radios: (el) => {
                    return Array.from(el.querySelectorAll('input[type="radio"]')).filter((radio) => {
                        return radio.closest('.jp-segment') === el;
                    });
                },

                _enabled: (el) => {
                    return jPulse.UI.input.segment._radios(el).filter((radio) => !radio.disabled);
                },

                /**
                 * Bind Home/End and normalize the group. A second call on the same element does nothing.
                 * @param {string|Element} element - .jp-segment element or selector
                 */
                init: (element) => {
                    const el = jPulse.UI.input.segment._resolve(element);
                    if (!el) return;
                    if (el.dataset.jpSegmentInited === '1') return;
                    el.dataset.jpSegmentInited = '1';

                    if (!el.getAttribute('role')) el.setAttribute('role', 'radiogroup');

                    const radios = jPulse.UI.input.segment._radios(el);
                    if (el.getAttribute('aria-disabled') === 'true') {
                        radios.forEach((radio) => { radio.disabled = true; });
                    }

                    let shared = '';
                    radios.forEach((radio) => {
                        const name = radio.getAttribute('name');
                        if (name && !shared) shared = name;
                    });
                    if (!shared && radios.length) {
                        jPulse.UI.input.segment._seq += 1;
                        shared = 'jp-segment-' + jPulse.UI.input.segment._seq;
                    }
                    if (shared) {
                        radios.forEach((radio) => {
                            if (!radio.getAttribute('name')) radio.setAttribute('name', shared);
                        });
                    }

                    const enabled = jPulse.UI.input.segment._enabled(el);
                    if (enabled.length && !enabled.some((radio) => radio.checked)) {
                        radios.forEach((radio) => { radio.checked = radio === enabled[0]; });
                    }

                    el.addEventListener('keydown', (event) => {
                        if (event.key !== 'Home' && event.key !== 'End') return;
                        const items = jPulse.UI.input.segment._enabled(el);
                        if (!items.length) return;
                        event.preventDefault();
                        const target = event.key === 'Home' ? items[0] : items[items.length - 1];
                        target.focus();
                        if (target.checked) return;
                        jPulse.UI.input.segment._radios(el).forEach((radio) => {
                            radio.checked = radio === target;
                        });
                        target.dispatchEvent(new Event('change', { bubbles: true }));
                    });
                },

                /**
                 * Init every .jp-segment under root. root defaults to document.
                 * @param {Element|string} [root] - Container element or selector
                 */
                initAll: (root) => {
                    const scope = root
                        ? (typeof root === 'string' ? document.querySelector(root) : root)
                        : document;
                    if (!scope || !scope.querySelectorAll) return;
                    const nodes = [];
                    if (scope.classList && scope.classList.contains('jp-segment')) nodes.push(scope);
                    scope.querySelectorAll('.jp-segment').forEach((el) => nodes.push(el));
                    nodes.forEach((el) => {
                        try {
                            jPulse.UI.input.segment.init(el);
                        } catch (_) {
                            // Skip element if init fails
                        }
                    });
                },

                /**
                 * Select value without dispatching change. Disabled and unknown values are left as they are.
                 * @param {string|Element} element - .jp-segment element or selector
                 * @param {string} value - Radio value to select
                 */
                set: (element, value) => {
                    const el = jPulse.UI.input.segment._resolve(element);
                    if (!el) return;
                    const radios = jPulse.UI.input.segment._radios(el);
                    const wanted = value === undefined || value === null ? '' : String(value);
                    const match = radios.find((radio) => radio.value === wanted && !radio.disabled);
                    if (!match) return;
                    radios.forEach((radio) => { radio.checked = radio === match; });
                },

                /**
                 * @param {string|Element} element - .jp-segment element or selector
                 * @returns {string} Checked radio value, or ''
                 */
                value: (element) => {
                    const el = jPulse.UI.input.segment._resolve(element);
                    if (!el) return '';
                    const checked = jPulse.UI.input.segment._radios(el).find((radio) => radio.checked);
                    return checked ? checked.value : '';
                }
            }
        },

        /**
         * Show alert dialog with red header styling
         * @param {string} message - The message to display (supports simple HTML)
         * @param {string|Object} titleOrOptions - Title string or options object (if object, title is in options.title)
         * @returns {Promise<void>} Promise that resolves when dialog is closed
         */
        alertDialog: (message, titleOrOptions = {}) => {
            return jPulse.UI._showSimpleDialog(message, 'alert', titleOrOptions);
        },

        /**
         * Show info dialog with blue header styling
         * @param {string} message - The message to display (supports simple HTML)
         * @param {string|Object} titleOrOptions - Title string or options object (if object, title is in options.title)
         * @returns {Promise<void>} Promise that resolves when dialog is closed
         */
        infoDialog: (message, titleOrOptions = {}) => {
            return jPulse.UI._showSimpleDialog(message, 'info', titleOrOptions);
        },

        /**
         * Show success dialog with green header styling
         * @param {string} message - The message to display (supports simple HTML)
         * @param {string|Object} titleOrOptions - Title string or options object (if object, title is in options.title)
         * @returns {Promise<void>} Promise that resolves when dialog is closed
         */
        successDialog: (message, titleOrOptions = {}) => {
            return jPulse.UI._showSimpleDialog(message, 'success', titleOrOptions);
        },

        /**
         * Show confirm dialog with custom buttons and callbacks
         * @param {Object} options - Configuration options
         * @returns {Promise<Object>} Promise that resolves with user choice
         */
        confirmDialog: (options = {}) => {
            const defaultOptions = {
                title: null,
                message: 'Are you sure?',
                buttons: ['Cancel', 'OK'],
                defaultButton: null, // index or label of default button; null = last button
                type: 'confirm', // Dialog type for styling: 'alert', 'info', 'success', or 'confirm'
                width: null,
                minWidth: 400,
                height: null,
                minHeight: 200,
                zIndex: null,
                onOpen: null,
                onClose: null
            };

            const config = { ...defaultOptions, ...options };

            return new Promise((resolve) => {
                // Get i18n title if not provided
                const title = config.title || '{{i18n.view.ui.confirmDialog.title}}' || 'Confirm';

                // Create dialog elements
                const overlay = jPulse.UI._createDialogOverlay();
                const dialog = jPulse.UI._createDialogElement(title, config.message, config.type, config);

                // Store onClose callback on overlay so _closeDialog can invoke it
                overlay._onCloseCallback = (config.onClose && typeof config.onClose === 'function')
                    ? config.onClose : null;

                // Handle different button configurations
                const buttonContainer = dialog.querySelector('.jp-dialog-buttons');
                const buttonEls = []; // { text, el } for each button in order

                if (Array.isArray(config.buttons)) {
                    // Simple array of button labels - return Promise with result
                    config.buttons.forEach((buttonText, index) => {
                        const button = jPulse.UI._createDialogButton(buttonText, () => {
                            const result = {
                                confirmed: index > 0, // First button (index 0) is typically Cancel
                                button: buttonText,
                                buttonIndex: index
                            };
                            jPulse.UI._closeDialog(overlay, dialog);
                            resolve(result);
                        });
                        buttonContainer.appendChild(button);
                        buttonEls.push({ text: buttonText, el: button });
                    });
                } else if (typeof config.buttons === 'object') {
                    // Object with button text as keys and callbacks as values
                    Object.entries(config.buttons).forEach(([buttonText, callback]) => {
                        const button = jPulse.UI._createDialogButton(buttonText, async () => {
                            let shouldClose = true;

                            if (typeof callback === 'function') {
                                try {
                                    const result = await callback(dialog, buttonText);
                                    // Check if callback returned dontClose flag
                                    if (result === true || result?.dontClose === true) {
                                        shouldClose = false;
                                    }
                                } catch (error) {
                                    console.error('- jPulse.UI.confirmDialog: Dialog callback error:', error);
                                    const message = (error && error.message)
                                        || (typeof error === 'string' && error)
                                        || 'Unexpected error';
                                    if (jPulse.UI.toast && typeof jPulse.UI.toast.error === 'function') {
                                        jPulse.UI.toast.error(message);
                                    }
                                    shouldClose = false;
                                }
                            }

                            if (shouldClose) {
                                jPulse.UI._closeDialog(overlay, dialog);
                                resolve({
                                    confirmed: true,
                                    button: buttonText
                                });
                            }
                        });
                        buttonContainer.appendChild(button);
                        buttonEls.push({ text: buttonText, el: button });
                    });
                }

                // Resolve default button (last button if not specified)
                let defaultButtonEl = buttonEls.length > 0
                    ? buttonEls[buttonEls.length - 1].el : null;
                if (config.defaultButton !== null && config.defaultButton !== undefined) {
                    if (typeof config.defaultButton === 'number' && buttonEls[config.defaultButton]) {
                        defaultButtonEl = buttonEls[config.defaultButton].el;
                    } else if (typeof config.defaultButton === 'string') {
                        const found = buttonEls.find(b => b.text === config.defaultButton);
                        if (found) defaultButtonEl = found.el;
                    }
                }
                if (defaultButtonEl) {
                    defaultButtonEl.classList.add('jp-dialog-btn-default');
                }

                // Assign keyboard shortcuts: first letter of label (case-insensitive)
                // First button wins on conflict; shortcut letter is underlined in label
                const shortcuts = {}; // letter -> button element
                const letterCount = {};
                buttonEls.forEach(({ text }) => {
                    if (text && text.length > 0) {
                        const letter = text[0].toLowerCase();
                        letterCount[letter] = (letterCount[letter] || 0) + 1;
                    }
                });
                buttonEls.forEach(({ text, el }) => {
                    if (!text || text.length === 0) return;
                    const letter = text[0].toLowerCase();
                    if (!shortcuts[letter]) {
                        // Unique first letter, or first button with this letter (wins on conflict)
                        shortcuts[letter] = el;
                        const escaped = jPulse.string.escapeHtml(text);
                        el.innerHTML = `<u>${escaped[0]}</u>${escaped.slice(1)}`;
                    }
                    // Subsequent conflicting buttons get no shortcut; textContent stays as-is
                });

                // Add to DOM and show
                overlay.appendChild(dialog);
                document.body.appendChild(overlay);

                // Call onOpen callback synchronously after append, before animation (W-173)
                if (config.onOpen && typeof config.onOpen === 'function') {
                    config.onOpen(dialog);
                }

                // One dialog floor for every type. The next dialog starts 50 above
                // the current top. Explicit options.zIndex wins (including 0).
                let zIndex;
                if (config.zIndex != null) {
                    zIndex = Number(config.zIndex);
                } else if (jPulse.UI._dialogStack.length > 0) {
                    const topItem = jPulse.UI._dialogStack[jPulse.UI._dialogStack.length - 1];
                    const topZ = parseInt(topItem.overlay.style.zIndex, 10);
                    zIndex = (Number.isFinite(topZ) ? topZ : jPulse.UI._alertZIndex) + jPulse.UI._layerStride;
                } else {
                    zIndex = jPulse.UI._alertZIndex;
                }
                overlay.style.zIndex = zIndex;
                jPulse.UI._dialogStack.push({ overlay, dialog, type: config.type });
                if (jPulse.UI._dialogStack.length === 1) {
                    jPulse.UI._applyDialogBodyScrollLock();
                }

                // Show with animation
                setTimeout(() => {
                    overlay.classList.add('jp-dialog-show');
                    dialog.classList.add('jp-dialog-show');
                }, 10);

                // Escape and the header × share one dismiss. Only the top dialog closes.
                const dismissAsCancel = () => {
                    const stack = jPulse.UI._dialogStack;
                    if (!stack.length || stack[stack.length - 1].overlay !== overlay) {
                        return false;
                    }
                    jPulse.UI._closeDialog(overlay, dialog);
                    resolve({
                        confirmed: false,
                        button: 'ESC',
                        cancelled: true
                    });
                    return true;
                };
                const closeBtn = dialog.querySelector('.jp-dialog-close');
                if (closeBtn) {
                    closeBtn.addEventListener('click', () => {
                        dismissAsCancel();
                    });
                }
                const handleEscape = (e) => {
                    if (!e || e.key !== 'Escape') {
                        return;
                    }
                    const stack = jPulse.UI._dialogStack;
                    if (!stack.length || stack[stack.length - 1].overlay !== overlay) {
                        return;
                    }
                    if (e.preventDefault) {
                        e.preventDefault();
                    }
                    if (e.stopImmediatePropagation) {
                        e.stopImmediatePropagation();
                    }
                    dismissAsCancel();
                };
                overlay._escapeHandler = handleEscape;
                document.addEventListener('keydown', handleEscape);

                // Focus management
                jPulse.UI._trapFocus(dialog, overlay, defaultButtonEl, buttonEls, shortcuts);
            });
        },

        /**
         * Insert a site control into a dialog header, before the close button.
         * A non-empty href renders a link that opens in a new tab. Otherwise onClick renders a button
         * that does not dismiss the dialog. Calls run left to right.
         * @param {Element} dialog - Dialog element from confirmDialog / onOpen
         * @param {Object} options - text, href or onClick, ariaLabel, tooltip
         * @returns {Element|null} The inserted control, or null when nothing was added
         */
        addDialogHeaderButton: (dialog, options = {}) => {
            const actions = dialog && dialog.querySelector
                ? dialog.querySelector('.jp-dialog-header-actions')
                : null;
            const closeBtn = actions ? actions.querySelector('.jp-dialog-close') : null;
            if (!actions || !closeBtn) {
                return null;
            }
            const text = options.text == null ? '' : String(options.text);
            if (!text) {
                return null;
            }
            const href = typeof options.href === 'string' ? options.href.trim() : '';
            let el;
            if (href) {
                el = document.createElement('a');
                el.href = href;
                el.target = '_blank';
                el.rel = 'noopener';
            } else if (typeof options.onClick === 'function') {
                el = document.createElement('button');
                el.type = 'button';
                el.addEventListener('click', (event) => {
                    options.onClick(event, dialog);
                });
            } else {
                return null;
            }
            el.className = 'jp-dialog-header-btn';
            el.textContent = text;
            if (options.ariaLabel) {
                el.setAttribute('aria-label', String(options.ariaLabel));
            }
            if (options.tooltip) {
                el.classList.add('jp-tooltip');
                el.setAttribute('data-tooltip', String(options.tooltip));
                el.setAttribute('data-tooltip-position', 'bottom');
                if (jPulse.UI.tooltip && typeof jPulse.UI.tooltip.init === 'function') {
                    jPulse.UI.tooltip.init(el);
                }
            }
            actions.insertBefore(el, closeBtn);
            return el;
        },

        /**
         * Collapsible component (moved from root namespace)
         */
        collapsible: {
            /**
             * Register a collapsible section with configuration
             * @param {string} elementId - The ID of the .jp-collapsible element
             * @param {Object} config - Configuration object
             * @param {boolean} config.initOpen - Whether to start expanded (default: false)
             * @param {Function} config.onOpen - Callback when opened
             * @param {Function} config.onClose - Callback when closed
             * @returns {Object} Handle object with methods for controlling the collapsible
             */
            register: (elementId, config = {}) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.collabsible: Collapsible element with ID '${elementId}' not found`);
                    return null;
                }

                const defaultConfig = {
                    initOpen: false,
                    onOpen: null,
                    onClose: null
                };

                const finalConfig = { ...defaultConfig, ...config };

                // Setup the collapsible
                jPulse.UI.collapsible._setup(element, finalConfig);

                // Return handle object for method chaining and cleaner API
                return {
                    elementId: elementId,
                    toggle: () => jPulse.UI.collapsible._toggle(elementId),
                    expand: () => jPulse.UI.collapsible._expand(elementId),
                    collapse: () => jPulse.UI.collapsible._collapse(elementId),
                    isExpanded: () => jPulse.UI.collapsible._isExpanded(elementId)
                };
            },

            /**
             * Toggle a collapsible section (internal)
             * @param {string} elementId - The ID of the .jp-collapsible element
             */
            _toggle: (elementId) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.collapsible: Collapsible element with ID '${elementId}' not found`);
                    return;
                }

                const isExpanded = element.classList.contains('jp-expanded');
                if (isExpanded) {
                    jPulse.UI.collapsible._collapse(elementId);
                } else {
                    jPulse.UI.collapsible._expand(elementId);
                }
            },

            /**
             * Expand a collapsible section (internal)
             * @param {string} elementId - The ID of the .jp-collapsible element
             */
            _expand: (elementId) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.collapsible: Collapsible element with ID '${elementId}' not found`);
                    return;
                }
                jPulse.UI.collapsible._expandElement(element);
            },

            /**
             * Collapse a collapsible section (internal)
             * @param {string} elementId - The ID of the .jp-collapsible element
             */
            _collapse: (elementId) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.collapsible: Collapsible element with ID '${elementId}' not found`);
                    return;
                }
                jPulse.UI.collapsible._collapseElement(element);
            },

            /**
             * Check if a collapsible section is expanded (internal)
             * @param {string} elementId - The ID of the .jp-collapsible element
             * @returns {boolean} True if expanded, false if collapsed
             */
            _isExpanded: (elementId) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.collapsible: Collapsible element with ID '${elementId}' not found`);
                    return false;
                }
                return element.classList.contains('jp-expanded');
            },

            // ========================================
            // INTERNAL FUNCTIONS (prefixed with _)
            // ========================================

            /**
             * Setup a single collapsible section (INTERNAL)
             * @param {Element} collapsibleElement - The .jp-collapsible element
             * @param {Object} config - Configuration object
             */
            _setup: (collapsibleElement, config = {}) => {
                // Look for either .jp-collapsible-header or direct h3 element
                let header = collapsibleElement.querySelector('.jp-collapsible-header');
                let h3 = null;

                if (!header) {
                    // If no .jp-collapsible-header, use the h3 directly
                    h3 = collapsibleElement.querySelector('h3');
                    if (!h3) {
                        console.warn('- jPulse.UI.collapsible: Collapsible element missing required h3 or .jp-collapsible-header');
                        return;
                    }
                    header = h3; // Use h3 as the clickable header
                } else {
                    h3 = header.querySelector('h3') || header;
                }

                let arrow = collapsibleElement.querySelector('.jp-collapsible-arrow');

                // Create arrow if it doesn't exist and add it to the right of the header text
                if (!arrow) {
                    arrow = document.createElement('span');
                    arrow.className = 'jp-collapsible-arrow';

                    // Append arrow at the end of the h3 element
                    h3.appendChild(arrow);
                }

                // Set initial state
                if (config.initOpen) {
                    collapsibleElement.classList.add('jp-expanded');
                    arrow.textContent = '▼';
                } else {
                    collapsibleElement.classList.remove('jp-expanded');
                    arrow.textContent = '▶';
                }

                // Store config on element for later use
                collapsibleElement._jpCollapsibleConfig = config;

                // Add click handler to the header (h3 or wrapper)
                header.addEventListener('click', () => {
                    jPulse.UI.collapsible._toggleElement(collapsibleElement);
                });

                // Add cursor pointer style to indicate clickability
                header.style.cursor = 'pointer';
            },

            /**
             * Toggle a collapsible section (INTERNAL)
             * @param {Element} collapsibleElement - The .jp-collapsible element
             */
            _toggleElement: (collapsibleElement) => {
                const isExpanded = collapsibleElement.classList.contains('jp-expanded');

                if (isExpanded) {
                    jPulse.UI.collapsible._collapseElement(collapsibleElement);
                } else {
                    jPulse.UI.collapsible._expandElement(collapsibleElement);
                }
            },

            /**
             * Expand a collapsible section (INTERNAL)
             * @param {Element} collapsibleElement - The .jp-collapsible element
             */
            _expandElement: (collapsibleElement) => {
                const arrow = collapsibleElement.querySelector('.jp-collapsible-arrow');
                const config = collapsibleElement._jpCollapsibleConfig || {};

                collapsibleElement.classList.add('jp-expanded');
                if (arrow) arrow.textContent = '▼';

                // Call onOpen callback if provided
                if (config.onOpen && typeof config.onOpen === 'function') {
                    config.onOpen(collapsibleElement);
                }

                // Trigger custom event
                collapsibleElement.dispatchEvent(new CustomEvent('jp-collapsible-expanded', {
                    detail: { element: collapsibleElement }
                }));
            },

            /**
             * Collapse a collapsible section (INTERNAL)
             * @param {Element} collapsibleElement - The .jp-collapsible element
             */
            _collapseElement: (collapsibleElement) => {
                const arrow = collapsibleElement.querySelector('.jp-collapsible-arrow');
                const config = collapsibleElement._jpCollapsibleConfig || {};

                collapsibleElement.classList.remove('jp-expanded');
                if (arrow) arrow.textContent = '▶';

                // Call onClose callback if provided
                if (config.onClose && typeof config.onClose === 'function') {
                    config.onClose(collapsibleElement);
                }

                // Trigger custom event
                collapsibleElement.dispatchEvent(new CustomEvent('jp-collapsible-collapsed', {
                    detail: { element: collapsibleElement }
                }));
            }
        },

        /**
         * Floating panel widget: non-modal, draggable, resizable, persisted.
         * Two layers: a closure-scoped headless engine (load / save / clamp /
         * cascade / drag / resize / ghost) and the create() / handle surface.
         */
        floatPanel: (() => {
            const Z_STRIDE = 50;
            const Z_GHOST_OFFSET = 49;
            const Z_SLOTS = 20;
            const Z_BAND_DEFAULT = 3000;
            const Z_BAND_ABOVE = 6000;
            const Z_PANEL_MIN = Z_BAND_DEFAULT;
            const Z_PANEL_MAX = Z_BAND_DEFAULT + (Z_SLOTS - 1) * Z_STRIDE;
            const MOBILE_INSET = 4;
            const DEFAULT_CASCADE = { offsetX: -48, offsetY: -48 };
            const ALL_DIRS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
            const I18N_CLOSE = '{{i18n.view.ui.floatPanel.close}}';
            const I18N_RESIZE = '{{i18n.view.ui.floatPanel.resizeHandle}}';
            const I18N_DRAG = '{{i18n.view.ui.floatPanel.dragHint}}';

            const registry = new Map();
            let sharedResizeBound = false;
            let sharedEscapeBound = false;

            const defaultStorage = () => {
                try {
                    if (typeof window !== 'undefined' && window.localStorage) {
                        return window.localStorage;
                    }
                } catch (err) {
                    // private mode / blocked storage
                }
                const mem = {};
                return {
                    getItem: (key) => (Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null),
                    setItem: (key, value) => { mem[key] = String(value); }
                };
            };

            const toFinite = (value, fallback) => {
                const n = Number(value);
                return Number.isFinite(n) ? n : fallback;
            };

            const viewportSize = () => ({
                w: (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1024,
                h: (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 768
            });

            const normalizeInsets = (insets) => ({
                top: Math.max(0, toFinite(insets && insets.top, 0)),
                right: Math.max(0, toFinite(insets && insets.right, 0)),
                bottom: Math.max(0, toFinite(insets && insets.bottom, 0)),
                left: Math.max(0, toFinite(insets && insets.left, 0))
            });

            /**
             * Read env(safe-area-inset-*) via a probe. Zero when the page has no
             * viewport-fit=cover or the environment does not report insets.
             */
            const readSafeAreaInsets = () => {
                const empty = { top: 0, right: 0, bottom: 0, left: 0 };
                try {
                    if (typeof document === 'undefined' || !document.body) {
                        return empty;
                    }
                    const probe = document.createElement('div');
                    probe.setAttribute('data-jp-safe-area-probe', '');
                    probe.style.cssText = [
                        'position:absolute',
                        'visibility:hidden',
                        'pointer-events:none',
                        'padding-top:env(safe-area-inset-top, 0px)',
                        'padding-right:env(safe-area-inset-right, 0px)',
                        'padding-bottom:env(safe-area-inset-bottom, 0px)',
                        'padding-left:env(safe-area-inset-left, 0px)'
                    ].join(';');
                    document.body.appendChild(probe);
                    const cs = window.getComputedStyle(probe);
                    const insets = normalizeInsets({
                        top: parseFloat(cs.paddingTop),
                        right: parseFloat(cs.paddingRight),
                        bottom: parseFloat(cs.paddingBottom),
                        left: parseFloat(cs.paddingLeft)
                    });
                    probe.remove();
                    return insets;
                } catch (err) {
                    return empty;
                }
            };

            /**
             * Mobile bottom-sheet rect. heightRatio is of the safe viewport
             * (window minus top/bottom insets). Side inset is 4px plus left/right
             * safe-area. The sheet sits on top of safe-area-inset-bottom.
             */
            const mobileSheetRect = (vp, ratio, insets) => {
                const safe = normalizeInsets(insets);
                const viewW = toFinite(vp && vp.w, 0);
                const viewH = toFinite(vp && vp.h, 0);
                const safeH = Math.max(1, viewH - safe.top - safe.bottom);
                const h = Math.max(1, Math.round(safeH * toFinite(ratio, 0.55)));
                return {
                    x: safe.left + MOBILE_INSET,
                    y: Math.max(0, viewH - safe.bottom - h),
                    w: Math.max(1, viewW - safe.left - safe.right - MOBILE_INSET * 2),
                    h
                };
            };

            const resolveTopOffset = (topOffset) => {
                if (typeof topOffset === 'number' && Number.isFinite(topOffset)) {
                    return Math.max(0, topOffset);
                }
                const name = (typeof topOffset === 'string' && topOffset)
                    ? topOffset
                    : '--jp-header-height';
                const varName = name.startsWith('--') ? name : `--${name}`;
                try {
                    const raw = window.getComputedStyle(document.documentElement).getPropertyValue(varName);
                    const px = parseFloat(raw);
                    if (Number.isFinite(px)) {
                        return Math.max(0, px);
                    }
                } catch (err) {
                    // JSDOM or detached document
                }
                return 50;
            };

            const resolveEl = (ref) => {
                if (!ref) {
                    return null;
                }
                if (typeof ref === 'string') {
                    try {
                        return document.querySelector(ref);
                    } catch (err) {
                        return null;
                    }
                }
                if (typeof Node !== 'undefined' && ref instanceof Node) {
                    return ref;
                }
                if (ref.nodeType === 1) {
                    return ref;
                }
                return null;
            };

            const prefersReducedMotion = () => {
                try {
                    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                } catch (err) {
                    return false;
                }
            };

            /**
             * Load persisted panel geometry. Empty, malformed, or throwing storage
             * yields defaults. Legacy `openedAt` is read as `lastActiveAt`.
             */
            const loadState = (storage, key, defaults = {}) => {
                const fallback = {
                    x: defaults.x === undefined ? null : defaults.x,
                    y: defaults.y === undefined ? null : defaults.y,
                    w: toFinite(defaults.w, 360),
                    h: toFinite(defaults.h, 280),
                    open: !!defaults.open,
                    lastActiveAt: 0,
                    fromStorage: false
                };
                if (!storage || typeof storage.getItem !== 'function') {
                    return { ...fallback };
                }
                let raw;
                try {
                    raw = storage.getItem(key);
                } catch (err) {
                    return { ...fallback };
                }
                if (raw == null || raw === '') {
                    return { ...fallback };
                }
                try {
                    const parsed = JSON.parse(raw);
                    if (!parsed || typeof parsed !== 'object') {
                        return { ...fallback };
                    }
                    const lastActiveAt = toFinite(
                        parsed.lastActiveAt,
                        toFinite(parsed.openedAt, 0)
                    );
                    return {
                        x: parsed.x === undefined ? fallback.x : parsed.x,
                        y: parsed.y === undefined ? fallback.y : parsed.y,
                        w: parsed.w === undefined ? fallback.w : toFinite(parsed.w, fallback.w),
                        h: parsed.h === undefined ? fallback.h : toFinite(parsed.h, fallback.h),
                        open: parsed.open === undefined ? fallback.open : !!parsed.open,
                        lastActiveAt,
                        fromStorage: true
                    };
                } catch (err) {
                    return { ...fallback };
                }
            };

            /**
             * Persist x / y / w / h / open / lastActiveAt. Returns false if storage throws.
             */
            const saveState = (storage, key, state) => {
                if (!storage || typeof storage.setItem !== 'function') {
                    return false;
                }
                try {
                    storage.setItem(key, JSON.stringify({
                        x: state.x,
                        y: state.y,
                        w: state.w,
                        h: state.h,
                        open: !!state.open,
                        lastActiveAt: toFinite(state.lastActiveAt, 0)
                    }));
                    return true;
                } catch (err) {
                    return false;
                }
            };

            /**
             * Clamp a rect into the viewport. A null x / y places the panel
             * bottom-right. A viewport smaller than the minimum still yields a
             * usable (shrunk) rect.
             */
            const clamp = (rect, options = {}, viewport) => {
                const vp = viewport || viewportSize();
                const margin = toFinite(options.margin, 8);
                const minWidth = toFinite(options.minWidth, 240);
                const minHeight = toFinite(options.minHeight, 160);
                const topOff = resolveTopOffset(options.topOffset);
                const minX = margin;
                const minY = topOff + margin;
                const availW = Math.max(1, vp.w - margin - minX);
                const availH = Math.max(1, vp.h - margin - minY);
                let w = toFinite(rect && rect.w, minWidth);
                let h = toFinite(rect && rect.h, minHeight);
                w = Math.min(Math.max(w, minWidth), availW);
                h = Math.min(Math.max(h, minHeight), availH);
                if (availW < minWidth) {
                    w = availW;
                }
                if (availH < minHeight) {
                    h = availH;
                }
                w = Math.max(1, w);
                h = Math.max(1, h);
                let x = rect && rect.x;
                let y = rect && rect.y;
                if (x == null || !Number.isFinite(Number(x))) {
                    x = vp.w - margin - w;
                } else {
                    x = Number(x);
                }
                if (y == null || !Number.isFinite(Number(y))) {
                    y = vp.h - margin - h;
                } else {
                    y = Number(y);
                }
                const maxX = Math.max(minX, vp.w - margin - w);
                const maxY = Math.max(minY, vp.h - margin - h);
                x = Math.min(Math.max(x, minX), maxX);
                y = Math.min(Math.max(y, minY), maxY);
                return { x, y, w, h };
            };

            /**
             * Offset a rect that sits exactly on an occupied default position.
             * Repeats until free or eight steps. Default offset matches the
             * historical BubbleMap pair (-48, -48).
             */
            const cascade = (rect, occupiedRects = [], offset = DEFAULT_CASCADE) => {
                const ox = toFinite(offset && offset.offsetX, DEFAULT_CASCADE.offsetX);
                const oy = toFinite(offset && offset.offsetY, DEFAULT_CASCADE.offsetY);
                let next = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
                const taken = (candidate) => occupiedRects.some((other) => (
                    other && other.x === candidate.x && other.y === candidate.y
                ));
                for (let step = 0; step < 8; step++) {
                    if (!taken(next)) {
                        break;
                    }
                    next = { ...next, x: next.x + ox, y: next.y + oy };
                }
                return next;
            };

            /**
             * Preserve distance from the nearer edge when the viewport resizes,
             * then clamp. Avoids the absolute-clamp walk toward the top-left.
             */
            const reclampPreservingEdges = (rect, options, oldVp, newVp) => {
                if (!oldVp || !newVp || (oldVp.w === newVp.w && oldVp.h === newVp.h)) {
                    return clamp(rect, options, newVp || viewportSize());
                }
                const leftGap = rect.x;
                const rightGap = oldVp.w - (rect.x + rect.w);
                const topGap = rect.y;
                const bottomGap = oldVp.h - (rect.y + rect.h);
                let x = rect.x;
                let y = rect.y;
                if (rightGap < leftGap) {
                    x = newVp.w - rightGap - rect.w;
                }
                if (bottomGap < topGap) {
                    y = newVp.h - bottomGap - rect.h;
                }
                return clamp({ x, y, w: rect.w, h: rect.h }, options, newVp);
            };

            const dragMove = (startRect, startPtr, ptr, options, viewport) => {
                const dx = (ptr.clientX || 0) - (startPtr.clientX || 0);
                const dy = (ptr.clientY || 0) - (startPtr.clientY || 0);
                return clamp({
                    x: startRect.x + dx,
                    y: startRect.y + dy,
                    w: startRect.w,
                    h: startRect.h
                }, options, viewport);
            };

            const resizeMove = (startRect, startPtr, ptr, dir, options, viewport) => {
                const dx = (ptr.clientX || 0) - (startPtr.clientX || 0);
                const dy = (ptr.clientY || 0) - (startPtr.clientY || 0);
                const minW = toFinite(options.minWidth, 240);
                const minH = toFinite(options.minHeight, 160);
                let w = startRect.w;
                let h = startRect.h;
                if (dir.indexOf('e') !== -1) {
                    w = startRect.w + dx;
                }
                if (dir.indexOf('w') !== -1) {
                    w = startRect.w - dx;
                }
                if (dir.indexOf('s') !== -1) {
                    h = startRect.h + dy;
                }
                if (dir.indexOf('n') !== -1) {
                    h = startRect.h - dy;
                }
                w = Math.max(minW, w);
                h = Math.max(minH, h);
                let x = startRect.x;
                let y = startRect.y;
                if (dir.indexOf('w') !== -1) {
                    x = startRect.x + startRect.w - w;
                }
                if (dir.indexOf('n') !== -1) {
                    y = startRect.y + startRect.h - h;
                }
                return clamp({ x, y, w, h }, options, viewport);
            };

            const readElemRect = (el) => {
                if (!el || typeof el.getBoundingClientRect !== 'function') {
                    return null;
                }
                const r = el.getBoundingClientRect();
                if (!r.width && !r.height) {
                    return null;
                }
                return { x: r.left, y: r.top, w: r.width, h: r.height };
            };

            const applyRectStyles = (el, rect, zIndex) => {
                if (!el || !el.style) {
                    return;
                }
                el.style.position = 'fixed';
                el.style.left = `${rect.x}px`;
                el.style.top = `${rect.y}px`;
                el.style.width = `${rect.w}px`;
                el.style.height = `${rect.h}px`;
                if (zIndex != null) {
                    el.style.zIndex = String(zIndex);
                }
            };

            const shouldIgnoreDrag = (target, ignore) => {
                if (!target || !ignore) {
                    return false;
                }
                if (typeof ignore === 'string') {
                    return !!(target.closest && target.closest(ignore));
                }
                if (ignore.nodeType && ignore.contains) {
                    return ignore.contains(target);
                }
                return false;
            };

            const isMobileViewport = (mobile) => {
                if (!mobile || !mobile.breakpoint) {
                    return false;
                }
                return viewportSize().w < toFinite(mobile.breakpoint, 768);
            };

            const centerScaleRect = () => {
                const vp = viewportSize();
                return {
                    x: Math.max(0, Math.round(vp.w / 2) - 20),
                    y: Math.max(0, Math.round(vp.h / 2) - 20),
                    w: 40,
                    h: 40
                };
            };

            const bandOf = (inst) => (inst.opts.aboveDialogs ? Z_BAND_ABOVE : Z_BAND_DEFAULT);

            const assignZOrder = () => {
                const groups = new Map();
                registry.forEach((inst) => {
                    if (!inst.state.open) {
                        return;
                    }
                    const band = bandOf(inst);
                    if (!groups.has(band)) {
                        groups.set(band, []);
                    }
                    groups.get(band).push(inst);
                });
                groups.forEach((members, band) => {
                    members.sort((a, b) => a.state.lastActiveAt - b.state.lastActiveAt);
                    members.forEach((inst, index) => {
                        const slot = Math.min(index, Z_SLOTS - 1);
                        inst.state.zIndex = band + slot * Z_STRIDE;
                        inst._applyDom();
                    });
                });
            };

            const openInstsFrontFirst = () => {
                const open = [];
                registry.forEach((inst) => {
                    if (inst.state.open) {
                        open.push(inst);
                    }
                });
                open.sort((a, b) => b.state.lastActiveAt - a.state.lastActiveAt);
                return open;
            };

            const enforceExclusiveOnResize = () => {
                const byGroup = new Map();
                registry.forEach((inst) => {
                    if (!inst.state.open || inst.opts.autoResize === false) {
                        return;
                    }
                    const key = inst.opts.group;
                    if (!byGroup.has(key)) {
                        byGroup.set(key, []);
                    }
                    byGroup.get(key).push(inst);
                });
                byGroup.forEach((members, group) => {
                    const shouldEnforce = members.some((inst) => (
                        inst.opts.mobile.exclusive && isMobileViewport(inst.opts.mobile)
                    ));
                    if (!shouldEnforce) {
                        return;
                    }
                    const keep = openInstsFrontFirst().find((inst) => (
                        inst.state.open
                        && inst.opts.autoResize !== false
                        && inst.opts.group === group
                    ));
                    members.forEach((inst) => {
                        if (inst !== keep) {
                            inst.handle.hardClose();
                        }
                    });
                });
            };

            const onSharedResize = () => {
                registry.forEach((inst) => {
                    if (inst.opts.autoResize === false) {
                        return;
                    }
                    inst.reclamp({ fromViewport: true });
                });
                enforceExclusiveOnResize();
            };

            const onSharedEscape = (e) => {
                if (!e || e.key !== 'Escape') {
                    return;
                }
                if (document.querySelector('.jp-dialog-show')) {
                    return;
                }
                if (document.querySelector(
                    '.jp-jpselect-dropdown.jp-jpselect-open, .jp-taginput-suggest-dropdown.jp-taginput-suggest-open'
                )) {
                    return;
                }
                const active = document.activeElement;
                if (!active || active === document.body || active === document.documentElement) {
                    return;
                }
                let target = null;
                registry.forEach((inst) => {
                    if (!inst.state.open || !inst.el || !inst.el.contains(active)) {
                        return;
                    }
                    target = inst;
                });
                if (!target) {
                    return;
                }
                if (e.preventDefault) {
                    e.preventDefault();
                }
                if (e.stopPropagation) {
                    e.stopPropagation();
                }
                target.handle.close();
            };

            const ensureSharedListeners = () => {
                if (typeof window === 'undefined') {
                    return;
                }
                if (!sharedResizeBound) {
                    window.addEventListener('resize', onSharedResize);
                    sharedResizeBound = true;
                }
                if (!sharedEscapeBound && typeof document !== 'undefined') {
                    document.addEventListener('keydown', onSharedEscape, true);
                    sharedEscapeBound = true;
                }
            };

            const releaseSharedListeners = () => {
                if (registry.size > 0) {
                    return;
                }
                if (sharedResizeBound) {
                    window.removeEventListener('resize', onSharedResize);
                    sharedResizeBound = false;
                }
                if (sharedEscapeBound) {
                    document.removeEventListener('keydown', onSharedEscape, true);
                    sharedEscapeBound = false;
                }
            };

            const normalizeResizeHandles = (value) => {
                if (value === false) {
                    return { mode: 'manual', dirs: [] };
                }
                const src = (value && typeof value === 'object') ? value : {};
                return {
                    mode: src.mode === 'manual' ? 'manual' : 'inject',
                    dirs: Array.isArray(src.dirs) ? src.dirs.slice() : ALL_DIRS.slice()
                };
            };

            const cascadeOffsetOf = (cascadeOpt) => {
                if (cascadeOpt === true) {
                    return DEFAULT_CASCADE;
                }
                if (cascadeOpt && typeof cascadeOpt === 'object') {
                    return {
                        offsetX: toFinite(cascadeOpt.offsetX, DEFAULT_CASCADE.offsetX),
                        offsetY: toFinite(cascadeOpt.offsetY, DEFAULT_CASCADE.offsetY)
                    };
                }
                return null;
            };

            const playGhost = (inst, direction, token) => {
                const durationMs = toFinite(inst.opts.animate.durationMs, 300);
                if (prefersReducedMotion() || durationMs <= 0) {
                    return Promise.resolve();
                }
                const run = async () => {
                    if (typeof inst.opts.nextTick === 'function') {
                        try {
                            await inst.opts.nextTick();
                        } catch (err) {
                            // consumer nextTick failed; continue with current DOM
                        }
                    }
                    const panelRect = inst._displayRect();
                    const launcherEl = resolveEl(inst.opts.launcher);
                    const launchRect = readElemRect(launcherEl);
                    const fallback = centerScaleRect();
                    const from = direction === 'open' ? (launchRect || fallback) : panelRect;
                    const to = direction === 'open' ? panelRect : (launchRect || fallback);
                    const ghost = document.createElement('div');
                    ghost.className = 'jp-float-panel-ghost';
                    ghost.setAttribute('aria-hidden', 'true');
                    applyRectStyles(ghost, from, inst.state.zIndex + Z_GHOST_OFFSET);
                    ghost.style.transition = [
                        `left ${durationMs}ms ease`,
                        `top ${durationMs}ms ease`,
                        `width ${durationMs}ms ease`,
                        `height ${durationMs}ms ease`
                    ].join(', ');
                    document.body.appendChild(ghost);
                    inst._ghost = ghost;
                    await new Promise((resolve) => {
                        let done = false;
                        const finish = () => {
                            if (done) {
                                return;
                            }
                            done = true;
                            clearTimeout(safety);
                            ghost.removeEventListener('transitionend', onEnd);
                            if (ghost.parentNode) {
                                ghost.parentNode.removeChild(ghost);
                            }
                            if (inst._ghost === ghost) {
                                inst._ghost = null;
                            }
                            resolve();
                        };
                        const onEnd = (evt) => {
                            if (!evt || evt.target === ghost) {
                                finish();
                            }
                        };
                        ghost.addEventListener('transitionend', onEnd);
                        const safety = setTimeout(finish, durationMs + 80);
                        const commit = () => {
                            if (token !== inst._animToken) {
                                finish();
                                return;
                            }
                            applyRectStyles(ghost, to, inst.state.zIndex + Z_GHOST_OFFSET);
                        };
                        if (typeof requestAnimationFrame === 'function') {
                            requestAnimationFrame(() => {
                                requestAnimationFrame(commit);
                            });
                        } else {
                            setTimeout(commit, 16);
                        }
                    });
                };
                return run();
            };

            /**
             * Create a floating panel handle.
             * @param {Object} options - See docs/jpulse-ui-reference.md
             * @returns {Object|null} Handle, or null when `id` is missing
             */
            const create = (options = {}) => {
                const id = options.id;
                if (!id) {
                    console.warn('- jPulse.UI.floatPanel: id is required');
                    return null;
                }
                const existing = registry.get(id);
                if (existing) {
                    console.warn(`- jPulse.UI.floatPanel: panel '${id}' already exists`);
                    return existing.handle;
                }

                const defaults = {
                    x: null,
                    y: null,
                    w: 360,
                    h: 280,
                    open: false,
                    ...(options.defaults || {})
                };
                const mobile = options.mobile === false
                    ? { breakpoint: 0, mode: 'sheet', heightRatio: 0.55, exclusive: false }
                    : {
                        breakpoint: 768,
                        mode: 'sheet',
                        heightRatio: 0.55,
                        exclusive: false,
                        ...(options.mobile || {})
                    };
                const opts = {
                    id,
                    storageKey: options.storageKey || `jp:floatPanel:${id}`,
                    group: options.group || 'default',
                    aboveDialogs: options.aboveDialogs === true,
                    minWidth: toFinite(options.minWidth, 240),
                    minHeight: toFinite(options.minHeight, 160),
                    margin: toFinite(options.margin, 8),
                    topOffset: options.topOffset === undefined ? '--jp-header-height' : options.topOffset,
                    cascade: options.cascade,
                    dragHandle: options.dragHandle || '[data-jp-panel-drag]',
                    dragIgnore: options.dragIgnore || 'button, a, input, select, textarea, [data-jp-panel-close]',
                    resizeHandles: normalizeResizeHandles(options.resizeHandles),
                    mobile,
                    animate: { durationMs: 300, ...(options.animate || {}) },
                    persistDebounceMs: options.persistDebounceMs === undefined ? 300 : toFinite(options.persistDebounceMs, 300),
                    autoResize: options.autoResize !== false,
                    launcher: options.launcher,
                    nextTick: options.nextTick,
                    onChange: options.onChange,
                    onOpen: options.onOpen,
                    onClose: options.onClose,
                    onRaise: options.onRaise
                };
                const clampOpts = {
                    minWidth: opts.minWidth,
                    minHeight: opts.minHeight,
                    margin: opts.margin,
                    topOffset: opts.topOffset
                };
                const storage = options.storage || defaultStorage();
                const loaded = loadState(storage, opts.storageKey, defaults);
                const vp0 = viewportSize();
                let desktop = clamp({
                    x: loaded.x,
                    y: loaded.y,
                    w: loaded.w,
                    h: loaded.h
                }, clampOpts, vp0);
                const offset = cascadeOffsetOf(opts.cascade);
                if (offset && !loaded.fromStorage) {
                    const occupied = [];
                    registry.forEach((other) => {
                        occupied.push({ x: other.state.x, y: other.state.y });
                    });
                    desktop = clamp(cascade(desktop, occupied, offset), clampOpts, vp0);
                }

                const inst = {
                    id,
                    opts,
                    storage,
                    el: resolveEl(options.el),
                    state: {
                        x: desktop.x,
                        y: desktop.y,
                        w: desktop.w,
                        h: desktop.h,
                        open: !!loaded.open,
                        lastActiveAt: toFinite(loaded.lastActiveAt, 0),
                        zIndex: options.aboveDialogs === true ? Z_BAND_ABOVE : Z_BAND_DEFAULT,
                        mobile: isMobileViewport(mobile),
                        dragging: false,
                        resizing: false
                    },
                    _prevVp: vp0,
                    _surfaceVisible: !!loaded.open,
                    _destroyed: false,
                    _animToken: 0,
                    _queue: null,
                    _running: null,
                    _ghost: null,
                    _persistTimer: null,
                    _dragSession: null,
                    _injected: [],
                    _closeBtns: [],
                    _dragEl: null
                };

                inst._displayRect = () => {
                    if (!inst.state.mobile) {
                        return {
                            x: inst.state.x,
                            y: inst.state.y,
                            w: inst.state.w,
                            h: inst.state.h,
                            zIndex: inst.state.zIndex
                        };
                    }
                    const vp = viewportSize();
                    const sheet = mobileSheetRect(
                        vp,
                        inst.opts.mobile.heightRatio,
                        readSafeAreaInsets()
                    );
                    return {
                        x: sheet.x,
                        y: sheet.y,
                        w: sheet.w,
                        h: sheet.h,
                        zIndex: inst.state.zIndex
                    };
                };

                inst._applyDom = () => {
                    const el = inst.el;
                    if (!el || !el.style) {
                        return;
                    }
                    const rect = inst._displayRect();
                    applyRectStyles(el, rect, inst.state.zIndex);
                    el.style.display = (inst.state.open && inst._surfaceVisible) ? 'flex' : 'none';
                    el.classList.add('jp-float-panel');
                    el.classList.toggle('jp-float-panel--mobile', !!inst.state.mobile);
                    el.classList.toggle('jp-float-panel--dragging', !!inst.state.dragging);
                    el.classList.toggle('jp-float-panel--resizing', !!inst.state.resizing);
                    el.classList.toggle('jp-float-panel--front', !!(inst.state.open && inst.handle && inst.handle.isFront()));
                };

                inst._emit = (reason) => {
                    inst._applyDom();
                    if (typeof inst.opts.onChange === 'function') {
                        inst.opts.onChange(inst._displayRect(), {
                            open: inst.state.open,
                            front: !!(inst.handle && inst.handle.isFront()),
                            mobile: inst.state.mobile,
                            dragging: inst.state.dragging,
                            resizing: inst.state.resizing,
                            reason: reason || 'update'
                        });
                    }
                };

                inst._persist = (immediate) => {
                    const write = () => {
                        inst._persistTimer = null;
                        saveState(inst.storage, inst.opts.storageKey, inst.state);
                    };
                    if (inst._persistTimer) {
                        clearTimeout(inst._persistTimer);
                        inst._persistTimer = null;
                    }
                    if (immediate || !inst.opts.persistDebounceMs) {
                        write();
                        return;
                    }
                    inst._persistTimer = setTimeout(write, inst.opts.persistDebounceMs);
                };

                inst._teardownGhost = () => {
                    inst._animToken += 1;
                    if (inst._ghost && inst._ghost.parentNode) {
                        inst._ghost.parentNode.removeChild(inst._ghost);
                    }
                    inst._ghost = null;
                };

                inst._endPointerSession = () => {
                    if (!inst._dragSession) {
                        return;
                    }
                    const sess = inst._dragSession;
                    inst._dragSession = null;
                    document.removeEventListener('pointermove', sess.onMove);
                    document.removeEventListener('pointerup', sess.onUp);
                    document.removeEventListener('pointercancel', sess.onUp);
                    document.removeEventListener('mousemove', sess.onMove);
                    document.removeEventListener('mouseup', sess.onUp);
                    inst.state.dragging = false;
                    inst.state.resizing = false;
                    inst._persist();
                    inst._emit(sess.kind === 'resize' ? 'resize' : 'drag');
                };

                inst._setDesktop = (rect, reason) => {
                    inst.state.x = rect.x;
                    inst.state.y = rect.y;
                    inst.state.w = rect.w;
                    inst.state.h = rect.h;
                    inst._emit(reason);
                };

                inst.reclamp = (flags = {}) => {
                    if (inst._destroyed) {
                        return inst._displayRect();
                    }
                    const vp = viewportSize();
                    inst.state.mobile = isMobileViewport(inst.opts.mobile);
                    const desktop = { x: inst.state.x, y: inst.state.y, w: inst.state.w, h: inst.state.h };
                    const next = (flags.fromViewport && inst._prevVp)
                        ? reclampPreservingEdges(desktop, clampOpts, inst._prevVp, vp)
                        : clamp(desktop, clampOpts, vp);
                    inst._prevVp = vp;
                    inst.state.x = next.x;
                    inst.state.y = next.y;
                    inst.state.w = next.w;
                    inst.state.h = next.h;
                    inst._persist();
                    inst._emit('reclamp');
                    return inst._displayRect();
                };

                const closeOthersExclusive = () => {
                    if (!inst.state.mobile || !inst.opts.mobile.exclusive) {
                        return;
                    }
                    registry.forEach((other) => {
                        if (other === inst) {
                            return;
                        }
                        if (other.opts.group !== inst.opts.group) {
                            return;
                        }
                        if (other.state.open) {
                            other.handle.hardClose();
                        }
                    });
                };

                const doOpen = async () => {
                    if (inst._destroyed) {
                        return;
                    }
                    if (inst.state.open && inst._surfaceVisible) {
                        inst.handle.raise();
                        focusPanel();
                        return;
                    }
                    const token = inst._animToken + 1;
                    inst._animToken = token;
                    inst.state.lastActiveAt = Date.now();
                    inst.state.open = true;
                    inst._surfaceVisible = false;
                    inst.state.mobile = isMobileViewport(inst.opts.mobile);
                    assignZOrder();
                    closeOthersExclusive();
                    inst._persist();
                    inst._emit('open-start');
                    await playGhost(inst, 'open', token);
                    if (inst._destroyed || token !== inst._animToken) {
                        return;
                    }
                    inst._surfaceVisible = true;
                    inst._emit('open');
                    focusPanel();
                    if (typeof inst.opts.onOpen === 'function') {
                        inst.opts.onOpen(inst.handle);
                    }
                };

                const focusPanel = () => {
                    const el = inst.el;
                    if (!el || typeof el.focus !== 'function') {
                        return;
                    }
                    if (!el.hasAttribute('tabindex')) {
                        el.setAttribute('tabindex', '-1');
                    }
                    try {
                        el.focus({ preventScroll: true });
                    } catch (err) {
                        try {
                            el.focus();
                        } catch (err2) {
                            // not focusable
                        }
                    }
                };

                const focusLauncher = () => {
                    const launcherEl = resolveEl(inst.opts.launcher);
                    if (launcherEl && typeof launcherEl.focus === 'function') {
                        try {
                            launcherEl.focus();
                        } catch (err) {
                            // not focusable
                        }
                    }
                };

                const doClose = async () => {
                    if (inst._destroyed || !inst.state.open) {
                        return;
                    }
                    const token = inst._animToken + 1;
                    inst._animToken = token;
                    inst._surfaceVisible = false;
                    inst._applyDom();
                    await playGhost(inst, 'close', token);
                    if (inst._destroyed || token !== inst._animToken) {
                        return;
                    }
                    inst.state.open = false;
                    assignZOrder();
                    inst._persist(true);
                    inst._emit('close');
                    if (typeof inst.opts.onClose === 'function') {
                        inst.opts.onClose(inst.handle);
                    }
                    focusLauncher();
                };

                const pump = async () => {
                    if (inst._running) {
                        return inst._running;
                    }
                    inst._running = (async () => {
                        while (inst._queue && !inst._destroyed) {
                            const action = inst._queue;
                            inst._queue = null;
                            if (action === 'open') {
                                await doOpen();
                            } else if (action === 'close') {
                                await doClose();
                            }
                        }
                    })();
                    try {
                        await inst._running;
                    } finally {
                        inst._running = null;
                    }
                };

                const enqueue = (action) => {
                    inst._queue = action;
                    return pump();
                };

                const startPointer = (evt, kind, dir) => {
                    if (inst._destroyed || inst.state.mobile || !inst.state.open) {
                        return;
                    }
                    if (evt && evt.button != null && evt.button !== 0) {
                        return;
                    }
                    if (kind === 'drag' && shouldIgnoreDrag(evt && evt.target, inst.opts.dragIgnore)) {
                        return;
                    }
                    if (evt && evt.preventDefault) {
                        evt.preventDefault();
                    }
                    inst.handle.raise();
                    const startRect = {
                        x: inst.state.x,
                        y: inst.state.y,
                        w: inst.state.w,
                        h: inst.state.h
                    };
                    const startPtr = {
                        clientX: evt && evt.clientX != null ? evt.clientX : 0,
                        clientY: evt && evt.clientY != null ? evt.clientY : 0
                    };
                    inst._endPointerSession();
                    inst.state.dragging = kind === 'drag';
                    inst.state.resizing = kind === 'resize';
                    inst._emit(kind === 'resize' ? 'resize-start' : 'drag-start');
                    const onMove = (moveEvt) => {
                        if (!inst._dragSession) {
                            return;
                        }
                        const ptr = {
                            clientX: moveEvt.clientX,
                            clientY: moveEvt.clientY
                        };
                        const next = kind === 'resize'
                            ? resizeMove(startRect, startPtr, ptr, dir, clampOpts, viewportSize())
                            : dragMove(startRect, startPtr, ptr, clampOpts, viewportSize());
                        inst._setDesktop(next, kind);
                    };
                    const onUp = () => {
                        inst._endPointerSession();
                    };
                    inst._dragSession = { kind, onMove, onUp };
                    document.addEventListener('pointermove', onMove);
                    document.addEventListener('pointerup', onUp);
                    document.addEventListener('pointercancel', onUp);
                    document.addEventListener('mousemove', onMove);
                    document.addEventListener('mouseup', onUp);
                };

                const bindDom = () => {
                    const el = inst.el;
                    if (!el) {
                        return;
                    }
                    inst._onPanelDown = (e) => {
                        if (!inst.state.open) {
                            return;
                        }
                        inst.handle.raise();
                        const target = e && e.target;
                        if (target && target.closest && target.closest(
                            'button, a, input, select, textarea, [data-jp-panel-close], [data-jp-panel-resize], [contenteditable="true"]'
                        )) {
                            return;
                        }
                        focusPanel();
                    };
                    if (!el.hasAttribute('tabindex')) {
                        el.setAttribute('tabindex', '-1');
                    }
                    el.addEventListener('pointerdown', inst._onPanelDown);
                    inst._onPanelFocus = () => {
                        if (!inst.state.open) {
                            return;
                        }
                        inst.handle.raise();
                    };
                    el.addEventListener('focusin', inst._onPanelFocus);
                    inst._onDragKey = (e) => {
                        if (!e || !inst.state.open || inst.state.mobile) {
                            return;
                        }
                        if (e.target !== el) {
                            return;
                        }
                        const keys = {
                            ArrowLeft: [-1, 0],
                            ArrowRight: [1, 0],
                            ArrowUp: [0, -1],
                            ArrowDown: [0, 1]
                        };
                        const delta = keys[e.key];
                        if (!delta) {
                            return;
                        }
                        if (e.preventDefault) {
                            e.preventDefault();
                        }
                        const step = e.shiftKey ? 32 : 8;
                        const next = clamp({
                            x: inst.state.x + delta[0] * step,
                            y: inst.state.y + delta[1] * step,
                            w: inst.state.w,
                            h: inst.state.h
                        }, clampOpts, viewportSize());
                        inst.handle.raise();
                        inst._setDesktop(next, 'nudge');
                        inst._persist();
                    };
                    el.addEventListener('keydown', inst._onDragKey);

                    const dragEl = (typeof inst.opts.dragHandle === 'string')
                        ? el.querySelector(inst.opts.dragHandle)
                        : resolveEl(inst.opts.dragHandle);
                    if (dragEl) {
                        if (!dragEl.getAttribute('aria-label')) {
                            dragEl.setAttribute('aria-label', I18N_DRAG);
                        }
                        inst._onDragDown = (e) => {
                            inst.handle.startDrag(e);
                        };
                        dragEl.addEventListener('pointerdown', inst._onDragDown);
                        inst._dragEl = dragEl;
                    }

                    inst._onCloseClick = (e) => {
                        if (e && e.preventDefault) {
                            e.preventDefault();
                        }
                        if (e && e.stopPropagation) {
                            e.stopPropagation();
                        }
                        inst.handle.close();
                    };
                    inst._closeBtns = Array.prototype.slice.call(
                        el.querySelectorAll('[data-jp-panel-close]')
                    );
                    inst._closeBtns.forEach((btn) => {
                        if (!btn.getAttribute('aria-label')) {
                            btn.setAttribute('aria-label', I18N_CLOSE);
                        }
                        btn.addEventListener('click', inst._onCloseClick);
                    });

                    const dirs = opts.resizeHandles.dirs;
                    if (opts.resizeHandles.mode === 'inject' && dirs.length) {
                        dirs.forEach((dir) => {
                            const handleEl = document.createElement('div');
                            handleEl.className = `jp-float-panel-resize jp-float-panel-resize--${dir}`;
                            handleEl.setAttribute('data-jp-panel-resize', dir);
                            handleEl.setAttribute('data-jp-panel-resize-injected', '1');
                            handleEl.setAttribute('role', 'separator');
                            handleEl.setAttribute('aria-label', I18N_RESIZE.replace('%DIR%', dir));
                            handleEl.addEventListener('pointerdown', (e) => {
                                if (e.stopPropagation) {
                                    e.stopPropagation();
                                }
                                inst.handle.startResize(e, dir);
                            });
                            el.appendChild(handleEl);
                            inst._injected.push(handleEl);
                        });
                    } else {
                        dirs.forEach((dir) => {
                            const handleEl = el.querySelector(`[data-jp-panel-resize="${dir}"]`);
                            if (!handleEl) {
                                return;
                            }
                            const onDown = (e) => {
                                if (e.stopPropagation) {
                                    e.stopPropagation();
                                }
                                inst.handle.startResize(e, dir);
                            };
                            handleEl.addEventListener('pointerdown', onDown);
                            inst._injected.push({ el: handleEl, onDown, manual: true });
                        });
                    }
                };

                const unbindDom = () => {
                    const el = inst.el;
                    if (el && inst._onPanelDown) {
                        el.removeEventListener('pointerdown', inst._onPanelDown);
                    }
                    if (el && inst._onPanelFocus) {
                        el.removeEventListener('focusin', inst._onPanelFocus);
                    }
                    if (el && inst._onDragKey) {
                        el.removeEventListener('keydown', inst._onDragKey);
                    }
                    if (inst._dragEl && inst._onDragDown) {
                        inst._dragEl.removeEventListener('pointerdown', inst._onDragDown);
                    }
                    inst._closeBtns.forEach((btn) => {
                        btn.removeEventListener('click', inst._onCloseClick);
                    });
                    inst._injected.forEach((item) => {
                        if (item && item.manual) {
                            item.el.removeEventListener('pointerdown', item.onDown);
                            return;
                        }
                        if (item && item.parentNode) {
                            item.parentNode.removeChild(item);
                        }
                    });
                    inst._injected = [];
                    inst._closeBtns = [];
                    inst._dragEl = null;
                };

                const handle = {
                    get state() {
                        return inst.state;
                    },
                    open: () => {
                        if (inst._destroyed) {
                            return Promise.resolve();
                        }
                        if (inst.state.open && inst._surfaceVisible && !inst._running) {
                            handle.raise();
                            focusPanel();
                            return Promise.resolve();
                        }
                        return enqueue('open');
                    },
                    close: () => {
                        if (inst._destroyed || (!inst.state.open && !inst._running)) {
                            return Promise.resolve();
                        }
                        return enqueue('close');
                    },
                    toggle: () => (inst.state.open ? handle.close() : handle.open()),
                    raise: () => {
                        if (inst._destroyed || !inst.state.open) {
                            return;
                        }
                        inst.state.lastActiveAt = Date.now();
                        assignZOrder();
                        inst._persist();
                        inst._emit('raise');
                        if (typeof inst.opts.onRaise === 'function') {
                            inst.opts.onRaise(handle);
                        }
                    },
                    hardClose: () => {
                        if (inst._destroyed) {
                            return;
                        }
                        inst._queue = null;
                        inst._teardownGhost();
                        inst._endPointerSession();
                        const wasOpen = inst.state.open;
                        inst.state.open = false;
                        inst._surfaceVisible = false;
                        assignZOrder();
                        inst._persist(true);
                        inst._emit('hardClose');
                        if (wasOpen && typeof inst.opts.onClose === 'function') {
                            inst.opts.onClose(handle);
                        }
                        focusLauncher();
                    },
                    isOpen: () => !!inst.state.open,
                    isFront: () => {
                        if (!inst.state.open) {
                            return false;
                        }
                        const frontInst = openInstsFrontFirst()[0];
                        return !!(frontInst && frontInst.id === inst.id);
                    },
                    getRect: () => inst._displayRect(),
                    setRect: (rect = {}) => {
                        if (inst._destroyed) {
                            return inst._displayRect();
                        }
                        const next = clamp({
                            x: rect.x === undefined ? inst.state.x : rect.x,
                            y: rect.y === undefined ? inst.state.y : rect.y,
                            w: rect.w === undefined ? inst.state.w : rect.w,
                            h: rect.h === undefined ? inst.state.h : rect.h
                        }, clampOpts, viewportSize());
                        inst._setDesktop(next, 'setRect');
                        inst._persist();
                        return inst._displayRect();
                    },
                    reclamp: (flags) => inst.reclamp(flags),
                    startDrag: (evt) => {
                        startPointer(evt, 'drag');
                    },
                    startResize: (evt, dir) => {
                        startPointer(evt, 'resize', dir || 'se');
                    },
                    style: () => {
                        const rect = inst._displayRect();
                        return {
                            position: 'fixed',
                            left: `${rect.x}px`,
                            top: `${rect.y}px`,
                            width: `${rect.w}px`,
                            height: `${rect.h}px`,
                            zIndex: String(rect.zIndex),
                            display: (inst.state.open && inst._surfaceVisible) ? 'flex' : 'none'
                        };
                    },
                    destroy: () => {
                        if (inst._destroyed) {
                            return;
                        }
                        inst._queue = null;
                        inst._teardownGhost();
                        inst._endPointerSession();
                        if (inst._persistTimer) {
                            clearTimeout(inst._persistTimer);
                            inst._persistTimer = null;
                        }
                        unbindDom();
                        inst._destroyed = true;
                        registry.delete(id);
                        releaseSharedListeners();
                    }
                };

                inst.handle = handle;
                registry.set(id, inst);
                ensureSharedListeners();
                bindDom();
                assignZOrder();
                inst._applyDom();
                if (inst.state.open) {
                    inst._surfaceVisible = true;
                    inst._applyDom();
                    inst._emit('init');
                    if (typeof inst.opts.onOpen === 'function') {
                        inst.opts.onOpen(handle);
                    }
                } else {
                    inst._emit('init');
                }
                return handle;
            };

            return {
                create,
                get: (id) => {
                    const inst = registry.get(id);
                    return inst ? inst.handle : null;
                },
                list: () => openInstsFrontFirst().map((inst) => inst.handle),
                front: () => {
                    const inst = openInstsFrontFirst()[0];
                    return inst ? inst.handle : null;
                },
                closeFront: () => {
                    const inst = openInstsFrontFirst()[0];
                    if (!inst) {
                        return Promise.resolve();
                    }
                    return inst.handle.close();
                },
                reclampAll: () => {
                    registry.forEach((inst) => {
                        inst.reclamp({ fromViewport: true });
                    });
                },
                _engine: {
                    loadState,
                    saveState,
                    clamp,
                    cascade,
                    dragMove,
                    resizeMove,
                    reclampPreservingEdges,
                    readSafeAreaInsets,
                    mobileSheetRect,
                    Z_PANEL_MIN,
                    Z_PANEL_MAX,
                    Z_STRIDE,
                    Z_GHOST_OFFSET,
                    Z_BAND_ABOVE,
                    Z_SLOTS
                }
            };
        })(),

        /**
         * Accordion component for grouped sections with mutual exclusion
         */
        accordion: {
            /**
             * Register an accordion with automatic decoration detection
             * @param {string} elementId - The ID of the .jp-accordion element
             * @param {Object} options - Configuration options
             * @returns {Object} Handle object with methods for controlling the accordion
             */
            register: (elementId, options = {}) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.accordion: Accordion element with ID '${elementId}' not found`);
                    return null;
                }

                const defaultOptions = {
                    exclusive: true,
                    initOpen: null,
                    onSectionChange: null
                };

                const config = { ...defaultOptions, ...options };

                // Setup the accordion
                jPulse.UI.accordion._setup(element, config);

                // Return handle object for method chaining and cleaner API
                return {
                    elementId: elementId,
                    openSection: (index) => jPulse.UI.accordion._openSection(elementId, index),
                    closeAll: () => jPulse.UI.accordion._closeAll(elementId),
                    getOpenSection: () => jPulse.UI.accordion._getOpenSection(elementId)
                };
            },

            // ========================================
            // INTERNAL ACCORDION FUNCTIONS
            // ========================================

            /**
             * Setup an accordion with automatic decoration detection
             * @param {Element} accordionElement - The .jp-accordion element
             * @param {Object} config - Configuration options
             */
            _setup: (accordionElement, config) => {
                // Detect decoration style based on parent context
                const hasParentSection = accordionElement.closest('.jp-section, .local-section, [class*="-section"]');

                if (hasParentSection) {
                    accordionElement.classList.add('jp-accordion-nested');
                } else {
                    accordionElement.classList.add('jp-accordion-standalone');
                }

                // Find all accordion sections
                const sections = accordionElement.querySelectorAll('.jp-accordion-section');

                sections.forEach((section, index) => {
                    // Setup each section
                    jPulse.UI.accordion._setupSection(section, index, config);
                });

                // Store config on element
                accordionElement._jpAccordionConfig = config;

                // Open initial section if specified
                if (config.initOpen !== null && config.initOpen >= 0 && config.initOpen < sections.length) {
                    jPulse.UI.accordion._openSection(accordionElement.id, config.initOpen);
                }
            },

            /**
             * Setup individual accordion section
             * @param {Element} section - The .jp-accordion-section element
             * @param {number} index - Section index
             * @param {Object} config - Configuration options
             */
            _setupSection: (section, index, config) => {
                // Find header (h3 or h4 element)
                const header = section.querySelector('h3, h4');
                if (!header) {
                    console.warn('- jPulse.UI.accordion: Accordion section missing required h3 or h4 element');
                    return;
                }

                // Add arrow if it doesn't exist
                let arrow = header.querySelector('.jp-accordion-arrow');
                if (!arrow) {
                    arrow = document.createElement('span');
                    arrow.className = 'jp-accordion-arrow';
                    arrow.textContent = '▶';
                    header.appendChild(arrow);
                }

                // Set initial state
                section.classList.remove('jp-accordion-expanded');
                arrow.textContent = '▶';

                // Store section index
                section.dataset.sectionIndex = index;

                // Add click handler
                header.addEventListener('click', () => {
                    const accordion = section.closest('.jp-accordion');
                    jPulse.UI.accordion._toggleSection(accordion.id, index);
                });

                // Add cursor pointer style
                header.style.cursor = 'pointer';
            },

            /**
             * Toggle a specific accordion section
             * @param {string} accordionId - The accordion element ID
             * @param {number} sectionIndex - Section index to toggle
             */
            _toggleSection: (accordionId, sectionIndex) => {
                const accordion = document.getElementById(accordionId);
                if (!accordion) return;

                const config = accordion._jpAccordionConfig || {};
                const sections = accordion.querySelectorAll('.jp-accordion-section');
                const targetSection = sections[sectionIndex];

                if (!targetSection) return;

                const isExpanded = targetSection.classList.contains('jp-accordion-expanded');

                if (isExpanded) {
                    // Close the section
                    jPulse.UI.accordion._collapseSection(targetSection);
                } else {
                    // If exclusive, close all other sections first
                    if (config.exclusive) {
                        sections.forEach(section => {
                            if (section !== targetSection) {
                                jPulse.UI.accordion._collapseSection(section);
                            }
                        });
                    }

                    // Open the target section
                    jPulse.UI.accordion._expandSection(targetSection);
                }

                // Call onSectionChange callback
                if (config.onSectionChange && typeof config.onSectionChange === 'function') {
                    const openIndex = jPulse.UI.accordion._getOpenSection(accordionId);
                    config.onSectionChange(openIndex, sectionIndex);
                }
            },

            /**
             * Open a specific section by index
             * @param {string} accordionId - The accordion element ID
             * @param {number} sectionIndex - Section index to open
             */
            _openSection: (accordionId, sectionIndex) => {
                const accordion = document.getElementById(accordionId);
                if (!accordion) return;

                const sections = accordion.querySelectorAll('.jp-accordion-section');
                const targetSection = sections[sectionIndex];

                if (!targetSection) return;

                const config = accordion._jpAccordionConfig || {};

                // If exclusive, close all other sections first
                if (config.exclusive) {
                    sections.forEach(section => {
                        if (section !== targetSection) {
                            jPulse.UI.accordion._collapseSection(section);
                        }
                    });
                }

                // Open the target section
                jPulse.UI.accordion._expandSection(targetSection);

                // Call onSectionChange callback
                if (config.onSectionChange && typeof config.onSectionChange === 'function') {
                    const openIndex = jPulse.UI.accordion._getOpenSection(accordionId);
                    config.onSectionChange(openIndex, sectionIndex);
                }
            },

            /**
             * Close all sections
             * @param {string} accordionId - The accordion element ID
             */
            _closeAll: (accordionId) => {
                const accordion = document.getElementById(accordionId);
                if (!accordion) return;

                const sections = accordion.querySelectorAll('.jp-accordion-section');
                sections.forEach(section => {
                    jPulse.UI.accordion._collapseSection(section);
                });
            },

            /**
             * Get the index of the currently open section
             * @param {string} accordionId - The accordion element ID
             * @returns {number|null} Index of open section or null if none open
             */
            _getOpenSection: (accordionId) => {
                const accordion = document.getElementById(accordionId);
                if (!accordion) return null;

                const sections = accordion.querySelectorAll('.jp-accordion-section');
                for (let i = 0; i < sections.length; i++) {
                    if (sections[i].classList.contains('jp-accordion-expanded')) {
                        return i;
                    }
                }
                return null;
            },

            /**
             * Expand an accordion section
             * @param {Element} section - The section element to expand
             */
            _expandSection: (section) => {
                const arrow = section.querySelector('.jp-accordion-arrow');

                section.classList.add('jp-accordion-expanded');
                if (arrow) arrow.textContent = '▼';

                // Trigger custom event
                section.dispatchEvent(new CustomEvent('jp-accordion-expanded', {
                    detail: { section: section, index: parseInt(section.dataset.sectionIndex) }
                }));
            },

            /**
             * Collapse an accordion section
             * @param {Element} section - The section element to collapse
             */
            _collapseSection: (section) => {
                const arrow = section.querySelector('.jp-accordion-arrow');

                section.classList.remove('jp-accordion-expanded');
                if (arrow) arrow.textContent = '▶';

                // Trigger custom event
                section.dispatchEvent(new CustomEvent('jp-accordion-collapsed', {
                    detail: { section: section, index: parseInt(section.dataset.sectionIndex) }
                }));
            }
        },

        /**
         * Breadcrumb navigation system
         * Auto-generates breadcrumb trail based on navigation hierarchy and current URL
         */
        breadcrumbs: {
            _initialized: false,
            _breadcrumbElement: null,
            _homeLabel: 'Home',
            _navConfig: null,

            /**
             * Initialize breadcrumb navigation
             * @param {Object} options - Configuration options
             * @param {string} options.currentUrl - Current page URL
             * @param {Object} options.navigation - Navigation structure
             * @param {string} options.homeLabel - Label for home breadcrumb
             * @returns {Object} Handle object with breadcrumb control methods
             */
            init: (options = {}) => {
                // Prevent double initialization
                if (jPulse.UI.breadcrumbs._initialized) {
                    return;
                }

                // Store config in internal variables
                jPulse.UI.breadcrumbs._homeLabel = options.homeLabel || 'Home';
                jPulse.UI.breadcrumbs._navConfig = jPulse.UI.navigation._sanitizeNavStructure(options.navigation);

                if (!jPulse.UI.breadcrumbs._navConfig) {
                    console.warn('- jPulse.UI.breadcrumbs: No navigation structure provided');
                    return null;
                }

                // Find or create breadcrumb container
                let breadcrumbDiv = document.querySelector('.jp-breadcrumb');
                if (!breadcrumbDiv) {
                    breadcrumbDiv = document.createElement('div');
                    breadcrumbDiv.className = 'jp-breadcrumb';
                    document.body.insertBefore(breadcrumbDiv, document.body.firstChild);
                }

                jPulse.UI.breadcrumbs._breadcrumbElement = breadcrumbDiv;

                // Add class to body to enable breadcrumb-specific styling
                document.body.classList.add('jp-breadcrumbs-enabled');

                // Listen for URL changes (for SPA navigation)
                jPulse.UI.breadcrumbs._setupUrlChangeListener();

                // Generate breadcrumb content
                jPulse.UI.breadcrumbs._generateBreadcrumb();

                jPulse.UI.breadcrumbs._initialized = true;

                return {
                    refresh: () => jPulse.UI.breadcrumbs.refresh(),
                    destroy: () => jPulse.UI.breadcrumbs.destroy()
                };
            },

            /**
             * Setup URL change listener for SPA navigation
             */
            _setupUrlChangeListener: () => {
                // Listen for popstate events (back/forward button)
                window.addEventListener('popstate', () => {
                    jPulse.UI.breadcrumbs._generateBreadcrumb();
                });

                // Override pushState and replaceState to catch programmatic navigation
                const originalPushState = history.pushState;
                const originalReplaceState = history.replaceState;

                history.pushState = function(...args) {
                    originalPushState.apply(history, args);
                    setTimeout(() => {
                        jPulse.UI.breadcrumbs._generateBreadcrumb();
                    }, 100); // Small delay to ensure DOM is updated
                };

                history.replaceState = function(...args) {
                    originalReplaceState.apply(history, args);
                    setTimeout(() => {
                        jPulse.UI.breadcrumbs._generateBreadcrumb();
                    }, 100);
                };
            },

            /**
             * Generate breadcrumb trail based on current URL and navigation structure
             */
            _generateBreadcrumb: () => {
                const breadcrumbDiv = jPulse.UI.breadcrumbs._breadcrumbElement;
                if (!breadcrumbDiv) {
                    return;
                }

                const currentUrl = window.location.pathname;
                // W-098: Use merged navigation structure with fallback for backward compatibility
                const navConfig = jPulse.UI.breadcrumbs._navConfig
                    || (window.jPulseNavigation && window.jPulseNavigation.site)
                    || window.jPulseSiteNavigation;

                if (!navConfig) {
                    console.warn('- jPulse.UI.breadcrumbs: No navigation structure found');
                    return;
                }

                // Find breadcrumb trail
                const trail = jPulse.UI.breadcrumbs._findBreadcrumbTrail(currentUrl, navConfig);

                if (trail.length === 0) {
                    breadcrumbDiv.style.display = 'none';
                    return;
                }

                // Clear existing content
                breadcrumbDiv.innerHTML = '';
                breadcrumbDiv.style.display = '';

                // Build breadcrumb HTML
                trail.forEach((item, index) => {
                    const isLast = index === trail.length - 1;

                    if (isLast) {
                        // Current page - no link
                        const span = document.createElement('span');
                        span.className = 'jp-breadcrumb-current';
                        if (item.icon) {
                            const iconHTML = jPulse.UI.navigation._renderIcon(item.icon, 'jp-breadcrumb-icon');
                            span.innerHTML = `${iconHTML} ${item.label}`;
                        } else {
                            span.textContent = item.label;
                        }
                        breadcrumbDiv.appendChild(span);
                    } else {
                        // Parent pages - with links
                        const link = document.createElement('a');
                        link.href = item.url;
                        link.className = 'jp-breadcrumb-link';
                        if (item.icon) {
                            const iconHTML = jPulse.UI.navigation._renderIcon(item.icon, 'jp-breadcrumb-icon');
                            link.innerHTML = `${iconHTML} ${item.label}`;
                        } else {
                            link.textContent = item.label;
                        }
                        breadcrumbDiv.appendChild(link);

                        // Add separator
                        const separator = document.createElement('span');
                        separator.className = 'jp-breadcrumb-separator';
                        separator.textContent = '❯';
                        breadcrumbDiv.appendChild(separator);
                    }
                });

                // Apply ellipsis if content overflows
                jPulse.UI.breadcrumbs._applyEllipsis();
            },

            /**
             * Find breadcrumb trail for current URL
             * Uses bottom-up search like site navigation
             * @param {string} currentUrl - Current page URL
             * @param {Object} navConfig - Navigation structure
             * @returns {Array} Breadcrumb trail items
             */
            _findBreadcrumbTrail: (currentUrl, navConfig) => {
                const trail = [];

                // Always start with Home (implicitly prepended)
                trail.push({
                    label: jPulse.UI.breadcrumbs._homeLabel,
                    url: '/',
                    icon: '🏠'
                });

                // BOTTOM-UP DIRECTORY-LEVEL SEARCH ALGORITHM
                // Start from the deepest URL path and work backwards through directory levels

                // Generate directory levels from deepest to shallowest
                const urlParts = currentUrl.split('/').filter(part => part.length > 0);
                const directoryLevels = [];

                // Add full URL
                directoryLevels.push(currentUrl);

                // Add progressively shorter paths
                for (let i = urlParts.length - 1; i > 0; i--) {
                    const pathParts = urlParts.slice(0, i);
                    directoryLevels.push('/' + pathParts.join('/') + '/');
                }

                // Add root
                directoryLevels.push('/');

                let bestMatch = null;
                let bestMatchSection = null;

                // Check each directory level from deepest to shallowest
                for (const dirLevel of directoryLevels) {
                    // Search all sections for matches at this directory level
                    for (const [sectionKey, section] of Object.entries(navConfig)) {
                        // Check for registered dynamic pages (like jPulseDocs)
                        const pages = jPulse.UI.navigation._registeredPages[sectionKey] || section.pages;

                        if (pages) {
                            // For directory-level search, only check for EXACT matches
                            const exactPageMatch = jPulse.UI.breadcrumbs._findExactMatch(dirLevel, pages, section);
                            if (exactPageMatch) {
                                bestMatch = exactPageMatch;
                                bestMatchSection = sectionKey;
                                break; // Found exact match at this directory level, stop searching sections
                            }
                        }

                        // Check section itself for match at this directory level
                        if (dirLevel === section.url) {
                            bestMatch = { item: section, isSection: true };
                            bestMatchSection = sectionKey;
                            break;
                        }
                    }

                    // If we found a match at this directory level, stop going up
                    if (bestMatch) {
                        break;
                    }
                }

                // Build trail from the best match
                if (bestMatch) {
                    if (bestMatch.isSection) {
                        // Just the section - add section and try to extract page name from URL
                        trail.push({
                            label: bestMatch.item.label,
                            url: bestMatch.item.url,
                            icon: bestMatch.item.icon
                        });

                        // If current URL is deeper than section URL, extract page name
                        if (currentUrl !== bestMatch.item.url && currentUrl.startsWith(bestMatch.item.url)) {
                            const pagePath = currentUrl.replace(bestMatch.item.url, '').replace(/^\/+|\/+$/g, '');
                            if (pagePath) {
                                // Extract filename and convert to readable label
                                const filename = pagePath.split('/').pop().replace(/\.(shtml|html)$/, '');
                                const pageLabel = filename
                                    .split(/[-_]/)
                                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                                    .join(' ');

                                trail.push({
                                    label: pageLabel,
                                    url: currentUrl,
                                    icon: null
                                });
                            }
                        }
                    } else {
                        // Section + pages trail - but check if we need to extract unknown page
                        const section = navConfig[bestMatchSection];
                        trail.push({
                            label: section.label,
                            url: section.url,
                            icon: section.icon
                        });

                        // Check if the matched page URL is the same as section URL (like dashboard)
                        // but current URL is different - this means we have an unknown page in this section
                        if (bestMatch.trail.length === 1 &&
                            bestMatch.trail[0].url === section.url &&
                            currentUrl !== section.url &&
                            currentUrl.startsWith(section.url)) {

                            // Extract page name from current URL instead of using the matched page
                            const pagePath = currentUrl.replace(section.url, '').replace(/^\/+|\/+$/g, '');
                            if (pagePath) {
                                const filename = pagePath.split('/').pop().replace(/\.(shtml|html)$/, '');
                                const pageLabel = filename
                                    .split(/[-_]/)
                                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                                    .join(' ');

                                trail.push({
                                    label: pageLabel,
                                    url: currentUrl,
                                    icon: null
                                });
                            } else {
                                // Add the matched trail as fallback
                                trail.push(...bestMatch.trail);
                            }
                        } else {
                            // Add the matched trail normally
                            trail.push(...bestMatch.trail);
                        }
                    }
                }

                return trail;
            },

            /**
             * Find exact URL match in pages (no prefix matching)
             * @param {string} currentUrl - Current page URL
             * @param {Object} pages - Pages object to search
             * @param {Object} parentSection - Parent section for context
             * @returns {Object|null} Exact match with trail or null
             */
            _findExactMatch: (currentUrl, pages, parentSection) => {
                for (const [pageKey, page] of Object.entries(pages)) {
                    // Handle both absolute and relative URLs
                    let pageUrl = page.url;

                    // If page URL is relative and we're in a section, make it absolute
                    if (parentSection && !pageUrl.startsWith('/')) {
                        pageUrl = parentSection.url + pageUrl;
                    }

                    // Only exact matches
                    if (currentUrl === pageUrl) {
                        return {
                            url: pageUrl,
                            trail: [{
                                label: page.label,
                                url: pageUrl,
                                icon: page.icon
                            }]
                        };
                    }

                    // Check nested pages recursively for exact matches only
                    if (page.pages) {
                        const nestedMatch = jPulse.UI.breadcrumbs._findExactMatch(currentUrl, page.pages, parentSection);
                        if (nestedMatch) {
                            // Prepend current page to the trail
                            return {
                                url: nestedMatch.url,
                                trail: [{
                                    label: page.label,
                                    url: pageUrl,
                                    icon: page.icon
                                }, ...nestedMatch.trail]
                            };
                        }
                    }
                }

                return null; // No exact match found
            },

            /**
             * Find deepest matching page in a pages structure (recursive)
             * @param {string} currentUrl - Current page URL
             * @param {Object} pages - Pages object to search
             * @param {Object} parentSection - Parent section for context
             * @returns {Object|null} Best match with trail
             */
            _findDeepestMatch: (currentUrl, pages, parentSection) => {
                let bestMatch = null;
                let bestMatchLength = 0;
                let exactMatch = null;  // Prioritize exact matches

                for (const [pageKey, page] of Object.entries(pages)) {
                    // Handle both absolute and relative URLs
                    let pageUrl = page.url;

                    // If page URL is relative and we're in a section, make it absolute
                    if (parentSection && !pageUrl.startsWith('/')) {
                        pageUrl = parentSection.url + pageUrl;
                    }

                    // Prioritize exact matches
                    if (currentUrl === pageUrl) {
                        exactMatch = {
                            url: pageUrl,
                            trail: [{
                                label: page.label,
                                url: pageUrl,
                                icon: page.icon
                            }]
                        };
                        bestMatchLength = pageUrl.length;
                        break; // Exact match found, stop searching
                    }

                    // Check prefix match only if no exact match found
                    if (!exactMatch && currentUrl.startsWith(pageUrl) && pageUrl !== '/') {
                        if (pageUrl.length > bestMatchLength) {
                            bestMatch = {
                                url: pageUrl,
                                trail: [{
                                    label: page.label,
                                    url: pageUrl,
                                    icon: page.icon
                                }]
                            };
                            bestMatchLength = pageUrl.length;
                        }
                    }

                    // Check nested pages recursively
                    if (page.pages) {
                        const nestedMatch = jPulse.UI.breadcrumbs._findDeepestMatch(currentUrl, page.pages, parentSection);
                        if (nestedMatch && nestedMatch.url.length > bestMatchLength) {
                            // Prepend current page to the trail
                            bestMatch = {
                                url: nestedMatch.url,
                                trail: [{
                                    label: page.label,
                                    url: pageUrl,
                                    icon: page.icon
                                }, ...nestedMatch.trail]
                            };
                            bestMatchLength = nestedMatch.url.length;
                        }
                    }
                }

                // Return exact match if found, otherwise best prefix match
                if (exactMatch) {
                    return exactMatch;
                }

                // Fallback: try filename matching if no URL match found
                if (!bestMatch) {
                    const fileName = currentUrl.split('/').pop().replace('.shtml', '');
                    for (const [pageKey, page] of Object.entries(pages)) {
                        if (pageKey === fileName || page.url.includes(fileName)) {
                            let pageUrl = page.url;
                            if (parentSection && !pageUrl.startsWith('/')) {
                                pageUrl = parentSection.url + pageUrl;
                            }
                            bestMatch = {
                                url: pageUrl,
                                trail: [{
                                    label: page.label,
                                    url: pageUrl,
                                    icon: page.icon
                                }]
                            };
                            break;
                        }
                    }
                }

                return bestMatch;
            },

            /**
             * Apply ellipsis if breadcrumb content overflows window width
             */
            _applyEllipsis: () => {
                const breadcrumbDiv = jPulse.UI.breadcrumbs._breadcrumbElement;
                if (!breadcrumbDiv) return;

                // Check if content overflows
                if (breadcrumbDiv.scrollWidth > breadcrumbDiv.clientWidth) {
                    breadcrumbDiv.classList.add('jp-breadcrumb-ellipsis');
                } else {
                    breadcrumbDiv.classList.remove('jp-breadcrumb-ellipsis');
                }
            },

            /**
             * Refresh breadcrumb (useful when navigation changes or dynamic pages are registered)
             */
            refresh: () => {
                if (jPulse.UI.breadcrumbs._initialized) {
                    jPulse.UI.breadcrumbs._generateBreadcrumb();
                }
            },

            /**
             * Destroy breadcrumb
             */
            destroy: () => {
                if (jPulse.UI.breadcrumbs._breadcrumbElement) {
                    jPulse.UI.breadcrumbs._breadcrumbElement.remove();
                    jPulse.UI.breadcrumbs._breadcrumbElement = null;
                }
                jPulse.UI.breadcrumbs._initialized = false;
            }
        },

        /**
         * Tab interface widget for navigation and panel switching
         */
        tabs: {
            /**
             * Register a tab interface with automatic type detection
             * @param {string} elementId - The ID of the .jp-tabs element
             * @param {Object} options - Configuration options
             * @param {string} activeTabId - Active tab ID (optional)
             *                 - auto-detects active tab from the URL path if not specified (navigation tabs)
             *                 - panel tabs: a location hash that matches a tab id (for example #ai-tab) wins over this argument
             *                 - overrides options.activeTab
             * @returns {Object} Handle object with methods for controlling the tabs
             */
            register: (elementId, options = {}, activeTabId = null) => {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn(`- jPulse.UI.tabs: Tab element with ID '${elementId}' not found`);
                    return null;
                }

                // Auto-detect active tab from URL if not specified
                if (!activeTabId && options.tabs) {
                    const currentPath = window.location.pathname;
                    const matchingTab = options.tabs
                        .slice().reverse() // reverse to prioritize longer URLs
                        .find(tab => tab.url && currentPath.startsWith(tab.url));
                    if (matchingTab) {
                        activeTabId = matchingTab.id;
                    }
                }

                const defaultOptions = {
                    tabs: [],
                    activeTab: null,
                    linkActiveTab: false,
                    responsive: 'scroll',
                    onTabChange: null,
                    panelWidth: null,
                    panelHeight: null,
                    slideAnimation: true
                };

                const config = { ...defaultOptions, ...options };

                // activeTabId parameter takes precedence over options.activeTab
                const finalActiveTab = activeTabId || config.activeTab;

                // Detect tab type based on URL presence
                const hasNavTabs = config.tabs.some(tab => tab.url);
                const hasPanelTabs = config.tabs.some(tab => tab.panelId);

                if (hasNavTabs && hasPanelTabs) {
                    console.warn('- jPulse.UI.tabs: Mixed navigation and panel tabs in same group not supported');
                    return null;
                }

                const tabType = hasNavTabs ? 'navigation' : 'panel';

                // Panel tabs: a URL hash that equals a tab id opens that tab on arrival.
                // Clicks do not write the hash.
                let resolvedActiveTab = finalActiveTab;
                let openedFromHash = false;
                if (tabType === 'panel') {
                    const fromHash = jPulse.UI.tabs._tabIdFromHash(config.tabs);
                    if (fromHash) {
                        resolvedActiveTab = fromHash;
                        openedFromHash = true;
                    }
                }

                jPulse.UI.tabs._setup(element, config, resolvedActiveTab, tabType);
                if (openedFromHash) {
                    jPulse.UI.tabs._revealTab(element, resolvedActiveTab);
                }

                // Return handle object for method chaining and cleaner API
                return {
                    elementId: elementId,
                    tabType: tabType,
                    activateTab: (tabId) => jPulse.UI.tabs._activateTab(elementId, tabId),
                    getActiveTab: () => jPulse.UI.tabs._getActiveTab(elementId),
                    refresh: () => jPulse.UI.tabs._refresh(elementId),
                    destroy: () => jPulse.UI.tabs._destroy(elementId)
                };
            },

            /**
             * Render tabs and panels from a config-style schema (W-148 Phase 4).
             * Builds all tab buttons and panel content from schema.data, then calls register().
             * @param {string|Element} tabContainer - Tab strip container (id or element)
             * @param {string|Element} panelContainer - Container where panels will be built (id or element); panels are moved into .jp-tabs-panels by register()
             * @param {Object} schema - Resolved schema with schema.data (each block: _meta.order, _meta.tabLabel, _meta.description, and field definitions)
             * @param {Object} data - Config data (e.g. config.data) to populate panel fields
             * @param {Object} options - Optional: panelHeight, slideAnimation, responsive, fieldRenderer(blockKey, blockDef, blockData)
             * @returns {Object|null} Handle from register() or null
             */
            renderTabsAndPanelsFromSchema: (tabContainer, panelContainer, schema, data, options = {}) => {
                if (!schema || !schema.data || typeof schema.data !== 'object') return null;
                const tabEl = typeof tabContainer === 'string' ? document.getElementById(tabContainer) : tabContainer;
                const panelEl = typeof panelContainer === 'string' ? document.getElementById(panelContainer) : panelContainer;
                if (!tabEl || !panelEl) return null;

                const configData = (data && data.data) ? data.data : (data && typeof data === 'object' ? data : {});
                const blocks = Object.entries(schema.data)
                    .filter(([, def]) => def && typeof def === 'object')
                    .map(([blockKey, blockDef]) => ({
                        blockKey,
                        blockDef,
                        order: blockDef._meta?.order ?? 999,
                        tabLabel: blockDef._meta?.tabLabel ?? blockKey,
                        description: blockDef._meta?.description ?? ''
                    }));
                blocks.sort((a, b) => a.order - b.order || a.blockKey.localeCompare(b.blockKey));

                panelEl.innerHTML = '';
                const tabs = [];
                for (const { blockKey, blockDef, tabLabel, description } of blocks) {
                    const panelId = blockKey + '-panel';
                    const tabId = blockKey + '-tab';
                    const blockData = configData[blockKey] ?? {};
                    const maxCols = Math.max(1, parseInt(blockDef._meta?.maxColumns, 10) || 1);
                    const flowClass = 'jp-form-flow jp-form-flow-cols-' + maxCols;
                    const fieldsHtml = options.fieldRenderer && typeof options.fieldRenderer === 'function'
                        ? options.fieldRenderer(blockKey, blockDef, blockData)
                        : jPulse.UI.tabs._renderSchemaBlockFields(blockKey, blockDef, blockData);
                    const actionsHtml = jPulse.UI.tabs._renderSchemaBlockActions(blockDef);
                    const card = document.createElement('div');
                    card.id = panelId;
                    card.className = 'jp-panel';
                    card.innerHTML = '<div class="jp-card jp-schema-section">' +
                        (description ? '<div class="jp-panel-description">' + jPulse.string.sanitizeHtml(description) + '</div>' : '') +
                        '<div class="' + flowClass + '">' + fieldsHtml + actionsHtml + '</div>' +
                        '</div>';
                    panelEl.appendChild(card);
                    tabs.push({ id: tabId, label: tabLabel, panelId: panelId });
                }

                const tabContainerId = tabEl.id || 'config-tabs';
                const registerOptions = {
                    tabs,
                    panelHeight: options.panelHeight ?? '31rem',
                    slideAnimation: options.slideAnimation !== false,
                    responsive: options.responsive ?? 'scroll'
                };
                const firstTabId = tabs[0] ? tabs[0].id : null;
                const handle = jPulse.UI.tabs.register(tabContainerId, registerOptions, firstTabId);
                if (handle) {
                    // After register(), panel cards are MOVED from panelEl into the
                    // .jp-tabs-panels div inside tabEl.  Query from tabEl so the pipeline
                    // can find the rendered field elements.
                    handle.ready = jPulse.UI.tabs._runSchemaPostRender(tabEl, schema, configData);
                }
                return handle;
            },

            /**
             * Read flat-key tuning data attributes from a <select> element into a
             * plain options object suitable for jpSelect.init / jpCombo.init.
             * @param {Element} selectEl - <select> element with data-jp-* attributes
             * @returns {Object} Widget options bag
             */
            _widgetOptionsFromDataAttrs: (selectEl) => {
                const opts = {};
                if (!selectEl || !selectEl.dataset) return opts;
                const ds = selectEl.dataset;
                if (ds.jpSearch === '1' || ds.jpSearch === 'true') opts.search = true;
                if (ds.jpSearchPlaceholder) opts.searchPlaceholder = ds.jpSearchPlaceholder;
                if (ds.jpSelectAll === '1' || ds.jpSelectAll === 'true') opts.selectAll = true;
                if (ds.jpAllowCustom === '0' || ds.jpAllowCustom === 'false') opts.allowCustom = false;
                return opts;
            },

            /**
             * Replace the <option> children of a <select> with the resolved options list.
             * Honors the current value: matching options become selected; if the value is not
             * in the resolved list, no option is auto-selected (jpCombo's _jpComboSetValue
             * handles this case after init by adding [data-jpcombo-extra]).
             * @param {Element} fieldEl - <select> element
             * @param {Object} fieldDef - Schema field definition (unused; kept for API symmetry)
             * @param {Array} options - Array of {value, label} entries
             * @param {*} currentValue - Current value (scalar or array)
             */
            _applyLoadedOptions: (fieldEl, fieldDef, options, currentValue) => {
                if (!fieldEl || fieldEl.tagName !== 'SELECT') return;
                fieldEl.innerHTML = jPulse.UI.tabs._buildSelectOptionsHtml(options, currentValue);
            },

            /**
             * Toggle the loading state on a .jp-schema-field wrapper.
             * @param {Element} wrapEl - Wrapper element
             * @param {boolean} on - true = show loading, false = hide
             */
            _setFieldLoading: (wrapEl, on) => {
                if (!wrapEl) return;
                wrapEl.classList.toggle('jp-form-input-loading', !!on);
                const ctrl = wrapEl.querySelector('select, input');
                if (ctrl) ctrl.disabled = !!on;
            },

            /**
             * Render an inline error on a .jp-schema-field wrapper. Used when loadOptions
             * rejects; the field falls back to whatever static <option>s were initially
             * rendered (existing options or empty list).
             * @param {Element} wrapEl - Wrapper element
             * @param {string} message - Error message to display
             */
            _setFieldError: (wrapEl, message) => {
                if (!wrapEl) return;
                wrapEl.classList.add('jp-schema-field-error');
                let errEl = wrapEl.querySelector('.jp-schema-field-error-msg');
                if (!errEl) {
                    errEl = document.createElement('div');
                    errEl.className = 'jp-schema-field-error-msg jp-text-small';
                    wrapEl.appendChild(errEl);
                }
                errEl.textContent = message || 'Failed to load options';
            },

            /**
             * Run the schema-form post-render pipeline (W-189): for every field with
             * `loadOptions` and / or `onInit`, kick off loadOptions in parallel; on
             * settlement, populate options (or set error state), build ctx, run onInit,
             * then init the widget (jpSelect / jpCombo) with ctx.widgetOptions. After all
             * deferred fields settle, run the showWhen setup pass.
             * @param {Element} panelEl - Panel container holding the rendered fields
             * @param {Object} schema - Resolved schema (with schema.data)
             * @param {Object} configData - Block data keyed by blockKey (for current values)
             * @returns {Promise<void>} Resolves when all deferred fields are processed
             */
            _runSchemaPostRender: async (rootEl, schema, configData) => {
                if (!rootEl || !schema || !schema.data) return;
                const formEl = rootEl.closest && rootEl.closest('form') || rootEl;

                // Yield one microtask so the synchronous code that follows
                // renderTabsAndPanelsFromSchema (setFormData, initAll) completes before
                // we evaluate showWhen for the first time.  Without this yield, setupShowWhen
                // would run before setFormData populates field values, making all conditions
                // incorrect and causing showWhen-hidden fields to briefly flash visible.
                await Promise.resolve();
                jPulse.schemaForm.setupShowWhen(formEl);

                const allFields = jPulse.UI.input._walkSchemaFields(schema.data, '', 'view');
                const deferredFields = allFields.filter(({ fieldDef }) =>
                    fieldDef && (fieldDef.loadOptions !== undefined || fieldDef.onInit !== undefined || fieldDef.inputType === 'custom'));

                const processField = async ({ path, fieldDef }) => {
                    const fieldEl = rootEl.querySelector('[data-path="' + path.replace(/"/g, '\\"') + '"]');
                    if (!fieldEl) return;
                    const wrapEl = fieldEl.closest('.jp-schema-field');
                    const blockKey = path.split('.')[0];
                    const subPath = path.substring(blockKey.length + 1);
                    let currentValue = jPulse.UI.input.getByPath(configData[blockKey] || {}, subPath);
                    if (currentValue === undefined && fieldDef.default !== undefined) currentValue = fieldDef.default;

                    const ctx = {
                        field: fieldEl,
                        fieldDef,
                        value: currentValue,
                        formEl,
                        blockKey,
                        path,
                        schema,
                        widgetOptions: fieldEl.tagName === 'SELECT' ? jPulse.UI.tabs._widgetOptionsFromDataAttrs(fieldEl) : {}
                    };

                    if (fieldDef.inputType === 'custom') {
                        // W-194: resolve the plugin-supplied renderer and hand it the mount point.
                        // The renderer owns all UI/validation for this field; the framework only
                        // knows how to persist whatever value it reports via onChange.
                        const containerId = fieldEl.dataset.customContainer;
                        const container = containerId ? rootEl.querySelector('#' + containerId) : null;
                        const fn = jPulse.schemaForm._resolveCustomRenderer(fieldDef.renderer);
                        if (!fn) {
                            console.warn('- jPulse.schemaForm: custom renderer not found: ' + fieldDef.renderer);
                        } else if (!container) {
                            console.warn('- jPulse.schemaForm: custom renderer container missing: ' + path);
                        } else {
                            const onChange = (newValue) => {
                                fieldEl.value = JSON.stringify(newValue !== undefined ? newValue : null);
                                fieldEl.dispatchEvent(new Event('change', { bubbles: true }));
                            };
                            try {
                                fn({
                                    container,
                                    value: currentValue,
                                    onChange,
                                    schema: fieldDef,
                                    config: configData[blockKey] || {},
                                    disabled: !!fieldDef.disabled
                                });
                            } catch (e) {
                                console.warn('- jPulse.schemaForm: custom renderer failed: ' + path, e);
                            }
                        }
                    }

                    if (fieldDef.loadOptions !== undefined && fieldEl.tagName === 'SELECT') {
                        const fn = jPulse.schemaForm._resolveHandler(fieldDef.loadOptions);
                        let resolved = null;
                        let err = null;
                        if (fn) {
                            try { resolved = await fn(ctx); } catch (e) { err = e; }
                        }
                        jPulse.UI.tabs._setFieldLoading(wrapEl, false);
                        if (err) {
                            jPulse.UI.tabs._setFieldError(wrapEl, (err && err.message) || 'Failed to load options');
                        } else if (Array.isArray(resolved)) {
                            jPulse.UI.tabs._applyLoadedOptions(fieldEl, fieldDef, resolved, currentValue);
                        }
                    }

                    if (fieldDef.onInit !== undefined) {
                        const fn = jPulse.schemaForm._resolveHandler(fieldDef.onInit);
                        if (fn) {
                            try { await fn(ctx); } catch (e) {
                                console.warn('- jPulse.schemaForm.onInit failed: ' + path, e);
                            }
                        }
                    }

                    if (fieldEl.tagName === 'SELECT' && fieldEl.dataset.jpDeferInit === '1') {
                        try {
                            if (fieldEl.hasAttribute('data-jpcombo')) {
                                jPulse.UI.input.jpCombo.init(fieldEl, ctx.widgetOptions || {});
                            } else if (fieldEl.hasAttribute('data-jpselect')) {
                                jPulse.UI.input.jpSelect.init(fieldEl, ctx.widgetOptions || {});
                            }
                        } catch (e) {
                            console.warn('- jPulse.schemaForm: widget init failed: ' + path, e);
                        }
                        fieldEl.removeAttribute('data-jp-defer-init');
                        const valueStr = currentValue !== undefined && currentValue !== null ? String(currentValue) : '';
                        if (typeof fieldEl._jpComboSetValue === 'function') {
                            fieldEl._jpComboSetValue(valueStr);
                        } else if (typeof fieldEl._jpSelectUpdateCaption === 'function') {
                            if (!fieldEl.multiple) fieldEl.value = valueStr;
                            fieldEl._jpSelectUpdateCaption();
                        }
                    }
                };

                await Promise.allSettled(deferredFields.map(processField));
                jPulse.schemaForm.setupShowWhen(formEl);
            },

            /**
             * Resolve canonical inputType and `multiple` flag from a field def (W-189).
             * Applies the `multiselect` → `jpSelect` + multiple alias rewrite, and infers
             * a default inputType from `type` / `enum` / `options` when inputType is absent.
             * @param {Object} fieldDef - Schema field definition
             * @returns {{ inputType: string, multiple: boolean }}
             */
            _resolveInputType: (fieldDef) => {
                let inputType = fieldDef.inputType;
                let multiple = !!fieldDef.multiple;
                if (inputType === 'multiselect') {
                    inputType = 'jpSelect';
                    multiple = true;
                }
                if (!inputType) {
                    if (fieldDef.type === 'boolean') inputType = 'checkbox';
                    else if (fieldDef.type === 'number') inputType = 'number';
                    else if (fieldDef.type === 'button') inputType = 'button';
                    else if (fieldDef.enum || (fieldDef.options && fieldDef.options.length)) inputType = 'select';
                    else if (fieldDef.type === 'array') inputType = 'textarea';
                    else inputType = 'text';
                }
                return { inputType, multiple };
            },

            /**
             * Build <option> HTML for a select-type field. Honors a current value (single
             * scalar or array for multi-select) and marks matching options as selected.
             * @param {Array} optionsArr - Array of {value, label} or scalar option entries
             * @param {*} currentValue - Scalar or array
             * @returns {string} HTML string of <option> elements
             */
            _buildSelectOptionsHtml: (optionsArr, currentValue) => {
                if (!Array.isArray(optionsArr) || !optionsArr.length) return '';
                const escape = jPulse.string.escapeHtml;
                return optionsArr.map((opt) => {
                    const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : opt;
                    const lab = (opt && typeof opt === 'object' && opt.label !== undefined) ? escape(String(opt.label)) : escape(String(ov));
                    let selected;
                    if (Array.isArray(currentValue)) {
                        selected = currentValue.some((v) => v === ov || String(v) === String(ov));
                    } else {
                        selected = currentValue === ov || (currentValue !== undefined && currentValue !== null && String(currentValue) === String(ov));
                    }
                    return '<option value="' + escape(String(ov)) + '"' + (selected ? ' selected' : '') + '>' + lab + '</option>';
                }).join('');
            },

            /**
             * Resolve `showWhen` field paths to fully-qualified form (block.field) for
             * runtime evaluation. Bare names are resolved against the current block;
             * dotted paths pass through unchanged. Recurses into all/any compounds.
             * @param {Object} condition - showWhen condition tree
             * @param {string} currentBlockKey - Block key the field belongs to
             * @returns {Object} New condition with `field` paths fully qualified
             */
            _resolveShowWhenPaths: (condition, currentBlockKey) => {
                if (!condition || typeof condition !== 'object') return condition;
                const resolveOne = (cond) => {
                    if (!cond || typeof cond !== 'object') return cond;
                    if (Array.isArray(cond.all)) return Object.assign({}, cond, { all: cond.all.map(resolveOne) });
                    if (Array.isArray(cond.any)) return Object.assign({}, cond, { any: cond.any.map(resolveOne) });
                    if (typeof cond.field === 'string' && cond.field) {
                        const fieldPath = cond.field.indexOf('.') >= 0 ? cond.field : (currentBlockKey + '.' + cond.field);
                        return Object.assign({}, cond, { field: fieldPath });
                    }
                    return cond;
                };
                return resolveOne(condition);
            },

            /**
             * Render form fields HTML for one schema block (recursive; supports nested paths).
             * @param {string} blockKey - Block key (e.g. 'general', 'manifest')
             * @param {Object} blockDef - Block definition from schema.data[blockKey]
             * @param {Object} blockData - Block data (e.g. config.data[blockKey])
             * @returns {string} HTML string for field elements
             */
            _renderSchemaBlockFields: (blockKey, blockDef, blockData) => {
                const fields = jPulse.UI.input._walkSchemaFields(blockDef, '', 'view');
                const parts = [];
                const escape = jPulse.string.escapeHtml;
                for (const { path, fieldDef } of fields) {
                    const dataPath = blockKey + '.' + path;
                    const inputId = 'config-' + blockKey + '-' + path.replace(/\./g, '-');
                    const name = 'data.' + blockKey + '.' + path;
                    const label = fieldDef.label || path;
                    let value = jPulse.UI.input.getByPath(blockData, path);
                    if (value === undefined && fieldDef.default !== undefined) value = fieldDef.default;
                    const escapedLabel = escape(label);
                    const placeholder = (fieldDef.placeholder && escape(fieldDef.placeholder)) || '';
                    const dataPathAttr = ' data-path="' + escape(dataPath) + '"';
                    const { inputType, multiple } = jPulse.UI.tabs._resolveInputType(fieldDef);
                    const isSelectType = inputType === 'select' || inputType === 'jpSelect' || inputType === 'jpCombo';
                    const hasLoadOptions = isSelectType && fieldDef.loadOptions !== undefined;
                    const hasOnInit = fieldDef.onInit !== undefined;
                    const startNewRow = !!fieldDef.startNewRow;
                    const fullWidth = !!fieldDef.fullWidth || inputType === 'textarea' || inputType === 'help' || inputType === 'separator';
                    let wrapClass = 'jp-schema-field' + (startNewRow ? ' jp-schema-field-new-row' : '') + (fullWidth ? ' jp-schema-field-full' : '');
                    if (hasLoadOptions) wrapClass += ' jp-form-input-loading';
                    let wrapAttrs = '';
                    if (fieldDef.showWhen) {
                        const resolved = jPulse.UI.tabs._resolveShowWhenPaths(fieldDef.showWhen, blockKey);
                        const safeJson = JSON.stringify(resolved)
                            .replace(/&/g, '&amp;')
                            .replace(/"/g, '&quot;')
                            .replace(/</g, '&lt;')
                            .replace(/>/g, '&gt;');
                        wrapAttrs += ' data-jp-show-when="' + safeJson + '"';
                    }
                    const helpHtml = (fieldDef.help && typeof fieldDef.help === 'string') ? '<div class="jp-text-small jp-text-muted jp-mt-10">' + escape(fieldDef.help) + '</div>' : '';
                    const requiredAttr = fieldDef.required ? ' required' : '';

                    if (inputType === 'help') {
                        const content = (fieldDef.content && typeof fieldDef.content === 'string') ? jPulse.string.sanitizeHtml(fieldDef.content) : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-schema-help">' + content + '</div></div>');
                        continue;
                    }

                    if (inputType === 'separator') {
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-divider">' + (label ? '<span>' + escapedLabel + '</span>' : '') + '</div></div>');
                        continue;
                    }

                    if (inputType === 'fieldGrid') {
                        const rtEmptyRows = Math.max(1, parseInt(fieldDef.emptyRows, 10) || 2);
                        const rtMaxRows = Math.max(rtEmptyRows, parseInt(fieldDef.maxRows, 10) || 16);
                        const rtColumns = Array.isArray(fieldDef.columns) ? fieldDef.columns : [];
                        const rtColumnsJson = JSON.stringify(rtColumns).replace(/"/g, '&quot;');
                        let rtWrapClass = wrapClass;
                        if (rtWrapClass.indexOf('jp-schema-field-new-row') < 0) rtWrapClass += ' jp-schema-field-new-row';
                        if (rtWrapClass.indexOf('jp-schema-field-full') < 0) rtWrapClass += ' jp-schema-field-full';
                        const rtThHtml = rtColumns.map(function(col) {
                            const w = (col.width && typeof col.width === 'string') ? col.width : 'auto';
                            const colLabel = (col.label && typeof col.label === 'string') ? escape(col.label) : '';
                            return '<th style="width:' + w + '">' + colLabel + '</th>';
                        }).join('');
                        const rtBuildCellHtml = function(col) {
                            const colId = escape(String(col.id || ''));
                            const colInputType = col.inputType || 'text';
                            if (colInputType === 'select') {
                                const optionsHtml = (col.options || []).map(function(opt) {
                                    const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : opt;
                                    const ol = (opt && typeof opt === 'object' && opt.label !== undefined) ? opt.label : ov;
                                    const sel = (col.default !== undefined && String(ov) === String(col.default)) ? ' selected' : '';
                                    return '<option value="' + escape(String(ov)) + '"' + sel + '>' + escape(String(ol)) + '</option>';
                                }).join('');
                                return '<td><select data-col-id="' + colId + '">' + optionsHtml + '</select></td>';
                            } else if (colInputType === 'checkbox') {
                                return '<td><input type="checkbox" data-col-id="' + colId + '"></td>';
                            } else {
                                const t = colInputType === 'number' ? 'number' : 'text';
                                const ph = (col.placeholder && typeof col.placeholder === 'string') ? ' placeholder="' + escape(col.placeholder) + '"' : '';
                                return '<td><input type="' + t + '" data-col-id="' + colId + '"' + ph + '></td>';
                            }
                        };
                        const rtTrHtml = Array.from({ length: rtEmptyRows }, function(_, i) {
                            return '<tr data-row-idx="' + i + '">' + rtColumns.map(rtBuildCellHtml).join('') + '</tr>';
                        }).join('');
                        parts.push(
                            '<div class="' + rtWrapClass + '"' + wrapAttrs + '>' +
                            '<div class="jp-form-group">' +
                            '<label class="jp-form-label">' + escapedLabel + '</label>' +
                            '<div id="' + inputId + '-wrap" class="jp-field-grid-wrap" data-empty-rows="' + rtEmptyRows + '" data-max-rows="' + rtMaxRows + '">' +
                            '<table class="jp-field-grid" data-columns="' + rtColumnsJson + '">' +
                            '<thead><tr>' + rtThHtml + '</tr></thead>' +
                            '<tbody>' + rtTrHtml + '</tbody>' +
                            '</table>' +
                            '</div>' +
                            '<input type="hidden" id="' + inputId + '" name="' + name + '" class="jp-edit-field" ' + dataPathAttr + ' data-field-grid="' + inputId + '-wrap">' +
                            helpHtml +
                            '</div></div>'
                        );
                        continue;
                    }

                    if (inputType === 'custom') {
                        // W-194: escape hatch for plugin-supplied renderers. The framework only
                        // emits a mount point (container div) plus a hidden proxy field that
                        // carries the JSON-serialized value for setFormData/getFormData/save.
                        // The actual widget is rendered later, in the post-render pipeline
                        // (_runSchemaPostRender), once the container exists in the DOM.
                        const containerId = inputId + '-container';
                        let crWrapClass = wrapClass;
                        if (crWrapClass.indexOf('jp-schema-field-new-row') < 0) crWrapClass += ' jp-schema-field-new-row';
                        if (crWrapClass.indexOf('jp-schema-field-full') < 0) crWrapClass += ' jp-schema-field-full';
                        parts.push(
                            '<div class="' + crWrapClass + '"' + wrapAttrs + '>' +
                            '<div class="jp-form-group">' +
                            '<label class="jp-form-label">' + escapedLabel + '</label>' +
                            '<div id="' + containerId + '" class="jp-custom-field"></div>' +
                            '<input type="hidden" id="' + inputId + '" name="' + name + '" class="jp-edit-field" ' + dataPathAttr + ' data-custom-container="' + containerId + '">' +
                            helpHtml +
                            '</div></div>'
                        );
                        continue;
                    }

                    if (inputType === 'checkbox') {
                        const checked = value === true ? ' checked' : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-checkbox-group">' +
                            '<input type="checkbox" id="' + inputId + '" name="' + name + '" class="jp-edit-field" ' + dataPathAttr + ' value="true"' + checked + '>' +
                            '<label for="' + inputId + '">' + escapedLabel + '</label></div>' + helpHtml + '</div>');
                    } else if (inputType === 'segment') {
                        const optionsArr = (fieldDef.options && fieldDef.options.length) ? fieldDef.options : (fieldDef.enum || []).map((v) => (v && typeof v === 'object' ? v : { value: v, label: String(v) }));
                        const sizeClass = fieldDef.size === 'sm' ? ' jp-segment-sm' : '';
                        const equalClass = fieldDef.equal ? ' jp-segment-equal' : '';
                        const groupDisabled = fieldDef.disabled ? ' aria-disabled="true"' : '';
                        const ariaLabel = escape(label).replace(/"/g, '&quot;');
                        const segmentHtml = optionsArr.map((opt, idx) => {
                            const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : opt;
                            const lab = (opt && typeof opt === 'object' && opt.label !== undefined) ? escape(String(opt.label)) : escape(String(ov));
                            const checked = (value === ov || (value !== undefined && value !== null && String(value) === String(ov))) ? ' checked' : '';
                            const optDisabled = (fieldDef.disabled || (opt && typeof opt === 'object' && opt.disabled)) ? ' disabled' : '';
                            const rid = inputId + '-' + idx;
                            return '<label class="jp-segment-item" for="' + rid + '"><input type="radio" id="' + rid + '" name="' + name + '" class="jp-edit-field"' + (idx === 0 ? (dataPathAttr + requiredAttr) : '') + ' value="' + escape(String(ov)) + '"' + checked + optDisabled + '><span>' + lab + '</span></label>';
                        }).join('');
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label class="jp-form-label">' + escapedLabel + '</label>' +
                            '<div class="jp-segment' + sizeClass + equalClass + '" role="radiogroup" aria-label="' + ariaLabel + '"' + groupDisabled + '>' + segmentHtml + '</div>' + helpHtml + '</div></div>');
                    } else if (inputType === 'radio') {
                        const optionsArr = (fieldDef.options && fieldDef.options.length) ? fieldDef.options : (fieldDef.enum || []).map((v) => (v && typeof v === 'object' ? v : { value: v, label: String(v) }));
                        const layoutClass = fieldDef.layout === 'horizontal' ? ' jp-form-radio-group-horizontal' : '';
                        const radioHtml = optionsArr.map((opt, idx) => {
                            const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : opt;
                            const lab = (opt && typeof opt === 'object' && opt.label !== undefined) ? escape(String(opt.label)) : escape(String(ov));
                            const checked = (value === ov || (value !== undefined && value !== null && String(value) === String(ov))) ? ' checked' : '';
                            const rid = inputId + '-' + idx;
                            return '<label for="' + rid + '"><input type="radio" id="' + rid + '" name="' + name + '" class="jp-edit-field"' + (idx === 0 ? (dataPathAttr + requiredAttr) : '') + ' value="' + escape(String(ov)) + '"' + checked + '><span>' + lab + '</span></label>';
                        }).join('');
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label class="jp-form-label">' + escapedLabel + '</label>' +
                            '<div class="jp-form-radio-group' + layoutClass + '">' + radioHtml + '</div>' + helpHtml + '</div></div>');
                    } else if (inputType === 'checkboxGroup') {
                        const optionsArr = (fieldDef.options && fieldDef.options.length) ? fieldDef.options : (fieldDef.enum || []).map((v) => (v && typeof v === 'object' ? v : { value: v, label: String(v) }));
                        const valueArr = Array.isArray(value) ? value.map(String) : (value != null ? [String(value)] : []);
                        const cbHtml = optionsArr.map((opt, idx) => {
                            const ov = (opt && typeof opt === 'object' && opt.value !== undefined) ? opt.value : opt;
                            const lab = (opt && typeof opt === 'object' && opt.label !== undefined) ? escape(String(opt.label)) : escape(String(ov));
                            const checked = valueArr.includes(String(ov)) ? ' checked' : '';
                            const cid = inputId + '-' + idx;
                            return '<label for="' + cid + '"><input type="checkbox" id="' + cid + '" name="' + name + '[]" class="jp-edit-field"' + (idx === 0 ? dataPathAttr : '') + ' value="' + escape(String(ov)) + '"' + checked + '><span>' + lab + '</span></label>';
                        }).join('');
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label class="jp-form-label">' + escapedLabel + '</label>' +
                            '<div class="jp-form-checkbox-group">' + cbHtml + '</div>' + helpHtml + '</div></div>');
                    } else if (inputType === 'tagInput') {
                        const arr = Array.isArray(value) ? value : (value != null ? [value] : (fieldDef.default || []));
                        const displayValue = (jPulse.UI.input.tagInput && typeof jPulse.UI.input.tagInput.formatValue === 'function')
                            ? jPulse.UI.input.tagInput.formatValue(arr) : arr.join(', ');
                        const escapedDisplay = escape(displayValue);
                        const patternAttr = (fieldDef.pattern && typeof fieldDef.pattern === 'string') ? ' data-pattern="' + escape(fieldDef.pattern) + '"' : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' +
                            '<input type="text" id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" data-taginput ' + dataPathAttr + patternAttr + requiredAttr + (placeholder ? ' placeholder="' + placeholder + '"' : '') + ' value="' + escapedDisplay + '">' + helpHtml + '</div></div>');
                    } else if (inputType === 'textarea') {
                        const arr = Array.isArray(value) ? value : (value != null ? [value] : (fieldDef.default || []));
                        const textareaValue = arr.join('\n');
                        const escapedTextarea = escape(textareaValue);
                        const textareaWrap = wrapClass.indexOf('jp-schema-field-new-row') >= 0 ? wrapClass : (wrapClass + ' jp-schema-field-new-row');
                        const rows = Math.max(1, parseInt(fieldDef.rows, 10) || 3);
                        parts.push('<div class="' + textareaWrap + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' +
                            '<textarea id="' + inputId + '" name="' + name + '" class="jp-form-textarea jp-edit-field" ' + dataPathAttr + requiredAttr + ' rows="' + rows + '">' + escapedTextarea + '</textarea>' + helpHtml + '</div></div>');
                    } else if (inputType === 'number') {
                        const escapedValue = value !== undefined && value !== null ? escape(String(value)) : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' +
                            '<input type="number" id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" ' + dataPathAttr + requiredAttr + ' value="' + escapedValue + '">' + helpHtml + '</div></div>');
                    } else if (inputType === 'slider') {
                        const numVal = value !== undefined && value !== null ? Number(value) : (fieldDef.default !== undefined ? Number(fieldDef.default) : (fieldDef.min !== undefined ? Number(fieldDef.min) : 0));
                        const escapedValue = escape(String(numVal));
                        const sliderMin = fieldDef.min !== undefined ? ' data-slider-min="' + escape(String(fieldDef.min)) + '"' : '';
                        const sliderMax = fieldDef.max !== undefined ? ' data-slider-max="' + escape(String(fieldDef.max)) + '"' : '';
                        const sliderStep = fieldDef.step !== undefined ? ' data-slider-step="' + escape(String(fieldDef.step)) + '"' : '';
                        const sliderDefault = fieldDef.default !== undefined ? ' data-slider-default="' + escape(String(fieldDef.default)) + '"' : '';
                        const sliderSuffix = fieldDef.suffix !== undefined && fieldDef.suffix !== null ? ' data-slider-suffix="' + escape(String(fieldDef.suffix)) + '"' : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' +
                            '<input type="number" id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" data-slider ' + dataPathAttr + sliderMin + sliderMax + sliderStep + sliderDefault + sliderSuffix + ' value="' + escapedValue + '">' + helpHtml + '</div></div>');
                    } else if (isSelectType) {
                        const optionsArr = (fieldDef.options && fieldDef.options.length) ? fieldDef.options : (fieldDef.enum || []).map((v) => (v && typeof v === 'object' ? v : { value: v, label: String(v) }));
                        const optionHtml = jPulse.UI.tabs._buildSelectOptionsHtml(optionsArr, value);
                        let widgetAttr = '';
                        if (inputType === 'jpSelect') widgetAttr = ' data-jpselect';
                        else if (inputType === 'jpCombo') widgetAttr = ' data-jpcombo';
                        const multipleAttr = (multiple && (inputType === 'jpSelect' || inputType === 'select')) ? ' multiple' : '';
                        let tuningAttrs = '';
                        if (fieldDef.search) tuningAttrs += ' data-jp-search="1"';
                        if (fieldDef.searchPlaceholder) tuningAttrs += ' data-jp-search-placeholder="' + escape(String(fieldDef.searchPlaceholder)) + '"';
                        if (fieldDef.selectAll) tuningAttrs += ' data-jp-select-all="1"';
                        if (inputType === 'jpCombo' && fieldDef.allowCustom === false) tuningAttrs += ' data-jp-allow-custom="0"';
                        const placeholderAttr = (placeholder && (inputType === 'jpCombo' || inputType === 'jpSelect')) ? ' placeholder="' + placeholder + '"' : '';
                        const deferAttr = (hasLoadOptions || (hasOnInit && (inputType === 'jpSelect' || inputType === 'jpCombo'))) ? ' data-jp-defer-init="1"' : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' +
                            '<select id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field"' + widgetAttr + multipleAttr + tuningAttrs + placeholderAttr + deferAttr + requiredAttr + ' ' + dataPathAttr + '>' + optionHtml + '</select>' + helpHtml + '</div></div>');
                    } else if (inputType === 'button' || fieldDef.type === 'button') {
                        const titleAttr = (fieldDef.title && typeof fieldDef.title === 'string') ? ' title="' + escape(fieldDef.title) + '"' : '';
                        const actionAttr = (fieldDef.action && typeof fieldDef.action === 'string') ? ' data-action="' + escape(fieldDef.action) + '"' : '';
                        const callbackAttr = (fieldDef.callback && typeof fieldDef.callback === 'string') ? ' data-callback="' + escape(fieldDef.callback) + '"' : '';
                        parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group" style="margin:0;"><button type="button" class="jp-btn jp-btn-secondary"' + titleAttr + actionAttr + callbackAttr + '>' + escapedLabel + '</button></div>' + helpHtml + '</div>');
                    } else {
                        const rawValue = value !== undefined && value !== null ? String(value) : '';
                        const isSensitive = jPulse.UI.input.isSensitiveField(fieldDef)
                            || (fieldDef.sensitive !== false && inputType === 'password');
                        const htmlInputType = (isSensitive || inputType === 'password' || inputType === 'email' || inputType === 'url' || inputType === 'tel')
                            ? (isSensitive ? 'password' : inputType)
                            : 'text';
                        const typeAttr = ' type="' + htmlInputType + '"';
                        const readonlyAttr = fieldDef.readonly ? ' readonly' : '';
                        if (isSensitive) {
                            const isMask = jPulse.UI.input.isSensitiveMask(rawValue);
                            const displayValue = isMask ? '' : escape(rawValue);
                            const initialValue = isMask ? jPulse.UI.input.SENSITIVE_MASK : escape(rawValue);
                            const state = isMask ? 'masked' : (rawValue === '' ? 'empty' : 'plain');
                            const statusPlaceholder = isMask
                                ? escape(jPulse.UI.input._sensitiveLabel('configured'))
                                : (rawValue === ''
                                    ? escape(jPulse.UI.input._sensitiveLabel('notConfigured'))
                                    : placeholder);
                            const fieldRequiredAttr = (isMask || rawValue !== '') ? '' : requiredAttr;
                            const revealHidden = state === 'masked' ? '' : ' jp-hidden';
                            const eyeHidden = state === 'plain' ? '' : ' jp-hidden';
                            const revealLabel = escape(jPulse.UI.input._sensitiveLabel('reveal'));
                            const showLabel = escape(jPulse.UI.input._sensitiveLabel('showPassword'));
                            const pwdWrapper = '<div class="jp-password-field">' +
                                '<input' + typeAttr + ' id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" ' + dataPathAttr + fieldRequiredAttr +
                                (statusPlaceholder ? ' placeholder="' + statusPlaceholder + '"' : '') +
                                ' value="' + displayValue + '" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true"' + readonlyAttr +
                                ' data-jp-sensitive="1" data-jp-sensitive-initial="' + initialValue + '" data-jp-sensitive-state="' + state + '"' +
                                (placeholder ? ' data-jp-sensitive-placeholder="' + placeholder + '"' : '') + '>' +
                                '<button type="button" class="jp-btn jp-btn-sm jp-btn-secondary jp-sensitive-reveal' + revealHidden + '" data-password-for="' + inputId + '">' + revealLabel + '</button>' +
                                '<button type="button" class="jp-password-toggle' + eyeHidden + '" data-password-for="' + inputId + '" title="' + showLabel + '">👁️</button>' +
                                '</div>';
                            parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' + pwdWrapper + helpHtml + '</div></div>');
                        } else {
                            const escapedValue = escape(rawValue);
                            const pwdWrapper = inputType === 'password'
                                ? '<div class="jp-password-field"><input' + typeAttr + ' id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" ' + dataPathAttr + requiredAttr + (placeholder ? ' placeholder="' + placeholder + '"' : '') + ' value="' + escapedValue + '" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true"' + readonlyAttr + '><button type="button" class="jp-password-toggle" data-password-for="' + inputId + '" title="Show/hide password">👁️</button></div>'
                                : '<input' + typeAttr + ' id="' + inputId + '" name="' + name + '" class="jp-form-input jp-edit-field" ' + dataPathAttr + requiredAttr + (placeholder ? ' placeholder="' + placeholder + '"' : '') + ' value="' + escapedValue + '"' + readonlyAttr + '>';
                            parts.push('<div class="' + wrapClass + '"' + wrapAttrs + '><div class="jp-form-group"><label for="' + inputId + '" class="jp-form-label">' + escapedLabel + '</label>' + pwdWrapper + helpHtml + '</div></div>');
                        }
                    }
                }
                return parts.join('');
            },

            /**
             * Render view-only action buttons from block _meta.actions (virtual field-like; part of flow).
             * @param {Object} blockDef - Block definition from schema.data[blockKey]
             * @returns {string} HTML string for action buttons
             */
            _renderSchemaBlockActions: (blockDef) => {
                const actions = blockDef._meta?.actions;
                if (!Array.isArray(actions) || actions.length === 0) return '';
                const parts = [];
                for (const action of actions) {
                    if (action.type !== 'button' || !action.label) continue;
                    const startNewRow = !!action.startNewRow;
                    const wrapClass = 'jp-schema-field' + (startNewRow ? ' jp-schema-field-new-row' : '');
                    const escapedLabel = jPulse.string.escapeHtml(action.label);
                    const titleAttr = (action.title && typeof action.title === 'string') ? ' title="' + jPulse.string.escapeHtml(action.title) + '"' : '';
                    const actionAttr = (action.action && typeof action.action === 'string') ? ' data-action="' + jPulse.string.escapeHtml(action.action) + '"' : '';
                    const callbackAttr = (action.callback && typeof action.callback === 'string') ? ' data-callback="' + jPulse.string.escapeHtml(action.callback) + '"' : '';
                    parts.push('<div class="' + wrapClass + '"><div class="jp-form-group" style="margin:0;"><button type="button" class="jp-btn jp-btn-secondary"' + titleAttr + actionAttr + callbackAttr + '>' + escapedLabel + '</button></div></div>');
                }
                return parts.join('');
            },

            // ========================================
            // INTERNAL TAB FUNCTIONS
            // ========================================

            /**
             * Setup tab interface with automatic type detection
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {Object} config - Configuration options
             * @param {string} activeTabId - Active tab ID
             * @param {string} tabType - 'navigation' or 'panel'
             */
            _setup: (tabsElement, config, activeTabId, tabType) => {
                // Store config on element
                tabsElement._jpTabsConfig = config;
                tabsElement._jpTabsType = tabType;
                tabsElement._jpTabsActiveTab = activeTabId;

                // Add CSS classes
                tabsElement.classList.add('jp-tabs', `jp-tabs-${tabType}`);

                // Create tab structure
                jPulse.UI.tabs._createTabStructure(tabsElement, config, tabType);

                // Setup event handlers
                jPulse.UI.tabs._setupEventHandlers(tabsElement, config, tabType);

                // For panel tabs, move all panels into the container first
                if (tabType === 'panel') {
                    const panelContainer = tabsElement.querySelector('.jp-tabs-panels');
                    config.tabs.forEach(tab => {
                        if (tab.panelId) {
                            let panel = document.getElementById(tab.panelId);

                            // If not found by ID, try to find it in the panel container
                            if (!panel && panelContainer) {
                                panel = panelContainer.querySelector(`#${tab.panelId}`);
                            }

                            if (panel && panel.parentNode !== panelContainer) {
                                panelContainer.appendChild(panel);
                            }
                        }
                    });

                }

                // Set initial active tab FIRST
                const finalActiveTabId = activeTabId || config.activeTab;
                if (finalActiveTabId) {
                    jPulse.UI.tabs._setActiveTab(tabsElement, finalActiveTabId, false);
                } else if (config.tabs.length > 0) {
                    // Default to first visible tab
                    const firstVisibleTab = config.tabs.find(tab => !jPulse.UI.tabs._isTabHidden(tab));
                    if (firstVisibleTab) {
                        jPulse.UI.tabs._setActiveTab(tabsElement, firstVisibleTab.id, false);
                    }
                }

                // Handle panel height management AFTER setting active tab
                if (tabType === 'panel') {
                    jPulse.UI.tabs._setupPanelHeights(tabsElement, config);
                }
            },

            /**
             * Create the HTML structure for tabs
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {Object} config - Configuration options
             * @param {string} tabType - 'navigation' or 'panel'
             */
            _createTabStructure: (tabsElement, config, tabType) => {
                // Create tab list container
                const tabList = document.createElement('div');
                tabList.className = 'jp-tabs-list';

                // Add responsive class
                if (config.responsive === 'scroll') {
                    tabList.classList.add('jp-tabs-scroll');
                }

                // Create individual tabs
                config.tabs.forEach((tab, index) => {
                    // Check if tab should be visible based on tabClass
                    if (jPulse.UI.tabs._isTabHidden(tab)) {
                        return; // Skip hidden tabs
                    }

                    // Add spacers before tab if specified
                    if (tab.spacers && tab.spacers > 0) {
                        for (let i = 0; i < tab.spacers; i++) {
                            const spacer = document.createElement('div');
                            spacer.className = 'jp-tabs-spacer';
                            if (tab.spacerClass) {
                                spacer.classList.add(tab.spacerClass);
                            }
                            tabList.appendChild(spacer);
                        }
                    }

                    // Create tab element
                    const tabElement = document.createElement('div');
                    tabElement.className = 'jp-tab';
                    tabElement.dataset.tabId = tab.id;

                    if (tab.tabClass) {
                        tabElement.classList.add(tab.tabClass);
                    }

                    if (tab.disabled) {
                        tabElement.classList.add('jp-tab-disabled');
                    }

                    // Create tab content
                    // tab.icon: trusted HTML from server-side schema (emoji as text, or inline SVG). tab.label is escaped.
                    let tabContent = '';

                    if (tab.icon) {
                        tabContent += `<span class="jp-tab-icon jp-tab-icon-html">${tab.icon}</span>`;
                    }

                    tabContent += `<span class="jp-tab-label">${jPulse.string.escapeHtml(tab.label)}</span>`;

                    tabElement.innerHTML = tabContent;

                    // Add tooltip if specified
                    if (tab.tooltip) {
                        tabElement.title = tab.tooltip;
                    }

                    // Store tab data
                    tabElement._jpTabData = tab;

                    tabList.appendChild(tabElement);
                });

                // Clear existing content and add tab list
                tabsElement.innerHTML = '';
                tabsElement.appendChild(tabList);

                // For panel tabs, create panel container
                if (tabType === 'panel') {
                    const panelContainer = document.createElement('div');
                    panelContainer.className = 'jp-tabs-panels';

                    // Apply panel dimensions if specified
                    if (config.panelWidth) {
                        panelContainer.style.width = typeof config.panelWidth === 'number'
                            ? `${config.panelWidth}px` : config.panelWidth;
                    }
                    if (config.panelHeight) {
                        panelContainer.style.height = typeof config.panelHeight === 'number'
                            ? `${config.panelHeight}px` : config.panelHeight;
                    }

                    tabsElement.appendChild(panelContainer);
                }
            },

            /**
             * Setup event handlers for tab interactions
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {Object} config - Configuration options
             * @param {string} tabType - 'navigation' or 'panel'
             */
            _setupEventHandlers: (tabsElement, config, tabType) => {
                const tabList = tabsElement.querySelector('.jp-tabs-list');

                tabList.addEventListener('click', (event) => {
                    const tabElement = event.target.closest('.jp-tab');
                    if (!tabElement || tabElement.classList.contains('jp-tab-disabled')) {
                        return;
                    }

                    const tabId = tabElement.dataset.tabId;
                    const tabData = tabElement._jpTabData;

                    if (tabType === 'navigation' && tabData.url) {
                        // Navigation tab - navigate to URL
                        window.location.href = tabData.url;
                    } else if (tabType === 'panel') {
                        // Panel tab - switch panels. The URL hash is read on arrival only.
                        jPulse.UI.tabs._setActiveTab(tabsElement, tabId, true);
                    }
                });
            },

            /**
             * Set the active tab
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {string} tabId - Tab ID to activate
             * @param {boolean} animate - Whether to animate the transition
             */
            _setActiveTab: (tabsElement, tabId, animate = true) => {
                const config = tabsElement._jpTabsConfig;
                const tabType = tabsElement._jpTabsType;
                const previousActiveTab = tabsElement._jpTabsActiveTab;

                // Update active tab tracking
                tabsElement._jpTabsActiveTab = tabId;

                // Update tab visual states
                const tabs = tabsElement.querySelectorAll('.jp-tab');
                tabs.forEach(tab => {
                    if (tab.dataset.tabId === tabId) {
                        tab.classList.add('jp-tab-active');
                    } else {
                        tab.classList.remove('jp-tab-active');
                    }
                });

                // Handle panel switching for panel tabs
                if (tabType === 'panel') {
                    jPulse.UI.tabs._switchPanels(tabsElement, tabId, animate);
                }

                // Call onTabChange callback
                if (config.onTabChange && typeof config.onTabChange === 'function') {
                    const tabData = Array.from(tabs).find(tab => tab.dataset.tabId === tabId)?._jpTabData;
                    config.onTabChange(tabId, previousActiveTab, tabData);
                }

                // Dispatch custom event
                tabsElement.dispatchEvent(new CustomEvent('jp-tab-changed', {
                    detail: {
                        tabId: tabId,
                        previousTabId: previousActiveTab,
                        tabType: tabType
                    }
                }));
            },

            /**
             * Switch panels for panel tabs with optional animation
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {string} tabId - Tab ID to show panel for
             * @param {boolean} animate - Whether to animate the transition
             */
            _switchPanels: (tabsElement, tabId, animate) => {
                const config = tabsElement._jpTabsConfig;
                const tabData = config.tabs.find(tab => tab.id === tabId);

                if (!tabData || !tabData.panelId) {
                    return;
                }

                const panelContainer = tabsElement.querySelector('.jp-tabs-panels');
                let targetPanel = document.getElementById(tabData.panelId);

                // If not found by ID, try to find it in the panel container
                if (!targetPanel && panelContainer) {
                    targetPanel = panelContainer.querySelector(`#${tabData.panelId}`);
                }

                if (!targetPanel) {
                    console.warn(`- jPulse.UI.tabs: Panel with ID '${tabData.panelId}' not found`);
                    return;
                }

                // Move panel into container if not already there
                if (targetPanel.parentNode !== panelContainer) {
                    panelContainer.appendChild(targetPanel);
                }

                // Hide all panels first and ensure they're in the container
                config.tabs.forEach(tab => {
                    if (tab.panelId) {
                        let panel = document.getElementById(tab.panelId);

                        // If not found by ID, try to find it in the panel container
                        if (!panel && panelContainer) {
                            panel = panelContainer.querySelector(`#${tab.panelId}`);
                        }

                        if (panel) {
                            // Move panel into container if not already there
                            if (panel.parentNode !== panelContainer) {
                                panelContainer.appendChild(panel);
                            }

                            panel.classList.remove('jp-panel-active');
                            if (animate && config.slideAnimation) {
                                panel.classList.add('jp-panel-sliding');
                            }
                        }
                    }
                });

                // Show target panel
                if (animate && config.slideAnimation) {
                    // Animate the transition
                    setTimeout(() => {
                        targetPanel.classList.add('jp-panel-active');
                        targetPanel.classList.remove('jp-panel-sliding');
                        // Re-layout sliders that were initialized while the panel was hidden (display:none → getBoundingClientRect() = 0)
                        targetPanel.querySelectorAll('input[data-slider]').forEach(el => {
                            if (typeof el._jpSliderSetValue === 'function') el._jpSliderSetValue(el.value);
                        });
                    }, 150);
                } else {
                    // Instant switch
                    targetPanel.classList.add('jp-panel-active');
                    // Re-layout sliders that were initialized while the panel was hidden (display:none → getBoundingClientRect() = 0)
                    targetPanel.querySelectorAll('input[data-slider]').forEach(el => {
                        if (typeof el._jpSliderSetValue === 'function') el._jpSliderSetValue(el.value);
                    });
                }
            },

            /**
             * Setup panel height management with enhanced panelHeight options
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {Object} config - Tab configuration
             * @param {undefined|'auto'|string|number} config.panelHeight - Height behavior:
             *   - undefined (default): Natural heights, content below jumps when switching tabs
             *   - 'auto': Auto-adjust to tallest panel height (prevents content jumping)
             *   - string/number: Fixed height with scrolling (e.g., '400px', 400, '30rem')
             */
            _setupPanelHeights: (tabsElement, config) => {
                const panelContainer = tabsElement.querySelector('.jp-tabs-panels');
                if (!panelContainer) return;

                // Clear any existing height constraints first
                panelContainer.style.height = '';
                panelContainer.style.overflowY = '';
                panelContainer.style.overflowX = '';

                if (!config.panelHeight) {
                    // DEFAULT: Natural heights - no adjustment, content can jump
                    // This is the most performant option as it requires no measurement or adjustment
                    return;
                }

                if (config.panelHeight === 'auto') {
                    // AUTO: Dynamic height - equalize to tallest panel
                    let maxHeight = 0;
                    const panels = [];

                    // Collect all panels and measure their natural heights
                    config.tabs.forEach(tab => {
                        if (tab.panelId) {
                            let panel = document.getElementById(tab.panelId);
                            if (!panel && panelContainer) {
                                panel = panelContainer.querySelector(`#${tab.panelId}`);
                            }
                            if (panel) {
                                panels.push(panel);

                                // Temporarily show panel to measure its height
                                const wasActive = panel.classList.contains('jp-panel-active');
                                panel.classList.add('jp-panel-active');
                                panel.style.visibility = 'hidden';
                                panel.style.position = 'absolute';

                                const height = panel.offsetHeight;
                                maxHeight = Math.max(maxHeight, height);

                                // Restore original state
                                panel.style.visibility = '';
                                panel.style.position = '';
                                if (!wasActive) {
                                    panel.classList.remove('jp-panel-active');
                                }
                            }
                        }
                    });

                    // Apply the max height to the container
                    if (maxHeight > 0) {
                        panelContainer.style.height = maxHeight + 'px';
                        panelContainer.style.overflowY = 'hidden';
                        panelContainer.style.overflowX = 'auto';

                        // Also apply height to panels and their child divs to prevent content jumping
                        panels.forEach(panel => {
                            panel.style.minHeight = maxHeight + 'px';

                            // Only extend height to child divs if there's exactly one child div
                            // Multiple child divs should maintain their natural heights
                            const childDivs = panel.querySelectorAll(':scope > div');
                            if (childDivs.length === 1) {
                                childDivs[0].style.minHeight = (maxHeight - 30 - 15) + 'px'; // Panel padding + bottom space
                            }
                        });
                    }
                } else {
                    // FIXED HEIGHT: Use specified height with scrolling
                    const heightValue = typeof config.panelHeight === 'number'
                        ? config.panelHeight + 'px'
                        : config.panelHeight;

                    panelContainer.style.height = heightValue;
                    panelContainer.style.overflowY = 'auto';
                    panelContainer.style.overflowX = 'auto';

                    // For numeric heights, also apply minHeight to panels and child divs
                    if (typeof config.panelHeight === 'number' || /^\d+px$/.test(config.panelHeight)) {
                        const fixedHeightValue = parseInt(config.panelHeight);
                        const panels = [];

                        config.tabs.forEach(tab => {
                            if (tab.panelId) {
                                let panel = document.getElementById(tab.panelId);
                                if (!panel && panelContainer) {
                                    panel = panelContainer.querySelector(`#${tab.panelId}`);
                                }
                                if (panel) {
                                    panels.push(panel);
                                }
                            }
                        });

                        // Apply height to panels and their child divs for fixed height mode
                        panels.forEach(panel => {
                            panel.style.minHeight = fixedHeightValue + 'px';

                            // Only extend height to child divs if there's exactly one child div
                            // Multiple child divs should maintain their natural heights
                            const childDivs = panel.querySelectorAll(':scope > div');
                            if (childDivs.length === 1) {
                                childDivs[0].style.minHeight = (fixedHeightValue - 30 - 15) + 'px'; // Panel padding + bottom space
                            }
                        });
                    }
                }
            },

            /**
             * Check if a tab should be hidden based on tabClass
             * @param {Object} tab - Tab configuration object
             * @returns {boolean} True if tab should be hidden
             */
            _isTabHidden: (tab) => {
                if (!tab.tabClass) {
                    return false;
                }

                // Check if the tab class exists in the document
                // This is a simple implementation - could be enhanced with role checking
                const testElement = document.createElement('div');
                testElement.className = tab.tabClass;
                document.body.appendChild(testElement);

                const isVisible = window.getComputedStyle(testElement).display !== 'none';
                document.body.removeChild(testElement);

                return !isVisible;
            },


            /**
             * Fragment id from the current URL, without the leading #.
             * @returns {string}
             */
            _hashId: () => {
                const hash = window.location.hash || '';
                if (hash.length < 2) return '';
                const raw = hash.charAt(0) === '#' ? hash.slice(1) : hash;
                try {
                    return decodeURIComponent(raw);
                } catch (e) {
                    return raw;
                }
            },

            /**
             * Tab id in this group that the URL hash names, if any.
             * Disabled and hidden tabs are ignored.
             * @param {Array} tabs - Tab definitions
             * @returns {string|null}
             */
            _tabIdFromHash: (tabs) => {
                const hashId = jPulse.UI.tabs._hashId();
                if (!hashId || !Array.isArray(tabs)) return null;
                const match = tabs.find(tab => tab && tab.id === hashId && !tab.disabled && !jPulse.UI.tabs._isTabHidden(tab));
                return match ? match.id : null;
            },

            /**
             * Scroll the active tab button into the tab strip when a hash selected it.
             * @param {Element} tabsElement - The .jp-tabs element
             * @param {string} tabId - Tab id to reveal
             */
            _revealTab: (tabsElement, tabId) => {
                if (!tabsElement || !tabId) return;
                const activeEl = Array.from(tabsElement.querySelectorAll('.jp-tab')).find(tab => tab.dataset.tabId === tabId);
                if (!activeEl || typeof activeEl.scrollIntoView !== 'function') return;
                try {
                    activeEl.scrollIntoView({ inline: 'nearest', block: 'nearest' });
                } catch (e) {
                    // jsdom and older browsers may reject the options object
                }
            },

            /**
             * Public method to activate a tab
             * @param {string} elementId - The tabs element ID
             * @param {string} tabId - Tab ID to activate
             */
            _activateTab: (elementId, tabId) => {
                const element = document.getElementById(elementId);
                if (element) {
                    jPulse.UI.tabs._setActiveTab(element, tabId, true);
                }
            },

            /**
             * Get the currently active tab ID
             * @param {string} elementId - The tabs element ID
             * @returns {string|null} Active tab ID or null
             */
            _getActiveTab: (elementId) => {
                const element = document.getElementById(elementId);
                return element ? element._jpTabsActiveTab : null;
            },

            /**
             * Refresh the tabs (re-render)
             * @param {string} elementId - The tabs element ID
             */
            _refresh: (elementId) => {
                const element = document.getElementById(elementId);
                if (element) {
                    const config = element._jpTabsConfig;
                    const tabType = element._jpTabsType;
                    const activeTab = element._jpTabsActiveTab;
                    jPulse.UI.tabs._setup(element, config, activeTab, tabType);
                }
            },

            /**
             * Destroy the tabs instance
             * @param {string} elementId - The tabs element ID
             */
            _destroy: (elementId) => {
                const element = document.getElementById(elementId);
                if (element) {
                    // Clean up stored data
                    delete element._jpTabsConfig;
                    delete element._jpTabsType;
                    delete element._jpTabsActiveTab;

                    // Remove CSS classes
                    element.classList.remove('jp-tabs', 'jp-tabs-navigation', 'jp-tabs-panel');

                    // Clear content
                    element.innerHTML = '';
                }
            }
        },

        // ========================================
        // SITE NAVIGATION (W-069)
        // ========================================

        /**
         * Site navigation pulldown and mobile hamburger menu
         * Reads navigation structure from appConfig.view.navigation
         */
        navigation: {
            _initialized: false,
            _currentUrl: '',
            _userRoles: [],
            _registeredPages: {},  // Dynamic pages registered by SPAs
            _navConfig: null,  // Navigation structure from server
            _hideTimeouts: new Map(),  // Map of submenu -> timeout for tracking individual hide operations
            _navPortalId: 'jp-site-nav-portal',
            _openDelay: 300,  // ms delay before opening menu (default)
            _closeDelay: 500,  // ms delay before closing menu (default)
            _submenuCloseDelay: 600,  // ms delay before closing submenus (default)
            _openTimeout: null,  // Timeout for open delay (can be cancelled)

            /**
             * Remove null properties from navigation structure (deletion markers)
             * Recursively sanitizes navigation to prevent null access errors
             * @param {Object} obj - Object to sanitize
             * @returns {Object} Sanitized object without null/undefined properties
             */
            _sanitizeNavStructure: (obj) => {
                if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
                    return obj;
                }

                const sanitized = {};
                for (const [key, value] of Object.entries(obj)) {
                    // Skip null/undefined values (deletion markers from site override)
                    if (value === null || value === undefined) {
                        continue;
                    }

                    // Recursively sanitize nested objects (pages, submenus, etc.)
                    if (typeof value === 'object' && !Array.isArray(value)) {
                        sanitized[key] = jPulse.UI.navigation._sanitizeNavStructure(value);
                    } else {
                        sanitized[key] = value;
                    }
                }
                return sanitized;
            },

            /**
             * Initialize site navigation from appConfig
             * @param {Object} options - Configuration
             * @param {string} options.currentUrl - Current page URL for active state
             * @param {Object} options.siteNavigation - Site navigation structure (main menu)
             * @param {Object} options.userNavigation - User dropdown menu structure (W-134)
             * @param {Array} options.userRoles - User roles for visibility control
             * @param {number} options.openDelay - Delay before opening menu (ms)
             * @param {number} options.closeDelay - Delay before closing menu (ms)
             * @param {number} options.submenuCloseDelay - Delay before closing submenus (ms)
             * @returns {Object} Handle object with navigation control methods
             */
            init: (options = {}) => {
                // Allow re-initialization if user roles have changed
                const newRoles = JSON.stringify(options.userRoles || []);
                const oldRoles = JSON.stringify(jPulse.UI.navigation._userRoles);

                if (jPulse.UI.navigation._initialized && newRoles === oldRoles) {
                    console.warn('- jPulse.UI.navigation: Already initialized with same roles');
                    return null;
                }

                // If re-initializing, destroy old navigation first
                if (jPulse.UI.navigation._initialized) {
                    jPulse.UI.navigation._destroy();
                }

                // Store config
                jPulse.UI.navigation._currentUrl = options.currentUrl || window.location.pathname;
                jPulse.UI.navigation._userRoles = options.userRoles || [];

                // Store delay configs (convert to numbers if strings, with defaults)
                jPulse.UI.navigation._openDelay = typeof options.openDelay === 'number'
                    ? options.openDelay
                    : (typeof options.openDelay === 'string' ? parseInt(options.openDelay, 10) : 300);
                jPulse.UI.navigation._closeDelay = typeof options.closeDelay === 'number'
                    ? options.closeDelay
                    : (typeof options.closeDelay === 'string' ? parseInt(options.closeDelay, 10) : 500);
                jPulse.UI.navigation._submenuCloseDelay = typeof options.submenuCloseDelay === 'number'
                    ? options.submenuCloseDelay
                    : (typeof options.submenuCloseDelay === 'string' ? parseInt(options.submenuCloseDelay, 10) : 600);

                // Get site navigation structure from options parameter (passed from server)
                const navConfig = options.siteNavigation
                if (!navConfig || Object.keys(navConfig).length === 0) {
                    console.warn('- jPulse.UI.navigation: No navigation structure provided');
                    return null;
                }
                // Sanitize navigation to remove null deletion markers (W-098)
                jPulse.UI.navigation._navConfig = jPulse.UI.navigation._sanitizeNavStructure(navConfig);

                // Store user dropdown config (W-134)
                if (options.userNavigation) {
                    jPulse.UI.navigation._userDropdownConfig = jPulse.UI.navigation._sanitizeNavStructure(options.userNavigation);
                }

                // Create navigation dropdown element
                jPulse.UI.navigation._createDropdown();

                // Setup event handlers
                jPulse.UI.navigation._setupEventHandlers();

                // Initialize mobile menu (W-069-B)
                jPulse.UI.navigation._initMobileMenu();

                // Initialize user dropdown menu (W-134)
                if (options.userNavigation) {
                    jPulse.UI.navigation._initUserDropdown();
                }

                jPulse.UI.navigation._initialized = true;

                return {
                    refresh: () => jPulse.UI.navigation._refresh(),
                    destroy: () => jPulse.UI.navigation._destroy()
                };
            },

            /**
             * Register dynamic pages for a navigation section (for SPAs)
             * @param {string} sectionKey - Key in navigation structure (e.g., 'jPulseDocs')
             * @param {Function} callback - Async function returning pages structure
             */
            registerPages: async (sectionKey, callback) => {
                if (typeof callback !== 'function') {
                    console.error('- jPulse.UI.navigation: registerPages: callback must be a function');
                    return;
                }

                // Only register if current URL starts with this section's URL
                const navConfig = jPulse.UI.navigation._navConfig;
                const section = navConfig?.[sectionKey];

                if (!section) {
                    console.warn(`- jPulse.UI.navigation: Navigation section '${sectionKey}' not found in navigation config`);
                    return;
                }

                // Check if current URL starts with section URL
                if (!jPulse.UI.navigation._currentUrl.startsWith(section.url)) {
                    // Not on this section's URL, don't load dynamic pages
                    return;
                }

                try {
                    const pages = await callback();
                    jPulse.UI.navigation._registeredPages[sectionKey] = pages;

                    // Refresh navigation to show new pages
                    if (jPulse.UI.navigation._initialized) {
                        jPulse.UI.navigation._refresh();
                    }

                    // Refresh breadcrumb to show new pages
                    if (jPulse.UI.breadcrumbs && jPulse.UI.breadcrumbs._initialized) {
                        jPulse.UI.breadcrumbs.refresh();
                    }
                } catch (error) {
                    console.error(`- jPulse.UI.navigation: Failed to load dynamic pages for ${sectionKey}:`, error);
                }
            },

            /**
             * Helper functions for common page conversions
             * Note: convertMarkdownFilesToPages moved to jPulse.UI.docs.convertFilesToPages (W-104)
             */
            helpers: {},

            // ========================================
            // INTERNAL NAVIGATION FUNCTIONS
            // ========================================

            /**
             * Create navigation dropdown element
             */
            _createDropdown: () => {
                // Create dropdown container
                const dropdown = document.createElement('div');
                dropdown.id = 'jp-site-nav-dropdown';
                dropdown.className = 'jp-site-nav-dropdown jp-site-nav-hidden';

                // Render navigation structure (use stored config)
                const navHTML = jPulse.UI.navigation._renderNavLevel(jPulse.UI.navigation._navConfig, 0);
                dropdown.innerHTML = navHTML;

                // Insert into page (after header)
                const header = document.querySelector('.jp-header');
                if (header) {
                    header.parentNode.insertBefore(dropdown, header.nextSibling);
                } else {
                    // Fallback: insert at top of body
                    document.body.insertBefore(dropdown, document.body.firstChild);
                }

                // Position dropdown to align logo icon with menu icon/bullet
                const logoImg = document.querySelector('.jp-logo img');
                if (logoImg) {
                    const logoImgRect = logoImg.getBoundingClientRect();
                    const menuPaddingLeft = 16;  // .jp-nav-link padding-left
                    dropdown.style.left = (logoImgRect.left - menuPaddingLeft) + 'px';
                }

                // Ensure portal container exists for deep flyouts when parent menu scrolls
                jPulse.UI.navigation._ensureNavPortal();
            },

            /**
             * Create (if needed) a portal container used to host flyout submenus that would
             * otherwise be clipped by an overflow-y:auto parent menu.
             */
            _ensureNavPortal: () => {
                if (document.getElementById(jPulse.UI.navigation._navPortalId)) {
                    return;
                }
                const portal = document.createElement('div');
                portal.id = jPulse.UI.navigation._navPortalId;
                portal.className = 'jp-site-nav-portal';
                document.body.appendChild(portal);
            },

            /**
             * If the parent menu is scrollable (overflow-y:auto), deeper flyouts (3rd level+)
             * get clipped. In that case, move the submenu to the portal container so it can
             * render outside the scrollable parent.
             */
            _portalSubmenuIfNeeded: (item, submenu) => {
                if (!item || !submenu) {
                    return false;
                }
                if (submenu.classList.contains('jp-nav-portaled')) {
                    return true;
                }
                const parentLevel = item.closest('.jp-nav-level');
                if (!parentLevel || !parentLevel.classList.contains('jp-nav-scrollable')) {
                    return false;
                }
                jPulse.UI.navigation._ensureNavPortal();
                const portal = document.getElementById(jPulse.UI.navigation._navPortalId);
                if (!portal) {
                    return false;
                }
                submenu.classList.add('jp-nav-portaled');
                portal.appendChild(submenu);
                return true;
            },

            /**
             * Check if a pages object has any visible items (not hidden by role or hideInDropdown)
             * @param {Object} pages - Pages object to check
             * @returns {boolean} True if there are visible pages
             */
            _hasVisiblePages: (pages) => {
                if (!pages || typeof pages !== 'object') {
                    return false;
                }
                return Object.values(pages).some(page => {
                    // Skip if role restriction not met
                    if (page.role && !jPulse.UI.navigation._userRoles.includes(page.role)) {
                        return false;
                    }
                    // Skip if hidden in dropdown
                    if (page.hideInDropdown) {
                        return false;
                    }
                    return true;
                });
            },

            /**
             * Render a level of navigation hierarchy
             * @param {Object} navStructure - Navigation structure object
             * @param {number} depth - Current depth level
             * @returns {string} HTML for this level
             */
            _renderNavLevel: (navStructure, depth) => {
                if (!navStructure || typeof navStructure !== 'object') {
                    return '';
                }

                let html = '<ul class="jp-nav-level jp-nav-level-' + depth + '">';

                Object.entries(navStructure).forEach(([key, item]) => {
                    // Check role-based visibility
                    if (item.role && !jPulse.UI.navigation._userRoles.includes(item.role)) {
                        return;  // Skip this item
                    }

                    // Check hideInDropdown flag (breadcrumb-only items)
                    if (item.hideInDropdown) {
                        return;  // Skip this item in dropdown menu
                    }

                    // Check for registered dynamic pages
                    const pages = jPulse.UI.navigation._registeredPages[key] || item.pages;
                    // Only show submenu arrow if there are visible pages (not all hidden)
                    const hasPages = jPulse.UI.navigation._hasVisiblePages(pages);

                    // Build CSS classes
                    const classes = ['jp-nav-item'];
                    if (hasPages) {
                        classes.push('jp-nav-has-submenu');
                    }
                    if (item.role) {
                        classes.push('jp-nav-role-' + item.role);
                    }

                    html += '<li class="' + classes.join(' ') + '">';

                    // Render icon if present
                    let iconHTML = '';
                    if (item.icon) {
                        iconHTML = jPulse.UI.navigation._renderIcon(item.icon);
                    }

                    // Render item link
                    html += '<a href="' + (item.url || '#') + '" class="jp-nav-link">';
                    if (iconHTML) {
                        html += iconHTML;
                    }
                    html += '<span class="jp-nav-label">' + item.label + '</span>';
                    if (hasPages) {
                        html += '<span class="jp-nav-arrow">›</span>';
                    }
                    html += '</a>';

                    // Recursively render sub-pages (nested ul directly, no div wrapper)
                    if (hasPages) {
                        html += jPulse.UI.navigation._renderNavLevel(pages, depth + 1);
                    }

                    html += '</li>';
                });

                html += '</ul>';
                return html;
            },

            /**
             * Render icon (emoji or image file)
             * @param {string} icon - Icon string (emoji or filename)
             * @returns {string} HTML for icon
             */
            _renderIcon: (icon, wrapperClass = 'jp-nav-icon') => {
                if (!icon) return '';

                // Check if it's inline SVG markup (from component)
                if (icon.trim().startsWith('<svg')) {
                    // Wrap SVG for consistent styling (sizing, positioning, margins)
                    return '<span class="' + wrapperClass + ' ' + wrapperClass + '-svg">' + icon + '</span>';
                }

                // Check if it's an image file (has known extension)
                const imageExtensions = ['.jpg', '.jpeg', '.png', '.svg', '.gif'];
                const isImageFile = imageExtensions.some(ext => icon.toLowerCase().endsWith(ext));

                if (isImageFile) {
                    // Image file - path relative to /static/ root (CDN'able in prod)
                    // Example: 'assets/admin/icons/config.svg' becomes '/assets/admin/icons/config.svg'
                    const iconPath = icon.startsWith('/') ? icon : '/' + icon;
                    return '<img src="' + iconPath + '" alt="" class="' + wrapperClass + ' ' + wrapperClass + '-image">';
                } else {
                    // Assume emoji or single character
                    return '<span class="' + wrapperClass + ' ' + wrapperClass + '-emoji">' + icon + '</span>';
                }
            },

            /**
             * Check if a URL is active (exact match or parent match)
             * @param {string} url - URL to check
             * @returns {boolean} True if active
             */
            _isActive: (url) => {
                if (!url) return false;

                const currentUrl = jPulse.UI.navigation._currentUrl;

                // Exact match
                if (currentUrl === url) {
                    return true;
                }

                // Parent match (current URL starts with this URL)
                if (currentUrl.startsWith(url) && url !== '/') {
                    return true;
                }

                return false;
            },

            /**
             * Setup event handlers for navigation
             */
            _setupEventHandlers: () => {
                const header = document.querySelector('.jp-header');
                const logo = header?.querySelector('.jp-logo');
                const dropdown = document.getElementById('jp-site-nav-dropdown');

                if (!header || !logo || !dropdown) {
                    return;
                }

                // Helper function to show dropdown (with openDelay if configured)
                const showDropdown = () => {
                    // Clear any pending hide timeout
                    if (jPulse.UI.navigation._hideTimeouts.has('main')) {
                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get('main'));
                        jPulse.UI.navigation._hideTimeouts.delete('main');
                    }
                    // Clear any pending open timeout
                    if (jPulse.UI.navigation._openTimeout) {
                        clearTimeout(jPulse.UI.navigation._openTimeout);
                        jPulse.UI.navigation._openTimeout = null;
                    }
                    dropdown.classList.remove('jp-site-nav-hidden');
                };

                // Helper function to schedule dropdown opening (with openDelay)
                const scheduleShowDropdown = () => {
                    // Clear any pending hide timeout
                    if (jPulse.UI.navigation._hideTimeouts.has('main')) {
                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get('main'));
                        jPulse.UI.navigation._hideTimeouts.delete('main');
                    }
                    // Clear any existing open timeout
                    if (jPulse.UI.navigation._openTimeout) {
                        clearTimeout(jPulse.UI.navigation._openTimeout);
                    }
                    // Schedule opening with delay
                    if (jPulse.UI.navigation._openDelay > 0) {
                        jPulse.UI.navigation._openTimeout = setTimeout(() => {
                            showDropdown();
                            jPulse.UI.navigation._openTimeout = null;
                        }, jPulse.UI.navigation._openDelay);
                    } else {
                        // No delay, show immediately
                        showDropdown();
                    }
                };

                // Helper function to cancel opening and hide dropdown
                const cancelAndHideDropdown = () => {
                    // Cancel any pending open timeout
                    if (jPulse.UI.navigation._openTimeout) {
                        clearTimeout(jPulse.UI.navigation._openTimeout);
                        jPulse.UI.navigation._openTimeout = null;
                    }
                    // Schedule hiding with closeDelay
                    if (jPulse.UI.navigation._hideTimeouts.has('main')) {
                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get('main'));
                    }
                    const timeout = setTimeout(() => {
                        dropdown.classList.add('jp-site-nav-hidden');
                        jPulse.UI.navigation._hideTimeouts.delete('main');
                    }, jPulse.UI.navigation._closeDelay);
                    jPulse.UI.navigation._hideTimeouts.set('main', timeout);
                };

                // Show dropdown on hover over logo/app name (with openDelay)
                logo.addEventListener('mouseenter', () => {
                    scheduleShowDropdown();
                });

                // Hide dropdown when mouse leaves logo (with delay)
                // Allows user to move from logo to dropdown without closing
                logo.addEventListener('mouseleave', (e) => {
                    if (dropdown.contains(e.relatedTarget)) {
                        // Mouse is moving to dropdown, don't hide
                        return;
                    }
                    cancelAndHideDropdown();
                });

                // Hide dropdown when mouse leaves dropdown area (with delay to prevent accidental closure)
                dropdown.addEventListener('mouseleave', () => {
                    cancelAndHideDropdown();
                });

                // Show dropdown on hover over dropdown (with openDelay, cancels hide timeout)
                dropdown.addEventListener('mouseenter', () => {
                    scheduleShowDropdown();
                });

                // Hide dropdown when mouse leaves header area entirely (with delay)
                header.addEventListener('mouseleave', (e) => {
                    // Check if mouse moved outside header and dropdown
                    const rect = header.getBoundingClientRect();
                    const dropdownRect = dropdown.getBoundingClientRect();

                    if (e.clientY > Math.max(rect.bottom, dropdownRect.bottom)) {
                        cancelAndHideDropdown();
                    }
                });

                // Setup hover handlers for nested submenus (L2, L3, etc.)
                // Each submenu gets independent timeout tracking via _hideTimeouts Map
                const allItems = dropdown.querySelectorAll('.jp-nav-item.jp-nav-has-submenu');
                allItems.forEach((item) => {
                    const submenu = item.querySelector(':scope > .jp-nav-level');

                    item.addEventListener('mouseenter', () => {
                        if (submenu && jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                            clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            jPulse.UI.navigation._hideTimeouts.delete(submenu);
                        }
                        jPulse.UI.navigation._positionSubmenu(item);
                    });

                    if (submenu) {
                        submenu.addEventListener('mouseenter', () => {
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }
                        });

                        submenu.addEventListener('mouseleave', (e) => {
                            if (submenu.contains(e.relatedTarget)) {
                                return;
                            }
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            }
                            const timeout = setTimeout(() => {
                                submenu.style.setProperty('opacity', '0', 'important');
                                submenu.style.setProperty('pointer-events', 'none', 'important');
                                submenu.style.setProperty('transform', 'translateX(-10px)', 'important');
                                submenu.querySelectorAll('.jp-nav-level').forEach(s => {
                                    s.style.setProperty('opacity', '0', 'important');
                                    s.style.setProperty('pointer-events', 'none', 'important');
                                    s.style.setProperty('transform', 'translateX(-10px)', 'important');
                                    if (jPulse.UI.navigation._hideTimeouts.has(s)) {
                                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get(s));
                                        jPulse.UI.navigation._hideTimeouts.delete(s);
                                    }
                                });
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }, jPulse.UI.navigation._submenuCloseDelay);
                            jPulse.UI.navigation._hideTimeouts.set(submenu, timeout);
                        });
                    }

                    item.addEventListener('mouseleave', (e) => {
                        if (submenu && !submenu.contains(e.relatedTarget)) {
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            }
                            const timeout = setTimeout(() => {
                                submenu.style.setProperty('opacity', '0', 'important');
                                submenu.style.setProperty('pointer-events', 'none', 'important');
                                submenu.style.setProperty('transform', 'translateX(-10px)', 'important');
                                submenu.querySelectorAll('.jp-nav-level').forEach(s => {
                                    s.style.setProperty('opacity', '0', 'important');
                                    s.style.setProperty('pointer-events', 'none', 'important');
                                    s.style.setProperty('transform', 'translateX(-10px)', 'important');
                                    if (jPulse.UI.navigation._hideTimeouts.has(s)) {
                                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get(s));
                                        jPulse.UI.navigation._hideTimeouts.delete(s);
                                    }
                                });
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }, jPulse.UI.navigation._submenuCloseDelay);
                            jPulse.UI.navigation._hideTimeouts.set(submenu, timeout);
                        }
                    });
                });
            },

            /**
             * Position submenu to prevent overflow (shift up if needed)
             * @param {HTMLElement} item - The nav item with submenu
             */
            _positionSubmenu: (item) => {
                // Cache submenu reference on item so it still works if submenu is moved to portal
                const cachedSubmenu = item?._jpSubmenu;
                const submenu = cachedSubmenu || item.querySelector(':scope > .jp-nav-level') || item.querySelector('.jp-nav-level');
                if (!submenu) {
                    return;
                }
                if (!cachedSubmenu) {
                    item._jpSubmenu = submenu;
                }

                const isPortaled = jPulse.UI.navigation._portalSubmenuIfNeeded(item, submenu);
                if (isPortaled) {
                    const itemRect = item.getBoundingClientRect();
                    submenu.style.setProperty('left', `${Math.round(itemRect.right - 1)}px`, 'important');
                    submenu.style.setProperty('top', `${Math.round(itemRect.top)}px`, 'important');
                }

                // Start with top: 0 (align with parent)
                if (!isPortaled) {
                    submenu.style.top = '0';
                }
                // Reset any previous scroll styling (applied only when submenu is too tall)
                submenu.style.removeProperty('max-height');
                submenu.style.removeProperty('overflow-y');
                submenu.style.removeProperty('overflow-x');
                submenu.style.removeProperty('-webkit-overflow-scrolling');
                submenu.style.removeProperty('overscroll-behavior');
                submenu.classList.remove('jp-nav-scrollable');

                // DISABLE TRANSITIONS FIRST
                submenu.style.setProperty('transition', 'none', 'important');

                // Force visibility immediately
                submenu.style.setProperty('opacity', '1', 'important');
                submenu.style.setProperty('pointer-events', 'all', 'important');
                submenu.style.setProperty('transform', 'translateX(0)', 'important');

                // Force reflow to apply styles immediately
                void submenu.offsetHeight;

                // Wait for next frame to get accurate measurements
                requestAnimationFrame(() => {
                    const submenuRect = submenu.getBoundingClientRect();
                    const viewportHeight = window.innerHeight;
                    const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--jp-header-height') || '50');

                    // Calculate how much the submenu overflows the viewport
                    const bottomOverflow = submenuRect.bottom - viewportHeight + 10; // 10px padding from bottom
                    const topLimit = headerHeight + 10; // Don't go above header
                    const availableHeight = viewportHeight - topLimit - 10; // 10px padding from bottom
                    const scrollMaxHeight = Math.max(120, availableHeight);
                    const needsScroll = submenu.scrollHeight > scrollMaxHeight;

                    if (needsScroll) {
                        // Too tall to fit: align with header and allow internal scrolling.
                        // Use scrollHeight (content height) rather than rect.height because CSS max-height can
                        // cap the box size while still letting content overflow when overflow is 'visible'.
                        if (isPortaled) {
                            submenu.style.setProperty('top', `${topLimit}px`, 'important');
                        } else {
                            const shiftAmount = submenuRect.top - topLimit;
                            submenu.style.setProperty('top', `-${shiftAmount}px`, 'important');
                        }
                        submenu.style.setProperty('max-height', `${scrollMaxHeight}px`, 'important');
                        submenu.style.setProperty('overflow-y', 'auto', 'important');
                        // Do not force overflow-x:hidden here because it would clip deeper flyouts.
                        submenu.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
                        submenu.style.setProperty('overscroll-behavior', 'contain', 'important');
                        submenu.classList.add('jp-nav-scrollable');
                        return;
                    }

                    if (bottomOverflow > 0) {
                        // Submenu goes below viewport - need to shift it up
                        const currentTop = submenuRect.top;
                        const newTop = currentTop - bottomOverflow;

                        // Make sure we don't shift above the header
                        if (newTop < topLimit) {
                            // Too tall to fit - align with header and let it scroll
                            if (isPortaled) {
                                submenu.style.setProperty('top', `${topLimit}px`, 'important');
                            } else {
                                const shiftAmount = currentTop - topLimit;
                                submenu.style.setProperty('top', `-${shiftAmount}px`, 'important');
                            }
                            submenu.style.setProperty('max-height', `${scrollMaxHeight}px`, 'important');
                            submenu.style.setProperty('overflow-y', 'auto', 'important');
                            // Do not force overflow-x:hidden here because it would clip deeper flyouts.
                            submenu.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
                            submenu.style.setProperty('overscroll-behavior', 'contain', 'important');
                            submenu.classList.add('jp-nav-scrollable');
                        } else {
                            // Shift up by overflow amount
                            if (isPortaled) {
                                const shiftedTop = Math.max(topLimit, submenuRect.top - bottomOverflow);
                                submenu.style.setProperty('top', `${Math.round(shiftedTop)}px`, 'important');
                            } else {
                                submenu.style.setProperty('top', `-${bottomOverflow}px`, 'important');
                            }
                        }
                    }
                });
            },

            /**
             * Refresh navigation (re-render)
             */
            _refresh: () => {
                const dropdown = document.getElementById('jp-site-nav-dropdown');
                if (!dropdown) return;

                // Re-render navigation (use stored config)
                const navHTML = jPulse.UI.navigation._renderNavLevel(jPulse.UI.navigation._navConfig, 0);
                dropdown.innerHTML = navHTML;

                // Re-setup event handlers after refresh (same as init)
                const allItems = dropdown.querySelectorAll('.jp-nav-item.jp-nav-has-submenu');
                allItems.forEach((item) => {
                    const submenu = item.querySelector(':scope > .jp-nav-level');

                    item.addEventListener('mouseenter', () => {
                        if (submenu && jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                            clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            jPulse.UI.navigation._hideTimeouts.delete(submenu);
                        }
                        jPulse.UI.navigation._positionSubmenu(item);
                    });

                    if (submenu) {
                        submenu.addEventListener('mouseenter', () => {
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }
                        });

                        submenu.addEventListener('mouseleave', (e) => {
                            if (submenu.contains(e.relatedTarget)) {
                                return;
                            }
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            }
                            const timeout = setTimeout(() => {
                                submenu.style.setProperty('opacity', '0', 'important');
                                submenu.style.setProperty('pointer-events', 'none', 'important');
                                submenu.style.setProperty('transform', 'translateX(-10px)', 'important');
                                submenu.querySelectorAll('.jp-nav-level').forEach(s => {
                                    s.style.setProperty('opacity', '0', 'important');
                                    s.style.setProperty('pointer-events', 'none', 'important');
                                    s.style.setProperty('transform', 'translateX(-10px)', 'important');
                                    if (jPulse.UI.navigation._hideTimeouts.has(s)) {
                                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get(s));
                                        jPulse.UI.navigation._hideTimeouts.delete(s);
                                    }
                                });
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }, jPulse.UI.navigation._submenuCloseDelay);
                            jPulse.UI.navigation._hideTimeouts.set(submenu, timeout);
                        });
                    }

                    item.addEventListener('mouseleave', (e) => {
                        if (submenu && !submenu.contains(e.relatedTarget)) {
                            if (jPulse.UI.navigation._hideTimeouts.has(submenu)) {
                                clearTimeout(jPulse.UI.navigation._hideTimeouts.get(submenu));
                            }
                            const timeout = setTimeout(() => {
                                submenu.style.setProperty('opacity', '0', 'important');
                                submenu.style.setProperty('pointer-events', 'none', 'important');
                                submenu.style.setProperty('transform', 'translateX(-10px)', 'important');
                                submenu.querySelectorAll('.jp-nav-level').forEach(s => {
                                    s.style.setProperty('opacity', '0', 'important');
                                    s.style.setProperty('pointer-events', 'none', 'important');
                                    s.style.setProperty('transform', 'translateX(-10px)', 'important');
                                    if (jPulse.UI.navigation._hideTimeouts.has(s)) {
                                        clearTimeout(jPulse.UI.navigation._hideTimeouts.get(s));
                                        jPulse.UI.navigation._hideTimeouts.delete(s);
                                    }
                                });
                                jPulse.UI.navigation._hideTimeouts.delete(submenu);
                            }, jPulse.UI.navigation._submenuCloseDelay);
                            jPulse.UI.navigation._hideTimeouts.set(submenu, timeout);
                        }
                    });
                });
            },

            /**
             * Destroy navigation instance
             */
            _destroy: () => {
                const dropdown = document.getElementById('jp-site-nav-dropdown');
                if (dropdown) {
                    dropdown.remove();
                }

                // Clean up timeouts
                if (jPulse.UI.navigation._openTimeout) {
                    clearTimeout(jPulse.UI.navigation._openTimeout);
                    jPulse.UI.navigation._openTimeout = null;
                }
                jPulse.UI.navigation._hideTimeouts.forEach((timeout) => {
                    clearTimeout(timeout);
                });
                jPulse.UI.navigation._hideTimeouts.clear();

                // Clean up mobile menu
                jPulse.UI.navigation._destroyMobileMenu();

                // Clean up user dropdown
                jPulse.UI.navigation._destroyUserDropdown();

                jPulse.UI.navigation._initialized = false;
                jPulse.UI.navigation._registeredPages = {};
            },

            // ========================================
            // MOBILE MENU FUNCTIONS (W-069-B)
            // ========================================

            /**
             * Initialize mobile menu (called from init)
             */
            _initMobileMenu: () => {
                const hamburger = document.getElementById('jp-hamburger');
                const overlay = document.getElementById('jp-mobile-menu-overlay');
                const mobileMenu = document.getElementById('jp-mobile-menu');

                if (!hamburger || !overlay || !mobileMenu) {
                    return;
                }

                // Render mobile menu content
                jPulse.UI.navigation._renderMobileMenu();

                // Hamburger click handler
                hamburger.addEventListener('click', () => {
                    jPulse.UI.navigation._toggleMobileMenu();
                });

                // Overlay click handler (close menu)
                overlay.addEventListener('click', () => {
                    jPulse.UI.navigation._closeMobileMenu();
                });

                // Handle escape key
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') {
                        jPulse.UI.navigation._closeMobileMenu();
                    }
                });
            },

            /**
             * Render mobile menu HTML
             */
            _renderMobileMenu: () => {
                const mobileMenu = document.getElementById('jp-mobile-menu');
                if (!mobileMenu) {
                    return;
                }

                const navConfig = jPulse.UI.navigation._navConfig;
                const mergedConfig = { ...navConfig };

                // Merge registered pages into config
                Object.keys(jPulse.UI.navigation._registeredPages).forEach(key => {
                    if (mergedConfig[key]) {
                        mergedConfig[key].pages = {
                            ...mergedConfig[key].pages,
                            ...jPulse.UI.navigation._registeredPages[key]
                        };
                    }
                });

                // Render navigation items
                const html = jPulse.UI.navigation._renderMobileNavLevel(mergedConfig, 0);
                mobileMenu.innerHTML = `<ul class="jp-mobile-nav-list">${html}</ul>`;

                // Setup expand/collapse handlers
                jPulse.UI.navigation._setupMobileEventHandlers();
            },

            /**
             * Render mobile navigation level (recursive)
             */
            _renderMobileNavLevel: (navItems, depth) => {
                if (depth > 15 || !navItems || typeof navItems !== 'object') {
                    return '';
                }

                let html = '';
                Object.entries(navItems).forEach(([key, item]) => {
                    // Check role visibility
                    if (item.role && !jPulse.UI.navigation._userRoles.includes(item.role)) {
                        return;
                    }

                    // Check hideInDropdown flag (breadcrumb-only items)
                    if (item.hideInDropdown) {
                        return;  // Skip this item in mobile menu
                    }

                    // Only show submenu if there are visible pages (not all hidden)
                    const hasSubmenu = jPulse.UI.navigation._hasVisiblePages(item.pages);

                    html += `<li class="jp-mobile-nav-item${hasSubmenu ? ' jp-has-submenu' : ''}">`;

                    if (hasSubmenu) {
                        // Expandable item (button for accessibility)
                        html += `<button class="jp-mobile-nav-link" data-url="${item.url || ''}">`;
                    } else {
                        // Regular link
                        html += `<a href="${item.url || '#'}" class="jp-mobile-nav-link">`;
                    }

                    // Icon
                    if (item.icon) {
                        html += jPulse.UI.navigation._renderIcon(item.icon, 'jp-mobile-nav-icon');
                    }

                    // Label
                    html += `<span class="jp-mobile-nav-label">${item.label || key}</span>`;

                    // Chevron for expandable items
                    if (hasSubmenu) {
                        html += `<span class="jp-mobile-nav-chevron"></span>`;
                    }

                    html += hasSubmenu ? '</button>' : '</a>';

                    // Submenu
                    if (hasSubmenu) {
                        html += `<ul class="jp-mobile-nav-submenu">`;
                        html += jPulse.UI.navigation._renderMobileNavLevel(item.pages, depth + 1);
                        html += `</ul>`;
                    }

                    html += '</li>';
                });

                return html;
            },

            /**
             * Setup mobile menu event handlers (tap to expand)
             */
            _setupMobileEventHandlers: () => {
                const mobileMenu = document.getElementById('jp-mobile-menu');
                if (!mobileMenu) {
                    return;
                }

                const updateSubmenuHeight = (navItem) => {
                    if (!navItem) {
                        return;
                    }
                    const submenu = navItem.querySelector(':scope > .jp-mobile-nav-submenu');
                    if (!submenu) {
                        return;
                    }
                    if (submenu._jpExpandTimer) {
                        clearTimeout(submenu._jpExpandTimer);
                        submenu._jpExpandTimer = null;
                    }
                    if (navItem.classList.contains('jp-expanded')) {
                        // Expand to current content height, then switch to 'none' after the animation.
                        // This avoids clipping when nested submenus expand (parent height can grow naturally).
                        submenu.style.maxHeight = submenu.scrollHeight + 'px';
                        submenu._jpExpandTimer = setTimeout(() => {
                            if (navItem.classList.contains('jp-expanded')) {
                                submenu.style.maxHeight = 'none';
                            }
                            submenu._jpExpandTimer = null;
                        }, 350);
                    } else {
                        // Collapse:
                        // If maxHeight is currently 'none' (expanded), set an explicit px height first
                        // so the transition to 0 animates.
                        if (submenu.style.maxHeight === 'none' || !submenu.style.maxHeight) {
                            submenu.style.maxHeight = submenu.scrollHeight + 'px';
                            void submenu.offsetHeight; // force reflow
                        }
                        submenu.style.maxHeight = '0';
                    }
                };

                const updateAncestorSubmenuHeights = (navItem) => {
                    // When nested submenus expand/collapse, all expanded ancestor submenu heights
                    // must be recomputed, otherwise the parent container stays at its old height
                    // and clips items near the bottom (common for large docs lists).
                    let current = navItem;
                    while (current) {
                        const parentItem = current.parentElement?.closest('.jp-mobile-nav-item');
                        if (!parentItem) {
                            break;
                        }
                        updateSubmenuHeight(parentItem);
                        current = parentItem;
                    }
                };

                // Handle expand/collapse for items with submenus
                const expandableItems = mobileMenu.querySelectorAll('.jp-mobile-nav-item.jp-has-submenu > .jp-mobile-nav-link');
                expandableItems.forEach(button => {
                    button.addEventListener('click', (e) => {
                        e.preventDefault();
                        const item = button.parentElement;

                        // Toggle expanded state
                        const isExpanded = item.classList.contains('jp-expanded');

                        // Close all siblings
                        const siblings = Array.from(item.parentElement.children);
                        siblings.forEach(sibling => {
                            if (sibling !== item) {
                                sibling.classList.remove('jp-expanded');
                                updateSubmenuHeight(sibling);
                            }
                        });

                        // Toggle this item
                        item.classList.toggle('jp-expanded', !isExpanded);
                        updateSubmenuHeight(item);
                        updateAncestorSubmenuHeights(item);
                    });
                });

                // Handle navigation link clicks (close menu)
                const navLinks = mobileMenu.querySelectorAll('.jp-mobile-nav-link:not(.jp-has-submenu .jp-mobile-nav-link)');
                navLinks.forEach(link => {
                    link.addEventListener('click', () => {
                        jPulse.UI.navigation._closeMobileMenu();
                    });
                });
            },

            /**
             * Toggle mobile menu open/closed
             */
            _toggleMobileMenu: () => {
                const hamburger = document.getElementById('jp-hamburger');
                const overlay = document.getElementById('jp-mobile-menu-overlay');
                const mobileMenu = document.getElementById('jp-mobile-menu');

                if (!hamburger || !overlay || !mobileMenu) {
                    return;
                }

                const isOpen = mobileMenu.classList.contains('jp-active');

                if (isOpen) {
                    jPulse.UI.navigation._closeMobileMenu();
                } else {
                    jPulse.UI.navigation._openMobileMenu();
                }
            },

            /**
             * Open mobile menu
             */
            _openMobileMenu: () => {
                const hamburger = document.getElementById('jp-hamburger');
                const overlay = document.getElementById('jp-mobile-menu-overlay');
                const mobileMenu = document.getElementById('jp-mobile-menu');

                if (!hamburger || !overlay || !mobileMenu) {
                    return;
                }

                // Re-render to get latest registered pages
                jPulse.UI.navigation._renderMobileMenu();

                hamburger.classList.add('jp-menu-open');
                hamburger.setAttribute('aria-expanded', 'true');
                overlay.classList.add('jp-active');
                mobileMenu.classList.add('jp-active');
                document.body.classList.add('jp-mobile-menu-open');
            },

            /**
             * Close mobile menu
             */
            _closeMobileMenu: () => {
                const hamburger = document.getElementById('jp-hamburger');
                const overlay = document.getElementById('jp-mobile-menu-overlay');
                const mobileMenu = document.getElementById('jp-mobile-menu');

                if (!hamburger || !overlay || !mobileMenu) {
                    return;
                }

                hamburger.classList.remove('jp-menu-open');
                hamburger.setAttribute('aria-expanded', 'false');
                overlay.classList.remove('jp-active');
                mobileMenu.classList.remove('jp-active');
                document.body.classList.remove('jp-mobile-menu-open');
            },

            /**
             * Destroy mobile menu (cleanup)
             */
            _destroyMobileMenu: () => {
                jPulse.UI.navigation._closeMobileMenu();
            },

            // ========================================
            // USER DROPDOWN MENU FUNCTIONS (W-134)
            // ========================================

            /**
             * Initialize user dropdown menu (called from init)
             */
            _initUserDropdown: () => {
                const userIcon = document.getElementById('jp-user-icon');
                const dropdown = document.getElementById('userDropdown');
                const userMenu = document.querySelector('.jp-user-menu');

                if (!userIcon || !dropdown || !userMenu) {
                    return;
                }

                // Render user dropdown content
                jPulse.UI.navigation._renderUserDropdown();

                // Setup hover/tap behavior (consistent with site navigation)
                jPulse.UI.navigation._setupUserDropdownHandlers();
            },

            /**
             * Render user dropdown menu HTML
             */
            _renderUserDropdown: () => {
                const dropdown = document.getElementById('userDropdown');
                if (!dropdown) {
                    return;
                }

                const userConfig = jPulse.UI.navigation._userDropdownConfig;
                if (!userConfig || !userConfig.pages) {
                    console.warn('- jPulse.UI.navigation: No user dropdown config provided');
                    return;
                }

                // Render user menu items (only pages, not the parent)
                const html = jPulse.UI.navigation._renderUserDropdownLevel(userConfig.pages, 0);
                dropdown.innerHTML = html;
            },

            /**
             * Render user dropdown level (recursive, similar to mobile nav)
             */
            _renderUserDropdownLevel: (navItems, depth) => {
                if (depth > 5 || !navItems || typeof navItems !== 'object') {
                    return '';
                }

                let html = '';
                Object.entries(navItems).forEach(([key, item]) => {
                    // Check role visibility
                    if (item.role && !jPulse.UI.navigation._userRoles.includes(item.role)) {
                        return;
                    }

                    // Check hideInDropdown flag
                    if (item.hideInDropdown) {
                        return;
                    }

                    // Render as link
                    html += `<a href="${item.url || '#'}" class="jp-dropdown-item">`;

                    // Icon (if present)
                    if (item.icon) {
                        html += jPulse.UI.navigation._renderIcon(item.icon, 'jp-dropdown-icon');
                    }

                    // Label
                    html += `<span>${item.label || key}</span>`;
                    html += `</a>`;

                    // Handle nested pages (recursive)
                    if (item.pages && typeof item.pages === 'object') {
                        html += jPulse.UI.navigation._renderUserDropdownLevel(item.pages, depth + 1);
                    }
                });

                return html;
            },

            /**
             * Setup user dropdown hover/tap handlers
             */
            _setupUserDropdownHandlers: () => {
                const userIcon = document.getElementById('jp-user-icon');
                const dropdown = document.getElementById('userDropdown');
                const userMenu = document.querySelector('.jp-user-menu');

                if (!userIcon || !dropdown || !userMenu) {
                    return;
                }

                let hideTimeout = null;
                const isMobileDevice = jPulse.device.isMobile() || jPulse.device.isTouchDevice();

                // The header is its own stacking context, so a menu inside it
                // cannot paint above a float panel. Move it to the body when shown.
                const placeUserDropdown = () => {
                    const rect = userIcon.getBoundingClientRect();
                    if (dropdown.parentNode !== document.body) {
                        document.body.appendChild(dropdown);
                    }
                    dropdown.style.position = 'fixed';
                    dropdown.style.marginTop = '0';
                    dropdown.style.top = Math.round(rect.bottom + 5) + 'px';
                    dropdown.style.right = Math.max(0, Math.round(window.innerWidth - rect.right)) + 'px';
                    dropdown.style.left = 'auto';
                    dropdown.style.zIndex = String(jPulse.UI._dropdownZIndex);
                };
                const showUserDropdown = () => {
                    placeUserDropdown();
                    dropdown.classList.add('show');
                };
                const hideUserDropdown = () => {
                    dropdown.classList.remove('show');
                };

                if (isMobileDevice) {
                    // Mobile: tap to toggle behavior ONLY
                    userIcon.addEventListener('click', (event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (dropdown.classList.contains('show')) {
                            hideUserDropdown();
                        } else {
                            showUserDropdown();
                        }
                    });

                    // Close on outside tap
                    document.addEventListener('click', (event) => {
                        if (!userMenu.contains(event.target) && !dropdown.contains(event.target)) {
                            hideUserDropdown();
                        }
                    });

                    // Close on menu item selection
                    dropdown.addEventListener('click', (event) => {
                        if (event.target.tagName === 'A') {
                            hideUserDropdown();
                        }
                    });

                    // Prevent mouse events from interfering on mobile
                    userIcon.addEventListener('mouseenter', (e) => e.preventDefault());
                    userIcon.addEventListener('mouseleave', (e) => e.preventDefault());
                    dropdown.addEventListener('mouseenter', (e) => e.preventDefault());
                    dropdown.addEventListener('mouseleave', (e) => e.preventDefault());

                } else {
                    // Desktop: hover behavior like site navigation ONLY
                    const openDelay = jPulse.UI.navigation._openDelay || 300;
                    const closeDelay = jPulse.UI.navigation._closeDelay || 500;

                    userIcon.addEventListener('mouseenter', () => {
                        if (hideTimeout) {
                            clearTimeout(hideTimeout);
                            hideTimeout = null;
                        }
                        showUserDropdown();
                    });

                    userIcon.addEventListener('mouseleave', (e) => {
                        if (!dropdown.contains(e.relatedTarget)) {
                            hideTimeout = setTimeout(() => {
                                hideUserDropdown();
                                hideTimeout = null;
                            }, closeDelay);
                        }
                    });

                    dropdown.addEventListener('mouseenter', () => {
                        if (hideTimeout) {
                            clearTimeout(hideTimeout);
                            hideTimeout = null;
                        }
                        showUserDropdown();
                    });

                    dropdown.addEventListener('mouseleave', () => {
                        hideTimeout = setTimeout(() => {
                            hideUserDropdown();
                            hideTimeout = null;
                        }, closeDelay);
                    });

                    // Prevent click events from interfering on desktop hover
                    userIcon.addEventListener('click', (e) => e.preventDefault());
                }
            },

            /**
             * Destroy user dropdown (cleanup)
             */
            _destroyUserDropdown: () => {
                const dropdown = document.getElementById('userDropdown');
                if (dropdown) {
                    dropdown.classList.remove('show');
                    dropdown.innerHTML = '';
                }
            }
        },

        // ========================================
        // DOCUMENTATION VIEWER (W-104)
        // ========================================

        /**
         * Documentation viewer for markdown-based docs
         * Provides SPA navigation, markdown rendering, and site nav integration
         */
        docs: {
            // Internal state
            _viewer: null,

            /**
             * Initialize a documentation viewer
             * @param {Object} options - Configuration options
             * @param {string} options.navElement - Selector for navigation container (required)
             * @param {string} options.contentElement - Selector for content container (required)
             * @param {string} options.namespace - Documentation namespace (auto-detected from URL if omitted)
             * @param {string} options.defaultPath - Initial page to load (default: 'README.md')
             * @param {Function} options.onNavigate - Callback after navigation (path, content)
             * @param {Function} options.onError - Callback on errors (error)
             * @param {boolean} options.registerWithSiteNav - Register pages with site nav dropdown
             * @param {string} options.siteNavKey - Key for site nav registration
             * @param {boolean} options.flattenTopLevel - Remove root folder wrapper in site nav
             * @returns {Promise<Object>} Viewer instance for programmatic control
             */
            init: async (options = {}) => {
                const config = {
                    navElement: options.navElement,
                    contentElement: options.contentElement,
                    namespace: options.namespace || jPulse.UI.docs._getNamespaceFromUrl(),
                    defaultPath: options.defaultPath || 'README.md',
                    onNavigate: options.onNavigate || null,
                    onError: options.onError || null,
                    registerWithSiteNav: options.registerWithSiteNav || false,
                    siteNavKey: options.siteNavKey || null,
                    flattenTopLevel: options.flattenTopLevel !== false // Default true
                };

                // Validate required options
                if (!config.navElement) {
                    throw new Error('jPulse.UI.docs.init: navElement is required');
                }
                if (!config.contentElement) {
                    throw new Error('jPulse.UI.docs.init: contentElement is required');
                }

                // Create viewer instance
                const viewer = {
                    namespace: config.namespace,
                    currentPath: jPulse.UI.docs._getPathFromUrl(config.namespace) || config.defaultPath,
                    files: null,
                    _config: config,
                    _navEl: document.querySelector(config.navElement),
                    _contentEl: document.querySelector(config.contentElement),

                    /**
                     * Navigate to a document
                     * @param {string} path - Document path (e.g., 'guides/installation.md')
                     */
                    navigateTo: async function(path, hash = null) {
                        const normalizedPath = path.endsWith('.md') ? path : `${path}.md`;
                        const url = `/${this.namespace}/${path.replace('.md', '')}${hash || ''}`;
                        history.pushState({ path: normalizedPath }, '', url);
                        this.currentPath = normalizedPath;
                        await jPulse.UI.docs._loadDocument(this, hash);
                        jPulse.UI.docs._updateActiveNav(this);
                    },

                    /**
                     * Get current document path
                     * @returns {string} Current path
                     */
                    getCurrentPath: function() {
                        return this.currentPath;
                    },

                    /**
                     * Refresh current document
                     */
                    refresh: async function() {
                        await jPulse.UI.docs._loadDocument(this);
                    },

                    /**
                     * Get cached file structure
                     * @returns {Array} File structure from API
                     */
                    getFiles: function() {
                        return this.files;
                    }
                };

                // Validate DOM elements
                if (!viewer._navEl) {
                    throw new Error(`jPulse.UI.docs.init: navElement '${config.navElement}' not found`);
                }
                if (!viewer._contentEl) {
                    throw new Error(`jPulse.UI.docs.init: contentElement '${config.contentElement}' not found`);
                }

                // Load navigation and initial document
                await jPulse.UI.docs._loadNavigation(viewer);
                await jPulse.UI.docs._loadDocument(viewer);
                jPulse.UI.docs._updateActiveNav(viewer);
                jPulse.UI.docs._setupNavigation(viewer);

                // Register with site nav if requested
                if (config.registerWithSiteNav && config.siteNavKey) {
                    jPulse.UI.navigation.registerPages(config.siteNavKey, async () => {
                        if (viewer.files) {
                            const pages = jPulse.UI.docs.convertFilesToPages(viewer.files);

                            // Flatten top level if requested
                            if (config.flattenTopLevel) {
                                const firstKey = Object.keys(pages)[0];
                                if (firstKey && pages[firstKey].pages && Object.keys(pages[firstKey].pages).length > 0) {
                                    return pages[firstKey].pages;
                                }
                            }

                            return pages;
                        }
                        return {};
                    });
                }

                // Store viewer instance
                jPulse.UI.docs._viewer = viewer;

                return viewer;
            },

            /**
             * Get the current viewer instance
             * @returns {Object|null} Viewer instance or null if not initialized
             */
            getViewer: () => {
                return jPulse.UI.docs._viewer;
            },

            /**
             * Convert markdown file list to navigation pages structure
             * @param {Array} files - Array of file objects from markdown API
             * @param {number} depth - Current recursion depth (internal)
             * @returns {Object} Pages structure matching navigation format
             */
            convertFilesToPages: (files, depth = 0) => {
                const MAX_DEPTH = 16;
                if (depth > MAX_DEPTH || !Array.isArray(files)) {
                    return {};
                }

                const pages = {};
                files.forEach(file => {
                    // IMPORTANT:
                    // The markdown API returns directory entries with name 'README.md' so the directory is clickable.
                    // That means using file.name as a key causes collisions across directories (only the last wins).
                    // Fix: derive a stable directory key from the directory path instead.
                    let key = null;
                    if (file.isDirectory) {
                        const withoutExt = (file.path || '').replace(/\.md$/i, '');
                        const parts = withoutExt.split('/').filter(Boolean);
                        // Example: 'dev/README' -> key 'dev'
                        // Example: 'plugins/README' -> key 'plugins'
                        if (parts.length >= 2 && parts[parts.length - 1].toUpperCase() === 'README') {
                            key = parts[parts.length - 2];
                        } else {
                            key = parts[parts.length - 1] || null;
                        }
                    }
                    if (!key) {
                        key = file.name || (file.path || '').replace('.md', '').replace(/[^a-zA-Z0-9]/g, '_');
                    }
                    pages[key] = {
                        label: file.title || file.name,
                        url: file.url || file.path.replace('.md', '')
                    };

                    // Recursively convert subdirectories
                    if (file.isDirectory && file.files && file.files.length > 0) {
                        pages[key].pages = jPulse.UI.docs.convertFilesToPages(file.files, depth + 1);
                    }
                });

                return pages;
            },

            // ========================================
            // INTERNAL DOCS FUNCTIONS
            // ========================================

            /**
             * Get namespace from URL path
             * @returns {string} Namespace (first path segment)
             */
            _getNamespaceFromUrl: () => {
                const pathParts = window.location.pathname.split('/').filter(p => p);
                return pathParts[0] || 'jpulse-docs';
            },

            /**
             * Get document path from URL
             * @param {string} namespace - Current namespace
             * @returns {string} Document path with .md extension
             */
            _getPathFromUrl: (namespace) => {
                const path = window.location.pathname.replace(`/${namespace}/`, '') || 'README.md';
                return path.endsWith('.md') ? path : `${path}.md`;
            },

            /**
             * Load navigation structure from API
             * @param {Object} viewer - Viewer instance
             */
            _loadNavigation: async (viewer) => {
                try {
                    const response = await fetch(`/api/1/markdown/${viewer.namespace}/`);
                    const data = await response.json();
                    viewer.files = data.files;

                    // Hide the i18n title (if it exists)
                    const titleEl = document.getElementById('docs-nav-title-link');
                    if (titleEl) {
                        titleEl.style.display = 'none';
                    }

                    // Render full structure - no flattening
                    jPulse.UI.docs._renderNavigation(viewer, data.files);
                } catch (error) {
                    console.error('- jPulse.UI.docs: Failed to load navigation:', error);
                    if (viewer._config.onError) {
                        viewer._config.onError(error);
                    }
                }
            },

            /**
             * Render navigation sidebar
             * @param {Object} viewer - Viewer instance
             * @param {Array} files - File structure (full JSON tree, no flattening)
             */
            _renderNavigation: (viewer, files) => {
                // viewer._navEl is already the <ul> element, so we set its innerHTML directly
                // Add jp-docs-nav class if not already present
                if (!viewer._navEl.classList.contains('jp-docs-nav')) {
                    viewer._navEl.classList.add('jp-docs-nav');
                }
                viewer._navEl.innerHTML = jPulse.UI.docs._renderFileList(viewer, files, 0);
            },

            /**
             * Render file list recursively
             * @param {Object} viewer - Viewer instance
             * @param {Array} files - Files to render
             * @param {number} depth - Current nesting depth (0 = top level)
             * @returns {string} HTML string
             */
            _renderFileList: (viewer, files, depth = 0) => {
                let html = '';
                files.forEach((file, index) => {
                    const isTopLevel = (depth === 0 && index === 0);
                    html += jPulse.UI.docs._renderFileItem(viewer, file, depth, isTopLevel);
                });
                return html;
            },

            /**
             * Render single file item
             * @param {Object} viewer - Viewer instance
             * @param {Object} item - File object
             * @param {number} depth - Current nesting depth
             * @param {boolean} isTopLevel - Whether this is the top-level directory (depth=0, index=0)
             * @returns {string} HTML string
             */
            _renderFileItem: (viewer, item, depth = 0, isTopLevel = false) => {
                const isActive = item.path === viewer.currentPath;
                let cssClass = isActive ? 'jp-docs-nav-active' : '';
                let html = '<li';

                if (isTopLevel) {
                    html += ' class="jp-docs-nav-top-level"';
                }
                html += '>';

                if (item.isDirectory) {
                    cssClass += ' jp-docs-nav-directory';
                    if (item.name) {
                        // Directory with README - clickable
                        html += `<a href="/${viewer.namespace}/${item.path.replace('.md', '')}" class="${cssClass}" data-path="${item.path}"><strong>${item.title}</strong></a>`;
                    } else {
                        // Directory without README - just label
                        html += `<strong class="${cssClass}">${item.title}</strong>`;
                    }

                    // Render nested files
                    if (item.files && item.files.length > 0) {
                        html += `<ul>${jPulse.UI.docs._renderFileList(viewer, item.files, depth + 1)}</ul>`;
                    }
                } else {
                    // Regular file
                    html += `<a href="/${viewer.namespace}/${item.path.replace('.md', '')}" class="${cssClass}" data-path="${item.path}">${item.title}</a>`;
                }

                html += '</li>';
                return html;
            },

            /**
             * Load document content from API
             * @param {Object} viewer - Viewer instance
             */
            _loadDocument: async (viewer, hash = null) => {
                try {
                    const response = await fetch(`/api/1/markdown/${viewer.namespace}/${viewer.currentPath}`);
                    const data = await response.json();
                    if (!data.success) {
                        throw new Error(data.error || 'Failed to load document');
                    }
                    await jPulse.UI.docs._renderMarkdown(viewer, data.content, data.options);

                    // Handle scrolling: if hash provided or in URL, scroll to that element; otherwise scroll to top
                    const targetHash = hash || window.location.hash;
                    if (targetHash) {
                        const targetId = targetHash.substring(1); // Remove #
                        const targetEl = document.getElementById(targetId);
                        if (targetEl) {
                            const offset = 80; // Account for header
                            const targetPosition = targetEl.getBoundingClientRect().top + window.pageYOffset - offset;
                            window.scrollTo({
                                top: targetPosition,
                                behavior: 'smooth'
                            });
                        }
                    } else {
                        // No hash - scroll to top
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }

                    // Call onNavigate callback
                    if (viewer._config.onNavigate) {
                        viewer._config.onNavigate(viewer.currentPath, data.content);
                    }
                } catch (error) {
                    const message = error.message || 'Failed to load documentation';
                    viewer._contentEl.innerHTML = `<div class="jp-error">${message}</div>`;

                    if (viewer._config.onError) {
                        viewer._config.onError(error);
                    }
                }
            },

            /**
             * Render markdown content
             * @param {Object} viewer - Viewer instance
             * @param {string} content - Markdown content (already transformed by server)
             * @param {Object} [options] - Collection options from the server, e.g. math: true
             */
            _renderMarkdown: async (viewer, content, options) => {
                // Check if marked.js is available
                if (typeof marked !== 'undefined') {
                    // W-130: marked.js automatically adds language-* classes to code blocks
                    // No custom renderer needed - just call Prism.highlightAll() after rendering
                    let html;
                    if (options && options.math) {
                        await jPulse.markdown.math.load();
                        html = jPulse.markdown.createRenderer({ math: true }).parse(content);
                    } else {
                        html = marked.parse(content);
                    }
                    viewer._contentEl.innerHTML = html;
                    viewer._contentEl.querySelectorAll('table').forEach(table => {
                        if (table.parentElement?.classList.contains('jp-markdown-table-wrap')) {
                            return;
                        }
                        const wrap = document.createElement('div');
                        wrap.className = 'jp-markdown-table-wrap';
                        table.parentNode.insertBefore(wrap, table);
                        wrap.appendChild(table);
                    });

                    // W-130: Apply Prism syntax highlighting to all code blocks
                    if (typeof Prism !== 'undefined') {
                        Prism.highlightAll(viewer._contentEl);
                    }

                    // W-118: Initialize heading anchors after markdown is rendered
                    if (jPulse.UI?.headingAnchors) {
                        jPulse.UI.headingAnchors.init();
                    }

                    // W-068: Emit content-changed event for sidebar components
                    if (jPulse.events) {
                        jPulse.events.emit('content-changed', {
                            source: 'docs',
                            path: viewer.currentPath,
                            namespace: viewer.namespace
                        });
                    }
                } else {
                    console.error('- jPulse.UI.docs: marked.js not loaded. Include: <script src="/common/marked/marked.min.js"></script>');
                    viewer._contentEl.innerHTML = `<pre>${content}</pre>`;

                    // W-118: Initialize heading anchors even for plain text
                    if (jPulse.UI?.headingAnchors) {
                        jPulse.UI.headingAnchors.init();
                    }

                    // W-068: Emit content-changed event for sidebar components
                    if (jPulse.events) {
                        jPulse.events.emit('content-changed', {
                            source: 'docs',
                            path: viewer.currentPath,
                            namespace: viewer.namespace
                        });
                    }
                }
            },

            /**
             * Set initial page title from top-level directory title
             * Formats as: "[title] - [shortName]"
             * @param {string} title - Top-level directory title
             */
            _setInitialPageTitle: (title) => {
                const shortName = document.title.includes(' - ')
                    ? document.title.split(' - ').slice(-1)[0]
                    : 'jPulse';
                document.title = `${title} - ${shortName}`;
            },

            /**
             * Update page title from active sidebar link
             * Formats as: "[docTitle] - [shortName]"
             */
            _updatePageTitle: () => {
                const activeLink = document.querySelector('.jp-docs-nav a.jp-docs-nav-active');
                if (!activeLink) return;

                // Get text content (handles both regular links and directory links with <strong>)
                const docTitle = (activeLink.querySelector('strong') || activeLink).textContent.trim();
                if (!docTitle) return;

                // Extract shortName from initial document.title (format: "Something - shortName")
                const shortName = document.title.includes(' - ')
                    ? document.title.split(' - ').slice(-1)[0]
                    : 'jPulse';

                document.title = `${docTitle} - ${shortName}`;
            },

            /**
             * Setup navigation event handlers
             * @param {Object} viewer - Viewer instance
             */
            _setupNavigation: (viewer) => {
                // Handle navigation clicks
                document.addEventListener('click', async (e) => {
                    // Use closest() to handle clicks on <strong> inside <a> elements
                    const link = e.target.closest('.jp-docs-nav a');
                    if (link) {
                        e.preventDefault();
                        const path = link.getAttribute('data-path');
                        if (!path) {
                            // Title link clicked - navigate to root
                        const url = `/${viewer.namespace}/`;
                            history.pushState({ path: 'README.md' }, '', url);
                            viewer.currentPath = 'README.md';
                        } else {
                            const url = `/${viewer.namespace}/${path.replace('.md', '')}`;
                            history.pushState({ path }, '', url);
                            viewer.currentPath = path;
                        }
                        await jPulse.UI.docs._loadDocument(viewer);
                        jPulse.UI.docs._updateActiveNav(viewer);
                        return;
                    }

                    // Handle links in markdown content (same namespace)
                    // Check if click is inside the content area
                    if (viewer._contentEl && viewer._contentEl.contains(e.target)) {
                        // Skip heading anchor links (they handle their own navigation)
                        if (e.target.closest('.heading-anchor')) {
                            return;
                        }

                        const contentLink = e.target.closest('a');
                        if (contentLink && contentLink.href) {
                            const url = new URL(contentLink.href, window.location.origin);
                            const pathname = url.pathname;

                            // Skip anchor-only links (hash links)
                            if (!pathname || pathname === '/' || pathname === window.location.pathname) {
                                return;
                            }

                            // Check if link is to same namespace
                            const namespacePrefix = `/${viewer.namespace}/`;
                            if (pathname.startsWith(namespacePrefix)) {
                                // Extract path from URL (remove namespace prefix and trailing slash)
                                let docPath = pathname.substring(namespacePrefix.length);
                                if (docPath.endsWith('/')) {
                                    docPath = docPath.slice(0, -1) || 'README';
                                }

                                // Convert to .md path if needed
                                if (!docPath.endsWith('.md')) {
                                    docPath = `${docPath}.md`;
                                }

                                // Extract hash from original link URL
                                const hash = url.hash || null;

                                // Use SPA navigation instead of full page reload
                        e.preventDefault();
                                await viewer.navigateTo(docPath, hash);
                                return;
                            }
                        }
                    }
                });

                // Handle browser back/forward
                window.addEventListener('popstate', async () => {
                    viewer.currentPath = jPulse.UI.docs._getPathFromUrl(viewer.namespace);
                    const hash = window.location.hash || null;
                    await jPulse.UI.docs._loadDocument(viewer, hash);
                    jPulse.UI.docs._updateActiveNav(viewer);
                });
            },

            /**
             * Update active navigation item
             * @param {Object} viewer - Viewer instance
             */
            _updateActiveNav: (viewer) => {
                document.querySelectorAll('.jp-docs-nav a').forEach(link => {
                    link.classList.toggle('jp-docs-nav-active',
                        link.getAttribute('data-path') === viewer.currentPath);
                });

                // Update page title after active nav is set
                jPulse.UI.docs._updatePageTitle();
            }
        },

        // ========================================
        // INTERNAL DIALOG FUNCTIONS
        // ========================================

        /**
         * Show a simple dialog (alert/info/success) using confirmDialog internally
         * @param {string} message - The message to display
         * @param {string} type - Dialog type: 'alert', 'info', or 'success'
         * @param {string|Object} titleOrOptions - Title string or options object
         * @returns {Promise<void>} Promise that resolves when dialog is closed
         */
        _showSimpleDialog: (message, type, titleOrOptions = {}) => {
            // Detect if 2nd param is string (title) or object (options)
            let options = {};
            if (typeof titleOrOptions === 'string') {
                options.title = titleOrOptions;
            } else if (typeof titleOrOptions === 'object' && titleOrOptions !== null) {
                options = { ...titleOrOptions };
            }

            // Set default options
            const defaultOptions = {
                title: null,
                width: null,
                minWidth: 300,
                height: null,
                minHeight: 150,
                buttons: ['OK']
            };

            const config = { ...defaultOptions, ...options };

            // Get default title from i18n if not provided
            if (!config.title) {
                const i18nTexts = {
                    alert: '{{i18n.view.ui.alertDialog.title}}',
                    info: '{{i18n.view.ui.infoDialog.title}}',
                    success: '{{i18n.view.ui.successDialog.title}}'
                };
                config.title = i18nTexts[type] || i18nTexts.info || 'Information';
            }

            // Use confirmDialog with single OK button and type-specific styling
            return jPulse.UI.confirmDialog({
                ...config,
                message: message,
                type: type, // Pass type for styling ('alert', 'info', 'success')
                buttons: config.buttons,
                minWidth: config.minWidth || 300,
                minHeight: config.minHeight || 150
            }).then(() => {
                // confirmDialog returns result object, but simple dialogs just resolve
                return Promise.resolve();
            });
        },

        /**
         * Create dialog overlay element
         * @returns {Element} Overlay element
         */
        _createDialogOverlay: () => {
            const overlay = document.createElement('div');
            overlay.className = 'jp-dialog-overlay';
            return overlay;
        },

        /**
         * Create dialog element with header, content, and button container
         * @param {string} title - Dialog title
         * @param {string} message - Dialog message (HTML)
         * @param {string} type - Dialog type for styling
         * @param {Object} config - Configuration options
         * @returns {Element} Dialog element
         */
        _createDialogElement: (title, message, type, config) => {
            const dialog = document.createElement('div');
            dialog.className = `jp-dialog jp-dialog-${type}`;

            // Apply size configuration — cap to viewport on narrow/short screens so that
            // inline min-width/min-height cannot overflow the viewport (inline styles beat CSS max-width).
            const vw = window.innerWidth || 400;
            const vh = window.innerHeight || 600;

            let effectiveMinWidth = config.minWidth;
            let effectiveMinHeight = config.minHeight;

            if (vw < 600 && effectiveMinWidth) {
                const cappedW = Math.max(280, vw - 16);
                effectiveMinWidth = Math.min(effectiveMinWidth, cappedW);
                dialog.style.maxWidth = cappedW + 'px';
                dialog.style.width    = cappedW + 'px';
            }
            if (vh < 800 && effectiveMinHeight) {
                const cappedH = Math.max(200, vh - 80);
                effectiveMinHeight = Math.min(effectiveMinHeight, cappedH);
                dialog.style.maxHeight = cappedH + 'px';
            }
            if (config.width) dialog.style.width = typeof config.width === 'number' ? `${config.width}px` : config.width;
            if (effectiveMinWidth) dialog.style.minWidth = typeof effectiveMinWidth === 'number' ? `${effectiveMinWidth}px` : effectiveMinWidth;
            if (config.height) dialog.style.height = typeof config.height === 'number' ? `${config.height}px` : config.height;
            if (effectiveMinHeight) dialog.style.minHeight = typeof effectiveMinHeight === 'number' ? `${effectiveMinHeight}px` : effectiveMinHeight;

            const closeLabel = '{{i18n.view.ui.dialog.close}}' || 'Close';
            dialog.innerHTML = `
                <div class="jp-dialog-header jp-dialog-header-${type}">
                    <h3 class="jp-dialog-title">${jPulse.string.escapeHtml(title)}</h3>
                    <div class="jp-dialog-header-actions">
                        <button type="button" class="jp-dialog-header-btn jp-dialog-close" aria-label="${jPulse.string.escapeHtml(closeLabel)}">&times;</button>
                    </div>
                </div>
                <div class="jp-dialog-content">
                    <div class="jp-dialog-message">${message}</div>
                </div>
                <div class="jp-dialog-buttons"></div>
            `;

            // Make dialog draggable by header
            jPulse.UI._makeDraggable(dialog);

            return dialog;
        },

        /**
         * Create dialog button element
         * @param {string} text - Button text
         * @param {Function} onClick - Click handler
         * @returns {Element} Button element
         */
        _createDialogButton: (text, onClick) => {
            const button = document.createElement('button');
            button.className = 'jp-btn jp-btn-primary jp-dialog-btn';
            button.textContent = text;
            button.addEventListener('click', onClick);
            return button;
        },

        /**
         * Lock document scrolling while a modal is open (trackpad/wheel/touch scroll on the page
         * behind the overlay). Nested dialogs: lock on first open, release when the stack is empty.
         * Restores inline styles saved in _dialogBodyScrollLockSnapshot.
         */
        _applyDialogBodyScrollLock: () => {
            if (jPulse.UI._dialogBodyScrollLockSnapshot) return;
            const html = document.documentElement;
            const body = document.body;
            const scrollBarGap = window.innerWidth - html.clientWidth;
            jPulse.UI._dialogBodyScrollLockSnapshot = {
                htmlOverflow: html.style.overflow,
                bodyOverflow: body.style.overflow,
                bodyPaddingRight: body.style.paddingRight,
                htmlOverscroll: html.style.overscrollBehavior,
                bodyOverscroll: body.style.overscrollBehavior
            };
            if (scrollBarGap > 0) {
                body.style.paddingRight = scrollBarGap + 'px';
            }
            html.style.overflow = 'hidden';
            body.style.overflow = 'hidden';
            html.style.overscrollBehavior = 'none';
            body.style.overscrollBehavior = 'none';
        },

        /**
         * Undo _applyDialogBodyScrollLock when the last dialog closes.
         */
        _releaseDialogBodyScrollLock: () => {
            const snap = jPulse.UI._dialogBodyScrollLockSnapshot;
            if (!snap) return;
            const html = document.documentElement;
            const body = document.body;
            html.style.overflow = snap.htmlOverflow;
            body.style.overflow = snap.bodyOverflow;
            body.style.paddingRight = snap.bodyPaddingRight;
            html.style.overscrollBehavior = snap.htmlOverscroll;
            body.style.overscrollBehavior = snap.bodyOverscroll;
            jPulse.UI._dialogBodyScrollLockSnapshot = null;
        },

        /**
         * Close dialog with animation
         * @param {Element} overlay - Dialog overlay
         * @param {Element} dialog - Dialog element
         */
        _closeDialog: (overlay, dialog) => {
            // Remove keydown event listener if it exists
            if (overlay._keydownHandler) {
                document.removeEventListener('keydown', overlay._keydownHandler, true);
                overlay._keydownHandler = null;
            }
            if (overlay._escapeHandler) {
                document.removeEventListener('keydown', overlay._escapeHandler);
                overlay._escapeHandler = null;
            }

            // Remove from stack
            const index = jPulse.UI._dialogStack.findIndex(item => item.overlay === overlay);
            if (index > -1) {
                jPulse.UI._dialogStack.splice(index, 1);
            }
            if (jPulse.UI._dialogStack.length === 0) {
                jPulse.UI._releaseDialogBodyScrollLock();
            }

            // Restore focus to previously focused element if no more dialogs
            if (jPulse.UI._dialogStack.length === 0 && jPulse.UI._previousFocus) {
                // Restore focus after a small delay to ensure dialog is gone
                setTimeout(() => {
                    if (jPulse.UI._previousFocus && typeof jPulse.UI._previousFocus.focus === 'function') {
                        jPulse.UI._previousFocus.focus();
                    }
                    jPulse.UI._previousFocus = null;
                }, 50);
            }

            // Call onClose callback if provided
            if (overlay._onCloseCallback) {
                try {
                    overlay._onCloseCallback();
                } catch (error) {
                    console.error('- jPulse.UI._closeDialog: onClose callback error:', error);
                }
                overlay._onCloseCallback = null;
            }

            // Animate out
            overlay.classList.remove('jp-dialog-show');
            dialog.classList.remove('jp-dialog-show');

            // Remove from DOM after animation
            setTimeout(() => {
                if (overlay.parentNode) {
                    overlay.remove();
                }
            }, 300);
        },


        /**
         * Trap focus within dialog and handle keyboard navigation
         * @param {Element} dialog - Dialog element
         * @param {Element} overlay - Dialog overlay element
         * @param {Element|null} defaultButtonEl - Default button element (Enter activates this)
         * @param {Array} buttonEls - Array of { text, el } for each dialog button
         * @param {Object} shortcuts - Map of letter -> button element for key shortcuts
         */
        _trapFocus: (dialog, overlay, defaultButtonEl = null, buttonEls = [], shortcuts = {}) => {
            // Store currently focused element to restore later
            if (!jPulse.UI._previousFocus && document.activeElement) {
                jPulse.UI._previousFocus = document.activeElement;
            }

            // Get all focusable elements in the dialog
            const focusableElements = Array.from(dialog.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            ));

            if (focusableElements.length > 0) {
                // Initial focus: first input/select if present, else default button, else first element
                // Note: overlay uses opacity:0/pointer-events:none (not visibility:hidden) so
                // elements are focusable immediately — no setTimeout needed
                const firstInput = focusableElements.find(
                    el => el.tagName === 'INPUT' || el.tagName === 'SELECT'
                );
                const initialEl = firstInput || defaultButtonEl || focusableElements[0];
                initialEl.focus();

                const btns = buttonEls.map(b => b.el);

                const handleKeydown = (e) => {
                    // Only handle keyboard events for the topmost dialog; lower dialogs in the
                    // stack stay silent to avoid interference with the active dialog
                    const stack = jPulse.UI._dialogStack;
                    if (!stack.length || stack[stack.length - 1].overlay !== overlay) return;

                    // Let Escape be handled by bubble-phase handleEscape
                    if (e.key === 'Escape') return;

                    if (e.target.closest?.('.jp-slider-wrap')) return;

                    // jpSelect / jpCombo: trigger/input is inside dialog; dropdown is portaled to
                    // document.body. Let keys reach widget/list/search (Enter/Space/Arrows).
                    // Tab excluded so the focus-trap below still runs.
                    const jpDd = e.target.closest?.('.jp-jpselect-dropdown');
                    const jpWrap = e.target.closest?.('.jp-jpselect-wrap, .jp-jpcombo-wrap');
                    const jpInDialogWrap = jpWrap && dialog.contains(jpWrap);
                    const jpInDialogPortal = jpDd && jpDd.classList.contains('jp-jpselect-open') && (
                        Array.from(dialog.querySelectorAll('.jp-jpselect-wrap')).some((w) => w._jpSelectDropdown === jpDd) ||
                        Array.from(dialog.querySelectorAll('.jp-jpcombo-wrap')).some((w) => w._jpComboDropdown === jpDd)
                    );
                    if ((jpInDialogWrap || jpInDialogPortal) && e.key !== 'Tab') {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
                                e.key === 'PageUp' || e.key === 'PageDown') {
                            e.preventDefault();
                        }
                        return;
                    }

                    // TEXTAREA and contenteditable: never preventDefault on Arrow/Page — the
                    // browser needs those for caret line movement and in-field scrolling.
                    // (preventDefault here was a W-178 regression: up/down appeared to "do
                    // nothing" in dialog textareas.) Contenteditable rich-text editors (e.g.
                    // ProseMirror) are treated the same: without this, plain letters fire the
                    // footer button shortcuts, Enter clicks the default button, and arrow keys
                    // cannot move the caret, because this capture-phase handler runs before
                    // the editor ever sees the key.
                    const isCE = !!(e.target.isContentEditable
                        || (typeof e.target.closest === 'function' && e.target.closest('[contenteditable="true"]')));
                    if ((e.target.tagName === 'TEXTAREA' || isCE) && e.key !== 'Tab') {
                        return;
                    }

                    // INPUT: do not stopPropagation at document — field listeners (e.g. tagInput
                    // setSuggestions) must run. preventDefault on scroll keys stops the page behind
                    // the modal from scrolling. Tab excluded so trap below runs.
                    // Omit number/range: Arrow Up/Down are native value nudges on those types.
                    if (e.target.tagName === 'INPUT' && e.key !== 'Tab') {
                        const inputType = (e.target.type || '').toLowerCase();
                        if (inputType !== 'number' && inputType !== 'range') {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
                                    e.key === 'PageUp' || e.key === 'PageDown') {
                                e.preventDefault();
                            }
                        }
                        return;
                    }

                    // Stop propagation so no page-level bubble-phase handlers (e.g. canvas key
                    // handlers, shortcut listeners) can intercept keys while a modal is open
                    e.stopPropagation();

                    const target = e.target;
                    const isInput = target.tagName === 'INPUT' || target.tagName === 'SELECT';
                    const isTextarea = target.tagName === 'TEXTAREA';
                    // Use document.activeElement + btns array to identify current focused button
                    const focusedBtnIdx = btns.indexOf(document.activeElement);
                    const isOnButton = focusedBtnIdx !== -1;

                    // Header × and site controls activate themselves. Enter must not press the
                    // default footer button. Space on a link is not native, so activate it here.
                    const inHeaderActions = !!(target.closest
                        && target.closest('.jp-dialog-header-actions')
                        && dialog.contains(target));
                    if (inHeaderActions && (e.key === 'Enter' || e.key === ' ')) {
                        if (e.key === ' ' && target.tagName === 'A') {
                            e.preventDefault();
                            target.click();
                        }
                        return;
                    }

                    // Prevent page scrolling with arrow keys while dialog is open (focus not in text field)
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        return;
                    }

                    // Enter key: activate default button (not in textarea, not on a button)
                    // This must come before the general Enter/Space background check below,
                    // because focus may legitimately be outside the dialog when Enter is pressed
                    if (e.key === 'Enter' && !isTextarea && !isOnButton && defaultButtonEl) {
                        e.preventDefault();
                        defaultButtonEl.click();
                        return;
                    }

                    // Prevent Enter/Space from triggering background elements
                    if ((e.key === 'Enter' || e.key === ' ') && !dialog.contains(target)) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                    }

                    // Left/Right arrows: move focus between buttons (only when on a dialog button)
                    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
                            isOnButton && btns.length > 1) {
                        e.preventDefault();
                        const next = e.key === 'ArrowRight'
                            ? (focusedBtnIdx + 1) % btns.length
                            : (focusedBtnIdx - 1 + btns.length) % btns.length;
                        btns[next].focus();
                        return;
                    }

                    // Letter key shortcuts (not in input/textarea/select, no modifier keys)
                    if (e.key.length === 1 && !isInput && !isTextarea &&
                            !e.ctrlKey && !e.altKey && !e.metaKey) {
                        const letter = e.key.toLowerCase();
                        if (shortcuts[letter]) {
                            e.preventDefault();
                            shortcuts[letter].click();
                            return;
                        }
                    }

                    // Trap Tab key within dialog (include open jpSelect/jpCombo dropdowns in body
                    // that belong to this dialog)
                    if (e.key === 'Tab') {
                        const extended = focusableElements.slice();
                        dialog.querySelectorAll('.jp-jpselect-wrap').forEach((wrap) => {
                            const dd = wrap._jpSelectDropdown;
                            if (dd && dd.classList.contains('jp-jpselect-open')) {
                                const sel = dd.querySelector('.jp-jpselect-search');
                                const selectAllBtn = dd.querySelector('.jp-jpselect-select-all');
                                const list = dd.querySelector('.jp-jpselect-list');
                                if (sel) extended.push(sel);
                                if (selectAllBtn) extended.push(selectAllBtn);
                                if (list) extended.push(list);
                            }
                        });
                        dialog.querySelectorAll('.jp-jpcombo-wrap').forEach((wrap) => {
                            const dd = wrap._jpComboDropdown;
                            if (dd && dd.classList.contains('jp-jpselect-open')) {
                                const list = dd.querySelector('[data-jpcombo-list]');
                                if (list) extended.push(list);
                            }
                        });
                        const firstElement = extended[0];
                        const lastElement = extended[extended.length - 1];
                        const active = document.activeElement;
                        const idx = extended.indexOf(active);

                        if (e.shiftKey) {
                            if (idx <= 0 || idx === -1) {
                                e.preventDefault();
                                (idx === -1 ? lastElement : extended[extended.length - 1]).focus();
                            } else {
                                e.preventDefault();
                                extended[idx - 1].focus();
                            }
                        } else {
                            if (idx === -1 || idx >= extended.length - 1) {
                                e.preventDefault();
                                (idx === -1 ? firstElement : extended[0]).focus();
                            } else {
                                e.preventDefault();
                                extended[idx + 1].focus();
                            }
                        }
                    }
                };

                // Add event listener to document (will be removed when dialog closes)
                overlay._keydownHandler = handleKeydown;
                document.addEventListener('keydown', handleKeydown, true); // Use capture phase
            }
        },

        /**
         * Make dialog draggable by its header
         * @param {Element} dialog - Dialog element
         */
        _makeDraggable: (dialog) => {
            const header = dialog.querySelector('.jp-dialog-header');
            if (!header) return;

            let isDragging = false;
            let startX = 0;
            let startY = 0;
            let initialX = 0;
            let initialY = 0;

            // Add cursor style to indicate draggable
            header.style.cursor = 'move';
            header.style.userSelect = 'none';

            // Mouse down event
            header.addEventListener('mousedown', (e) => {
                if (e.target.closest && e.target.closest('.jp-dialog-header-actions')) {
                    return;
                }
                isDragging = true;
                startX = e.clientX;
                startY = e.clientY;

                // Get current position
                const rect = dialog.getBoundingClientRect();
                initialX = rect.left;
                initialY = rect.top;

                // Change dialog position to absolute for dragging
                dialog.style.position = 'absolute';
                dialog.style.left = `${initialX}px`;
                dialog.style.top = `${initialY}px`;
                dialog.style.margin = '0';

                // Add dragging class for visual feedback
                dialog.classList.add('jp-dialog-dragging');

                // Prevent text selection
                e.preventDefault();
            });

            // Mouse move event
            document.addEventListener('mousemove', (e) => {
                if (!isDragging) return;

                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;

                const newX = initialX + deltaX;
                const newY = initialY + deltaY;

                // Keep dialog within viewport bounds
                const viewportWidth = window.innerWidth;
                const viewportHeight = window.innerHeight;
                const dialogRect = dialog.getBoundingClientRect();

                const boundedX = Math.max(0, Math.min(newX, viewportWidth - dialogRect.width));
                const boundedY = Math.max(0, Math.min(newY, viewportHeight - dialogRect.height));

                dialog.style.left = `${boundedX}px`;
                dialog.style.top = `${boundedY}px`;
            });

            // Mouse up event
            document.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    dialog.classList.remove('jp-dialog-dragging');
                }
            });
        },

        /**
         * Source Code UI Component with syntax highlighting and copy functionality
         */
        sourceCode: {
            /**
             * Initialize all source code components on the page
             */
            initAll: function() {
                const elements = document.querySelectorAll('.jp-source-code');
                elements.forEach(element => {
                    if (!element.dataset.jpSourceCodeInitialized) {
                        this.init(element);
                    }
                });
            },

            /**
             * Initialize a single source code component
             * @param {HTMLElement} element - The .jp-source-code element
             */
            init: function(element) {
                if (element.dataset.jpSourceCodeInitialized) {
                    return;
                }

                const lang = element.dataset.lang || 'text';
                const showCopy = element.dataset.showCopy !== 'false';
                const showLang = element.dataset.showLang === 'true';

                // Get or create the code content
                let codeElement = element.querySelector('code');
                let preElement = element.querySelector('pre');

                if (!preElement) {
                    preElement = document.createElement('pre');
                    if (codeElement) {
                        preElement.appendChild(codeElement);
                    } else {
                        codeElement = document.createElement('code');
                        codeElement.textContent = element.textContent.trim();
                        preElement.appendChild(codeElement);
                    }
                    element.innerHTML = '';
                    element.appendChild(preElement);
                }

                if (!codeElement) {
                    codeElement = document.createElement('code');
                    codeElement.textContent = preElement.textContent;
                    preElement.innerHTML = '';
                    preElement.appendChild(codeElement);
                }

                // Add language classes for Prism.js
                if (lang && lang !== 'text') {
                    preElement.className = `language-${lang}`;
                    codeElement.className = `language-${lang}`;
                }

                // Add language label if requested
                if (showLang && lang && lang !== 'text') {
                    const langLabel = document.createElement('div');
                    langLabel.className = 'jp-lang-label';
                    langLabel.textContent = lang.toUpperCase();
                    element.appendChild(langLabel);
                }

                // Add copy button if requested
                if (showCopy) {
                    const copyBtn = document.createElement('button');
                    copyBtn.className = 'jp-copy-btn';
                    copyBtn.textContent = '📋 Copy';
                    copyBtn.onclick = () => this._copyCode(copyBtn, codeElement);
                    element.appendChild(copyBtn);
                }

                // Apply syntax highlighting if Prism is available
                if (typeof Prism !== 'undefined' && lang && lang !== 'text') {
                    Prism.highlightElement(codeElement);
                }

                element.dataset.jpSourceCodeInitialized = 'true';
            },

            /**
             * Copy code content to clipboard
             * @param {HTMLElement} button - The copy button
             * @param {HTMLElement} codeElement - The code element
             */
            _copyCode: function(button, codeElement) {
                jPulse.clipboard.copyFromElement(codeElement).then((success) => {
                    if (success) {
                        this._showCopySuccess(button);
                    } else {
                        this._showCopyError(button);
                    }
                });
            },

            /**
             * Show copy error feedback
             * @param {HTMLElement} button - The copy button
             */
            _showCopyError: function(button) {
                button.textContent = '❌ Failed';
                setTimeout(() => {
                    button.textContent = '📋 Copy';
                }, 2000);
            },

            /**
             * Show copy success feedback
             * @param {HTMLElement} button - The copy button
             */
            _showCopySuccess: function(button) {
                button.textContent = '✅ Copied!';
                button.classList.add('jp-copy-success');

                setTimeout(() => {
                    button.textContent = '📋 Copy';
                    button.classList.remove('jp-copy-success');
                }, 2000);
            }
        },

        // ========================================
        // Tooltip Component (W-126)
        // ========================================

        tooltip: {
            _tooltipCounter: 0,
            _activeTooltip: null,
            _activeTrigger: null,
            _showTimer: null,
            _hideTimer: null,
            _tooltipTimers: new WeakMap(), // Store timers per tooltip element
            _pointerState: new WeakMap(), // { onTrigger, onPopup } per popup
            _hold: null, // After Escape: block reopen until the pointer or focus leaves and returns
            _dragTooltip: null, // Popup where a selection drag started
            _ignoreFocus: null, // Target receiving focus from Escape; that focus must not reopen

            /**
             * Initialize all tooltip elements on the page or within a container
             * @param {HTMLElement|string|null} container - Optional container element or selector. If null, searches entire document.
             */
            initAll: function(container = null) {
                const scope = container
                    ? (typeof container === 'string' ? document.querySelector(container) : container)
                    : document;

                if (!scope) {
                    console.warn('- jPulse.UI.tooltip: Container not found:', container);
                    return;
                }

                const elements = scope.querySelectorAll('.jp-tooltip:not([data-jp-tooltip-initialized])');
                elements.forEach(element => {
                    this.init(element);
                });
            },

            /**
             * Initialize a single tooltip element or container
             * @param {HTMLElement|string} elementOrContainer - Element with .jp-tooltip class, or container selector/element
             */
            init: function(elementOrContainer) {
                // If it's a string, treat as selector and find elements
                if (typeof elementOrContainer === 'string') {
                    const container = document.querySelector(elementOrContainer);
                    if (!container) {
                        console.warn('- jPulse.UI.tooltip: Container not found:', elementOrContainer);
                        return;
                    }
                    return this.initAll(container);
                }

                const element = elementOrContainer;

                // If element has .jp-tooltip class, initialize it
                if (element.classList.contains('jp-tooltip')) {
                    if (element.dataset.jpTooltipInitialized) {
                        return;
                    }

                    const tooltipText = element.dataset.tooltip;
                    if (!tooltipText) {
                        console.warn('- jPulse.UI.tooltip: Element has .jp-tooltip but no data-tooltip attribute:', element);
                        return;
                    }

                    this._initSingleTooltip(element);
                } else {
                    // Otherwise, treat as container and initialize all tooltips within it
                    this.initAll(element);
                }
            },

            /**
             * Programmatically close the currently active tooltip immediately.
             * Cancels any pending show/hide timers and resets active state.
             * Safe to call when no tooltip is active (no-op).
             */
            closeActive: function() {
                if (this._activeTooltip) {
                    this._hideTooltipImmediate(this._activeTooltip);
                }
            },

            /**
             * Initialize a single tooltip element
             * @param {HTMLElement} element - Element with .jp-tooltip class
             * @private
             */
            _initSingleTooltip: function(element) {
                // Mark as initialized
                element.dataset.jpTooltipInitialized = 'true';

                // Generate unique ID for ARIA
                const tooltipId = `jp-tooltip-${++this._tooltipCounter}`;
                if (!element.id) {
                    element.id = `jp-tooltip-trigger-${this._tooltipCounter}`;
                }

                // Set up ARIA attributes
                element.setAttribute('aria-describedby', tooltipId);

                // Create tooltip element (but don't show yet)
                const tooltipEl = this._createTooltip(element, tooltipId);

                // Store reference
                element._jpTooltip = tooltipEl;

                // Set up event listeners
                this._attachEvents(element, tooltipEl);
            },

            /**
             * Create tooltip DOM element
             * @param {HTMLElement} trigger - The trigger element
             * @param {string} tooltipId - Unique ID for ARIA
             * @returns {HTMLElement} Tooltip element
             * @private
             */
            _createTooltip: function(trigger, tooltipId) {
                const tooltipEl = document.createElement('div');
                tooltipEl.className = 'jp-tooltip-popup';
                tooltipEl.id = tooltipId;
                tooltipEl.setAttribute('role', 'tooltip');
                tooltipEl.innerHTML = trigger.dataset.tooltip; // Always treat as HTML
                this._tamePopupFocus(tooltipEl);

                // Append to body (for proper positioning)
                document.body.appendChild(tooltipEl);

                return tooltipEl;
            },

            /**
             * Keep author anchors out of the page-end tab order. The Tab handler
             * focuses them between the target and the next page control.
             * Other controls inside the popup are not tab stops.
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _tamePopupFocus: function(tooltipEl) {
                tooltipEl.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach((el) => {
                    const isLink = el.tagName === 'A' && el.hasAttribute('href');
                    if (isLink) {
                        if (!el.hasAttribute('tabindex')) {
                            el.setAttribute('tabindex', '-1');
                        }
                        return;
                    }
                    el.setAttribute('tabindex', '-1');
                });
            },

            /**
             * Anchors the author wrote in the tooltip, in source order.
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @returns {HTMLElement[]}
             * @private
             */
            _linkAnchors: function(tooltipEl) {
                return Array.from(tooltipEl.querySelectorAll('a[href]'));
            },

            /**
             * Focusable page controls in DOM order, excluding popup contents.
             * @returns {HTMLElement[]}
             * @private
             */
            _focusableList: function() {
                const selector = 'a[href], button, input, select, textarea, [tabindex]';
                return Array.from(document.querySelectorAll(selector)).filter((el) => {
                    if (el.closest('.jp-tooltip-popup')) {
                        return false;
                    }
                    if (el.disabled || el.getAttribute('aria-disabled') === 'true') {
                        return false;
                    }
                    if (el.tabIndex < 0) {
                        return false;
                    }
                    if (el.tagName === 'A' && !el.hasAttribute('href')) {
                        return false;
                    }
                    if ((el.tagName === 'INPUT' || el.tagName === 'BUTTON') && el.type === 'hidden') {
                        return false;
                    }
                    return true;
                });
            },

            /**
             * The next or previous focusable control relative to an element.
             * @param {HTMLElement} fromEl - Starting element
             * @param {boolean} backward - Walk backward when true
             * @returns {HTMLElement|null}
             * @private
             */
            _focusableStep: function(fromEl, backward) {
                const list = this._focusableList();
                const index = list.indexOf(fromEl);
                if (index === -1) {
                    return null;
                }
                const nextIndex = index + (backward ? -1 : 1);
                if (nextIndex < 0 || nextIndex >= list.length) {
                    return null;
                }
                return list[nextIndex];
            },

            /**
             * Remember whether the pointer is over the target or the popup.
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @param {string} key - onTrigger or onPopup
             * @param {boolean} on - Pointer is over that element
             * @private
             */
            _markPointer: function(tooltipEl, key, on) {
                let state = this._pointerState.get(tooltipEl);
                if (!state) {
                    state = { onTrigger: false, onPopup: false };
                    this._pointerState.set(tooltipEl, state);
                }
                state[key] = on;
            },

            /**
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @returns {boolean}
             * @private
             */
            _pointerOver: function(tooltipEl) {
                const state = this._pointerState.get(tooltipEl);
                return !!(state && (state.onTrigger || state.onPopup));
            },

            /**
             * The pointer left both the target and the popup, so a later enter may open again.
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _releasePointerHold: function(tooltipEl) {
                if (!this._hold || this._hold.tooltipEl !== tooltipEl || !this._hold.blockPointer) {
                    return;
                }
                if (this._pointerOver(tooltipEl)) {
                    return;
                }
                this._hold.blockPointer = false;
                if (!this._hold.blockFocus) {
                    this._hold = null;
                }
            },

            /**
             * Attach event listeners to trigger element
             * @param {HTMLElement} trigger - Trigger element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _attachEvents: function(trigger, tooltipEl) {
                const isTouch = jPulse.device.isTouchDevice();

                if (isTouch) {
                    // Mobile: show on tap, hide on outside tap
                    trigger.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this._showTooltip(trigger, tooltipEl, true);
                    });

                    // Hide on outside tap
                    const outsideClickHandler = (e) => {
                        if (this._activeTooltip === tooltipEl &&
                            !tooltipEl.contains(e.target) &&
                            !trigger.contains(e.target)) {
                            this._hideTooltipImmediate(tooltipEl);
                        }
                    };
                    document.addEventListener('click', outsideClickHandler);
                    tooltipEl._outsideClickHandler = outsideClickHandler;
                } else {
                    // Desktop: show on hover/focus
                    trigger.addEventListener('mouseenter', () => {
                        this._markPointer(tooltipEl, 'onTrigger', true);
                        this._showTooltip(trigger, tooltipEl, true);
                    });

                    trigger.addEventListener('mouseleave', (e) => {
                        this._markPointer(tooltipEl, 'onTrigger', false);
                        const intoPopup = e.relatedTarget &&
                            (e.relatedTarget === tooltipEl || tooltipEl.contains(e.relatedTarget));
                        if (!intoPopup) {
                            this._releasePointerHold(tooltipEl);
                        }
                        this._hideTooltip(tooltipEl, trigger);
                    });

                    // Allow moving mouse from trigger to tooltip without hiding
                    tooltipEl.addEventListener('mouseenter', () => {
                        this._markPointer(tooltipEl, 'onPopup', true);
                        if (this._hold && this._hold.tooltipEl === tooltipEl && this._hold.blockPointer) {
                            return;
                        }
                        const timers = this._tooltipTimers.get(tooltipEl);
                        if (timers && timers.hideTimer) {
                            clearTimeout(timers.hideTimer);
                            timers.hideTimer = null;
                        }
                    });

                    tooltipEl.addEventListener('mouseleave', (e) => {
                        this._markPointer(tooltipEl, 'onPopup', false);
                        const intoTrigger = e.relatedTarget &&
                            (e.relatedTarget === trigger || trigger.contains(e.relatedTarget));
                        if (!intoTrigger) {
                            this._releasePointerHold(tooltipEl);
                        }
                        this._hideTooltip(tooltipEl, trigger);
                    });

                    // A drag that starts in the popup keeps it open until the button is released
                    tooltipEl.addEventListener('mousedown', (e) => {
                        if (e.button !== 0) {
                            return;
                        }
                        this._dragTooltip = tooltipEl;
                    });

                    const endDrag = () => {
                        if (this._dragTooltip !== tooltipEl) {
                            return;
                        }
                        this._dragTooltip = null;
                        if (!this._pointerOver(tooltipEl) && this._activeTooltip === tooltipEl) {
                            this._hideTooltip(tooltipEl, trigger);
                        }
                    };
                    document.addEventListener('mouseup', endDrag);
                    tooltipEl._dragEndHandler = endDrag;
                }

                // The hidden popup is not a hit target, so track leaving it from later moves
                const onPointerMove = (e) => {
                    if (!this._hold || this._hold.tooltipEl !== tooltipEl || !this._hold.blockPointer) {
                        return;
                    }
                    const node = e.target;
                    const overTrigger = node === trigger || (node && node.nodeType === 1 && trigger.contains(node));
                    const overPopup = node === tooltipEl || (node && node.nodeType === 1 && tooltipEl.contains(node));
                    if (!overTrigger && !overPopup) {
                        this._markPointer(tooltipEl, 'onTrigger', false);
                        this._markPointer(tooltipEl, 'onPopup', false);
                        this._releasePointerHold(tooltipEl);
                    }
                };
                document.addEventListener('mousemove', onPointerMove);
                tooltipEl._pointerMoveHandler = onPointerMove;

                // Always support keyboard focus (accessibility)
                trigger.addEventListener('focus', (e) => {
                    if (this._ignoreFocus === trigger) {
                        return;
                    }
                    const anchors = this._linkAnchors(tooltipEl);
                    const next = anchors.length ? this._focusableStep(trigger, false) : null;
                    if (anchors.length && e.relatedTarget && next && e.relatedTarget === next &&
                        !(this._hold && this._hold.tooltipEl === tooltipEl && this._hold.blockFocus)) {
                        this._revealTooltip(trigger, tooltipEl);
                        anchors[anchors.length - 1].focus();
                        return;
                    }
                    this._showTooltip(trigger, tooltipEl, false);
                });

                trigger.addEventListener('focusout', (e) => {
                    const next = e.relatedTarget;
                    const intoPopup = next && (next === tooltipEl || tooltipEl.contains(next));
                    if (this._hold && this._hold.tooltipEl === tooltipEl && !intoPopup) {
                        this._hold.blockFocus = false;
                        if (!this._hold.blockPointer) {
                            this._hold = null;
                        }
                    }
                    if (intoPopup || this._dragTooltip === tooltipEl || this._pointerOver(tooltipEl)) {
                        return;
                    }
                    this._hideTooltip(tooltipEl);
                });

                trigger.addEventListener('keydown', (e) => {
                    this._onTargetTab(trigger, tooltipEl, e);
                });

                this._linkAnchors(tooltipEl).forEach((anchor) => {
                    anchor.addEventListener('keydown', (e) => {
                        this._onAnchorTab(trigger, tooltipEl, anchor, e);
                    });
                });

                // Escape closes the top layer. Capture runs before a dialog's bubble listener.
                const escapeHandler = (e) => {
                    if (!e || e.key !== 'Escape' || this._activeTooltip !== tooltipEl) {
                        return;
                    }
                    if (e.preventDefault) {
                        e.preventDefault();
                    }
                    if (e.stopImmediatePropagation) {
                        e.stopImmediatePropagation();
                    }
                    const focusInside = tooltipEl.contains(document.activeElement);
                    const pointerInside = this._pointerOver(tooltipEl);
                    this._hold = {
                        tooltipEl: tooltipEl,
                        trigger: trigger,
                        blockPointer: pointerInside,
                        blockFocus: document.activeElement === trigger || focusInside
                    };
                    this._hideTooltipImmediate(tooltipEl);
                    if (focusInside) {
                        this._ignoreFocus = trigger;
                        trigger.focus();
                        this._ignoreFocus = null;
                    }
                };
                document.addEventListener('keydown', escapeHandler, true);
                tooltipEl._escapeHandler = escapeHandler;
            },

            /**
             * Tab from the target moves to the first author link, when there is one.
             * @param {HTMLElement} trigger - Target element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @param {KeyboardEvent} e - Key event
             * @private
             */
            _onTargetTab: function(trigger, tooltipEl, e) {
                if (!e || e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) {
                    return;
                }
                const anchors = this._linkAnchors(tooltipEl);
                if (!anchors.length) {
                    return;
                }
                e.preventDefault();
                this._revealTooltip(trigger, tooltipEl);
                anchors[0].focus();
            },

            /**
             * Tab walks the author links, then leaves to the control after the target.
             * @param {HTMLElement} trigger - Target element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @param {HTMLElement} anchor - Anchor that has focus
             * @param {KeyboardEvent} e - Key event
             * @private
             */
            _onAnchorTab: function(trigger, tooltipEl, anchor, e) {
                if (!e || e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) {
                    return;
                }
                const anchors = this._linkAnchors(tooltipEl);
                const index = anchors.indexOf(anchor);
                if (index === -1) {
                    return;
                }
                e.preventDefault();
                if (e.shiftKey) {
                    if (index > 0) {
                        anchors[index - 1].focus();
                    } else {
                        trigger.focus();
                    }
                    return;
                }
                if (index < anchors.length - 1) {
                    anchors[index + 1].focus();
                    return;
                }
                const next = this._focusableStep(trigger, false);
                this._hideTooltipImmediate(tooltipEl);
                if (next) {
                    next.focus();
                }
            },

            /**
             * Show the popup immediately. Used when Tab moves into a link.
             * @param {HTMLElement} trigger - Target element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _revealTooltip: function(trigger, tooltipEl) {
                if (this._hold && this._hold.tooltipEl === tooltipEl) {
                    this._hold = null;
                }
                if (this._activeTooltip && this._activeTooltip !== tooltipEl) {
                    this._hideTooltipImmediate(this._activeTooltip);
                }

                let timers = this._tooltipTimers.get(tooltipEl);
                if (!timers) {
                    timers = { showTimer: null, hideTimer: null };
                    this._tooltipTimers.set(tooltipEl, timers);
                }
                if (timers.showTimer) {
                    clearTimeout(timers.showTimer);
                    timers.showTimer = null;
                }
                if (timers.hideTimer) {
                    clearTimeout(timers.hideTimer);
                    timers.hideTimer = null;
                }

                this._activeTooltip = tooltipEl;
                this._activeTrigger = trigger;
                this._positionTooltip(trigger, tooltipEl);
                tooltipEl.classList.add('jp-tooltip-show');
            },

            /**
             * Show tooltip with delay and positioning
             * @param {HTMLElement} trigger - Trigger element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _showTooltip: function(trigger, tooltipEl, viaPointer = false) {
                const hold = this._hold && this._hold.tooltipEl === tooltipEl ? this._hold : null;
                if (hold) {
                    if (viaPointer && hold.blockPointer) {
                        return;
                    }
                    if (!viaPointer && hold.blockFocus) {
                        return;
                    }
                    this._hold = null;
                }

                // Coming back onto an open tooltip cancels a pending hide
                const pending = this._tooltipTimers.get(tooltipEl);
                if (pending && pending.hideTimer) {
                    clearTimeout(pending.hideTimer);
                    pending.hideTimer = null;
                }

                // If this tooltip is already active, do nothing
                if (this._activeTooltip === tooltipEl && this._activeTrigger === trigger) {
                    return;
                }

                // Immediately hide any other active tooltip (no delay when switching)
                if (this._activeTooltip && this._activeTooltip !== tooltipEl) {
                    this._hideTooltipImmediate(this._activeTooltip);
                }

                // Get or create timer storage for this tooltip
                let timers = this._tooltipTimers.get(tooltipEl);
                if (!timers) {
                    timers = { showTimer: null, hideTimer: null };
                    this._tooltipTimers.set(tooltipEl, timers);
                }

                // Clear any existing timers for this tooltip
                if (timers.hideTimer) {
                    clearTimeout(timers.hideTimer);
                    timers.hideTimer = null;
                }
                if (timers.showTimer) {
                    clearTimeout(timers.showTimer);
                    timers.showTimer = null;
                }

                // Get delay from attribute or use config default
                const delay = parseInt(trigger.dataset.tooltipDelay, 10);
                const configDelay = Number('{{appConfig.view.jPulse.UI.tooltip.openDelay}}') || 200;
                const openDelay = (delay !== 0 && !isNaN(delay)) ? delay : configDelay;
                const isTouch = jPulse.device.isTouchDevice();
                const finalDelay = isTouch ? Math.max(openDelay, 100) : openDelay; // Min 100ms on mobile

                // Set active tooltip and trigger
                this._activeTooltip = tooltipEl;
                this._activeTrigger = trigger;

                // Show after delay
                timers.showTimer = setTimeout(() => {
                    // Double-check this tooltip is still the active one
                    if (this._activeTooltip === tooltipEl) {
                        this._positionTooltip(trigger, tooltipEl);
                        tooltipEl.classList.add('jp-tooltip-show');
                    }
                    timers.showTimer = null;
                }, finalDelay);
            },

            /**
             * Hide tooltip immediately (no delay)
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _hideTooltipImmediate: function(tooltipEl) {
                const timers = this._tooltipTimers.get(tooltipEl);
                if (timers) {
                    if (timers.showTimer) {
                        clearTimeout(timers.showTimer);
                        timers.showTimer = null;
                    }
                    if (timers.hideTimer) {
                        clearTimeout(timers.hideTimer);
                        timers.hideTimer = null;
                    }
                }

                tooltipEl.classList.remove('jp-tooltip-show');
                if (this._activeTooltip === tooltipEl) {
                    this._activeTooltip = null;
                    this._activeTrigger = null;
                }
            },

            /**
             * Hide tooltip with delay (allows moving mouse between trigger and tooltip)
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @param {HTMLElement} trigger - Trigger element (optional, for validation)
             * @private
             */
            _hideTooltip: function(tooltipEl, trigger = null) {
                // A selection drag keeps the popup up until the button is released
                if (this._dragTooltip === tooltipEl) {
                    return;
                }

                // If this isn't the active tooltip, do nothing
                if (this._activeTooltip !== tooltipEl) {
                    return;
                }

                // Validate trigger matches (if provided)
                if (trigger && this._activeTrigger !== trigger) {
                    return;
                }

                // Get timer storage for this tooltip
                let timers = this._tooltipTimers.get(tooltipEl);
                if (!timers) {
                    timers = { showTimer: null, hideTimer: null };
                    this._tooltipTimers.set(tooltipEl, timers);
                }

                // Clear show timer if pending
                if (timers.showTimer) {
                    clearTimeout(timers.showTimer);
                    timers.showTimer = null;
                }

                // Clear existing hide timer
                if (timers.hideTimer) {
                    clearTimeout(timers.hideTimer);
                }

                // Hide with delay (allows moving mouse between trigger and tooltip)
                const closeDelay = Number('{{appConfig.view.jPulse.UI.tooltip.closeDelay}}') || 200;
                timers.hideTimer = setTimeout(() => {
                    // Double-check this tooltip is still the active one
                    if (this._activeTooltip === tooltipEl) {
                        tooltipEl.classList.remove('jp-tooltip-show');
                        this._activeTooltip = null;
                        this._activeTrigger = null;
                    }
                    timers.hideTimer = null;
                }, closeDelay);
            },

            /**
             * Position tooltip relative to trigger element
             * @param {HTMLElement} trigger - Trigger element
             * @param {HTMLElement} tooltipEl - Tooltip element
             * @private
             */
            _positionTooltip: function(trigger, tooltipEl) {
                const triggerRect = trigger.getBoundingClientRect();
                const tooltipRect = tooltipEl.getBoundingClientRect();
                const viewportWidth = window.innerWidth;
                const viewportHeight = window.innerHeight;
                const spacing = 8; // Space between trigger and tooltip
                const arrowInset = 16; // Keep caret off the 15px rounded corners

                // Get preferred position from attribute, config, or auto-detect
                const configPosition = '{{appConfig.view.jPulse.UI.tooltip.position}}' || 'auto';
                let preferredPosition = trigger.dataset.tooltipPosition || configPosition;

                // Remove all position classes
                tooltipEl.classList.remove(
                    'jp-tooltip-popup-top',
                    'jp-tooltip-popup-bottom',
                    'jp-tooltip-popup-left',
                    'jp-tooltip-popup-right'
                );

                let position = preferredPosition;

                // Auto-detect best position if 'auto' or not specified
                if (preferredPosition === 'auto' || !preferredPosition) {
                    const spaceTop = triggerRect.top;
                    const spaceBottom = viewportHeight - triggerRect.bottom;
                    const spaceLeft = triggerRect.left;
                    const spaceRight = viewportWidth - triggerRect.right;

                    // Choose position with most space
                    const spaces = {
                        top: spaceTop,
                        bottom: spaceBottom,
                        left: spaceLeft,
                        right: spaceRight
                    };

                    position = Object.keys(spaces).reduce((a, b) =>
                        spaces[a] > spaces[b] ? a : b
                    );
                }

                // Calculate position
                let top, left;

                switch (position) {
                    case 'top':
                        top = triggerRect.top - tooltipRect.height - spacing;
                        left = triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2);
                        tooltipEl.classList.add('jp-tooltip-popup-top');
                        break;

                    case 'bottom':
                        top = triggerRect.bottom + spacing;
                        left = triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2);
                        tooltipEl.classList.add('jp-tooltip-popup-bottom');
                        break;

                    case 'left':
                        top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
                        left = triggerRect.left - tooltipRect.width - spacing;
                        tooltipEl.classList.add('jp-tooltip-popup-left');
                        break;

                    case 'right':
                        top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
                        left = triggerRect.right + spacing;
                        tooltipEl.classList.add('jp-tooltip-popup-right');
                        break;
                }

                // Keep tooltip within viewport bounds
                left = Math.max(8, Math.min(left, viewportWidth - tooltipRect.width - 8));
                top = Math.max(8, Math.min(top, viewportHeight - tooltipRect.height - 8));

                // Point the caret at the trigger center after the box may have shifted
                const clampArrow = (offset, size) => {
                    const inset = Math.min(arrowInset, size / 2);
                    return Math.max(inset, Math.min(offset, size - inset));
                };
                const triggerCenterX = triggerRect.left + (triggerRect.width / 2);
                const triggerCenterY = triggerRect.top + (triggerRect.height / 2);
                const arrowX = clampArrow(triggerCenterX - left, tooltipRect.width);
                const arrowY = clampArrow(triggerCenterY - top, tooltipRect.height);
                tooltipEl.style.setProperty('--jp-tooltip-arrow-x', `${arrowX}px`);
                tooltipEl.style.setProperty('--jp-tooltip-arrow-y', `${arrowY}px`);

                // Apply position
                tooltipEl.style.top = `${top + window.scrollY}px`;
                tooltipEl.style.left = `${left + window.scrollX}px`;
            }
        },

        // ========================================
        // Cursor-based Pagination Helper (W-080)
        // ========================================

        /**
         * Cursor-based pagination state management and UI helpers
         * Provides centralized pagination logic for consistent behavior across views
         */
        pagination: {
            /**
             * Create a new pagination state object
             * @returns {Object} Fresh pagination state
             */
            createState: function() {
                return {
                    nextCursor: null,
                    prevCursor: null,
                    total: 0,
                    hasMore: false,
                    currentStart: 1
                };
            },

            /**
             * Reset pagination state to initial values
             * @param {Object} state - Pagination state to reset
             * @returns {Object} Reset state (same object, modified in place)
             */
            resetState: function(state) {
                state.nextCursor = null;
                state.prevCursor = null;
                state.total = 0;
                state.hasMore = false;
                state.currentStart = 1;
                return state;
            },

            /**
             * Update pagination state from API response
             * @param {Object} state - Current pagination state
             * @param {Object} pagination - Pagination data from API response
             * @returns {Object} Updated state (same object, modified in place)
             */
            updateState: function(state, pagination) {
                if (!pagination) return state;
                state.nextCursor = pagination.nextCursor || null;
                state.prevCursor = pagination.prevCursor || null;
                state.total = pagination.total || 0;
                state.hasMore = pagination.hasMore || false;
                // currentStart is preserved (managed by goNext/goPrev)
                return state;
            },

            /**
             * Format range text using i18n template
             * @param {Object} state - Pagination state with currentStart and total
             * @param {number} count - Number of items currently displayed
             * @param {string} template - Template string with %START%, %END%, %TOTAL% placeholders
             * @returns {string} Formatted range string
             */
            formatRange: function(state, count, template) {
                const start = state.currentStart || 1;
                const end = start + count - 1;
                return template
                    .replace('%START%', start)
                    .replace('%END%', end)
                    .replace('%TOTAL%', state.total);
            },

            /**
             * Update prev/next button disabled states
             * @param {Object} state - Pagination state
             * @param {string|Element} prevBtn - Previous button element or ID
             * @param {string|Element} nextBtn - Next button element or ID
             */
            updateButtons: function(state, prevBtn, nextBtn) {
                const prev = typeof prevBtn === 'string' ? document.getElementById(prevBtn) : prevBtn;
                const next = typeof nextBtn === 'string' ? document.getElementById(nextBtn) : nextBtn;
                if (prev) prev.disabled = !state.prevCursor;
                if (next) next.disabled = !state.nextCursor;
            },

            /**
             * Navigate to next page
             * @param {Object} state - Pagination state
             * @param {number} currentCount - Current page item count
             * @param {Function} loadFn - Function to call with (filters, cursor)
             * @param {Object} filters - Current filter parameters
             */
            goNext: function(state, currentCount, loadFn, filters) {
                if (state.nextCursor) {
                    state.currentStart += currentCount;
                    loadFn(filters, state.nextCursor);
                }
            },

            /**
             * Navigate to previous page
             * @param {Object} state - Pagination state
             * @param {number} pageSize - Page size for calculating new start
             * @param {Function} loadFn - Function to call with (filters, cursor)
             * @param {Object} filters - Current filter parameters
             */
            goPrev: function(state, pageSize, loadFn, filters) {
                if (state.prevCursor) {
                    state.currentStart = Math.max(1, state.currentStart - pageSize);
                    loadFn(filters, state.prevCursor);
                }
            },

            /**
             * Setup pagination button event listeners
             * @param {Object} config - Configuration object
             * @param {Object} config.state - Pagination state object
             * @param {string|Element} config.prevBtn - Previous button element or ID
             * @param {string|Element} config.nextBtn - Next button element or ID
             * @param {Function} config.loadFn - Function to call with (filters, cursor)
             * @param {Function} config.getFilters - Function that returns current filters
             * @param {Function} config.getCount - Function that returns current item count
             * @param {number} config.pageSize - Page size for prev navigation
             */
            setupButtons: function(config) {
                const prev = typeof config.prevBtn === 'string' ? document.getElementById(config.prevBtn) : config.prevBtn;
                const next = typeof config.nextBtn === 'string' ? document.getElementById(config.nextBtn) : config.nextBtn;

                if (prev) {
                    prev.addEventListener('click', () => {
                        this.goPrev(config.state, config.pageSize, config.loadFn, config.getFilters());
                    });
                }

                if (next) {
                    next.addEventListener('click', () => {
                        this.goNext(config.state, config.getCount(), config.loadFn, config.getFilters());
                    });
                }
            }
        },

        // ========================================
        // Window Focus Detection
        // ========================================

        /**
         * Window focus detection and callback management
         * Provides a centralized way to track window focus state and register callbacks
         */
        windowFocus: {
            // Private properties
            _callbacks: [],
            _hasFocus: true,
            _initialized: false,

            /**
             * Register a callback to be called when window focus changes
             * @param {Function} callback - Function to call with (hasFocus) parameter
             * @returns {Function} Unregister function
             */
            register: function(callback) {
                if (typeof callback !== 'function') {
                    console.error('- jPulse.UI.windowFocus.register: callback must be a function');
                    return () => {};
                }

                // Initialize if not already done
                if (!jPulse.UI.windowFocus._initialized) {
                    jPulse.UI.windowFocus._init();
                }

                // Add callback to list
                jPulse.UI.windowFocus._callbacks.push(callback);

                // Call immediately with current state
                try {
                    callback(jPulse.UI.windowFocus._hasFocus);
                } catch (error) {
                    console.error('- jPulse.UI.windowFocus: callback error:', error);
                }

                // Return unregister function
                return function() {
                    const index = jPulse.UI.windowFocus._callbacks.indexOf(callback);
                    if (index > -1) {
                        jPulse.UI.windowFocus._callbacks.splice(index, 1);
                    }
                };
            },

            /**
             * Get current focus state
             * @returns {boolean} True if window has focus
             */
            get hasFocus() {
                return jPulse.UI.windowFocus._hasFocus;
            },

            /**
             * Initialize focus detection (called automatically)
             * @private
             */
            _init: function() {
                if (jPulse.UI.windowFocus._initialized) {
                    return;
                }

                // Set initial state
                jPulse.UI.windowFocus._hasFocus = !document.hidden;

                // Listen for visibility changes (covers most cases including tab switching)
                document.addEventListener('visibilitychange', jPulse.UI.windowFocus._handleVisibilityChange);

                // Listen for focus/blur events (covers window switching)
                window.addEventListener('focus', jPulse.UI.windowFocus._handleFocus);
                window.addEventListener('blur', jPulse.UI.windowFocus._handleBlur);

                jPulse.UI.windowFocus._initialized = true;
            },

            /**
             * Handle visibility change events
             * @private
             */
            _handleVisibilityChange: function() {
                jPulse.UI.windowFocus._updateFocus(!document.hidden);
            },

            /**
             * Handle window focus events
             * @private
             */
            _handleFocus: function() {
                jPulse.UI.windowFocus._updateFocus(true);
            },

            /**
             * Handle window blur events
             * @private
             */
            _handleBlur: function() {
                jPulse.UI.windowFocus._updateFocus(false);
            },

            /**
             * Update focus state and notify callbacks
             * @param {boolean} newFocus - New focus state
             * @private
             */
            _updateFocus: function(newFocus) {
                if (jPulse.UI.windowFocus._hasFocus === newFocus) {
                    return; // No change, prevent double firing
                }

                jPulse.UI.windowFocus._hasFocus = newFocus;

                // Notify all callbacks
                jPulse.UI.windowFocus._callbacks.forEach(callback => {
                    try {
                        callback(newFocus);
                    } catch (error) {
                        console.error('- jPulse.UI.windowFocus: callback error:', error);
                    }
                });
            }
        },

        // ============================================================
        // W-118: Heading Anchor Links
        // ============================================================

        /**
         * W-118: Add GitHub-style anchor links to headings
         * Enables deep linking to any section on any page
         */
        headingAnchors: {
            // Internal state
            _initialized: false,
            _config: {
                enabled: true,
                levels: [1, 2, 3, 4, 5, 6],
                icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
            },
            _floating: null,
            _activeHeading: null,
            _hideTimer: null,
            _floatingSupportInitialized: false,
            _contentObserver: null,

            /**
             * GitHub-style slug generation with Unicode support
             * @param {string} text - Heading text to convert to slug
             * @returns {string} URL-safe slug
             * @example
             *   _slugify("Framework Architecture") → "framework-architecture"
             *   _slugify("What's New?") → "whats-new"
             *   _slugify("日本語") → "日本語" (Unicode preserved)
             */
            _slugify: (text) => {
                return text
                    .toLowerCase()
                    .trim()
                    // Keep Unicode letters, ASCII alphanumeric, spaces, hyphens
                    .replace(/[^\w\s\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF-]/g, '')
                    .replace(/\s+/g, '-')       // Spaces to hyphens
                    .replace(/-+/g, '-')        // Collapse multiple hyphens
                    .replace(/^-+|-+$/g, '');   // Trim leading/trailing hyphens
            },

            /**
             * Ensure all headings have IDs
             * Generates GitHub-style IDs for headings without them
             * Handles duplicates by appending -1, -2, etc.
             * Guards against ID conflicts with non-heading elements
             */
            _ensureHeadingIds: () => {
                const config = jPulse.UI.headingAnchors._config;

                if (!config.enabled) return;

                // Build Set of ALL existing IDs in the DOM (headings and non-headings)
                const existingIds = new Set(
                    Array.from(document.querySelectorAll('[id]'))
                        .map(el => el.id)
                );

                const selector = config.levels.map(n => `h${n}`).join(', ');

                document.querySelectorAll(selector).forEach(heading => {
                    if (heading.closest && heading.closest('.jp-float-panel, .jp-dialog, [contenteditable="true"]')) {
                        return;
                    }
                    // Skip if already has ID
                    if (heading.id) return;

                    const textContent = heading.textContent.trim();
                    let slug = jPulse.UI.headingAnchors._slugify(textContent);

                    if (!slug) return; // Skip empty slugs

                    // Handle conflicts with ANY existing ID
                    let finalSlug = slug;
                    let counter = 0;
                    while (existingIds.has(finalSlug)) {
                        counter++;
                        finalSlug = `${slug}-${counter}`;
                    }

                    heading.id = finalSlug;
                    existingIds.add(finalSlug); // Track for next heading
                });
            },

            /**
             * Initialize global lifecycle listeners for the singleton floating anchor.
             * @private
             */
            _initFloatingSupport: () => {
                const self = jPulse.UI.headingAnchors;
                if (self._floatingSupportInitialized) return;
                self._floatingSupportInitialized = true;

                document.addEventListener('scroll', () => self._hideFloating(), true);
                window.addEventListener('resize', () => self._hideFloating());
                window.addEventListener('popstate', () => self._hideFloating());
                window.addEventListener('blur', () => self._hideFloating());

                // Moving anywhere outside the active heading/floating pair hides the visual proxy.
                // A short delay allows the pointer to cross the one-pixel overlap boundary cleanly.
                const handlePointerMoveOutside = (e) => {
                    const activeHeading = self._activeHeading;
                    if (!activeHeading) return;
                    const floating = self._floating;
                    if (activeHeading.contains(e.target) || (floating && floating.contains(e.target))) {
                        self._clearHideTimer();
                    } else {
                        self._scheduleHideFloating();
                    }
                };
                document.addEventListener('mousemove', handlePointerMoveOutside, true);
                document.addEventListener('touchstart', handlePointerMoveOutside, true);

                // SPA/content replacement can remove the active heading without a mouse or scroll event.
                if (window.MutationObserver && !self._contentObserver) {
                    self._contentObserver = new MutationObserver(() => {
                        if (self._activeHeading && !self._activeHeading.isConnected) {
                            self._hideFloating();
                        }
                    });
                    self._contentObserver.observe(document.body, { childList: true, subtree: true });
                }
            },

            /**
             * Lazily create/reuse the singleton visual copy anchor high in the DOM.
             * The element is aria-hidden because the real per-heading link remains the
             * keyboard/screen-reader control in DOM order.
             * @private
             */
            _ensureFloating: () => {
                const self = jPulse.UI.headingAnchors;

                if (self._floating && !self._floating.isConnected) {
                    self._floating = null;
                }

                if (!self._floating) {
                    const floating = document.createElement('button');
                    floating.type = 'button';
                    floating.id = 'jp-heading-anchor-floating';
                    floating.className = 'jp-heading-anchor-floating';
                    floating.setAttribute('aria-hidden', 'true');
                    floating.tabIndex = -1;

                    floating.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const activeHeading = self._activeHeading;
                        const anchor = activeHeading?.querySelector('.heading-anchor');
                        if (anchor) {
                            anchor.click();
                        }
                    });
                    floating.addEventListener('mouseenter', () => self._clearHideTimer());
                    floating.addEventListener('mouseleave', () => self._scheduleHideFloating());

                    document.body.appendChild(floating);
                    self._floating = floating;
                }

                return self._floating;
            },

            _clearHideTimer: () => {
                const self = jPulse.UI.headingAnchors;
                if (self._hideTimer) {
                    clearTimeout(self._hideTimer);
                    self._hideTimer = null;
                }
            },

            _scheduleHideFloating: (delay = 120) => {
                const self = jPulse.UI.headingAnchors;
                self._clearHideTimer();
                self._hideTimer = setTimeout(() => self._hideFloating(), delay);
            },

            /**
             * Hide/deactivate the singleton without destroying it.
             * @private
             */
            _hideFloating: () => {
                const self = jPulse.UI.headingAnchors;
                self._clearHideTimer();
                self._activeHeading = null;
                if (self._floating) {
                    self._floating.classList.remove('jp-heading-anchor-floating-active');
                    self._floating.removeAttribute('data-heading-id');
                }
            },

            /**
             * Get the first visual text line in a heading, excluding the hidden semantic anchor.
             * DOM Range geometry tracks the actual text row more closely than the heading box,
             * especially for wrapped headings and headings that start with an inline icon.
             * @private
             */
            _getFirstTextLineRect: (heading) => {
                if (!document.createRange || !document.createTreeWalker || !window.NodeFilter) {
                    return null;
                }

                const walker = document.createTreeWalker(
                    heading,
                    window.NodeFilter.SHOW_TEXT,
                    {
                        acceptNode: (node) => {
                            if (!node.textContent || !node.textContent.trim()) {
                                return window.NodeFilter.FILTER_REJECT;
                            }
                            if (node.parentElement && node.parentElement.closest('.heading-anchor')) {
                                return window.NodeFilter.FILTER_REJECT;
                            }
                            return window.NodeFilter.FILTER_ACCEPT;
                        }
                    }
                );
                const range = document.createRange();
                try {
                    if (!range.getClientRects) return null;
                    let textNode;
                    while ((textNode = walker.nextNode())) {
                        range.selectNode(textNode);
                        const rect = Array.from(range.getClientRects())
                            .find(candidate => candidate.width > 0 && candidate.height > 0);
                        if (rect) return rect;
                    }
                    return null;
                } catch (err) {
                    return null;
                } finally {
                    if (range.detach) range.detach();
                }
            },

            /**
             * Fallback for headings without text content: use the first visible content row
             * after excluding the hidden semantic anchor.
             * @private
             */
            _getFirstContentLineRect: (heading) => {
                if (!document.createRange) return null;

                const contentNodes = Array.from(heading.childNodes).filter(node => {
                    return !(node.nodeType === 1 && node.classList.contains('heading-anchor'));
                });
                if (!contentNodes.length) return null;

                const range = document.createRange();
                try {
                    range.setStartBefore(contentNodes[0]);
                    range.setEndAfter(contentNodes[contentNodes.length - 1]);
                    if (!range.getClientRects) return null;
                    return Array.from(range.getClientRects())
                        .find(rect => rect.width > 0 && rect.height > 0) || null;
                } catch (err) {
                    return null;
                } finally {
                    if (range.detach) range.detach();
                }
            },

            /**
             * Position and show the singleton next to a heading using viewport coordinates.
             * @private
             */
            _showFloating: (heading) => {
                const self = jPulse.UI.headingAnchors;
                if (!heading || !heading.isConnected || !heading.id) return;
                if (!heading.querySelector('.heading-anchor')) return;

                self._clearHideTimer();
                self._activeHeading = heading;

                const floating = self._ensureFloating();
                const sourceAnchor = heading.querySelector('.heading-anchor');
                floating.innerHTML = self._config.icon;
                floating.setAttribute('title', sourceAnchor.getAttribute('title') || '');
                floating.setAttribute('data-heading-id', heading.id);

                // Activate before measuring, but keep invisible until coordinates are set.
                floating.style.visibility = 'hidden';
                floating.classList.add('jp-heading-anchor-floating-active');

                const rect = heading.getBoundingClientRect();
                const floatingWidth = floating.offsetWidth || 28;
                const floatingHeight = floating.offsetHeight || 24;
                const horizontalGap = 4;

                let left = rect.left - floatingWidth - horizontalGap;
                left = Math.max(2, Math.min(left, window.innerWidth - floatingWidth - 2));

                const firstLineRect = self._getFirstTextLineRect(heading) || self._getFirstContentLineRect(heading);
                const verticalReference = firstLineRect || rect;
                let top = verticalReference.top + ((verticalReference.height - floatingHeight) / 2);
                top = Math.max(2, Math.min(top, window.innerHeight - floatingHeight - 2));

                floating.style.left = `${Math.round(left)}px`;
                floating.style.top = `${Math.round(top)}px`;
                floating.style.visibility = '';
            },

            /**
             * Bind hover/focus/touch activation once per heading.
             * @private
             */
            _bindHeadingEvents: (heading) => {
                const self = jPulse.UI.headingAnchors;
                if (heading._jpHeadingAnchorEventsBound) return;
                heading._jpHeadingAnchorEventsBound = true;

                heading.addEventListener('mouseenter', () => self._showFloating(heading));
                heading.addEventListener('mouseleave', () => self._scheduleHideFloating());
                heading.addEventListener('focusin', (e) => {
                    if (e.target?.classList?.contains('heading-anchor')) {
                        self._showFloating(heading);
                    }
                });
                heading.addEventListener('focusout', () => self._scheduleHideFloating());
                heading.addEventListener('touchstart', () => self._showFloating(heading), { passive: true });
            },

            /**
             * Copy the absolute heading URL, update the location hash, and scroll to the heading.
             * @private
             */
            _copyHeadingLink: async (id) => {
                // Update URL with hash using pushState (preserves SPA navigation)
                const newUrl = `${window.location.pathname}${window.location.search}#${id}`;
                history.pushState(null, '', newUrl);

                // Scroll to heading (smooth scroll)
                const headingEl = document.getElementById(id);
                if (headingEl) {
                    const offset = 80; // Account for header
                    const targetPosition = headingEl.getBoundingClientRect().top + window.pageYOffset - offset;
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }

                // Copy to clipboard
                const url = `${window.location.origin}${newUrl}`;
                try {
                    await navigator.clipboard.writeText(url);

                    // Show success feedback (i18n)
                    if (jPulse.UI.toast) {
                        // Try to get i18n message, fallback to English
                        const message = '{{i18n.view.ui.headingAnchor.linkCopied}}' || 'Link copied to clipboard';
                        jPulse.UI.toast.show(message, 'success', { duration: 2000 });
                    }
                } catch (err) {
                    console.warn('- jPulse.UI.headingAnchor: Clipboard copy failed:', err);

                    // Fallback: show URL in toast
                    if (jPulse.UI.toast) {
                        const message = '{{i18n.view.ui.headingAnchor.linkFailed}}' || 'Failed to copy link';
                        jPulse.UI.toast.show(`${message}: ${url}`, 'info', { duration: 5000 });
                    }
                }
            },

            /**
             * Add visually hidden semantic anchor links to headings and bind the
             * singleton floating visual copy control.
             */
            _addLinks: () => {
                const config = jPulse.UI.headingAnchors._config;

                if (!config.enabled) return;

                // Build selector for headings with IDs
                const selector = config.levels
                    .map(n => `h${n}[id]`)
                    .join(', ');

                document.querySelectorAll(selector).forEach(heading => {
                    if (heading.closest && heading.closest('.jp-float-panel, .jp-dialog, [contenteditable="true"]')) {
                        return;
                    }
                    // Skip if already has anchor link
                    if (heading.querySelector('.heading-anchor')) return;

                    const id = heading.id;
                    const anchor = document.createElement('a');
                    anchor.className = 'heading-anchor';
                    anchor.href = `#${id}`;
                    anchor.innerHTML = config.icon;

                    // Use i18n for aria-label with %SECTION% token expansion
                    const headingText = heading.textContent.trim();
                    const ariaLabelTemplate = '{{i18n.view.ui.headingAnchor.linkToSection}}' || 'Link to %SECTION%';
                    const ariaLabel = ariaLabelTemplate.replace('%SECTION%', headingText);
                    anchor.setAttribute('aria-label', ariaLabel);

                    // Use i18n for title (tooltip)
                    const title = '{{i18n.view.ui.headingAnchor.copyLinkTitle}}' || 'Copy link to clipboard';
                    anchor.setAttribute('title', title);

                    anchor.addEventListener('click', async (e) => {
                        e.preventDefault();
                        e.stopPropagation(); // Prevent docs navigation handler from interfering
                        await jPulse.UI.headingAnchors._copyHeadingLink(id);
                    });

                    // Insert anchor before heading text. CSS keeps it visually hidden while
                    // preserving keyboard and screen-reader access in normal DOM order.
                    heading.classList.add('jp-heading-anchored');
                    heading.insertBefore(anchor, heading.firstChild);
                    jPulse.UI.headingAnchors._bindHeadingEvents(heading);
                });
            },

            /**
             * Initialize heading anchors on current page
             * @param {Object} options - Configuration options
             * @param {boolean} options.enabled - Enable/disable feature (default: true)
             * @param {number[]} options.levels - Heading levels to process (default: [1,2,3,4,5,6])
             * @param {string} options.icon - Icon to display (default: '🔗')
             */
            init: (options) => {
                // Safety: ensure options is an object
                if (typeof options !== 'object' || options === null) {
                    options = {};
                }

                // Store config in internal variable (like breadcrumbs pattern)
                if (options.enabled !== undefined) {
                    jPulse.UI.headingAnchors._config.enabled = options.enabled;
                }
                if (options.levels !== undefined) {
                    jPulse.UI.headingAnchors._config.levels = options.levels;
                }
                if (options.icon !== undefined) {
                    jPulse.UI.headingAnchors._config.icon = options.icon;
                }

                jPulse.UI.headingAnchors._initialized = true;
                if (jPulse.UI.headingAnchors._config.enabled) {
                    jPulse.UI.headingAnchors._initFloatingSupport();
                } else {
                    jPulse.UI.headingAnchors._hideFloating();
                }
                jPulse.UI.headingAnchors._ensureHeadingIds();
                jPulse.UI.headingAnchors._addLinks();
            }
        },

        // ============================================================
        // jPulse.sidebars: W-068 Sidebar System
        // ============================================================

        sidebars: {
            _config: null,
            _initialized: false,
            _defaultWidth: { left: 250, right: 250 },
            _main: null,
            _resizeObserver: null,
            _mutationObserver: null,
            _basePaddingH: 0,
            _basePaddingRight: 0,
            _basePaddingV: 0,
            _isDragging: false,
            _preferredStates: { left: null, right: null },
            _preferredStateApplied: { left: false, right: false },
            _userManuallyToggledAfterPreference: { left: false, right: false },
            _toastShownForPage: false,
            _applyingPreferredState: { left: false, right: false },
            _reflowTarget: { left: null, right: null }, // Elements to apply reflow padding to (default: main)
            _isMobile: false,
            _mobileMediaQuery: null,
            _backdrop: null,
            _emptyState: { left: false, right: false },
            _emptyObservers: { left: null, right: null },
            _emptyRefreshScheduled: { left: false, right: false },
            _getPaddingAndHeight(main) {
                const cs = window.getComputedStyle(main);
                // use captured base padding to avoid feedback from reflow adjustments
                const paddingH = this._basePaddingH != null ? this._basePaddingH : Math.min(Math.max(parseInt(cs.paddingLeft, 10) || 0, 0), 200);
                const paddingR = this._basePaddingRight != null ? this._basePaddingRight : Math.min(Math.max(parseInt(cs.paddingRight, 10) || paddingH, 0), 200);
                const paddingV = this._basePaddingV != null ? this._basePaddingV : Math.min(Math.max(parseInt(cs.paddingTop, 10) || paddingH, 0), 200);
                const mainHeight = Math.max(main.clientHeight, main.getBoundingClientRect().height);
                const usableHeight = Math.max(0, mainHeight - paddingV * 2);
                return { paddingH, paddingR, paddingV, usableHeight };
            },

            _captureBasePadding(main) {
                const cs = window.getComputedStyle(main);
                this._basePaddingH = Math.min(Math.max(parseInt(cs.paddingLeft, 10) || 0, 0), 200);
                this._basePaddingRight = Math.min(Math.max(parseInt(cs.paddingRight, 10) || this._basePaddingH, 0), 200);
                this._basePaddingV = Math.min(Math.max(parseInt(cs.paddingTop, 10) || this._basePaddingH, 0), 200);
                // Set CSS custom properties for all padding values to preserve them
                main.style.setProperty('--jp-main-padding-top', `${this._basePaddingV}px`);
                main.style.setProperty('--jp-main-padding-right', `${this._basePaddingRight}px`);
                main.style.setProperty('--jp-main-padding-bottom', `${this._basePaddingV}px`);
                main.style.setProperty('--jp-main-padding-left', `${this._basePaddingH}px`);
            },

            /**
             * Check whether an element or one of its ancestors up to root is logically hidden.
             * Width-collapsed sidebars are still logically visible; this only considers actual
             * hiding mechanisms and framework empty-component markers.
             * @private
             */
            _isHiddenWithin(el, root) {
                let current = el;
                while (current && current.nodeType === 1) {
                    // Stop before evaluating the component root itself: the root may currently be
                    // hidden only because its empty marker is stale while content is being detected.
                    // Root-level hiding is evaluated separately in _componentHasContent().
                    if (current === root) break;
                    if (current.hidden ||
                        current.classList.contains('jp-hidden') ||
                        current.classList.contains('jp-sidebar-component-empty') ||
                        current.classList.contains('jp-sidebar-page-component-empty') ||
                        current.getAttribute('aria-hidden') === 'true') {
                        return true;
                    }
                    const style = window.getComputedStyle(current);
                    if (style.display === 'none' || style.visibility === 'hidden') {
                        return true;
                    }
                    current = current.parentElement;
                }
                return false;
            },

            /**
             * Conservative visible-content fallback for sidebar components.
             * Framework shell/helper elements do not count as meaningful content.
             * @private
             */
            _hasMeaningfulSidebarContent(root) {
                if (!root) return false;

                const ignoredSelector = [
                    '.jp-sidebar-empty',
                    '.jp-sidebar-toc-empty',
                    '.jp-sidebar-component-title',
                    '.jp-sidebar-toc-top-link',
                    'script',
                    'style',
                    'template',
                    'noscript'
                ].join(', ');

                const isIgnored = (el) => !!(el && el.closest && el.closest(ignoredSelector));

                // Visible text is the primary signal for meaningful content.
                const textWalker = document.createTreeWalker(root, 4);
                let textNode = textWalker.nextNode();
                while (textNode) {
                    if ((textNode.textContent || '').trim() !== '') {
                        const parent = textNode.parentElement;
                        if (parent && !isIgnored(parent) && !this._isHiddenWithin(parent, root)) {
                            return true;
                        }
                    }
                    textNode = textWalker.nextNode();
                }

                // Visual controls/media can be meaningful even when they contain no text.
                const visualSelector = 'input, select, textarea, button, img, svg, video, audio, canvas, iframe, object, embed';
                const visualElements = root.querySelectorAll(visualSelector);
                for (const el of visualElements) {
                    if (!isIgnored(el) && !this._isHiddenWithin(el, root)) {
                        return true;
                    }
                }

                return false;
            },

            /**
             * Sync the built-in page-component skeleton empty class with its actual content.
             * @private
             */
            _syncPageComponentEmptyState(componentEl) {
                if (!componentEl || !componentEl.classList.contains('jp-sidebar-page-component')) return;

                const hasContent = this._hasMeaningfulSidebarContent(componentEl);
                componentEl.classList.toggle('jp-sidebar-page-component-empty', !hasContent);
                const emptyValue = hasContent ? 'false' : 'true';
                if (componentEl.getAttribute('data-jp-sidebar-empty') !== emptyValue) {
                    componentEl.setAttribute('data-jp-sidebar-empty', emptyValue);
                }
            },

            /**
             * Determine whether one component has meaningful content. Components may override
             * the heuristic explicitly with data-jp-sidebar-empty="true|false".
             * @private
             */
            _componentHasContent(componentEl) {
                if (!componentEl) return false;

                if (componentEl.classList.contains('jp-sidebar-page-component')) {
                    this._syncPageComponentEmptyState(componentEl);
                }

                const explicit = componentEl.getAttribute('data-jp-sidebar-empty');
                if (explicit === 'true') return false;
                if (explicit === 'false') return true;

                const componentStyle = window.getComputedStyle(componentEl);
                if (componentEl.hidden ||
                    componentEl.classList.contains('jp-hidden') ||
                    componentEl.classList.contains('jp-sidebar-component-empty') ||
                    componentEl.classList.contains('jp-sidebar-page-component-empty') ||
                    componentEl.getAttribute('aria-hidden') === 'true' ||
                    componentStyle.display === 'none' ||
                    componentStyle.visibility === 'hidden') {
                    return false;
                }

                return this._hasMeaningfulSidebarContent(componentEl);
            },

            /**
             * Detect whether the complete sidebar has no meaningful component content.
             * @private
             */
            _detectSidebarEmpty(side) {
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                if (!sidebarEl) return true;

                const scrollEl = sidebarEl.querySelector('.jp-sidebar-content-scroll');
                if (!scrollEl) return true;

                const components = Array.from(scrollEl.querySelectorAll('.jp-sidebar-component'));
                if (components.length === 0) {
                    return true;
                }

                return !components.some(componentEl => this._componentHasContent(componentEl));
            },

            /**
             * Whether this sidebar is currently unavailable because hideIfEmpty is active.
             * @private
             */
            _isUnavailable(side) {
                const cfg = this._config?.sidebar?.[side];
                return !!(cfg?.enabled && cfg.hideIfEmpty === true && this._emptyState[side]);
            },

            /**
             * Keep mobile backdrop/body affordances in sync with both open state and availability.
             * Sidebar open classes themselves are intentionally preserved while unavailable.
             * @private
             */
            _syncMobileAffordances() {
                if (!this._isMobile) return;

                let anyOpen = false;
                ['left', 'right'].forEach(side => {
                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    const isOpen = !!sidebarEl?.classList.contains('jp-sidebar-open') && !this._isUnavailable(side);
                    document.body.classList.toggle(`jp-sidebar-${side}-open`, isOpen);
                    anyOpen = anyOpen || isOpen;
                });

                if (this._backdrop) {
                    this._backdrop.classList.toggle('jp-sidebar-backdrop-active', anyOpen);
                }
            },

            /**
             * Apply empty-state availability chrome without altering sidebar open/closed state.
             * @private
             */
            _applyEmptyState(side, isEmpty) {
                const cfg = this._config?.sidebar?.[side];
                if (!cfg) return false;

                const wasUnavailable = this._isUnavailable(side);
                this._emptyState[side] = !!isEmpty;
                const isUnavailable = this._isUnavailable(side);

                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const separatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                const hoverZoneEl = document.querySelector(`.jp-sidebar-hover-zone[data-sidebar="${side}"]`);
                [sidebarEl, separatorEl, hoverZoneEl].forEach(el => {
                    if (!el) return;
                    el.classList.toggle('jp-sidebar-unavailable', isUnavailable);
                    if (isUnavailable) {
                        el.setAttribute('aria-hidden', 'true');
                    } else {
                        el.removeAttribute('aria-hidden');
                    }
                });

                // Preserve the legacy empty-message affordance when hideIfEmpty is not enabled.
                const emptyEl = document.getElementById(`jp-sidebar-empty-${side}`);
                if (emptyEl) {
                    emptyEl.style.display = (isEmpty && cfg.hideIfEmpty !== true) ? 'block' : 'none';
                }

                this._syncMobileAffordances();

                const main = this._main || document.querySelector('.jp-main');
                if (main) {
                    this._updateMainLayout(main);
                }

                if (wasUnavailable !== isUnavailable) {
                    this.layoutAll();
                }

                return isEmpty;
            },

            /**
             * Refresh component-aware empty detection for one sidebar.
             * @param {string} side - 'left' or 'right'
             * @returns {boolean|Object} Empty state for the requested side, or both sides when omitted
             */
            refreshEmptyState(side) {
                if (!this._config) return false;

                if (!side) {
                    return {
                        left: this.refreshEmptyState('left'),
                        right: this.refreshEmptyState('right')
                    };
                }

                if (side !== 'left' && side !== 'right') return false;
                const cfg = this._config.sidebar[side];
                if (!cfg?.enabled) return false;

                return this._applyEmptyState(side, this._detectSidebarEmpty(side));
            },

            /**
             * Schedule a coalesced empty-state refresh after sidebar DOM mutations.
             * @private
             */
            _scheduleRefreshEmptyState(side) {
                if (this._emptyRefreshScheduled[side]) return;
                this._emptyRefreshScheduled[side] = true;
                setTimeout(() => {
                    this._emptyRefreshScheduled[side] = false;
                    this.refreshEmptyState(side);
                }, 0);
            },

            /**
             * Observe sidebar content mutations so availability reacts to client-side rendering
             * and SPA navigation without pages needing to manage sidebar chrome themselves.
             * @private
             */
            _initEmptyStateObservers() {
                ['left', 'right'].forEach(side => {
                    if (this._emptyObservers[side]) {
                        this._emptyObservers[side].disconnect();
                        this._emptyObservers[side] = null;
                    }

                    const cfg = this._config?.sidebar?.[side];
                    const scrollEl = document.querySelector(`#jp-sidebar-${side} .jp-sidebar-content-scroll`);
                    if (!cfg?.enabled || !scrollEl || !window.MutationObserver) return;

                    this._emptyObservers[side] = new MutationObserver(() => {
                        this._scheduleRefreshEmptyState(side);
                    });
                    this._emptyObservers[side].observe(scrollEl, {
                        childList: true,
                        subtree: true,
                        characterData: true,
                        attributes: true,
                        attributeFilter: ['class', 'style', 'hidden', 'data-jp-sidebar-empty']
                    });
                });
            },

            _updateMainLayout(main) {
                if (!main) return;

                const leftCfg = this._config.sidebar.left;
                const rightCfg = this._config.sidebar.right;

                const leftEl = document.getElementById('jp-sidebar-left');
                const rightEl = document.getElementById('jp-sidebar-right');

                const leftEnabled = !!leftCfg?.enabled && !this._isUnavailable('left');
                const rightEnabled = !!rightCfg?.enabled && !this._isUnavailable('right');

                const leftOpen = leftEnabled && !!leftEl?.classList.contains('jp-sidebar-open');
                const rightOpen = rightEnabled && !!rightEl?.classList.contains('jp-sidebar-open');

                // Force 'reflow' behavior when mode is 'always'
                const leftBehavior = (leftCfg?.mode === 'always') ? 'reflow' : (leftCfg?.behavior || 'reflow');
                const rightBehavior = (rightCfg?.mode === 'always') ? 'reflow' : (rightCfg?.behavior || 'reflow');

                // Get reflow targets (custom element if set, otherwise main)
                const leftTarget = this._reflowTarget.left || main;
                const rightTarget = this._reflowTarget.right || main;

                // Clear any legacy inline paddings and CSS variables from all potential targets
                [main, leftTarget, rightTarget].forEach(el => {
                    if (el) {
                        el.style.removeProperty('padding');
                        el.style.removeProperty('padding-left');
                        el.style.removeProperty('padding-right');
                        el.style.removeProperty('--jp-sidebar-reflow-padding-left');
                        el.style.removeProperty('--jp-sidebar-reflow-padding-right');
                        el.classList.remove('jp-sidebar-reflow-active-left');
                        el.classList.remove('jp-sidebar-reflow-active-right');
                    }
                });

                // Reflow: apply padding to target element
                if (leftOpen && leftBehavior === 'reflow') {
                    // Use smaller gap for custom containers (they often have their own padding)
                    // Use larger gap for .jp-main (no inherent padding between sidebar and content)
                    const reflowGap = (leftTarget !== main) ? 4 : 15;
                    leftTarget.style.setProperty('--jp-sidebar-reflow-padding-left', `${this._basePaddingH + this._getWidth('left') + reflowGap}px`);
                    leftTarget.classList.add('jp-sidebar-reflow-active-left');
                }

                if (rightOpen && rightBehavior === 'reflow') {
                    // Use smaller gap for custom containers (they often have their own padding)
                    // Use larger gap for .jp-main (no inherent padding between sidebar and content)
                    const reflowGap = (rightTarget !== main) ? 4 : 15;
                    rightTarget.style.setProperty('--jp-sidebar-reflow-padding-right', `${this._basePaddingRight + this._getWidth('right') + reflowGap}px`);
                    rightTarget.classList.add('jp-sidebar-reflow-active-right');
                }

                // Overlay: keep overlay-active if any open sidebar uses overlay
                const overlayActive = (leftOpen && leftBehavior === 'overlay') || (rightOpen && rightBehavior === 'overlay');
                if (overlayActive) {
                    main.classList.add('jp-sidebar-overlay-active');
                } else {
                    main.classList.remove('jp-sidebar-overlay-active');
                    main.style.removeProperty('--sidebar-gradient-left');
                }
            },

            _getWidth(side) {
                const key = `jpulse-sidebar-${side}-width`;
                const stored = parseInt(localStorage.getItem(key), 10);
                if (!Number.isNaN(stored) && stored > 0) {
                    return Math.min(Math.max(stored, 120), 600); // clamp for safety
                }
                const cfg = this._config.sidebar[side];
                const width = (cfg && cfg.width) || this._defaultWidth[side];
                return Math.min(Math.max(width, 120), 600); // clamp config/default too
            },

            _shouldUseSticky(side) {
                const cfg = this._config.sidebar[side];
                if (!cfg || !cfg.enabled) return false;

                // Sticky behavior for overlay-based modes (hover always uses overlay, or explicit overlay)
                return (cfg.mode === 'hover' || (cfg.behavior || 'reflow') === 'overlay');
            },

            _getStickyViewportOffsets(main, headerHeight) {
                if (!main) return { top: headerHeight, bottom: 0 };

                // Cache offsets so scrolling does NOT change the sticky margins.
                // Recompute only when explicitly invalidated (resize / main replacement).
                if (this._stickyViewportOffsetsCache) {
                    return this._stickyViewportOffsetsCache;
                }

                const mainRect = main.getBoundingClientRect();

                const MAX_MARGIN = 100;

                // Top: use the viewport gap at the time we compute the cache.
                const topBase = Math.min(MAX_MARGIN, Math.max(headerHeight, mainRect.top));
                // Add a small offset to visually separate from .jp-main
                const top = Math.min(MAX_MARGIN, topBase + 5);

                // Bottom: Calculate from where .jp-main actually ends
                // For fixed positioning: bottom value = distance from viewport bottom
                // So to stop sidebar at mainBottom: bottom = viewportHeight - mainBottom
                const viewportHeight = window.innerHeight;
                const mainBottom = mainRect.top + mainRect.height;

                // Calculate space needed to stop at content end, with small gap
                const gap = 20; // Small gap between sidebar and content bottom
                const bottomNeeded = Math.max(gap, viewportHeight - mainBottom - gap);

                // Only clamp to MAX_MARGIN if content extends beyond normal page height
                // Otherwise use actual calculated value to stop at content
                const bottom = mainBottom < (viewportHeight - MAX_MARGIN)
                    ? bottomNeeded  // Short content: use calculated value (don't clamp)
                    : Math.max(10, Math.min(MAX_MARGIN, topBase - headerHeight)); // Tall content: use symmetry

                this._stickyViewportOffsetsCache = { top, bottom };
                return this._stickyViewportOffsetsCache;
            },

            _layoutSide(main, side, state) {
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const separatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                if (!sidebarEl || !separatorEl) return;

                const cfg = this._config.sidebar[side];
                // Force 'open' state when mode is 'always'
                if (cfg?.mode === 'always') {
                    state = 'open';
                }

                // Mobile mode: Use mobile width and show/hide close button
                if (this._isMobile) {
                    const mobileWidth = cfg?.mobile?.width || this._config?.sidebar?.mobile?.width || '85%';
                    sidebarEl.style.width = mobileWidth;

                    const closeBtn = document.getElementById(`jp-sidebar-toggle-close-${side}`);
                    if (closeBtn) {
                        closeBtn.style.display = (state === 'open') ? 'block' : 'none';
                    }

                    // Mobile: handle classes only (positioning done by CSS)
                    if (state === 'open') {
                        sidebarEl.classList.add('jp-sidebar-open');
                        sidebarEl.classList.remove('jp-sidebar-closed');
                    } else {
                        sidebarEl.classList.add('jp-sidebar-closed');
                        sidebarEl.classList.remove('jp-sidebar-open');
                    }

                    // Update main layout (for backdrop)
                    this._updateMainLayout(main);
                    return;
                }

                // Desktop mode: Detect sticky mode (TD-2 + TD-4)
                const useSticky = this._shouldUseSticky(side);

                // Simple guard: Remove sticky classes if mode no longer requires them
                if (!useSticky) {
                    sidebarEl.classList.remove('jp-sidebar-sticky');
                    separatorEl.classList.remove('jp-sidebar-separator-sticky');
                }

                const { paddingH, paddingR, paddingV, usableHeight } = this._getPaddingAndHeight(main);
                const width = this._getWidth(side);

                if (useSticky) {
                    // ===== STICKY MODE (overlay/hover) - TD-2 + TD-4 =====
                    sidebarEl.classList.add('jp-sidebar-sticky');
                    separatorEl.classList.add('jp-sidebar-separator-sticky');

                    // Calculate viewport-relative positions (fixed positioning)
                    const mainRect = main.getBoundingClientRect();

                    // Get header height from CSS variable or use fallback
                    const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--jp-header-height') || '35', 10);

                    // Sticky/hover/overlay: fixed viewport margins (simple, stable across scroll)
                    // top: banner height + .jp-main margin-top (max 100px)
                    // bottom: footer height + .jp-main margin-bottom (max 100px)
                    const { top: topPosition, bottom: bottomPosition } = this._getStickyViewportOffsets(main, headerHeight);

                    // Set position explicitly (don't rely on CSS alone)
                    sidebarEl.style.position = 'fixed';
                    sidebarEl.style.top = `${topPosition}px`;
                    sidebarEl.style.bottom = `${bottomPosition}px`;
                    sidebarEl.style.height = 'auto';

                    separatorEl.style.position = 'fixed';
                    separatorEl.style.top = `${topPosition}px`;
                    separatorEl.style.bottom = `${bottomPosition}px`;
                    separatorEl.style.height = 'auto';

                    if (state === 'open') {
                        // OPEN: Position at .jp-main edge + padding
                        if (side === 'left') {
                            const leftOffset = mainRect.left + paddingH;
                            sidebarEl.style.left = `${leftOffset}px`;
                            sidebarEl.style.right = '';
                            sidebarEl.style.width = `${width}px`;
                            separatorEl.style.left = `${leftOffset + width - 4}px`;
                            separatorEl.style.right = '';
                        } else {
                            const rightOffset = window.innerWidth - mainRect.right + paddingR;
                            sidebarEl.style.right = `${rightOffset}px`;
                            sidebarEl.style.left = '';
                            sidebarEl.style.width = `${width}px`;
                            separatorEl.style.right = `${rightOffset + width - 4}px`;
                            separatorEl.style.left = '';
                        }

                        sidebarEl.classList.add('jp-sidebar-open');
                        sidebarEl.classList.remove('jp-sidebar-closed');
                        separatorEl.classList.add('jp-sidebar-separator-open');
                        separatorEl.classList.add('jp-sidebar-separator-overlay');

                    } else {
                        // CLOSED: Both sidebar and separator at .jp-main edge (for animation from/to edge)
                        if (side === 'left') {
                            // Position at .jp-main left edge (viewport-relative)
                            sidebarEl.style.left = `${mainRect.left}px`;
                            sidebarEl.style.right = '';
                            separatorEl.style.left = `${mainRect.left}px`;
                            separatorEl.style.right = '';
                        } else {
                            // Position at .jp-main right edge (viewport-relative)
                            const edgeOffset = window.innerWidth - mainRect.right;
                            sidebarEl.style.right = `${edgeOffset}px`;
                            sidebarEl.style.left = '';
                            separatorEl.style.right = `${edgeOffset}px`;
                            separatorEl.style.left = '';
                        }
                        sidebarEl.style.width = '0px';
                        sidebarEl.classList.add('jp-sidebar-closed');
                        sidebarEl.classList.remove('jp-sidebar-open');
                        separatorEl.classList.remove('jp-sidebar-separator-open');
                        separatorEl.classList.remove('jp-sidebar-separator-overlay');
                    }

                } else {
                    // ===== NON-STICKY MODE or CLOSED =====

                    // Check if custom reflow target is set - use its top position
                    const reflowTarget = this._reflowTarget[side];
                    let topOffset = paddingV;
                    let adjustedHeight = usableHeight;

                    if (reflowTarget && reflowTarget !== main) {
                        // Measure where the reflow target actually starts relative to .jp-main
                        const mainRect = main.getBoundingClientRect();
                        const targetRect = reflowTarget.getBoundingClientRect();
                        topOffset = targetRect.top - mainRect.top;
                        adjustedHeight = Math.max(0, main.clientHeight - topOffset - paddingV);
                    }

                    // shared vertical geometry
                    sidebarEl.style.top = `${topOffset}px`;
                    sidebarEl.style.bottom = `${paddingV}px`;
                    sidebarEl.style.height = `${adjustedHeight}px`;
                    separatorEl.style.top = `${topOffset}px`;
                    separatorEl.style.bottom = `${paddingV}px`;
                    separatorEl.style.height = `${adjustedHeight}px`;

                    if (state === 'open') {
                        sidebarEl.classList.add('jp-sidebar-open');
                        sidebarEl.classList.remove('jp-sidebar-closed');

                        if (side === 'left') {
                            sidebarEl.style.left = `${paddingH}px`;
                            sidebarEl.style.right = '';
                            sidebarEl.style.width = `${width}px`;
                            separatorEl.classList.add('jp-sidebar-separator-open');
                            separatorEl.style.left = `${paddingH + width - 4}px`;
                            separatorEl.style.right = '';
                        } else {
                            // Right sidebar should align to the .jp-main padding edge
                            sidebarEl.style.right = `${paddingR}px`;
                            sidebarEl.style.left = '';
                            sidebarEl.style.width = `${width}px`;
                            separatorEl.classList.add('jp-sidebar-separator-open');
                            // Separator stays flush with the inside edge of the sidebar
                            separatorEl.style.right = `${paddingR + width - 4}px`;
                            separatorEl.style.left = '';
                        }

                        // Mark separator for overlay gradient if this sidebar uses overlay behavior
                        if ((cfg?.behavior || 'reflow') === 'overlay') {
                            separatorEl.classList.add('jp-sidebar-separator-overlay');
                        } else {
                            separatorEl.classList.remove('jp-sidebar-separator-overlay');
                        }

                    } else {
                        sidebarEl.classList.add('jp-sidebar-closed');
                        sidebarEl.classList.remove('jp-sidebar-open');
                        separatorEl.classList.remove('jp-sidebar-separator-overlay');
                        if (side === 'left') {
                            // Closed: flush with .jp-main left edge (0px, not paddingH)
                            sidebarEl.style.left = '0px';
                            sidebarEl.style.right = '';
                            separatorEl.style.left = '0px';
                            separatorEl.style.right = '';
                        } else {
                            // Closed: flush with .jp-main right edge (0px, not paddingR)
                            sidebarEl.style.right = '0px';
                            sidebarEl.style.left = '';
                            separatorEl.style.right = '0px';
                            separatorEl.style.left = '';
                        }
                        sidebarEl.style.width = '0px';
                        separatorEl.classList.remove('jp-sidebar-separator-open');
                    }
                }

                // Update main layout after any sidebar state change (supports both sidebars simultaneously)
                this._updateMainLayout(main);
            },

            layoutAll(options = {}) {
                // Don't layout during drag to prevent interference
                if (this._isDragging) return;

                // Clear cache by default (most layout triggers mean something changed)
                // Set useCache: true only for performance optimization when you know offsets haven't changed
                if (!options.useCache) {
                    this._stickyViewportOffsetsCache = null;
                }

                const main = this._main || document.querySelector('.jp-main');
                if (!main || !this._config?.sidebar) return;
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;
                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    if (!sidebarEl) return;
                    const isOpen = sidebarEl.classList.contains('jp-sidebar-open');
                    this._layoutSide(main, side, isOpen ? 'open' : 'closed');
                });
            },

            open(side) {
                const main = this._main || document.querySelector('.jp-main');
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const cfg = this._config.sidebar[side];
                if (!main || !sidebarEl || !cfg) return;

                // Prevent state changes when mode is 'always' (sidebar is always open)
                if (cfg?.mode === 'always') {
                    return;
                }

                // Mobile: Close the other sidebar first (only one sidebar open at a time)
                if (this._isMobile) {
                    const otherSide = side === 'left' ? 'right' : 'left';
                    const otherSidebarEl = document.getElementById(`jp-sidebar-${otherSide}`);
                    if (otherSidebarEl && otherSidebarEl.classList.contains('jp-sidebar-open')) {
                        this.close(otherSide);
                    }

                    // Close hamburger menu if open
                    const hamburgerMenu = document.querySelector('.jp-nav-menu');
                    if (hamburgerMenu && hamburgerMenu.classList.contains('jp-nav-menu-open')) {
                        // Trigger hamburger close (simulate click on backdrop or close button)
                        const backdrop = document.querySelector('.jp-nav-backdrop');
                        if (backdrop) {
                            backdrop.click();
                        }
                    }

                    // Show backdrop
                    if (this._backdrop) {
                        this._backdrop.classList.add('jp-sidebar-backdrop-active');
                    }

                    // Add body class to track which sidebar is open (for CSS selectors)
                    document.body.classList.add(`jp-sidebar-${side}-open`);
                }

                this._layoutSide(main, side, 'open');
                sessionStorage.setItem(`jpulse-sidebar-${side}-state`, 'open');
                this._syncMobileAffordances();

                // If we had a preferred state applied and this is NOT a programmatic call, mark that user manually toggled
                if (this._preferredStateApplied[side] && !this._applyingPreferredState[side]) {
                    this._userManuallyToggledAfterPreference[side] = true;
                }
            },

            close(side) {
                const main = this._main || document.querySelector('.jp-main');
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const cfg = this._config.sidebar[side];
                if (!main || !sidebarEl || !cfg) return;

                // Prevent state changes when mode is 'always' (sidebar is always open)
                if (cfg?.mode === 'always') {
                    return;
                }

                this._layoutSide(main, side, 'closed');
                sessionStorage.setItem(`jpulse-sidebar-${side}-state`, 'closed');
                this._syncMobileAffordances();

                // Mobile: Hide backdrop if no sidebars are open
                if (this._isMobile && this._backdrop) {
                    const leftOpen = document.getElementById('jp-sidebar-left')?.classList.contains('jp-sidebar-open');
                    const rightOpen = document.getElementById('jp-sidebar-right')?.classList.contains('jp-sidebar-open');

                    if (!leftOpen && !rightOpen) {
                        this._backdrop.classList.remove('jp-sidebar-backdrop-active');
                    }

                    // Remove body class when sidebar closes
                    document.body.classList.remove(`jp-sidebar-${side}-open`);
                }

                // If we had a preferred state applied and this is NOT a programmatic call, mark that user manually toggled
                if (this._preferredStateApplied[side] && !this._applyingPreferredState[side]) {
                    this._userManuallyToggledAfterPreference[side] = true;
                }
            },

            toggle(side) {
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const cfg = this._config.sidebar[side];
                if (!sidebarEl || !cfg) return;

                // Prevent state changes when mode is 'always' (sidebar is always open)
                if (cfg?.mode === 'always') {
                    return;
                }

                const wasOpen = sidebarEl.classList.contains('jp-sidebar-open');

                if (wasOpen) {
                    this.close(side);
                } else {
                    this.open(side);
                }

                // If we had a preferred state applied, mark that user manually toggled
                if (this._preferredStateApplied[side]) {
                    this._userManuallyToggledAfterPreference[side] = true;
                }
            },

            getUserPreference(key) {
                const value = localStorage.getItem(key);
                if (key === 'jpulse-allow-programmatic-toggle') {
                    // Default to true if missing or explicitly true
                    return value === null || value === 'true';
                }
                return value;
            },

            setUserPreference(key, value) {
                localStorage.setItem(key, String(value));
            },

            getUserPreferences() {
                return {
                    'jpulse-sidebar-left-width': localStorage.getItem('jpulse-sidebar-left-width'),
                    'jpulse-sidebar-right-width': localStorage.getItem('jpulse-sidebar-right-width'),
                    'jpulse-allow-programmatic-toggle': this.getUserPreference('jpulse-allow-programmatic-toggle')
                };
            },

            getState(side) {
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                if (!sidebarEl) return null;
                return sidebarEl.classList.contains('jp-sidebar-open') ? 'open' : 'closed';
            },

            _restoreSavedState(side) {
                const savedState = sessionStorage.getItem(`jpulse-sidebar-${side}-saved-before-preference`);
                if (savedState) {
                    const allowProgrammatic = this.getUserPreference('jpulse-allow-programmatic-toggle') !== false;
                    if (allowProgrammatic) {
                        const main = this._main || document.querySelector('.jp-main');
                        if (main) {
                            this._layoutSide(main, side, savedState);
                            sessionStorage.setItem(`jpulse-sidebar-${side}-state`, savedState);
                        }
                    }
                }
            },

            _showProgrammaticToggleDisabledToast(side, preferredState) {
                if (this._toastShownForPage) return;
                this._toastShownForPage = true;

                const sideName = side === 'left' ? 'left' : 'right';
                const stateName = preferredState === 'open' ? 'open' : 'closed';

                if (jPulse.UI?.toast) {
                    jPulse.UI.toast.info(
                        `This page works best with ${sideName} sidebar ${stateName} for better navigation. ` +
                        `Enable programmatic sidebar control in your localStorage so that the page can ${stateName} the sidebar.`,
                        { duration: 8000 }
                    );
                }
            },

            /**
             * Attach left sidebar reflow padding to a custom element
             * Sidebar remains in .jp-main, only reflow padding target changes
             * @param {string} selector - CSS selector for the element that should get reflow padding
             * @returns {boolean} True if successful
             */
            attachLeftSidebarTo(selector) {
                return this._setReflowTarget('left', selector);
            },

            /**
             * Attach right sidebar reflow padding to a custom element
             * @param {string} selector - CSS selector for the element that should get reflow padding
             * @returns {boolean} True if successful
             */
            attachRightSidebarTo(selector) {
                return this._setReflowTarget('right', selector);
            },

            /**
             * Internal helper to set reflow padding target
             */
            _setReflowTarget(side, selector) {
                if (side !== 'left' && side !== 'right') return false;
                if (!selector || typeof selector !== 'string') return false;

                const targetEl = document.querySelector(selector);
                if (!targetEl) {
                    console.warn(`- jPulse.UI.sidebars: Element not found: ${selector}`);
                    return false;
                }

                const main = document.querySelector('.jp-main');
                if (!main || !main.contains(targetEl)) {
                    console.warn(`- jPulse.UI.sidebars: Element must be within .jp-main`);
                    return false;
                }

                // Store reflow target (do NOT move sidebar, just track where to apply padding)
                this._reflowTarget[side] = targetEl;

                // Re-apply layout if already initialized
                if (this._initialized) {
                    this._updateMainLayout(main);
                }

                return true;
            },

            setPreferredState(side, state) {
                // Validate parameters
                if (side !== 'left' && side !== 'right') return false;
                if (state !== 'open' && state !== 'closed' && state !== null) return false;

                // Mobile: Ignore preferred state (auto-opening 85% sidebar is poor UX)
                if (this._isMobile) {
                    return false;
                }

                // Hover mode: Ignore preferred state (hover-only interaction)
                const cfg = this._config.sidebar[side];
                if (cfg?.mode === 'hover') {
                    console.warn(`- jPulse.UI.sidebars: setPreferredState('${side}', '${state}') ignored: sidebar is in 'hover' mode (opens on hover only)`);
                    return false;
                }

                const allowProgrammatic = this.getUserPreference('jpulse-allow-programmatic-toggle') !== false;

                if (state === null) {
                    // Page explicitly says "no preference"
                    this._preferredStates[side] = null;
                    this._preferredStateApplied[side] = false;
                    this._userManuallyToggledAfterPreference[side] = false;

                    // Restore saved state if available
                    this._restoreSavedState(side);
                    return true;
                }

                // If user manually toggled after preference was applied, don't apply new ones
                if (this._userManuallyToggledAfterPreference[side]) {
                    // Just update preference, don't apply
                    this._preferredStates[side] = state;
                    return false;
                }

                // Save current state if not already applied
                if (!this._preferredStateApplied[side]) {
                    const currentState = this.getState(side);
                    if (currentState !== state) {
                        sessionStorage.setItem(`jpulse-sidebar-${side}-saved-before-preference`, currentState);
                    }
                    sessionStorage.setItem(`jpulse-sidebar-${side}-page-has-preference`, 'true');
                }

                this._preferredStates[side] = state;

                // Apply if allowed
                if (allowProgrammatic) {
                    this._applyingPreferredState[side] = true;
                    try {
                        if (state === 'open') {
                            this.open(side);
                        } else {
                            this.close(side);
                        }
                        this._preferredStateApplied[side] = true;
                    } finally {
                        this._applyingPreferredState[side] = false;
                    }
                    return true;
                } else {
                    // Show toast notification
                    this._showProgrammaticToggleDisabledToast(side, state);
                    return false;
                }
            },

            /**
             * Initialize a sidebar component with content and callbacks
             * @param {string} componentName - Component name (e.g., 'sidebar.pageComponentLeft', 'sidebar.pageComponentRight')
             * @param {Object} options - Initialization options
             * @param {string} [options.content] - HTML content to set
             * @param {Function} [options.onLoad] - Callback after content is set (receives element)
             * @param {Function} [options.refresh] - Callback to refresh component content (receives element)
             * @returns {Object|null} Component handle with refresh() and getElement() methods, or null if failed
             */
            initComponent(componentName, options = {}) {
                // Validate component name format
                if (!componentName || !componentName.startsWith('sidebar.')) {
                    console.warn(`- jPulse.UI.sidebars: Invalid component name: '${componentName}'. Must start with 'sidebar.'`);
                    return null;
                }

                // Extract side from component name (e.g., 'sidebar.pageComponentLeft' -> 'left')
                const side = componentName.includes('Left') ? 'left' :
                             componentName.includes('Right') ? 'right' : null;

                if (!side) {
                    console.warn(`- jPulse.UI.sidebars: Cannot determine sidebar side from component name: '${componentName}'`);
                    return null;
                }

                // Check if sidebar is enabled (exists in DOM)
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                if (!sidebarEl) {
                    // Sidebar not enabled - this is not an error, just return null
                    return null;
                }

                // Find component element
                const componentId = `jp-sidebar-page-component-${side}`;
                const componentEl = document.getElementById(componentId);
                if (!componentEl) {
                    console.warn(`- jPulse.UI.sidebars: Component '${componentName}' (${componentId}) not found in DOM`);
                    return null;
                }

                // Set content if provided
                if (options.content) {
                    componentEl.innerHTML = options.content;
                }

                // Sync the skeleton empty marker with the actual initialized content
                this._syncPageComponentEmptyState(componentEl);

                // Store refresh callback on element for later use
                if (options.refresh) {
                    componentEl._jpSidebarRefresh = options.refresh;
                }

                // Call onLoad callback if provided (synchronously since content is already set)
                if (options.onLoad) {
                    try {
                        options.onLoad(componentEl);
                    } catch (error) {
                        console.error(`- jPulse.UI.sidebars: Error in onLoad callback for '${componentName}':`, error);
                    }
                }

                // Content or callbacks may have changed component availability
                this._syncPageComponentEmptyState(componentEl);
                if (this._initialized) {
                    this._scheduleRefreshEmptyState(side);
                }

                // Return handle object
                return {
                    /**
                     * Get the component DOM element
                     * @returns {Element} Component element
                     */
                    getElement: () => componentEl,

                    /**
                     * Refresh component content by calling refresh callback
                     */
                    refresh: () => {
                        if (componentEl._jpSidebarRefresh) {
                            try {
                                componentEl._jpSidebarRefresh(componentEl);
                            } catch (error) {
                                console.error(`- jPulse.UI.sidebars: Error in refresh callback for '${componentName}':`, error);
                            }
                        }
                    },

                    /**
                     * Set new content
                     * @param {string} newContent - HTML content
                     */
                    setContent: (newContent) => {
                        componentEl.innerHTML = newContent;
                        jPulse.UI.sidebars._syncPageComponentEmptyState(componentEl);
                        if (jPulse.UI.sidebars._initialized) {
                            jPulse.UI.sidebars._scheduleRefreshEmptyState(side);
                        }
                    },

                    /**
                     * Get current content
                     * @returns {string} HTML content
                     */
                    getContent: () => {
                        return componentEl.innerHTML;
                    }
                };
            },

            _initMobile() {
                const breakpoint = this._config?.sidebar?.mobile?.breakpoint || 768;
                this._mobileMediaQuery = window.matchMedia(`(max-width: ${breakpoint}px)`);

                // Initial check
                this._isMobile = this._mobileMediaQuery.matches;

                // Listen for viewport changes
                this._mobileMediaQuery.addEventListener('change', (e) => {
                    this._isMobile = e.matches;
                    this._handleMobileChange();
                });

                // Get or create backdrop element
                this._backdrop = document.getElementById('jp-sidebar-backdrop');
                if (this._backdrop) {
                    this._backdrop.addEventListener('click', () => {
                        this._closeAllSidebars();
                    });

                    // Check if any sidebars are already open on page load (mobile only)
                    if (this._isMobile) {
                        setTimeout(() => {
                            this._syncMobileAffordances();
                        }, 0);
                    }
                }

                // Bind mobile close buttons
                ['left', 'right'].forEach(side => {
                    const closeBtn = document.getElementById(`jp-sidebar-toggle-close-${side}`);
                    if (closeBtn) {
                        closeBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            this.close(side);
                        });
                    }
                });

                // Watch for hamburger menu opening - close sidebars when it opens
                // Also close sidebar when link is clicked in sidebar (mobile only)
                const setupMobileInteractions = () => {
                    // Try multiple times to find elements (they might load after init)
                    let attempts = 0;
                    const maxAttempts = 10;

                    const trySetup = () => {
                        // Set up hamburger menu observer - use correct selector
                        const hamburgerBtn = document.querySelector('.jp-hamburger');

                        if (hamburgerBtn) {
                            hamburgerBtn.addEventListener('click', () => {
                                // Small delay to let hamburger menu toggle
                                setTimeout(() => {
                                    const isExpanded = hamburgerBtn.getAttribute('aria-expanded') === 'true';
                                    if (isExpanded) {
                                        this._closeAllSidebars();
                                    }
                                }, 50);
                            });
                        }

                        // Set up sidebar link click handlers (W-123: close sidebar on mobile or desktop with autoCloseOnClick)
                        ['left', 'right'].forEach(side => {
                            const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                            const cfg = this._config.sidebar[side];
                            if (sidebarEl) {
                                sidebarEl.addEventListener('click', (e) => {
                                    // Skip if not mobile AND not desktop with autoCloseOnClick enabled
                                    if (!this._isMobile && !cfg?.autoCloseOnClick) return;

                                    // Check if click target is a link or inside a link
                                    const link = e.target.closest('a');
                                    if (link && link.href) {
                                        // Close sidebar when link is clicked
                                        setTimeout(() => {
                                            this.close(side);
                                        }, 100);
                                    }
                                });
                            }
                        });

                        // TD-3: Set up click-outside handler for desktop with autoCloseOnClick
                        document.addEventListener('click', (e) => {
                            // Only on desktop
                            if (this._isMobile) return;

                            // Check each sidebar
                            ['left', 'right'].forEach(side => {
                                const cfg = this._config.sidebar[side];
                                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);

                                // Only if autoCloseOnClick enabled and sidebar exists
                                if (!cfg?.autoCloseOnClick || !sidebarEl) return;

                                // Only if sidebar is currently open
                                if (!sidebarEl.classList.contains('jp-sidebar-open')) return;

                                // Check if click is outside sidebar and separator
                                const separatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                                const clickedInsideSidebar = sidebarEl.contains(e.target);
                                const clickedOnSeparator = separatorEl && separatorEl.contains(e.target);

                                if (!clickedInsideSidebar && !clickedOnSeparator) {
                                    this.close(side);
                                }
                            });
                        });

                        // Retry if elements not found yet
                        if (!hamburgerBtn && attempts < maxAttempts) {
                            attempts++;
                            setTimeout(trySetup, 100);
                        }
                    };

                    trySetup();
                };

                // Try to set up interactions immediately, or wait for DOM
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', setupMobileInteractions);
                } else {
                    setupMobileInteractions();
                }

                // Initialize swipe gestures if enabled
                if (this._config?.sidebar?.mobile?.swipeEnabled) {
                    this._initSwipeGestures();
                }
            },

            _handleMobileChange() {
                // Re-layout sidebars when switching between desktop and mobile
                const main = document.querySelector('.jp-main');
                if (!main) return;

                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;

                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    if (!sidebarEl) return;

                    const isOpen = sidebarEl.classList.contains('jp-sidebar-open');
                    this._layoutSide(main, side, isOpen ? 'open' : 'closed');
                });
            },

            _closeAllSidebars() {
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (cfg && cfg.enabled) {
                        this.close(side);
                    }
                });
            },

            _initSwipeGestures() {
                let touchStartX = 0;
                let touchStartY = 0;
                let touchCurrentX = 0;
                let isSwiping = false;
                let swipeSide = null;

                document.addEventListener('touchstart', (e) => {
                    if (!this._isMobile) return;

                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                    touchCurrentX = touchStartX;

                    // Detect if swipe starts from edge (within 40px of left/right for easier activation)
                    const edgeThreshold = 40;

                    if (touchStartX < edgeThreshold) {
                        // Left edge - check if left sidebar exists and is closed
                        const leftCfg = this._config?.sidebar?.left;
                        const leftEl = document.getElementById('jp-sidebar-left');
                        if (leftCfg?.enabled && leftEl && !this._isUnavailable('left') && !leftEl.classList.contains('jp-sidebar-open')) {
                            isSwiping = true;
                            swipeSide = 'left';
                        }
                    } else if (touchStartX > window.innerWidth - edgeThreshold) {
                        // Right edge - check if right sidebar exists and is closed
                        const rightCfg = this._config?.sidebar?.right;
                        const rightEl = document.getElementById('jp-sidebar-right');
                        if (rightCfg?.enabled && rightEl && !this._isUnavailable('right') && !rightEl.classList.contains('jp-sidebar-open')) {
                            isSwiping = true;
                            swipeSide = 'right';
                        }
                    }
                }, { passive: true });

                document.addEventListener('touchmove', (e) => {
                    if (!isSwiping) return;
                    touchCurrentX = e.touches[0].clientX;
                }, { passive: true });

                document.addEventListener('touchend', (e) => {
                    if (!isSwiping) return;

                    const deltaX = touchCurrentX - touchStartX;
                    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartY);
                    const threshold = 50; // Minimum swipe distance

                    // Only trigger if horizontal swipe is dominant
                    if (Math.abs(deltaX) > threshold && Math.abs(deltaX) > deltaY * 2) {
                        if (swipeSide === 'left' && deltaX > 0) {
                            // Swipe right from left edge - open left sidebar
                            this.open('left');
                        } else if (swipeSide === 'right' && deltaX < 0) {
                            // Swipe left from right edge - open right sidebar
                            this.open('right');
                        }
                    }

                    isSwiping = false;
                    swipeSide = null;
                }, { passive: true });

                // Swipe to close when sidebar is open
                ['left', 'right'].forEach(side => {
                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    if (!sidebarEl) return;

                    let sidebarTouchStartX = 0;
                    let sidebarTouchStartY = 0;
                    let sidebarTouchCurrentX = 0;
                    let isSidebarSwiping = null; // null = undecided, true = horizontal, false = vertical

                    sidebarEl.addEventListener('touchstart', (e) => {
                        if (!this._isMobile) return;
                        if (!sidebarEl.classList.contains('jp-sidebar-open')) return;

                        sidebarTouchStartX = e.touches[0].clientX;
                        sidebarTouchStartY = e.touches[0].clientY;
                        sidebarTouchCurrentX = sidebarTouchStartX;
                        isSidebarSwiping = null; // Start undecided
                    }, { passive: true });

                    sidebarEl.addEventListener('touchmove', (e) => {
                        if (isSidebarSwiping === false) return; // Already determined as vertical scroll

                        const currentX = e.touches[0].clientX;
                        const currentY = e.touches[0].clientY;
                        const deltaX = Math.abs(currentX - sidebarTouchStartX);
                        const deltaY = Math.abs(currentY - sidebarTouchStartY);

                        // Need some movement to determine direction
                        if (deltaX < 10 && deltaY < 10) {
                            return; // Not enough movement yet
                        }

                        // First time determining direction
                        if (isSidebarSwiping === null) {
                            if (deltaY > deltaX) {
                                // Vertical movement dominates - it's a scroll gesture
                                isSidebarSwiping = false;
                                return;
                            } else {
                                // Horizontal movement dominates - it's a swipe-to-close gesture
                                isSidebarSwiping = true;
                            }
                        }

                        // Track horizontal position for swipe-to-close
                        if (isSidebarSwiping === true) {
                            sidebarTouchCurrentX = currentX;
                        }
                    }, { passive: true });

                    sidebarEl.addEventListener('touchend', (e) => {
                        if (isSidebarSwiping !== true) {
                            isSidebarSwiping = null; // Reset for next gesture
                            return;
                        }

                        const deltaX = sidebarTouchCurrentX - sidebarTouchStartX;
                        const threshold = 50;

                        if (side === 'left' && deltaX < -threshold) {
                            // Swipe left on left sidebar - close
                            this.close('left');
                        } else if (side === 'right' && deltaX > threshold) {
                            // Swipe right on right sidebar - close
                            this.close('right');
                        }

                        isSidebarSwiping = null; // Reset for next gesture
                    }, { passive: true });
                });
            },

            _initHoverMode(side) {
                const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                const separatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                const cfg = this._config.sidebar[side];
                const main = document.querySelector('.jp-main');

                if (!sidebarEl || !separatorEl || !cfg || !main) {
                    console.warn(`- jPulse.UI.sidebars: Hover mode init failed for ${side}: missing elements`);
                    return;
                }

                // Hover mode: Force overlay behavior and autoCloseOnClick
                cfg.behavior = 'overlay';
                cfg.autoCloseOnClick = true;

                // Hide toggle button in hover mode (interaction is hover-based, not click-based)
                const toggleBtn = separatorEl.querySelector('.jp-sidebar-toggle');
                if (toggleBtn) {
                    toggleBtn.style.display = 'none';
                }

                let openTimer = null;
                let closeTimer = null;
                const OPEN_DELAY = 300;   // ms delay before opening (prevents accidental opens)
                const CLOSE_DELAY = 500;  // ms delay before auto-close

                // Calculate hover zone width to cover full padding + margin
                const mainStyles = window.getComputedStyle(main);
                const paddingH = side === 'left' ?
                    parseInt(mainStyles.paddingLeft, 10) :
                    parseInt(mainStyles.paddingRight, 10);
                const HOVER_MARGIN = 20;   // px extending outside .jp-main edge (wider for easier targeting)
                const hoverZoneWidth = paddingH + HOVER_MARGIN; // e.g., 30px + 20px = 50px

                // Create STATIC hover zone (Option A: never moves, always at edge)
                const hoverZone = document.createElement('div');
                hoverZone.className = 'jp-sidebar-hover-zone';
                hoverZone.dataset.sidebar = side;
                hoverZone.style.width = `${hoverZoneWidth}px`;
                hoverZone.style.zIndex = '894'; // Under float panels, so a panel keeps this edge
                hoverZone.style.pointerEvents = 'auto';
                // Background is controlled by CSS (.jp-sidebar-hover-zone and :hover)

                // Detect sticky mode (hover mode always uses sticky)
                const useSticky = this._shouldUseSticky(side);

                if (useSticky) {
                    // STICKY MODE: Fixed to viewport
                    const mainRect = main.getBoundingClientRect();
                    const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--jp-header-height') || '35', 10);
                    const { top: topPosition, bottom: bottomPosition } = this._getStickyViewportOffsets(main, headerHeight);

                    hoverZone.style.top = `${topPosition}px`;
                    hoverZone.style.bottom = `${bottomPosition}px`;
                    hoverZone.style.position = 'fixed';
                    hoverZone.classList.add('jp-sidebar-hover-zone-sticky');

                    // Calculate viewport-relative position
                    if (side === 'left') {
                        hoverZone.style.left = `${mainRect.left - HOVER_MARGIN}px`;
                        hoverZone.style.right = '';
                    } else {
                        hoverZone.style.right = `${window.innerWidth - mainRect.right - HOVER_MARGIN}px`;
                        hoverZone.style.left = '';
                    }

                    // Vertical position handled by CSS class - DON'T set inline styles that would override CSS
                    // (CSS rule: .jp-sidebar-hover-zone-sticky sets top, max-height, etc.)

                } else {
                    // NON-STICKY MODE: Absolute within .jp-main
                    hoverZone.style.position = 'absolute';

                    if (side === 'left') {
                        hoverZone.style.left = `-${HOVER_MARGIN}px`;
                        hoverZone.style.right = '';
                    } else {
                        hoverZone.style.right = `-${HOVER_MARGIN}px`;
                        hoverZone.style.left = '';
                    }
                }

                // Insert into .jp-main
                main.appendChild(hoverZone);

                if (!useSticky) {
                    // NON-STICKY: Sync vertical dimensions AFTER insertion (once separator is positioned by layoutSide)
                    requestAnimationFrame(() => {
                        hoverZone.style.top = separatorEl.style.top;
                        hoverZone.style.bottom = separatorEl.style.bottom;
                        // Don't set height - let it calculate from top/bottom
                    });

                    // Watch for separator dimension changes (happens when custom container is attached)
                    const observer = new MutationObserver(() => {
                        hoverZone.style.top = separatorEl.style.top;
                        hoverZone.style.bottom = separatorEl.style.bottom;
                    });
                    observer.observe(separatorEl, {
                        attributes: true,
                        attributeFilter: ['style']
                    });
                }

                // Helper to clear all timers
                const clearAllTimers = () => {
                    if (openTimer) {
                        clearTimeout(openTimer);
                        openTimer = null;
                    }
                    if (closeTimer) {
                        clearTimeout(closeTimer);
                        closeTimer = null;
                    }
                };

                // Drag to resize (supported in hover mode as well)
                let isDragging = false;
                let startX = 0;
                let startWidth = 0;
                let baseEdgeOffset = 0;
                let startTransitionSidebar = '';
                let startTransitionSeparator = '';

                const handleMouseMove = (e) => {
                    if (!isDragging) return;

                    const delta = side === 'left'
                        ? e.clientX - startX
                        : startX - e.clientX;

                    const newWidth = Math.max(120, Math.min(600, startWidth + delta));
                    const newSeparatorPos = baseEdgeOffset + newWidth - 4;

                    // Performance: during drag, move only the separator (match toggle mode behavior)
                    const currentSeparatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                    if (currentSeparatorEl) {
                        currentSeparatorEl.style.transition = 'none';
                        if (side === 'left') {
                            currentSeparatorEl.style.left = `${newSeparatorPos}px`;
                        } else {
                            currentSeparatorEl.style.right = `${newSeparatorPos}px`;
                        }
                    }
                };

                const handleMouseUp = () => {
                    if (!isDragging) return;
                    isDragging = false;
                    this._isDragging = false; // Allow layoutAll again

                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    document.body.classList.remove('jp-sidebar-dragging');

                    const main = this._main || document.querySelector('.jp-main');
                    if (!main) {
                        document.removeEventListener('mousemove', handleMouseMove);
                        document.removeEventListener('mouseup', handleMouseUp);
                        return;
                    }

                    // Calculate final width from separator position and the captured base edge offset
                    const currentSeparatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                    let finalWidth = this._getWidth(side);
                    if (currentSeparatorEl) {
                        const pos = side === 'left'
                            ? parseInt(currentSeparatorEl.style.left, 10)
                            : parseInt(currentSeparatorEl.style.right, 10);
                        if (!Number.isNaN(pos)) {
                            finalWidth = Math.max(120, Math.min(600, pos - baseEdgeOffset + 4));
                        }
                    }
                    localStorage.setItem(`jpulse-sidebar-${side}-width`, String(finalWidth));

                    // Restore transitions
                    sidebarEl.style.transition = startTransitionSidebar || '';
                    separatorEl.style.transition = startTransitionSeparator || '';

                    // Re-apply final layout using stored width
                    this._layoutSide(main, side, 'open');

                    document.removeEventListener('mousemove', handleMouseMove);
                    document.removeEventListener('mouseup', handleMouseUp);
                };

                separatorEl.addEventListener('mousedown', (e) => {
                    // Don't start drag if clicking on toggle button (even though hidden in hover)
                    if (e.target.closest('.jp-sidebar-toggle')) return;

                    clearAllTimers();

                    // Ensure sidebar is open during drag
                    if (!sidebarEl.classList.contains('jp-sidebar-open')) {
                        this.open(side);
                    }

                    isDragging = true;
                    this._isDragging = true; // Prevent layoutAll during drag
                    document.body.classList.add('jp-sidebar-dragging');
                    startX = e.clientX;
                    startWidth = this._getWidth(side);
                    startTransitionSidebar = sidebarEl.style.transition;
                    startTransitionSeparator = separatorEl.style.transition;

                    // Capture base edge offset from current open position (sticky-aware)
                    baseEdgeOffset = side === 'left'
                        ? (parseInt(sidebarEl.style.left, 10) || 0)
                        : (parseInt(sidebarEl.style.right, 10) || 0);

                    document.body.style.userSelect = 'none';
                    document.body.style.cursor = 'ew-resize';

                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('mouseup', handleMouseUp);
                    e.preventDefault();
                    e.stopPropagation();
                });

                // Start open timer when hovering over separator or hover zone (only when closed)
                const startOpenTimer = () => {
                    if (isDragging) return;
                    const isOpen = sidebarEl.classList.contains('jp-sidebar-open');
                    if (isOpen) return; // Already open, nothing to do

                    clearAllTimers();
                    openTimer = setTimeout(() => {
                        this.open(side);
                        openTimer = null;
                    }, OPEN_DELAY);
                };

                separatorEl.addEventListener('mouseenter', startOpenTimer);
                hoverZone.addEventListener('mouseenter', startOpenTimer);

                // Cancel open timer if mouse leaves before delay expires (only when closed)
                const cancelOpenTimer = () => {
                    if (openTimer) {
                        clearTimeout(openTimer);
                        openTimer = null;
                    }
                };

                separatorEl.addEventListener('mouseleave', cancelOpenTimer);
                hoverZone.addEventListener('mouseleave', cancelOpenTimer);

                // When sidebar is open: sidebar, separator, and hover zone act as ONE unit
                // Start close timer only when mouse leaves ALL THREE
                const checkAndStartCloseTimer = (e) => {
                    if (isDragging) return;
                    const isOpen = sidebarEl.classList.contains('jp-sidebar-open');
                    if (!isOpen) return; // Only matters when sidebar is open

                    const relatedTarget = e.relatedTarget;

                    // Check if mouse is moving to one of the three elements
                    const isGoingToSidebar = relatedTarget === sidebarEl || sidebarEl.contains(relatedTarget);
                    const isGoingToSeparator = relatedTarget === separatorEl || separatorEl.contains(relatedTarget);
                    const isGoingToHoverZone = relatedTarget === hoverZone || hoverZone.contains(relatedTarget);

                    if (isGoingToSidebar || isGoingToSeparator || isGoingToHoverZone) {
                        // Mouse is still within the sidebar area, don't start close timer
                        clearAllTimers();
                        return;
                    }

                    // Mouse has left the entire sidebar area, start close timer
                    clearAllTimers();
                    closeTimer = setTimeout(() => {
                        this.close(side);
                        closeTimer = null;
                    }, CLOSE_DELAY);
                };

                sidebarEl.addEventListener('mouseleave', checkAndStartCloseTimer);
                separatorEl.addEventListener('mouseleave', checkAndStartCloseTimer);
                hoverZone.addEventListener('mouseleave', checkAndStartCloseTimer);

                // Cancel close timer when mouse re-enters any of the three elements
                const cancelCloseTimer = () => {
                    const isOpen = sidebarEl.classList.contains('jp-sidebar-open');
                    if (isOpen) {
                        clearAllTimers();
                    }
                };

                sidebarEl.addEventListener('mouseenter', cancelCloseTimer);
                separatorEl.addEventListener('mouseenter', cancelCloseTimer);
                hoverZone.addEventListener('mouseenter', cancelCloseTimer);

                // Note: Link click and outside click are handled by TD-3 (autoCloseOnClick: true)
            },

            _bindControls(side) {
                const separatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                if (!separatorEl) return;

                const cfg = this._config.sidebar[side];
                // Skip all controls binding when mode is 'always' (separator/toggle are hidden)
                if (cfg?.mode === 'always') {
                    return;
                }

                // W-123: Handle hover mode (skip toggle button and drag binding)
                if (cfg?.mode === 'hover' && !this._isMobile) {
                    this._initHoverMode(side);
                    return;
                }

                // Track if drag occurred to prevent click handler from firing
                let dragOccurred = false;
                let isDragging = false;
                let startX = 0;
                let startWidth = 0;

                // Toggle on double-click only (per spec, only if no drag occurred)
                separatorEl.addEventListener('dblclick', (e) => {
                    if (!dragOccurred) {
                        this.toggle(side);
                    }
                    dragOccurred = false;
                });

                const toggleBtn = separatorEl.querySelector('.jp-sidebar-toggle');
                if (toggleBtn) {
                    toggleBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.toggle(side);
                    });
                }

                // Drag to resize - only move separator during drag
                const handleMouseMove = (e) => {
                    if (!isDragging) return;

                    const paddingH = this._basePaddingH;
                    const delta = side === 'left'
                        ? e.clientX - startX
                        : startX - e.clientX;

                    // Mark that drag occurred if mouse moved more than 3px
                    if (Math.abs(delta) > 3) {
                        dragOccurred = true;
                    }

                    // Calculate new separator position (clamped to valid width range)
                    const newWidth = Math.max(120, Math.min(600, startWidth + delta));
                    const newSeparatorPos = paddingH + newWidth - 4;

                    // ONLY move the separator during drag, nothing else
                    const currentSeparatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);
                    if (currentSeparatorEl) {
                        currentSeparatorEl.style.transition = 'none';
                        if (side === 'left') {
                            currentSeparatorEl.style.left = `${newSeparatorPos}px`;
                        } else {
                            currentSeparatorEl.style.right = `${newSeparatorPos}px`;
                        }
                    }
                };

                const handleMouseUp = () => {
                    if (!isDragging) return;
                    isDragging = false;
                    this._isDragging = false; // Allow layoutAll again

                    // Remove user-select prevention
                    document.body.style.userSelect = '';
                    document.body.style.cursor = '';
                    document.body.classList.remove('jp-sidebar-dragging');

                    const main = this._main || document.querySelector('.jp-main');
                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    const currentSeparatorEl = document.querySelector(`.jp-sidebar-separator-${side}`);

                    if (!main || !sidebarEl || !currentSeparatorEl) {
                        document.removeEventListener('mousemove', handleMouseMove);
                        document.removeEventListener('mouseup', handleMouseUp);
                        return;
                    }

                    // Calculate final width from separator position using base padding
                    const paddingH = this._basePaddingH;
                    let finalWidth;
                    if (side === 'left') {
                        const separatorLeft = parseInt(currentSeparatorEl.style.left, 10);
                        if (!isNaN(separatorLeft)) {
                            finalWidth = Math.max(120, Math.min(600, separatorLeft - paddingH + 4));
                        } else {
                            finalWidth = startWidth; // fallback
                        }
                    } else {
                        const separatorRight = parseInt(currentSeparatorEl.style.right, 10);
                        if (!isNaN(separatorRight)) {
                            finalWidth = Math.max(120, Math.min(600, separatorRight - paddingH + 4));
                        } else {
                            finalWidth = startWidth; // fallback
                        }
                    }

                    // Save final width
                    localStorage.setItem(`jpulse-sidebar-${side}-width`, finalWidth.toString());

                    // Re-enable transitions
                    currentSeparatorEl.style.transition = '';

                    // Apply final layout (this will update sidebar width and main padding properly)
                    this._layoutSide(main, side, 'open');

                    document.removeEventListener('mousemove', handleMouseMove);
                    document.removeEventListener('mouseup', handleMouseUp);
                };

                separatorEl.addEventListener('mousedown', (e) => {
                    const sidebarEl = document.getElementById(`jp-sidebar-${side}`);
                    if (!sidebarEl || !sidebarEl.classList.contains('jp-sidebar-open')) return;

                    // Don't start drag if clicking on toggle button
                    if (e.target.closest('.jp-sidebar-toggle')) return;

                    isDragging = true;
                    this._isDragging = true; // Prevent layoutAll during drag
                    document.body.classList.add('jp-sidebar-dragging');
                    dragOccurred = false;
                    startX = e.clientX;
                    startWidth = sidebarEl.offsetWidth;

                    // Prevent text selection during drag
                    document.body.style.userSelect = 'none';
                    document.body.style.cursor = 'ew-resize';

                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('mouseup', handleMouseUp);
                    e.preventDefault();
                    e.stopPropagation();
                });
            },

            _observeMain(main) {
                if (this._resizeObserver) {
                    this._resizeObserver.disconnect();
                    this._resizeObserver = null;
                }
                if (main) {
                    this._resizeObserver = new ResizeObserver(() => this.layoutAll());
                    this._resizeObserver.observe(main);
                    this._main = main;
                    this._captureBasePadding(main);
                }
            },

            _markMounted() {
                // no-op after cleanup
            },

            _enableTransitions() {
                // transitions always on in CSS
            },

            _observeMainReplacement() {
                if (this._mutationObserver) {
                    this._mutationObserver.disconnect();
                }
                this._mutationObserver = new MutationObserver(() => {
                    const current = document.querySelector('.jp-main');
                    if (current && current !== this._main) {
                        this._observeMain(current);
                        this.layoutAll();
                    }
                });
                this._mutationObserver.observe(document.body, { childList: true, subtree: true });
            },

            init(config) {
                if (this._initialized) return;
                this._initialized = true;

                // Normalize config structure: ensure sidebar.left and sidebar.right exist
                this._config = {
                    sidebar: {
                        left: config?.left || {},
                        right: config?.right || {},
                        mobile: config?.mobile || { breakpoint: 768, swipeEnabled: true }
                    }
                };

                const main = document.querySelector('.jp-main');
                if (!main) {
                    console.warn('- jPulse.UI.sidebars: .jp-main not found');
                    return;
                }

                // Initialize mobile detection
                this._initMobile();

                // Reset flags for new page load
                this._preferredStateApplied = { left: false, right: false };
                this._userManuallyToggledAfterPreference = { left: false, right: false };
                this._toastShownForPage = false;

                this._captureBasePadding(main);
                this._observeMain(main);
                this._observeMainReplacement();
                this._stickyViewportOffsetsCache = null;

                // Prevent initial "closed -> open" animation on page load.
                // Apply initial layout with transitions disabled, then restore transitions next frame.
                const _initialTransitionState = [];
                const _disableTransitions = (el) => {
                    if (!el) return;
                    _initialTransitionState.push({ el, transition: el.style.transition });
                    el.style.transition = 'none';
                };
                _disableTransitions(main);
                ['left', 'right'].forEach(side => {
                    _disableTransitions(document.getElementById(`jp-sidebar-${side}`));
                    _disableTransitions(document.querySelector(`.jp-sidebar-separator-${side}`));
                });

                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;
                    this._bindControls(side);
                });

                // First-class component-aware empty detection and dynamic availability
                this._initEmptyStateObservers();
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;
                    this.refreshEmptyState(side);
                });

                // FIX: For sticky sidebars (hover/overlay mode), set initial closed position
                // This ensures animations start/end at the correct edge on first interaction
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;

                    // Check if sidebar will use sticky positioning
                    if (cfg.mode === 'hover' || (cfg.mode === 'toggle' && cfg.behavior === 'overlay')) {
                        // Set initial closed position (before any state restoration)
                        this._layoutSide(main, side, 'closed');
                    }
                });

                // Step 1: Check for state restoration from previous page
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;

                    const prevPageHadPreference = sessionStorage.getItem(`jpulse-sidebar-${side}-page-has-preference`) === 'true';

                    if (prevPageHadPreference) {
                        const savedState = sessionStorage.getItem(`jpulse-sidebar-${side}-saved-before-preference`);

                        // Only restore if current page hasn't set a preference yet
                        if (!this._preferredStates[side] && savedState) {
                            const allowProgrammatic = this.getUserPreference('jpulse-allow-programmatic-toggle') !== false;
                            if (allowProgrammatic) {
                                // Force 'open' when mode is 'always', ignoring saved state
                                const restoreState = (cfg.mode === 'always') ? 'open' : savedState;
                                this._layoutSide(main, side, restoreState);
                                sessionStorage.setItem(`jpulse-sidebar-${side}-state`, restoreState);
                            }
                        }

                        // Clear sessionStorage flags
                        sessionStorage.removeItem(`jpulse-sidebar-${side}-page-has-preference`);
                        sessionStorage.removeItem(`jpulse-sidebar-${side}-saved-before-preference`);
                    }
                });

                // Step 2: Apply initial state (localStorage > config initState > default)
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;

                    // Only apply if no preferred state was set (preferred states will be applied in Step 3)
                    if (!this._preferredStates[side]) {
                        const stored = sessionStorage.getItem(`jpulse-sidebar-${side}-state`);
                        // Force 'open' when mode is 'always', ignoring stored state
                        const initState = (cfg.mode === 'always') ? 'open' : (stored || cfg.initState || 'closed');
                        this._layoutSide(main, side, initState);
                    }
                });

                // Step 3: Apply preferred states (if any were set before DOM ready)
                ['left', 'right'].forEach(side => {
                    const cfg = this._config.sidebar[side];
                    if (!cfg || !cfg.enabled) return;

                    if (this._preferredStates[side] && !this._preferredStateApplied[side]) {
                        const allowProgrammatic = this.getUserPreference('jpulse-allow-programmatic-toggle') !== false;
                        if (allowProgrammatic) {
                            if (this._preferredStates[side] === 'open') {
                                this.open(side);
                            } else {
                                this.close(side);
                            }
                            this._preferredStateApplied[side] = true;
                        } else {
                            this._showProgrammaticToggleDisabledToast(side, this._preferredStates[side]);
                        }
                    }
                });

                // Ensure .jp-main padding/classes match the combined sidebar state
                this._updateMainLayout(main);

                // Restore transitions after initial layout
                requestAnimationFrame(() => {
                    _initialTransitionState.forEach(item => {
                        item.el.style.transition = item.transition || '';
                    });
                });

                window.addEventListener('resize', () => {
                    this.layoutAll();

                    // Update hover zones in sticky mode (fixed positioning requires viewport-relative recalculation)
                    const main = this._main || document.querySelector('.jp-main');
                    if (!main) return;

                    ['left', 'right'].forEach(side => {
                        if (this._shouldUseSticky(side)) {
                            const hoverZone = document.querySelector(`.jp-sidebar-hover-zone[data-sidebar="${side}"].jp-sidebar-hover-zone-sticky`);
                            if (hoverZone) {
                                const mainRect = main.getBoundingClientRect();
                                const HOVER_MARGIN = 20;  // Must match _initHoverMode value

                                if (side === 'left') {
                                    hoverZone.style.left = `${mainRect.left - HOVER_MARGIN}px`;
                                } else {
                                    hoverZone.style.right = `${window.innerWidth - mainRect.right - HOVER_MARGIN}px`;
                                }
                            }
                        }
                    });
                });
            }
        }
    },

    // ========================================
    // jPulse.schemaForm - Schema-driven form helpers (W-189)
    // ========================================

    schemaForm: {
        _handlers: new Map(),
        _showWhenHandlers: new WeakMap(),

        /**
         * Register a named handler for use in schema field props that accept
         * a registry-name string (e.g. fieldDef.loadOptions, fieldDef.onInit
         * in plugin.json). Throws if the name is already registered;
         * call unregister() first to override.
         * @param {string} name - Registry name (e.g. 'myplugin.loadRegions')
         * @param {Function} fn - Handler function
         */
        register: (name, fn) => {
            if (typeof name !== 'string' || !name) {
                throw new Error('jPulse.schemaForm.register: name must be a non-empty string');
            }
            if (typeof fn !== 'function') {
                throw new Error('jPulse.schemaForm.register: fn must be a function');
            }
            if (jPulse.schemaForm._handlers.has(name)) {
                throw new Error('jPulse.schemaForm.register: handler already registered: ' + name);
            }
            jPulse.schemaForm._handlers.set(name, fn);
        },

        /**
         * Remove a registered handler. Idempotent.
         * @param {string} name - Registry name
         */
        unregister: (name) => {
            jPulse.schemaForm._handlers.delete(name);
        },

        /**
         * Resolve a name to a function: registry first, then window[name]
         * (back-compat with existing data-callback / data-action pattern),
         * else null. Supports dotted paths on window (e.g. 'mySite.foo').
         * @param {string} name - Registry name
         * @returns {Function|null}
         */
        resolve: (name) => {
            if (typeof name !== 'string' || !name) return null;
            const registered = jPulse.schemaForm._handlers.get(name);
            if (typeof registered === 'function') return registered;
            const parts = name.split('.');
            let cur = window;
            for (const p of parts) {
                if (cur == null) return null;
                cur = cur[p];
            }
            return typeof cur === 'function' ? cur : null;
        },

        /**
         * Resolve a function-or-name reference to a function. Used by
         * loadOptions / onInit which accept either form.
         * @param {Function|string} refOrName - Function or registry name
         * @returns {Function|null}
         */
        _resolveHandler: (refOrName) => {
            if (typeof refOrName === 'function') return refOrName;
            if (typeof refOrName === 'string' && refOrName) {
                const fn = jPulse.schemaForm.resolve(refOrName);
                if (!fn) {
                    console.warn('- jPulse.schemaForm: handler not found: ' + refOrName);
                }
                return fn;
            }
            return null;
        },

        /**
         * Resolve a `type: "custom"` field's `renderer` reference to a function (W-194).
         * Per the documented contract (docs/plugins/creating-plugins.md), dotted string names
         * resolve against `window.jPulse.plugins.*` first (e.g. `"myPlugin.renderFoo"` →
         * `window.jPulse.plugins.myPlugin.renderFoo`), falling back to a registry name
         * (`jPulse.schemaForm.register(name, fn)`) or a bare `window.*` dotted path for
         * back-compat. Does not warn on failure; caller logs with field-specific context.
         * @param {Function|string} refOrName - Function, or dotted name / registry key
         * @returns {Function|null}
         */
        _resolveCustomRenderer: (refOrName) => {
            if (typeof refOrName === 'function') return refOrName;
            if (typeof refOrName !== 'string' || !refOrName) return null;
            const viaPlugins = jPulse.schemaForm.resolve('jPulse.plugins.' + refOrName);
            if (viaPlugins) return viaPlugins;
            return jPulse.schemaForm.resolve(refOrName);
        },

        /**
         * Replace <option>s of a <select> with a resolved options array. Thin
         * public wrapper around the renderer's internal helper.
         * @param {Element} fieldEl - <select> element
         * @param {Array} options - Array of {value, label} entries
         * @param {*} currentValue - Current scalar or array value
         */
        applyOptions: (fieldEl, options, currentValue) => {
            jPulse.UI.tabs._applyLoadedOptions(fieldEl, null, options, currentValue);
        },

        /**
         * Toggle the loading visual on a .jp-schema-field wrapper.
         * @param {Element} wrapEl - Wrapper element
         * @param {boolean} on - true = show loading
         */
        setLoading: (wrapEl, on) => {
            jPulse.UI.tabs._setFieldLoading(wrapEl, on);
        },

        /**
         * Set an inline error message on a .jp-schema-field wrapper.
         * @param {Element} wrapEl - Wrapper element
         * @param {string} message - Error message
         */
        setError: (wrapEl, message) => {
            jPulse.UI.tabs._setFieldError(wrapEl, message);
        },

        /**
         * Read the visible value of a form field by its data-path. Handles SELECT
         * (single + multiple), checkbox (single + group), radio, and other inputs.
         * @param {Element} formEl - Form root containing fields
         * @param {string} fieldPath - Fully-qualified path (e.g. 'general.fit')
         * @returns {string|Array|boolean} Field value
         */
        _getFormFieldValue: (formEl, fieldPath) => {
            if (!formEl) return '';
            const safe = fieldPath.replace(/"/g, '\\"');
            const el = formEl.querySelector('[data-path="' + safe + '"]');
            if (!el) return '';
            if (el.tagName === 'SELECT') {
                if (el.multiple) {
                    return Array.from(el.selectedOptions).map((o) => o.value);
                }
                return el.value;
            }
            if (el.type === 'checkbox') {
                const nm = el.getAttribute('name');
                if (nm && nm.endsWith('[]')) {
                    const safeNm = nm.replace(/"/g, '\\"');
                    return Array.from(formEl.querySelectorAll('input[type="checkbox"][name="' + safeNm + '"]'))
                        .filter((cb) => cb.checked).map((cb) => cb.value);
                }
                return el.checked;
            }
            if (el.type === 'radio') {
                const nm = el.getAttribute('name');
                if (!nm) return '';
                const safeNm = nm.replace(/"/g, '\\"');
                const checked = formEl.querySelector('input[type="radio"][name="' + safeNm + '"]:checked');
                return checked ? checked.value : '';
            }
            return el.value;
        },

        /**
         * Recursively collect all field paths referenced in a showWhen condition tree.
         * @param {Object} condition - showWhen condition tree
         * @returns {Set<string>} Set of field paths
         */
        _collectShowWhenDeps: (condition) => {
            const deps = new Set();
            const walk = (cond) => {
                if (!cond || typeof cond !== 'object') return;
                if (Array.isArray(cond.all)) cond.all.forEach(walk);
                else if (Array.isArray(cond.any)) cond.any.forEach(walk);
                else if (typeof cond.field === 'string' && cond.field) deps.add(cond.field);
            };
            walk(condition);
            return deps;
        },

        /**
         * Evaluate a showWhen condition against the current form values.
         * Supports `equals` / `notEquals` (scalar or array) leaves, and `all` / `any`
         * compound conditions.
         * @param {Object} condition - Condition tree (paths fully qualified)
         * @param {Element} formEl - Form root
         * @returns {boolean} true if the condition is satisfied (field is visible)
         */
        evalShowWhen: (condition, formEl) => {
            if (!condition || typeof condition !== 'object') return true;
            if (Array.isArray(condition.all)) {
                return condition.all.every((c) => jPulse.schemaForm.evalShowWhen(c, formEl));
            }
            if (Array.isArray(condition.any)) {
                return condition.any.some((c) => jPulse.schemaForm.evalShowWhen(c, formEl));
            }
            if (typeof condition.field !== 'string' || !condition.field) return true;
            const value = jPulse.schemaForm._getFormFieldValue(formEl, condition.field);
            const matches = (target) => {
                if (Array.isArray(value)) return value.some((v) => v === target || String(v) === String(target));
                return value === target || (value !== undefined && value !== null && String(value) === String(target));
            };
            if (Array.isArray(condition.equals)) return condition.equals.some(matches);
            if (condition.equals !== undefined) return matches(condition.equals);
            if (Array.isArray(condition.notEquals)) return condition.notEquals.every((t) => !matches(t));
            if (condition.notEquals !== undefined) return !matches(condition.notEquals);
            return true;
        },

        /**
         * Toggle the visibility of a .jp-schema-field wrapper. When hidden, contained
         * inputs/selects/textareas have their `required` attribute temporarily removed
         * (cached on data-jp-required-cache) so native form validation skips them.
         * @param {Element} wrapEl - Wrapper element
         * @param {boolean} visible - true = show, false = hide
         */
        _setFieldVisibility: (wrapEl, visible) => {
            if (!wrapEl) return;
            wrapEl.classList.toggle('jp-schema-field-hidden', !visible);
            const ctrls = wrapEl.querySelectorAll('input, select, textarea');
            ctrls.forEach((c) => {
                if (visible) {
                    if (c.dataset.jpRequiredCache === '1') {
                        c.required = true;
                        delete c.dataset.jpRequiredCache;
                    }
                } else {
                    if (c.required) {
                        c.required = false;
                        c.dataset.jpRequiredCache = '1';
                    }
                }
            });
        },

        /**
         * Public alias for the schema-form post-render pipeline. Walks `schema.data`
         * to find every field with `loadOptions` and / or `onInit`, runs them in parallel
         * via `Promise.allSettled`, then initializes deferred jpSelect / jpCombo widgets.
         * After all fields settle, runs the showWhen setup pass.
         *
         * Use this when rendering schema-form fields outside of `renderTabsAndPanelsFromSchema`
         * (e.g. plugin-config single-block case): call this AFTER `setFormData` and `initAll`.
         * Returns a Promise that resolves when post-render is complete.
         * @param {Element} formEl - Form root element containing the rendered fields
         * @param {Object} schema - Resolved schema (with schema.data)
         * @param {Object} data - Block data (e.g. { general: { foo: 'bar' } })
         * @returns {Promise<void>}
         */
        runPostRender: (formEl, schema, data) => {
            return jPulse.UI.tabs._runSchemaPostRender(formEl, schema, data || {});
        },

        /**
         * Convert a flat plugin.json `configSchema` array into the unified block-structure
         * schema + matching block-keyed data object that `renderTabsAndPanelsFromSchema`
         * (and `_renderSchemaBlockFields`) consume. Groups fields by `field.tab` (defaults
         * to 'General' when absent), normalizes legacy field types via the W-189
         * normalization table (e.g. `{ type: 'select' }` → `{ type: 'string', inputType: 'select' }`),
         * and threads current values into the matching block-keyed data shape.
         *
         * Normalization table (legacy plugin.json `type` → unified `(type, inputType)`):
         *   text/password/email/url/tel/textarea/select/radio/jpSelect/jpCombo → string + inputType
         *   number → number (no inputType)
         *   boolean / checkbox → boolean (no inputType)
         *   multiselect → array + inputType:multiselect (alias rewritten to jpSelect+multiple by renderer)
         *   checkbox-group / checkboxGroup → array + inputType:checkboxGroup
         *   tagInput → array + inputType:tagInput
         *   help / separator → inputType only (no data type, non-field)
         *   slider → number + inputType:slider
         *   hidden → SKIPPED (not rendered)
         *
         * @param {Array<Object>} configSchema - Flat array of plugin.json field defs
         * @param {Object} currentValues - Flat key/value map (e.g. { apiKey: '…', timeout: 30 })
         * @returns {{ schema: Object, data: Object }} Schema with `.data` blocks, and matching block-keyed data
         */
        pluginSchemaToBlocks: (configSchema, currentValues) => {
            const blocks = {};
            const data = {};
            const tabFirstSeenOrder = new Map();
            let nextOrder = 0;
            let nonFieldIndex = 0;
            const values = currentValues || {};
            (configSchema || []).forEach((field) => {
                if (!field || typeof field !== 'object') return;
                if (field.type === 'hidden') return;
                const tabLabel = field.tab || 'General';
                if (!tabFirstSeenOrder.has(tabLabel)) tabFirstSeenOrder.set(tabLabel, nextOrder++);
                const blockKey = (tabLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '')) || 'general';
                if (!blocks[blockKey]) {
                    blocks[blockKey] = { _meta: { tabLabel, order: tabFirstSeenOrder.get(tabLabel) } };
                    data[blockKey] = {};
                }
                // Bug fix: display-only fields (help/separator) carry no `id` since they have no
                // value — assign a synthetic, non-colliding key so they still reach the block
                // (and render) instead of being silently dropped. _walkSchemaFields already
                // excludes inputType 'help'/'separator'/'button' from the 'data' context, so this
                // never affects getFormData/setFormData/save.
                const fieldKey = field.id || ('__field' + (nonFieldIndex++));
                const normalized = jPulse.schemaForm._normalizePluginFieldDef(field);
                blocks[blockKey][fieldKey] = normalized;
                if (field.id) {
                    if (Object.prototype.hasOwnProperty.call(values, fieldKey)) {
                        data[blockKey][fieldKey] = values[fieldKey];
                    } else if (normalized.default !== undefined) {
                        data[blockKey][fieldKey] = normalized.default;
                    }
                }
            });
            return { schema: { data: blocks }, data };
        },

        /**
         * Normalize a legacy plugin.json field definition to the unified
         * `(type, inputType, …)` shape consumed by `_renderSchemaBlockFields`. See
         * `pluginSchemaToBlocks` for the normalization table.
         * @param {Object} field - Plugin.json field def (with `type`, `id`, `tab`, etc.)
         * @returns {Object} Normalized fieldDef (no `id`, no `tab`)
         */
        _normalizePluginFieldDef: (field) => {
            const out = Object.assign({}, field);
            delete out.id;
            delete out.tab;
            const t = field.type || 'text';
            switch (t) {
                case 'text':
                case 'password':
                case 'email':
                case 'url':
                case 'tel':
                case 'textarea':
                case 'select':
                case 'radio':
                case 'segment':
                case 'jpSelect':
                case 'jpCombo':
                    out.type = 'string';
                    out.inputType = t;
                    break;
                case 'number':
                    out.type = 'number';
                    delete out.inputType;
                    break;
                case 'boolean':
                case 'checkbox':
                    out.type = 'boolean';
                    delete out.inputType;
                    break;
                case 'multiselect':
                    out.type = 'array';
                    out.inputType = 'multiselect';
                    break;
                case 'checkbox-group':
                case 'checkboxGroup':
                    out.type = 'array';
                    out.inputType = 'checkboxGroup';
                    break;
                case 'tagInput':
                    out.type = 'array';
                    out.inputType = 'tagInput';
                    break;
                case 'slider':
                    out.type = 'number';
                    out.inputType = 'slider';
                    break;
                case 'custom':
                    // W-194: escape hatch — value is opaque JSON, rendering is delegated
                    // entirely to the plugin-supplied `renderer` (resolved via
                    // jPulse.schemaForm.resolve). Framework treats the value as a black box.
                    out.type = 'custom';
                    out.inputType = 'custom';
                    break;
                case 'help':
                case 'separator':
                    delete out.type;
                    out.inputType = t;
                    break;
                default:
                    out.type = out.type || 'string';
                    if (!out.inputType) out.inputType = 'text';
                    break;
            }
            return out;
        },

        /**
         * Flatten a block-keyed values object back to a plugin's flat key/value shape.
         * Inverse of the data shape produced by `pluginSchemaToBlocks`.
         *   { connection: { apiKey: 'x' }, advanced: { timeout: 30 } }
         *     → { apiKey: 'x', timeout: 30 }
         * @param {Object} blockData - Block-keyed data
         * @returns {Object} Flat key/value map
         */
        flattenBlockValues: (blockData) => {
            const flat = {};
            if (!blockData || typeof blockData !== 'object') return flat;
            Object.values(blockData).forEach((blockValues) => {
                if (blockValues && typeof blockValues === 'object') {
                    Object.assign(flat, blockValues);
                }
            });
            return flat;
        },

        /**
         * Wire up showWhen evaluation for a form. Walks `[data-jp-show-when]`
         * wrappers, performs initial visibility evaluation, and installs delegated
         * `change` / `input` listeners that re-evaluate when watched fields change.
         * Idempotent: re-calling on the same root element replaces previous wiring.
         * @param {Element} formEl - Form root element
         */
        setupShowWhen: (formEl) => {
            if (!formEl) return;
            const old = jPulse.schemaForm._showWhenHandlers.get(formEl);
            if (old) {
                formEl.removeEventListener('change', old);
                formEl.removeEventListener('input', old);
                jPulse.schemaForm._showWhenHandlers.delete(formEl);
            }
            const wrappers = formEl.querySelectorAll('[data-jp-show-when]');
            if (!wrappers.length) return;
            const evaluators = [];
            const depMap = new Map();
            wrappers.forEach((wrapEl) => {
                let condition;
                try {
                    condition = JSON.parse(wrapEl.dataset.jpShowWhen);
                } catch (e) {
                    console.warn('- jPulse.schemaForm: invalid showWhen JSON on', wrapEl);
                    return;
                }
                const deps = jPulse.schemaForm._collectShowWhenDeps(condition);
                const evaluate = () => {
                    const visible = jPulse.schemaForm.evalShowWhen(condition, formEl);
                    jPulse.schemaForm._setFieldVisibility(wrapEl, visible);
                };
                evaluate();
                evaluators.push({ wrapEl, condition, deps, evaluate });
                deps.forEach((dep) => {
                    if (!depMap.has(dep)) depMap.set(dep, []);
                    depMap.get(dep).push(evaluate);
                });
            });
            const onChange = (e) => {
                const target = e.target;
                if (!target) return;
                let path = target.dataset && target.dataset.path;
                if (!path) {
                    const wrap = target.closest && target.closest('.jp-schema-field');
                    if (wrap) {
                        const dp = wrap.querySelector('[data-path]');
                        if (dp) path = dp.dataset.path;
                    }
                }
                if (!path) return;
                const evals = depMap.get(path);
                if (evals) evals.forEach((fn) => fn());
            };
            formEl.addEventListener('change', onChange);
            formEl.addEventListener('input', onChange);
            jPulse.schemaForm._showWhenHandlers.set(formEl, onChange);
        }
    },

    // ========================================
    // jPulse.clipboard - Clipboard Utility
    // ========================================

    clipboard: {
        /**
         * Copy text to clipboard with automatic fallback
         * @param {string} text - Text to copy
         * @returns {Promise<boolean>} Promise that resolves to true if successful
         */
        copy: function(text) {
            return new Promise((resolve) => {
                if (navigator.clipboard && window.isSecureContext) {
                    navigator.clipboard.writeText(text).then(() => {
                        resolve(true);
                    }).catch(() => {
                        // Fallback to legacy method
                        resolve(this._fallbackCopy(text));
                    });
                } else {
                    // Fallback for older browsers or non-HTTPS
                    resolve(this._fallbackCopy(text));
                }
            });
        },

        /**
         * Copy text from an element to clipboard
         * @param {HTMLElement} element - Element containing text to copy
         * @returns {Promise<boolean>} Promise that resolves to true if successful
         */
        copyFromElement: function(element) {
            const text = element.textContent || element.innerText || '';
            return this.copy(text);
        },

        /**
         * Fallback copy method for older browsers
         * @param {string} text - Text to copy
         * @returns {boolean} True if successful
         */
        _fallbackCopy: function(text) {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();

            try {
                const successful = document.execCommand('copy');
                document.body.removeChild(textArea);
                return successful;
            } catch (err) {
                console.error('- jPulse.UI.clipboard: Copy failed:', err);
                document.body.removeChild(textArea);
                return false;
            }
        }
    },

    // ============================================================
    // jPulse.ws: WebSocket utilities for real-time communication
    // ============================================================

    /**
     * Provides clean API for connecting to WebSocket namespaces with:
     * - Automatic reconnection with progressive backoff
     * - Bidirectional ping/pong
     * - Connection status tracking
     * - Standard message format
     * - Configurable client UUID storage (session/local/memory)
     *
     * Usage:
     *   // Configure UUID storage (optional, defaults to 'session')
     *   jPulse.ws.configure({ uuidStorage: 'session' }); // per-tab (default)
     *   jPulse.ws.configure({ uuidStorage: 'local' });   // persistent across sessions
     *   jPulse.ws.configure({ uuidStorage: 'memory' });  // per-page load only
     *
     *   // Connect to WebSocket namespace
     *   const ws = jPulse.ws.connect('/api/1/ws/my-app')
     *     .onMessage((msg) => { if (msg.success) console.log(msg.data); })
     *     .onStatusChange(status => console.log(status));
     *   ws.send({ type: 'action', data: {...} });
     *   // Request/response (W-208) — always resolves, never throws:
     *   const res = await ws.request({ type: 'get-data', data: { id: 1 } });
     *   if (res.success) { use(res.data); }
     */
    ws: {
        // Active connections registry
        _connections: new Map(),

        // Configuration
        _config: {
            reconnectBaseInterval: 5000,  // 5 seconds
            reconnectMaxInterval: 30000,  // 30 seconds max
            maxReconnectAttempts: 10,
            reconnectInterval: 5000,
            pingInterval: 30000,          // 30 seconds
            uuidStorage: 'session',       // 'session' | 'local' | 'memory'
            requestTimeoutMs: 30000,      // W-208: default for ws.request()
            maxQueueLength: 32,           // W-235: outbox cap while connecting / reconnecting
            maxQueueAgeMs: 10000          // W-235: drop queued payloads older than this at flush
        },

        // Memory storage for 'memory' mode
        _memoryUUID: null,

        /**
         * Configure WebSocket behavior
         * @param {Object} config - Configuration options
         * @param {string} config.uuidStorage - UUID storage type: 'session', 'local', or 'memory'
         */
        configure: function(config = {}) {
            this._config = { ...this._config, ...config };
        },

        /**
         * Generate UUID v4
         * @private
         */
        _generateUUID: function() {
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        },

        /**
         * Get or create client UUID based on configured storage type
         * @private
         */
        _getClientUUID: function() {
            const storageKey = 'jPulse.ws.clientUUID';
            let uuid;

            switch (this._config.uuidStorage) {
                case 'local':
                    // Persistent across browser sessions (original behavior)
                    uuid = localStorage.getItem(storageKey);
                    if (!uuid) {
                        uuid = this._generateUUID();
                        localStorage.setItem(storageKey, uuid);
                    }
                    break;

                case 'session':
                    // Per-tab, survives page reloads (recommended for multi-tab apps)
                    uuid = sessionStorage.getItem(storageKey);
                    if (!uuid) {
                        uuid = this._generateUUID();
                        sessionStorage.setItem(storageKey, uuid);
                    }
                    break;

                case 'memory':
                    // Per-page load, no persistence (useful for testing)
                    if (!this._memoryUUID) {
                        this._memoryUUID = this._generateUUID();
                    }
                    uuid = this._memoryUUID;
                    break;

                default:
                    console.warn(`- jPulse.ws: Unknown uuidStorage '${this._config.uuidStorage}', using 'session'`);
                    uuid = sessionStorage.getItem(storageKey);
                    if (!uuid) {
                        uuid = this._generateUUID();
                        sessionStorage.setItem(storageKey, uuid);
                    }
            }

            return uuid;
        },

        /**
         * Connect to WebSocket namespace
         * @param {string} path - Namespace path (e.g., '/api/1/ws/hello-emoji')
         * @param {Object} options - Connection options (optional)
         * @returns {Object} Connection handle with methods
         */
        connect: function(path, options = {}) {
            // Check if already connected
            if (this._connections.has(path)) {
                return this._connections.get(path).handle;
            }

            // Merge options with defaults
            const config = {
                ...this._config,
                ...options
            };

            // Get or create persistent client UUID
            const clientUUID = this._getClientUUID();

            // Create WebSocket connection with UUID query parameter
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const url = `${protocol}//${window.location.host}${path}?uuid=${encodeURIComponent(clientUUID)}`;

            const connection = {
                path,
                url,
                clientUUID,
                ws: null,
                config,
                status: 'connecting',
                reconnectAttempts: 0,
                messageCallbacks: [],
                statusCallbacks: [],
                reconnectTimer: null,
                pingTimer: null,
                shouldReconnect: true,
                uuid: clientUUID, // Store UUID directly on connection object
                // W-208: effective limits from server welcome; pending client→server requests
                limits: null,
                pendingRequests: new Map(),
                // W-235: payloads accepted while connecting / reconnecting
                outbox: []
            };

            // Add getConnection method to the connection object
            connection.getConnection = function() {
                return { uuid: this.uuid };
            };

            /**
             * Resolve all outstanding requests with an error envelope (W-208).
             * @private
             */
            const settlePending = (error, code) => {
                connection.pendingRequests.forEach((pending, requestId) => {
                    clearTimeout(pending.timer);
                    pending.resolve({
                        success: false,
                        error,
                        code,
                        requestId
                    });
                });
                connection.pendingRequests.clear();
            };

            /**
             * Byte length of a payload about to be sent (W-208 size pre-check).
             * @private
             */
            const payloadByteLength = (data) => {
                try {
                    return new TextEncoder().encode(JSON.stringify(data)).length;
                } catch (e) {
                    return 0;
                }
            };

            const queueLengthCap = () => {
                const n = Number(connection.config.maxQueueLength);
                return Number.isFinite(n) && n > 0 ? n : 32;
            };

            const queueAgeCapMs = () => {
                const n = Number(connection.config.maxQueueAgeMs);
                return Number.isFinite(n) && n >= 0 ? n : 10000;
            };

            const socketIsOpen = () => {
                return !!(connection.ws && connection.ws.readyState === WebSocket.OPEN);
            };

            const canQueue = () => {
                return connection.shouldReconnect
                    && (connection.status === 'connecting' || connection.status === 'reconnecting');
            };

            const oversize = (data) => {
                const maxSize = connection.limits?.maxSize;
                if (typeof maxSize !== 'number') {
                    return null;
                }
                const size = payloadByteLength(data);
                if (size > maxSize) {
                    return { size, maxSize };
                }
                return null;
            };

            const rejectOutboxEntry = (entry, error, code) => {
                if (!entry || typeof entry.rejectQueued !== 'function') {
                    return;
                }
                entry.rejectQueued(error, code);
            };

            const dropOldestQueued = () => {
                const dropped = connection.outbox.shift();
                if (!connection._queueLengthWarned) {
                    console.warn('- jPulse.ws: Outbox full, dropping oldest queued message');
                    connection._queueLengthWarned = true;
                }
                rejectOutboxEntry(dropped, 'Connection not open', 'NOT_CONNECTED');
            };

            const enqueue = (entry) => {
                const cap = queueLengthCap();
                while (connection.outbox.length >= cap) {
                    dropOldestQueued();
                }
                connection.outbox.push(entry);
                return true;
            };

            const clearOutbox = (error, code) => {
                const items = connection.outbox.splice(0);
                items.forEach((entry) => {
                    rejectOutboxEntry(entry, error, code);
                });
            };

            const writeOpen = (data) => {
                const tooBig = oversize(data);
                if (tooBig) {
                    console.warn(`- jPulse.ws: Message too large: ${tooBig.size} > ${tooBig.maxSize}`);
                    return false;
                }
                connection.ws.send(JSON.stringify(data));
                return true;
            };

            const flushOutbox = () => {
                if (!socketIsOpen()) {
                    return;
                }
                const now = Date.now();
                const maxAge = queueAgeCapMs();
                const items = connection.outbox.splice(0);
                items.forEach((entry) => {
                    if (now - entry.enqueuedAt > maxAge) {
                        if (!connection._queueAgeWarned) {
                            console.warn('- jPulse.ws: Dropping queued message older than maxQueueAgeMs');
                            connection._queueAgeWarned = true;
                        }
                        rejectOutboxEntry(entry, 'Connection not open', 'NOT_CONNECTED');
                        return;
                    }
                    if (typeof entry.sendNow === 'function') {
                        entry.sendNow();
                        return;
                    }
                    writeOpen(entry.data);
                });
            };

            connection._flushOutbox = flushOutbox;
            connection._clearOutbox = clearOutbox;

            // Create connection handle (public API)
            connection.handle = {
                /**
                 * Send message to server
                 * @param {Object} data - Data to send
                 * @returns {boolean} True if accepted (written or queued), false if refused
                 */
                send: (data) => {
                    if (socketIsOpen()) {
                        return writeOpen(data);
                    }
                    if (canQueue()) {
                        const tooBig = oversize(data);
                        if (tooBig) {
                            console.warn(`- jPulse.ws: Message too large: ${tooBig.size} > ${tooBig.maxSize}`);
                            return false;
                        }
                        enqueue({
                            kind: 'send',
                            data,
                            enqueuedAt: Date.now()
                        });
                        return true;
                    }
                    console.warn('- jPulse.ws: Cannot send, connection not open');
                    return false;
                },

                /**
                 * Send a request and await the matching reply (W-208).
                 * Always resolves (never rejects) with `{ success, data?, error?, code?, details?, requestId? }`.
                 * @param {Object} data - Payload to send (requestId is attached automatically)
                 * @param {Object} [options] - { timeoutMs? }
                 * @returns {Promise<Object>}
                 */
                request: (data, options = {}) => {
                    const timeoutMs = options.timeoutMs ?? connection.config.requestTimeoutMs ?? 30000;
                    const requestId = jPulse.ws._generateUUID();
                    const payload = { ...data, requestId };
                    const tooBig = oversize(payload);
                    if (tooBig) {
                        return Promise.resolve({
                            success: false,
                            error: `Message too large: ${tooBig.size} > ${tooBig.maxSize}`,
                            code: 'MESSAGE_TOO_LARGE',
                            details: { size: tooBig.size, limit: tooBig.maxSize },
                            requestId
                        });
                    }
                    if (!socketIsOpen() && !canQueue()) {
                        return Promise.resolve({
                            success: false,
                            error: 'Connection not open',
                            code: 'NOT_CONNECTED',
                            requestId
                        });
                    }
                    return new Promise((resolve) => {
                        let settled = false;
                        let timer = null;
                        const finish = (result) => {
                            if (settled) {
                                return;
                            }
                            settled = true;
                            if (timer) {
                                clearTimeout(timer);
                            }
                            connection.pendingRequests.delete(requestId);
                            connection.outbox = connection.outbox.filter((row) => row.requestId !== requestId);
                            resolve(result);
                        };
                        timer = setTimeout(() => {
                            finish({
                                success: false,
                                error: 'Request timed out',
                                code: 'REQUEST_TIMEOUT',
                                requestId
                            });
                        }, timeoutMs);
                        const sendNow = () => {
                            if (settled) {
                                return;
                            }
                            connection.pendingRequests.set(requestId, {
                                resolve: finish,
                                timer
                            });
                            try {
                                connection.ws.send(JSON.stringify(payload));
                            } catch (err) {
                                finish({
                                    success: false,
                                    error: err.message || 'Send failed',
                                    code: 'NOT_CONNECTED',
                                    requestId
                                });
                            }
                        };
                        if (socketIsOpen()) {
                            sendNow();
                            return;
                        }
                        enqueue({
                            kind: 'request',
                            data: payload,
                            requestId,
                            enqueuedAt: Date.now(),
                            sendNow,
                            rejectQueued: (error, code) => {
                                finish({
                                    success: false,
                                    error,
                                    code,
                                    requestId
                                });
                            }
                        });
                    });
                },

                /**
                 * Reply to a server-initiated request (W-208).
                 * @param {Object} message - The inbound wire message that carried requestId
                 * @param {Object} data - Reply payload
                 * @returns {boolean}
                 */
                reply: (message, data) => {
                    if (!message?.requestId) {
                        console.warn('- jPulse.ws: reply() requires message.requestId');
                        return false;
                    }
                    return connection.handle.send({ ...data, requestId: message.requestId });
                },

                /**
                 * Reply with an error to a server-initiated request (W-208).
                 * @param {Object} message - The inbound wire message that carried requestId
                 * @param {string} error - Error message
                 * @param {string|number} [code='ERROR']
                 * @returns {boolean}
                 */
                replyError: (message, error, code = 'ERROR') => {
                    if (!message?.requestId) {
                        console.warn('- jPulse.ws: replyError() requires message.requestId');
                        return false;
                    }
                    return connection.handle.send({
                        success: false,
                        error,
                        code,
                        requestId: message.requestId
                    });
                },

                /**
                 * Effective message limits from the server welcome (W-208), or null before connect.
                 * @returns {{ maxSize: number, interval: number, maxMessages: number }|null}
                 */
                getLimits: () => connection.limits,

                /**
                 * Register message handler
                 * @param {Function} callback - Handler function(data)
                 * @returns {Object} Connection handle for chaining
                 */
                onMessage: (callback) => {
                    connection.messageCallbacks.push(callback);
                    return connection.handle;
                },

                /**
                 * Register status change handler
                 * @param {Function} callback - Handler function(status)
                 * @returns {Object} Connection handle for chaining
                 */
                onStatusChange: (callback) => {
                    connection.statusCallbacks.push(callback);
                    return connection.handle;
                },

                /**
                 * Get current connection status
                 * @returns {string} 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'auth-required'
                 */
                getStatus: () => {
                    return connection.status;
                },

                /**
                 * Disconnect and prevent auto-reconnect
                 */
                disconnect: () => {
                    connection.shouldReconnect = false;
                    if (connection.reconnectTimer) {
                        clearTimeout(connection.reconnectTimer);
                    }
                    if (connection.pingTimer) {
                        clearInterval(connection.pingTimer);
                    }
                    settlePending('Connection closed', 'CONNECTION_LOST');
                    clearOutbox('Connection closed', 'CONNECTION_LOST');
                    if (connection.ws) {
                        connection.ws.close();
                    }
                    jPulse.ws._connections.delete(path);
                },

                /**
                 * Check if currently connected
                 * @returns {boolean} True if connected
                 */
                isConnected: () => {
                    return connection.status === 'connected';
                }
            };

            // Expose settle helper for reconnect/close paths
            connection._settlePending = settlePending;

            // Store connection
            this._connections.set(path, connection);

            // Initiate connection
            this._createWebSocket(connection);

            return connection.handle;
        },

        /**
         * Create WebSocket and setup handlers
         * @private
         */
        _createWebSocket: function(connection) {
            try {
                connection.ws = new WebSocket(connection.url);

                // Connection opened
                connection.ws.onopen = () => {
                    console.log(`- jPulse.ws: Connected to ${connection.path}`);
                    connection.reconnectAttempts = 0;
                    if (typeof connection._flushOutbox === 'function') {
                        connection._flushOutbox();
                    }
                    this._updateStatus(connection, 'connected');

                    // Remove manual ping timer - browsers handle ping/pong automatically
                    // The server sends ping frames and browser responds with pong frames automatically
                };

                // Remove onpong handler - browsers handle pong automatically
                // connection.ws.onpong = () => {
                //     connection.lastPong = Date.now();
                // };

                // Message received (JSON messages)
                connection.ws.onmessage = (event) => {
                    try {
                        const message = JSON.parse(event.data);

                        // Handle pong message responses (if server sends them)
                        if (message.success && message.data && message.data.type === 'pong') {
                            connection.lastPong = Date.now(); // Update for message-based pong
                            return; // Silent acknowledgment
                        }

                        // Session-expired notice from server (close code 4401 will follow immediately)
                        if (!message.success && message.code === 'SESSION_EXPIRED') {
                            console.warn(`- jPulse.ws: Session expired on ${connection.path}`);
                            return; // Handled by onclose with code 4401
                        }

                        // W-208: capture effective limits from welcome
                        if (message.success && message.data?.type === 'connected' && message.data.limits) {
                            connection.limits = message.data.limits;
                        }

                        // W-208: correlated reply to a client→server request — consume, do not re-deliver
                        if (message.requestId && connection.pendingRequests.has(message.requestId)) {
                            const pending = connection.pendingRequests.get(message.requestId);
                            connection.pendingRequests.delete(message.requestId);
                            clearTimeout(pending.timer);
                            pending.resolve(message);
                            return;
                        }

                        // Call message handlers with single param: full wire message { success, data?, error?, code?, requestId? }
                        connection.messageCallbacks.forEach(callback => {
                            try {
                                callback(message);
                            } catch (error) {
                                console.error('- jPulse.ws: Message handler error:', error);
                            }
                        });
                    } catch (error) {
                        console.error('- jPulse.ws: Failed to parse message:', error);
                    }
                };

                // Connection closed
                connection.ws.onclose = (event) => {
                    console.log(`- jPulse.ws: Disconnected from ${connection.path}`);

                    // Clear ping timer (even though we don't use it, just in case)
                    if (connection.pingTimer) {
                        clearInterval(connection.pingTimer);
                        connection.pingTimer = null;
                    }

                    // W-208: outstanding requests cannot survive a socket change
                    if (typeof connection._settlePending === 'function') {
                        connection._settlePending('Connection lost', 'CONNECTION_LOST');
                    }
                    connection.limits = null;

                    // Auth-terminal close codes — surface as 'auth-required' and suppress auto-reconnect.
                    // 4401 = session expired, 4403 = access denied. Retrying on the same socket with
                    // the same identity cannot succeed, so the app should redirect to login / show
                    // a re-auth prompt instead of looping through reconnect backoff.
                    // Transport/transient codes (1000, 1001, 1006, 1011, unknown) fall through to
                    // the reconnect-with-backoff path below.
                    if (event.code === 4401 || event.code === 4403) {
                        console.warn(`- jPulse.ws: Auth-terminal close (${event.code}) on ${connection.path}, stopping reconnect`);
                        connection.shouldReconnect = false;
                        if (typeof connection._clearOutbox === 'function') {
                            connection._clearOutbox('Connection closed', 'CONNECTION_LOST');
                        }
                        jPulse.ws._connections.delete(connection.path);
                        this._updateStatus(connection, 'auth-required');
                        return;
                    }

                    // W-208: 1009 = message too big at the socket layer (maxPayload)
                    if (event.code === 1009) {
                        console.warn(`- jPulse.ws: Message too large (close 1009) on ${connection.path}`);
                    }

                    // Attempt reconnection if appropriate
                    if (connection.shouldReconnect &&
                        connection.reconnectAttempts < connection.config.maxReconnectAttempts) {
                        this._scheduleReconnect(connection);
                    } else {
                        this._updateStatus(connection, 'disconnected');
                    }
                };

                // Connection error
                connection.ws.onerror = (error) => {
                    console.error(`- jPulse.ws: Connection error on ${connection.path}:`, error);
                };

            } catch (error) {
                console.error('- jPulse.ws: Failed to create WebSocket:', error);
                this._scheduleReconnect(connection);
            }
        },

        /**
         * Schedule reconnection with progressive backoff
         * @private
         */
        _scheduleReconnect: function(connection) {
            if (!connection.shouldReconnect) return;

            connection.reconnectAttempts++;
            this._updateStatus(connection, 'reconnecting');

            // Calculate backoff delay: 5s, 10s, 15s, 20s, 25s, 30s (max)
            const delay = Math.min(
                connection.config.reconnectBaseInterval * connection.reconnectAttempts,
                connection.config.reconnectMaxInterval
            );

            console.log(`- jPulse.ws: Reconnecting to ${connection.path} in ${delay/1000}s (attempt ${connection.reconnectAttempts})`);

            connection.reconnectTimer = setTimeout(() => {
                this._createWebSocket(connection);
            }, delay);
        },

        /**
         * Update connection status and notify callbacks
         * @private
         */
        _updateStatus: function(connection, newStatus) {
            const oldStatus = connection.status;
            connection.status = newStatus;

            if (oldStatus !== newStatus) {
                console.log(`- jPulse.ws: Status changed: ${oldStatus} -> ${newStatus}`);
                connection.statusCallbacks.forEach(callback => {
                    try {
                        callback(newStatus, oldStatus);
                    } catch (error) {
                        console.error('- jPulse.ws: Status handler error:', error);
                    }
                });
            }
        },

        /**
         * Get all active connections (for debugging)
         * @returns {Array} Array of connection paths
         */
        getConnections: function() {
            return Array.from(this._connections.keys());
        }
    },

    // ====================================================================
    // jPulse.appCluster: App Cluster API for multi-instance communication
    // ====================================================================

    /**
     * Provides broadcasting capabilities for PM2 clusters and multi-server deployments.
     * Automatically handles graceful fallback when Redis is unavailable.
     *
     * Usage:
     *   jPulse.appCluster.broadcast.subscribe('controller:user:login:success', (data) => { ... });
     *   jPulse.appCluster.broadcast.publish('view:chat:message:sent', { message: 'hello' });
     *
     * MVC Convention:
     *   - controller:{component}:{domain}:{action} - Business logic events
     *   - view:{component}:{domain}:{action} - UI events needing cross-instance sync
     *   - model:{component}:{domain}:{action} - Data change events
     */
    appCluster: {
        _isClusterMode: false,

        /**
         * Check if the application is running in cluster mode (Redis available)
         * @returns {boolean} - True if in cluster mode
         */
        isClusterMode: function() {
            return this._isClusterMode;
        },

        /**
         * Get client UUID for WebSocket communication
         * @returns {string|null} - The client's unique ID
             */
            getUuid: function() {
            // Prefer UUID from WebSocket connection if available
            if (jPulse.appCluster.broadcast._websocket && jPulse.appCluster.broadcast._websocket.uuid) {
                return jPulse.appCluster.broadcast._websocket.uuid;
            }
            // Fallback to localStorage (for backwards compatibility)
            try {
                const uuid = localStorage.getItem('jPulse.appCluster.uuid');
                    if (uuid) {
                        return uuid;
                    }
            } catch (e) { /* ignore */ }
            // No UUID available
                return null;
            },

        /**
         * Fetch wrapper that automatically includes the session-based UUID
         * Use this for any API calls that participate in app cluster broadcasting
         *
         * @param {string} url - The API endpoint URL
         * @param {Object} options - Standard fetch options (method, headers, body, etc.)
         * @returns {Promise<Response>} - The fetch response
         *
         * @example
         * // Instead of manually including the UUID:
         * //   fetch('/api/1/myController', {
         * //     method: 'POST',
         * //     headers: { 'Content-Type': 'application/json' },
         * //     body: JSON.stringify({ data: x, uuid: jPulse.appCluster.getUuid() })
         * //   })
         * //
         * // Use jPulse.appCluster.fetch() for cleaner code:
         * //   jPulse.appCluster.fetch('/api/1/myController', {
         * //     method: 'POST',
         * //     body: { data: x }
         * //   })
         */
        fetch: function(url, options = {}) {
            // Set defaults
            options.method = options.method || 'GET';
            options.headers = options.headers || {};

            // Ensure Content-Type is set for JSON requests
            if (!options.headers['Content-Type'] && (options.method === 'POST' || options.method === 'PUT' || options.method === 'DELETE')) {
                options.headers['Content-Type'] = 'application/json';
            }

            // Auto-inject UUID into request body for POST/PUT/DELETE
            if (options.body && (options.method === 'POST' || options.method === 'PUT' || options.method === 'DELETE')) {
                let bodyData;

                // If body is already a string, parse it
                if (typeof options.body === 'string') {
                    try {
                        bodyData = JSON.parse(options.body);
                    } catch (e) {
                        bodyData = {};
                    }
                } else {
                    bodyData = options.body;
                }

                // Inject the UUID (won't override if already set)
                if (!bodyData.uuid) {
                    bodyData.uuid = jPulse.appCluster.getUuid();
                }

                // Stringify the body
                options.body = JSON.stringify(bodyData);
            }

            // Make the actual fetch call
            return window.fetch(url, options);
        },

        // Broadcast system (Pub/Sub)
        broadcast: (function() {
            const self = {
                _websocket: null,
                _subscribers: new Map(), // channel -> [callbacks]
                _pendingSubscriptions: new Set(), // { channel, options }

            /**
             * Subscribe to broadcast messages (view channels only)
                 * @param {string} channel - The channel to subscribe to (must start with 'view:')
             * @param {Function} callback - Callback function to handle messages
                 * @param {Object} options - Optional configuration ({ omitSelf: true/false })
             */
            subscribe: function(channel, callback, options = {}) {
                const { omitSelf = false } = options;

                // Validate that this is a view channel
                if (!channel.startsWith('view:')) {
                    throw new Error(`View channels must start with 'view:'. Got: ${channel}`);
                }

                // Validate channel schema
                    if (!self._validateChannelSchema(channel)) {
                    throw new Error(`Invalid channel schema: ${channel}. Expected: view:scope:type:action[:word]*`);
                }

                // Store local subscription
                    if (!self._subscribers.has(channel)) {
                        self._subscribers.set(channel, []);
                }
                    self._subscribers.get(channel).push({ callback, options });

                // Ensure WebSocket connection for real-time updates
                    self._ensureWebSocketConnection();

                // Register interest in this channel with server (include omitSelf flag)
                    self._registerChannelInterest(channel, { omitSelf });

                console.log(`- jPulse.appCluster: Subscribed to ${channel} (with auto-WebSocket)`);
            },

            /**
             * Publish broadcast message (view channels only)
             * @param {string} channel - Channel name (must start with 'view:')
                 * @param {object} data - The message payload to send
                 * @param {object} options - Optional configuration
                 * @returns {Promise|undefined} - Promise that resolves on successful publish, or undefined if not connected
             */
            publish: function(channel, data, options = {}) {
                    // Ensure WebSocket is ready before publishing
                    if (!self._websocket || !self._websocket.isConnected()) {
                        jPulse.UI.toast.show(
                            'Cannot publish: Not connected to real-time server.',
                            'warning'
                        );
                        return;
                    }

                    // Post message to server for broadcasting
                    return self._postToServer(channel, data);
            },

            /**
                 * Ensure WebSocket connection is active
             * @private
             */
            _ensureWebSocketConnection: function() {
                    if (self._websocket && jPulse.appCluster.getUuid()) {
                    return; // Already connected or connecting
                }
                    self._connectWebSocket();
                },

                /**
                 * Connect to the WebSocket server
                 * @private
                 */
                _connectWebSocket: function() {
                    if (self._websocket) return; // Already connecting or connected

                    self._websocket = jPulse.ws.connect('/api/1/ws/jp-broadcast')
                        .onMessage((msg) => {
                            self._handleWebSocketMessage(msg);
                        })
                        .onStatusChange((status) => {
                            if (status === 'connected') {
                                console.log('- jPulse.appCluster: WebSocket connected for broadcast system');
                                self._processPendingSubscriptions();
                            }
                        });
            },

            /**
                 * Handle WebSocket messages
             * @private
             */
                _handleWebSocketMessage: function(msg) {
                    if (!msg.success || !msg.data) return;
                    const payload = msg.data;
                    if (payload.type === 'connected') {
                        if (payload.clientId) {
                            self._websocket.uuid = payload.clientId;
                        }
                    } else if (payload.type === 'welcome') {
                        self._processPendingSubscriptions();
                    } else if (payload.type === 'broadcast') {
                        const d = payload.data || {};
                        const { channel, data } = d;
                        self._publishLocal(channel, data);
                    } else if (payload.type === 'subscribed') {
                        const d = payload.data || {};
                        console.log(`- jPulse.appCluster: Server confirmed subscription to ${d.channel}`);
                    } else if (payload.type === 'unsubscribed') {
                        const d = payload.data || {};
                        console.log(`- jPulse.appCluster: Server confirmed unsubscription from ${d.channel}`);
                    }
                },

                /**
                 * Process pending subscriptions
                 * @private
                 */
                _processPendingSubscriptions: function() {
                    if (!self._websocket || !self._websocket.isConnected()) return;

                    const uuid = jPulse.appCluster.getUuid();
                    if (!uuid) {
                        console.warn('- jPulse.appCluster: Cannot process pending subscriptions, no UUID available');
                        return;
                    }

                    self._pendingSubscriptions.forEach(subscription => {
                        self._registerChannelInterest(subscription.channel, subscription.options);
                    });
                    self._pendingSubscriptions.clear();
                },

                /**
                 * Post a message to the server via API
                 * @private
                 */
                _postToServer: function(channel, data) {
                    return new Promise((resolve, reject) => {
                        jPulse.appCluster.fetch(`/api/1/app-cluster/broadcast/${channel}`, {
                            method: 'POST',
                            body: { data: data }
                        })
                        .then(response => response.ok ? resolve(response.json()) : reject(new Error('Failed to post message')))
                        .catch(reject);
                    });
            },

            /**
             * Register interest in a channel with the server
             * @private
             */
            _registerChannelInterest: function(channel, options = {}) {
                    if (self._websocket && self._websocket.isConnected()) {
                        self._websocket.send({
                        type: 'subscribe',
                        channel: channel,
                        omitSelf: options.omitSelf || false
                    });
                } else {
                    // WebSocket not ready, add to pending
                        self._pendingSubscriptions.add({ channel, options });
                }
            },

            /**
             * Local-only publish (fallback when Redis unavailable)
             * @private
             */
            _publishLocal: function(channel, data) {
                    const subscribers = self._subscribers.get(channel) || [];
                    const currentUuid = jPulse.appCluster.getUuid();
                    subscribers.forEach(subscriber => {
                        // Check for self-omission on a per-subscriber basis
                        if (subscriber.options.omitSelf && data.uuid === currentUuid) {
                            return; // Skip this specific subscriber
                        }
                        try {
                            subscriber.callback(data);
                    } catch (error) {
                        console.error(`- jPulse.appCluster: Error in subscriber for ${channel}:`, error);
                    }
                });
            },

            /**
                 * Validate channel schema
             * @private
             */
            _validateChannelSchema: function(channel) {
                    const parts = channel.split(':');
                    return parts.length >= 4 &&
                        parts[0] === 'view' &&
                        parts[1].length > 0 &&
                        parts[2].length > 0 &&
                        parts[3].length > 0;
                }
            };
            return self;
        })(),

        /**
         * Cluster information and health
         */
        info: {
            /**
             * Get active instances via API
             * @returns {Promise<Array>} Array of active instance IDs
             */
            async getActiveInstances() {
                try {
                    const response = await jPulse.api.get('/api/1/app-cluster/broadcast/status');
                    if (response.success) {
                        // For now, just return current instance (Phase 4 will aggregate all instances)
                        return [response.data.instanceId];
                    }
                } catch (error) {
                    console.error('- jPulse.appCluster: Error getting active instances:', error);
                }
                return [jPulse.appCluster.getInstanceId()];
            },

            /**
             * Get cluster health status via API
             * @returns {Promise<Object>} Cluster health information
             */
            async getClusterHealth() {
                try {
                    const response = await jPulse.api.get('/api/1/app-cluster/broadcast/status');
                    if (response.success) {
                        return {
                            instanceId: response.data.instanceId,
                            clusterMode: response.data.broadcastEnabled,
                            redisAvailable: response.data.redisAvailable,
                            totalInstances: 1, // Phase 4 will aggregate
                            status: response.data.redisAvailable ? 'healthy' : 'degraded'
                        };
                    }
                } catch (error) {
                    console.error('- jPulse.appCluster: Error getting cluster health:', error);
                }

                // Fallback
                return {
                    instanceId: jPulse.appCluster.getInstanceId(),
                    clusterMode: false,
                    totalInstances: 1,
                    status: 'unknown'
                };
            }
        },

        /**
         * ====================================================================
         * jPulse.appCluster.cache: Cluster-wide cache API (W-143)
         * ====================================================================
         *
         * Provides server-side Redis cache operations for client-side use
         * All cache operations are user-scoped automatically for security
         *
         * Usage:
         *   await jPulse.appCluster.cache.set('theme', 'mode', 'dark', { ttl: 2592000 });
         *   const mode = await jPulse.appCluster.cache.get('theme', 'mode');
         *   await jPulse.appCluster.cache.del('theme', 'mode');
         */
        cache: {
            /**
             * Set cache value (stored in Redis, shared across cluster)
             * @param {string} category - Cache category (e.g., 'userPrefs', 'theme')
             * @param {string} key - Cache key
             * @param {*} value - Value to cache (will be JSON serialized)
             * @param {Object} options - Optional { ttl: seconds } (0 = indefinite)
             * @returns {Promise<boolean>} Success status
             */
            async set(category, key, value, options = {}) {
                try {
                    const response = await jPulse.api.post(`/api/1/app-cluster/cache/${category}/${key}`, {
                        value,
                        ttl: options.ttl || 0
                    });
                    return response.success;
                } catch (error) {
                    console.error('jPulse.appCluster.cache.set: Error:', error);
                    return false;
                }
            },

            /**
             * Get cache value from Redis (cluster-wide)
             * @param {string} category - Cache category
             * @param {string} key - Cache key
             * @returns {Promise<*>} Cached value or null if not found/expired
             */
            async get(category, key) {
                try {
                    const response = await jPulse.api.get(`/api/1/app-cluster/cache/${category}/${key}`);
                    return response.success ? response.data : null;
                } catch (error) {
                    console.error('jPulse.appCluster.cache.get: Error:', error);
                    return null;
                }
            },

            /**
             * Delete cache value from Redis (cluster-wide)
             * @param {string} category - Cache category
             * @param {string} key - Cache key
             * @returns {Promise<boolean>} Success status
             */
            async del(category, key) {
                try {
                    const response = await jPulse.api.delete(`/api/1/app-cluster/cache/${category}/${key}`);
                    return response.success;
                } catch (error) {
                    console.error('jPulse.appCluster.cache.del: Error:', error);
                    return false;
                }
            }
        }
    },

    // ========================================
    // jPulse.markdown: Markdown rendering helpers (LaTeX math with KaTeX)
    // ========================================

    markdown: {
        math: {
            // The one dollar rule. Ported from marked-katex-extension v5.1.13 (commit 570bdf86, MIT,
            // https://github.com/UziTech/marked-katex-extension); used by findSpans, mask, and the
            // marked extension so every renderer agrees on what is math.
            // Inline: one or two dollar signs, closed by the same count, then end of line, space, or punctuation.
            INLINE_SOURCE: '^(\\${1,2})(?!\\$)((?:\\\\.|[^\\\\\\n])*?(?:\\\\.|[^\\\\\\n\\$]))\\1(?=[\\s?!.,:;)\\]}"\'*_~？！。，：；]|$)',
            // Block: a line with two dollar signs, LaTeX lines, a line with two dollar signs
            BLOCK_SOURCE: '^\\$\\$[ \\t]*\\n((?:\\\\[^]|[^\\\\])+?)\\n\\$\\$[ \\t]*(?:\\n|$)',
            // Character before an opening dollar sign must not be a letter, digit, backslash, or dollar sign
            PREV_SOURCE: '[^\\p{L}\\p{N}\\\\$]',

            _inline: null,
            _block: null,
            _prev: null,
            _loadPromise: null,

            /**
             * Safe KaTeX options shared by every renderer
             */
            katexOptions: {
                throwOnError: false,
                trust: false,
                strict: 'ignore',
                maxSize: 50,
                maxExpand: 1000,
                output: 'htmlAndMathml',
                errorColor: 'var(--jp-theme-color-danger)'
            },

            _regex: () => {
                const m = jPulse.markdown.math;
                if (!m._inline) {
                    m._inline = new RegExp(m.INLINE_SOURCE, 'u');
                    m._block = new RegExp(m.BLOCK_SOURCE);
                    m._prev = new RegExp(m.PREV_SOURCE, 'u');
                }
                return m;
            },

            /**
             * Test whether the character before position i in str may precede an opening dollar sign
             */
            _prevAllowed: (str, i) => {
                if (i === 0) {
                    return true;
                }
                const m = jPulse.markdown.math._regex();
                const prev = Array.from(str.slice(Math.max(0, i - 2), i)).pop();
                return m._prev.test(prev);
            },

            /**
             * Find math spans in markdown source. Pure function, no marked or KaTeX needed.
             * @param {string} text - Markdown source
             * @returns {Array} Spans: { start, end (exclusive), display, block, tex }
             */
            findSpans: (text) => {
                const m = jPulse.markdown.math._regex();
                const spans = [];
                if (typeof text !== 'string' || text.indexOf('$') < 0) {
                    return spans;
                }
                const lines = text.split('\n');
                let offset = 0;
                let fence = null;
                let prevBlank = true;
                let inList = false;
                for (let n = 0; n < lines.length; n++) {
                    const line = lines[n];
                    const lineStart = offset;
                    offset += line.length + 1;
                    if (fence) {
                        const close = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
                        if (close && close[1][0] === fence[0] && close[1].length >= fence.length) {
                            fence = null;
                        }
                        continue;
                    }
                    const blank = /^[ \t]*$/.test(line);
                    const open = line.match(/^ {0,3}(`{3,}|~{3,})/);
                    if (open && !(open[1][0] === '`' && line.indexOf('`', open[0].length) >= 0)) {
                        fence = open[1];
                        prevBlank = false;
                        continue;
                    }
                    if (blank) {
                        prevBlank = true;
                        continue;
                    }
                    const indented = /^(?: {4}|\t)/.test(line);
                    if (!indented) {
                        inList = /^ {0,3}(?:[-*+]|\d{1,9}[.)])[ \t]/.test(line);
                    }
                    if (indented && prevBlank && !inList) {
                        continue;
                    }
                    prevBlank = false;
                    if (/^\$\$[ \t]*$/.test(line)) {
                        const rest = text.slice(lineStart);
                        const b = rest.match(m._block);
                        if (b) {
                            let len = b[0].length;
                            if (b[0].endsWith('\n')) {
                                len--;
                            }
                            spans.push({ start: lineStart, end: lineStart + len, display: true, block: true, tex: b[1].trim() });
                            const consumed = b[0].split('\n').length - (b[0].endsWith('\n') ? 1 : 0);
                            n += consumed - 1;
                            offset = lineStart + len + 1;
                            prevBlank = false;
                            continue;
                        }
                    }
                    let i = 0;
                    while (i < line.length) {
                        const ch = line[i];
                        if (ch === '\\') {
                            i += 2;
                        } else if (ch === '`') {
                            let j = i;
                            while (line[j] === '`') {
                                j++;
                            }
                            const run = line.slice(i, j);
                            let k = j;
                            let end = -1;
                            while ((k = line.indexOf(run, k)) >= 0) {
                                if (line[k + run.length] !== '`' && line[k - 1] !== '`') {
                                    end = k + run.length;
                                    break;
                                }
                                while (line[k] === '`') {
                                    k++;
                                }
                            }
                            i = end >= 0 ? end : j;
                        } else if (ch === ']' && line[i + 1] === '(') {
                            let depth = 0;
                            let j = i + 1;
                            for (; j < line.length; j++) {
                                if (line[j] === '\\') {
                                    j++;
                                } else if (line[j] === '(') {
                                    depth++;
                                } else if (line[j] === ')' && --depth === 0) {
                                    break;
                                }
                            }
                            i = j + 1;
                        } else if (ch === '<') {
                            const tag = line.slice(i).match(/^<[a-zA-Z/!?][^>]*>/);
                            i += tag ? tag[0].length : 1;
                        } else if (ch === '$' && jPulse.markdown.math._prevAllowed(line, i)) {
                            const im = line.slice(i).match(m._inline);
                            if (im) {
                                spans.push({
                                    start: lineStart + i,
                                    end: lineStart + i + im[0].length,
                                    display: im[1].length === 2,
                                    block: false,
                                    tex: im[2].trim()
                                });
                                i += im[0].length;
                            } else {
                                i++;
                            }
                        } else {
                            i++;
                        }
                    }
                }
                return spans;
            },

            /**
             * Replace each math span with a private-use placeholder so other text passes leave it alone
             * @param {string} text - Markdown source
             * @returns {Object} { text: masked string, restore: function that puts the spans back }
             */
            mask: (text) => {
                const spans = jPulse.markdown.math.findSpans(text);
                const originals = [];
                let out = '';
                let pos = 0;
                spans.forEach((span, index) => {
                    out += text.slice(pos, span.start) + '\uE000' + index + '\uE001';
                    originals.push(text.slice(span.start, span.end));
                    pos = span.end;
                });
                out += text.slice(pos);
                return {
                    text: out,
                    restore: (str) => String(str).replace(/\uE000(\d+)\uE001/g, (all, idx) => (
                        originals[idx] !== undefined ? originals[idx] : all
                    ))
                };
            },

            /**
             * Load KaTeX CSS and script from the framework once
             * @returns {Promise<boolean>} true when window.katex is ready, false when loading fails
             */
            load: () => {
                const m = jPulse.markdown.math;
                if (window.katex) {
                    return Promise.resolve(true);
                }
                if (!m._loadPromise) {
                    m._loadPromise = new Promise((resolve) => {
                        const link = document.createElement('link');
                        link.rel = 'stylesheet';
                        link.href = '/common/katex/katex.min.css';
                        document.head.appendChild(link);
                        const script = document.createElement('script');
                        script.src = '/common/katex/katex.min.js';
                        script.onload = () => resolve(!!window.katex);
                        script.onerror = () => resolve(false);
                        document.head.appendChild(script);
                    });
                }
                return m._loadPromise;
            },

            /**
             * Build the marked extension (internal). Token types: jpMathInline, jpMathBlock
             * @param {Object} [katexOptions] - Override of the default KaTeX options
             * @returns {Object} Marked extension object with an extensions array
             */
            _markedExtension: (katexOptions) => {
                const m = jPulse.markdown.math._regex();
                const options = { ...m.katexOptions, ...katexOptions };
                const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const render = (tex, displayMode, raw) => {
                    try {
                        return window.katex.renderToString(tex, { ...options, displayMode });
                    } catch (e) {
                        return escapeHtml(raw);
                    }
                };
                return {
                    extensions: [
                        {
                            name: 'jpMathInline',
                            level: 'inline',
                            start(src) {
                                for (let i = src.indexOf('$'); i >= 0; i = src.indexOf('$', i + 1)) {
                                    if (m._prevAllowed(src, i) && m._inline.test(src.slice(i))) {
                                        return i;
                                    }
                                }
                                return undefined;
                            },
                            tokenizer(src, tokens) {
                                const last = tokens && tokens.length ? tokens[tokens.length - 1] : null;
                                if (last && last.raw && !m._prevAllowed(last.raw, last.raw.length)) {
                                    return undefined;
                                }
                                const im = src.match(m._inline);
                                if (im) {
                                    return {
                                        type: 'jpMathInline',
                                        raw: im[0],
                                        tex: im[2].trim(),
                                        display: im[1].length === 2,
                                        block: false
                                    };
                                }
                                return undefined;
                            },
                            renderer(token) {
                                return render(token.tex, token.display, token.raw);
                            }
                        },
                        {
                            name: 'jpMathBlock',
                            level: 'block',
                            start(src) {
                                const hit = src.match(/(?:^|\n)\$\$[ \t]*\n/);
                                return hit ? hit.index + (hit[0][0] === '\n' ? 1 : 0) : undefined;
                            },
                            tokenizer(src) {
                                const bm = src.match(m._block);
                                if (bm) {
                                    return {
                                        type: 'jpMathBlock',
                                        raw: bm[0],
                                        tex: bm[1].trim(),
                                        display: true,
                                        block: true
                                    };
                                }
                                return undefined;
                            },
                            renderer(token) {
                                return '<div class="jp-markdown-math-block">' + render(token.tex, true, token.raw) + '</div>\n';
                            }
                        }
                    ]
                };
            }
        },

        /**
         * marked extension: render caller-supplied custom tokens, same shape as the
         * edit-markdown editor token system. Token patterns are tried in order before
         * any built-in inline rule, so autolinking can never mangle a URL inside one.
         * render(raw) returns { text, href, title } and produces an escaped link or span
         * @param {Array} tokens - [{ name, pattern, render }] pattern: regex source or RegExp
         * @returns {Object} marked extension pack
         */
        _customTokenExtension: (tokens) => {
            const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            const compiled = (tokens || [])
                .filter((t) => t && t.name && t.pattern)
                .map((t) => {
                    const source = t.pattern instanceof RegExp ? t.pattern.source : String(t.pattern);
                    return { def: t, scan: new RegExp(source), anchored: new RegExp('^(?:' + source + ')') };
                });
            return {
                extensions: [
                    {
                        name: 'jpCustomToken',
                        level: 'inline',
                        start(src) {
                            let min = -1;
                            for (const c of compiled) {
                                const m = c.scan.exec(src);
                                if (m && (min < 0 || m.index < min)) {
                                    min = m.index;
                                }
                            }
                            return min;
                        },
                        tokenizer(src) {
                            for (const c of compiled) {
                                const m = src.match(c.anchored);
                                if (m) {
                                    return { type: 'jpCustomToken', raw: m[0], def: c.def };
                                }
                            }
                            return undefined;
                        },
                        renderer(token) {
                            const r = typeof token.def.render === 'function' ? (token.def.render(token.raw) || {}) : {};
                            const text = escapeHtml(r.text || token.raw);
                            if (!r.href) {
                                return text;
                            }
                            const title = r.title ? ' title="' + escapeHtml(r.title) + '"' : '';
                            // New tab by default, same tab for anchor links;
                            // render() may override with target
                            const anchor = /^#/.test(r.href);
                            const target = r.target === undefined ? (anchor ? null : '_blank') : r.target;
                            const targetAttr = target ? ' target="' + escapeHtml(target) + '" rel="noopener"' : '';
                            return '<a href="' + escapeHtml(r.href) + '"' + title + targetAttr + '>' + text + '</a>';
                        }
                    }
                ]
            };
        },

        /**
         * Resolve a wiki-link target to an href. jPulse natively understands link
         * targets only: '#anchor' for same-page navigation, scheme URLs such as
         * 'https://host/path#anchor' or 'mailto:...', and site-local URIs starting
         * with '/'. Anything else (wiki topic names like 'Home' or 'Web.Topic') is
         * site-specific and resolves to null; sites map those in their token render
         * @param {string} target - Target inside [[...]] or [[...][label]]
         * @returns {string|null} href, or null when not a link target
         */
        wikiTarget: (target) => {
            if (typeof target !== 'string' || !target) {
                return null;
            }
            if (target.charAt(0) === '#' || target.charAt(0) === '/') {
                return target;
            }
            if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
                return target;
            }
            return null;
        },

        /**
         * marked extension: wiki-style bracket links. The protection half matters
         * even for unrecognized targets: GFM autolink-literals eat trailing brackets
         * and percent-encode them into a broken href, so [[https://example.org/][x]]
         * otherwise renders mangled. Matches [[target]] and [[target][label]].
         * Targets resolving through wikiTarget render as links; the rest renders as
         * literal text. Anchor links navigate in the same tab, other links pick up
         * target=_blank in the createRenderer finish pass
         */
        _wikiBracketExtension: () => {
            const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            return {
                extensions: [
                    {
                        name: 'jpWikiBracket',
                        level: 'inline',
                        start(src) {
                            return src.indexOf('[[');
                        },
                        tokenizer(src) {
                            const m = src.match(/^\[\[[^\]\n]+(?:\]\[[^\]\n]+)?\]\]/);
                            if (!m) {
                                return undefined;
                            }
                            return { type: 'jpWikiBracket', raw: m[0], text: m[0] };
                        },
                        renderer(token) {
                            const inner = token.text.slice(2, -2);
                            const parts = inner.split('][');
                            const href = jPulse.markdown.wikiTarget(parts[0]);
                            if (!href) {
                                return escapeHtml(token.text);
                            }
                            const label = parts[1] || parts[0];
                            return '<a href="' + escapeHtml(href) + '">' + escapeHtml(label) + '</a>';
                        }
                    }
                ]
            };
        },

        /**
         * Create a markdown renderer on its own marked instance; the global marked is not changed
         * @param {Object} [options] - gfm (default true), breaks (default false), math (default false)
         * @returns {Object} Renderer with a parse(md) method returning HTML
         */
        createRenderer: (options = {}) => {
            if (!window.marked || typeof window.marked.Marked !== 'function') {
                throw new Error('jPulse.markdown.createRenderer: marked.js not loaded');
            }
            const gfm = options.gfm !== false;
            const breaks = options.breaks === true;
            const wantMath = options.math === true;
            const tokens = Array.isArray(options.tokens) ? options.tokens : [];
            const tokenExt = tokens.length ? jPulse.markdown._customTokenExtension(tokens) : null;
            let plain = null;
            let withMath = null;
            // Links in rendered markdown open in a new tab, except anchor links which
            // navigate within the page; links that already carry a target are left alone
            const linkTargets = (html) => html.replace(/<a href="([^"]*)"(?![^>]*\btarget=)/g, (match, href) => {
                if (href.charAt(0) === '#') {
                    return match;
                }
                return match + ' target="_blank" rel="noopener"';
            });
            const finish = (html) => linkTargets(taskGlyphs(html));
            // Task list items read better as checkbox glyphs than disabled input fields
            const taskGlyphs = (html) => html
                .replace(/<input checked="" disabled="" type="checkbox">\s?/g, '<span class="jp-task-cb">\u2611</span> ')
                .replace(/<input disabled="" type="checkbox">\s?/g, '<span class="jp-task-cb">\u2610</span> ');
            return {
                parse: (md) => {
                    if (wantMath && window.katex) {
                        if (!withMath) {
                            const mathExt = jPulse.markdown.math._markedExtension();
                            const wikiExt = jPulse.markdown._wikiBracketExtension();
                            // marked tries later extensions first: custom tokens must win
                            // over the bracket protection and over math
                            const merged = { extensions: [...mathExt.extensions, ...wikiExt.extensions, ...(tokenExt ? tokenExt.extensions : [])] };
                            withMath = new window.marked.Marked({ gfm, breaks }, merged);
                        }
                        return finish(withMath.parse(md));
                    }
                    if (!plain) {
                        const wikiExt = jPulse.markdown._wikiBracketExtension();
                        const merged = { extensions: [...wikiExt.extensions, ...(tokenExt ? tokenExt.extensions : [])] };
                        plain = new window.marked.Marked({ gfm, breaks }, merged);
                    }
                    return finish(plain.parse(md));
                }
            };
        }
    },

    // ========================================
    // jPulse.utils: Utility Functions
    // ========================================

    utils: {
        /**
         * Format uptime in human-readable format
         * @param {number} seconds - Uptime in seconds
         * @param {number} maxLevels - Maximum number of time units to show (default: 2)
         * @returns {string} Formatted uptime string (e.g., "2mo 4d", "1h 30m", "45s")
         *
         * @example
         * jPulse.utils.formatUptime(473346);     // Returns: "5d 11h"
         * jPulse.utils.formatUptime(473346, 3);  // Returns: "5d 11h 29m"
         * jPulse.utils.formatUptime(3600);       // Returns: "1h 0m"
         * jPulse.utils.formatUptime(45);         // Returns: "45s"
         */
        formatUptime: (seconds, maxLevels = 2) => {
            if(typeof seconds !== 'number') {
                seconds = Number(seconds) || 0;
            }
            const years = Math.floor(seconds / 31536000);
            const months = Math.floor((seconds % 31536000) / 2592000);
            const days = Math.floor((seconds % 2592000) / 86400);
            const hours = Math.floor((seconds % 86400) / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = seconds % 60;

            const parts = [];
            let levels = 0;

            if (years > 0 && levels < maxLevels) {
                parts.push(`${years}y`);
                levels++;
                if (months > 0 && levels < maxLevels) {
                    parts.push(`${months}mo`);
                    levels++;
                }
            } else if (months > 0 && levels < maxLevels) {
                parts.push(`${months}mo`);
                levels++;
                if (days > 0 && levels < maxLevels) {
                    parts.push(`${days}d`);
                    levels++;
                }
            } else if (days > 0 && levels < maxLevels) {
                parts.push(`${days}d`);
                levels++;
                if (hours > 0 && levels < maxLevels) {
                    parts.push(`${hours}h`);
                    levels++;
                }
            } else if (hours > 0 && levels < maxLevels) {
                parts.push(`${hours}h`);
                levels++;
                if (minutes > 0 && levels < maxLevels) {
                    parts.push(`${minutes}m`);
                    levels++;
                }
            } else if (minutes > 0 && levels < maxLevels) {
                parts.push(`${minutes}m`);
                levels++;
                if (secs > 0 && levels < maxLevels) {
                    parts.push(`${secs}s`);
                    levels++;
                }
            } else if (secs > 0 || parts.length === 0) {
                parts.push(`${secs}s`);
            }

            return parts.join(' ');
        },

        /**
         * Deep equality comparison for objects, arrays, and primitives.
         * Compares objects regardless of property order.
         *
         * @param {*} a - First value to compare
         * @param {*} b - Second value to compare
         * @returns {boolean} True if values are deeply equal
         *
         * @example
         * jPulse.utils.deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }); // true
         * jPulse.utils.deepEqual([1, 2, 3], [1, 2, 3]); // true
         * jPulse.utils.deepEqual({ a: { b: 1 } }, { a: { b: 2 } }); // false
         */
        deepEqual: (a, b) => {
            if (a === b) return true;
            if (a == null || b == null) return a === b;
            if (typeof a !== typeof b) return false;
            if (typeof a !== 'object') return a === b;
            if (Array.isArray(a) !== Array.isArray(b)) return false;

            if (Array.isArray(a)) {
                if (a.length !== b.length) return false;
                return a.every((item, i) => jPulse.utils.deepEqual(item, b[i]));
            }

            // Handle Date objects
            if (a instanceof Date && b instanceof Date) {
                return a.getTime() === b.getTime();
            }
            if (a instanceof Date || b instanceof Date) return false;

            const keysA = Object.keys(a);
            const keysB = Object.keys(b);
            if (keysA.length !== keysB.length) return false;
            return keysA.every(key => jPulse.utils.deepEqual(a[key], b[key]));
        },

        /**
         * Deep merge objects (client-side implementation)
         * Recursively merges objects, with null acting as deletion marker
         * Arrays are replaced, not merged, unless the override uses `{ $concat: [...] }`
         *
         * @param {...object} objects - Objects to merge
         * @returns {object} Merged object
         *
         * @example
         * const base = { a: 1, b: { x: 1, y: 2 } };
         * const override = { b: { y: 3, z: 4 }, c: 5 };
         * const result = jPulse.utils.deepMerge(base, override);
         * // Returns: { a: 1, b: { x: 1, y: 3, z: 4 }, c: 5 }
         *
         * @example
         * // Deletion with null marker
         * const base = { a: 1, b: 2, c: 3 };
         * const override = { b: null };
         * const result = jPulse.utils.deepMerge(base, override);
         * // Returns: { a: 1, c: 3 }  (b was deleted)
         */
        deepMerge: (...objects) => {
            if (objects.length === 0) return {};
            if (objects.length === 1) return objects[0];

            const _isConcatDirective = (value) => {
                if (value == null || typeof value !== 'object' || Array.isArray(value) || value instanceof Date) {
                    return false;
                }
                const keys = Object.keys(value);
                if (keys.length !== 1 || keys[0] !== '$concat') {
                    return false;
                }
                if (!Array.isArray(value.$concat)) {
                    throw new Error('jPulse.utils.deepMerge: $concat requires an array value');
                }
                return true;
            };

            const _deepMergeRecursive = (target, objects, seen) => {
                for (const obj of objects) {
                    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                        if (seen.has(obj)) continue;
                        seen.add(obj);

                        for (const [key, value] of Object.entries(obj)) {
                            // null acts as deletion marker
                            if (value === null) {
                                delete target[key];
                                continue;
                            }

                            if (_isConcatDirective(value)) {
                                const existing = target[key];
                                if (existing !== undefined && !Array.isArray(existing)) {
                                    throw new Error(
                                        `jPulse.utils.deepMerge: $concat at "${key}" requires existing value to be an array, got ${typeof existing}`
                                    );
                                }
                                const base = Array.isArray(existing) ? [...existing] : [];
                                target[key] = [...base, ...value.$concat];
                                continue;
                            }

                            if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                                // Recursively merge nested objects
                                target[key] = _deepMergeRecursive(target[key] || {}, [value], seen);
                            } else {
                                // Replace primitive values, arrays, and Date objects
                                target[key] = value;
                            }
                        }

                        seen.delete(obj);
                    }
                }
                return target;
            };

            return _deepMergeRecursive({}, objects, new WeakSet());
        }
    }
};

// W-285: OS class on <html>, set immediately at parse time (script loads in <head>),
// so .jp-kbd-mac/.jp-kbd-nonmac variants never flash the wrong platform. Pure CSS
// hides the non-matching variant; the textual variant is the no-JS default.
try {
    document.documentElement.classList.add(jPulse.device.isMac() ? 'jp-os-mac' : 'jp-os-other');
} catch (e) {
    // documentElement not available yet; textual kbd variant remains visible
}

// ============================================================
// Auto-initialize source code components when DOM is ready
// ============================================================
jPulse.dom.ready(() => {
    jPulse.appCluster._isClusterMode = ('{{appCluster.available}}' === 'true');
    jPulse.UI.sourceCode.initAll();
    jPulse.UI.tooltip.initAll(); // Auto-initialize tooltips (W-126)
    jPulse.UI.input.segment.initAll();

    // Show a batch of queued toast messages - shared by both delivery mechanisms below
    // Format: [{ toastType, message, link?, linkText?, duration? }, ...]
    const showQueuedToasts = (messages) => {
        messages.forEach(item => {
            const message = item.message || 'Unknown message';
            const toastType = item.toastType || 'info';
            const options = {
                link: item.link,
                linkText: item.linkText
            };
            // Only set duration if explicitly specified (otherwise use toast defaults)
            if (item.duration) {
                options.duration = item.duration;
            }
            jPulse.UI.toast.show(message, toastType, options);
        });
    };

    // Process queued toast messages stored in sessionStorage
    // Use case: show messages after a client-driven redirect (login warnings, confirmations, etc.)
    // To queue: use jPulse.url.redirect(url, { toasts: [...] })
    const toastQueue = sessionStorage.getItem('jpulse_toast_queue');
    if (toastQueue) {
        try {
            showQueuedToasts(JSON.parse(toastQueue));
        } catch (e) {
            console.error('- jPulse.UI.toast: Error parsing toast queue:', e);
        } finally {
            sessionStorage.removeItem('jpulse_toast_queue');
        }
    }

    // W-205: Process toasts carried across a plain server-issued 302 (e.g. an email
    // confirm-link click, or an OAuth/LDAP/SAML callback via completeExternalAuth()) via
    // CommonUtils.appendToastsToUrl() - the sessionStorage queue above only works for
    // client-driven navigations (jPulse.url.redirect), Node has no access to a browser's
    // sessionStorage from a server-issued redirect. Stripped from the address bar immediately
    // so a refresh/bookmark/back doesn't re-show or leak it.
    const toastsParam = jPulse.url.getParam('toasts');
    if (toastsParam) {
        try {
            const binary = atob(toastsParam);
            const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
            showQueuedToasts(JSON.parse(new TextDecoder().decode(bytes)));
        } catch (e) {
            console.error('- jPulse.UI.toast: Error parsing toasts URL param:', e);
        } finally {
            const cleanUrl = new URL(window.location.href);
            cleanUrl.searchParams.delete('toasts');
            window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
        }
    }

    // W-132: Browser timezone detection and cookie setting
    // Detects browser timezone and sets cookie for server-side date formatting
    try {
        const cookieName = 'timezone';
        const existingTimezone = jPulse.cookies.get(cookieName);
        const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Update cookie if timezone changed (e.g., user traveled) or doesn't exist
        if (!existingTimezone || existingTimezone !== browserTimezone) {
            jPulse.cookies.set(cookieName, browserTimezone, 30); // 30 day TTL
        }
    } catch (e) {
        // Silently fail if timezone detection is not supported
        // Server will fall back to server timezone
    }

});

// ====================================================================

// EOF webapp/view/jpulse-common.js
