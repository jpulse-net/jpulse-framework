/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / jPulse UI Sidebars
 * @tagline         Unit Tests for jPulse.UI.sidebars empty-state availability
 * @description     Tests for component-aware sidebar empty detection and hideIfEmpty behavior
 * @file            webapp/tests/unit/utils/jpulse-ui-sidebars.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           90%, Devin, SWE-2.1
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

// Set up DOM environment
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost:8080',
    pretendToBeVisual: true,
    resources: 'usable'
});

global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;
global.Event = dom.window.Event;
global.CustomEvent = dom.window.CustomEvent;
global.KeyboardEvent = dom.window.KeyboardEvent;

// jsdom does not implement these layout/browser APIs
window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn()
}));

class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
}
window.ResizeObserver = ResizeObserverMock;
global.ResizeObserver = ResizeObserverMock;

// Load jpulse-common.js content and evaluate it in the window context
const jpulseCommonPath = path.join(process.cwd(), 'webapp/view/jpulse-common.js');
let jpulseCommonContent = fs.readFileSync(jpulseCommonPath, 'utf8');

// Replace Handlebars i18n template strings with actual values for testing
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.controller\.handlebar\.date\.fromNow\}\}/g, '{}');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.keyNames\}\}/g, '{}');

const vm = require('vm');
const context = vm.createContext(window);
vm.runInContext(jpulseCommonContent, context);

const sidebars = window.jPulse.UI.sidebars;

function buildSidebarDom({ leftContent = '', rightContent = '' } = {}) {
    document.body.innerHTML = `
        <div class="jp-main">
            <aside id="jp-sidebar-left" class="jp-sidebar jp-sidebar-left jp-sidebar-mode-toggle" data-sidebar="left">
                <div class="jp-sidebar-content">
                    <div class="jp-sidebar-content-scroll">
                        <div class="jp-sidebar-component jp-sidebar-page-component jp-sidebar-page-component-left jp-sidebar-page-component-empty"
                             data-sidebar-component="pageComponent" data-jp-sidebar-empty="true"
                             id="jp-sidebar-page-component-left">${leftContent}</div>
                        <div class="jp-sidebar-empty" id="jp-sidebar-empty-left" style="display: none;">Empty</div>
                    </div>
                </div>
                <button class="jp-sidebar-toggle jp-sidebar-toggle-close" id="jp-sidebar-toggle-close-left" style="display:none;">◄</button>
            </aside>
            <div id="jp-sidebar-separator-left" class="jp-sidebar-separator jp-sidebar-separator-left" data-sidebar="left">
                <button class="jp-sidebar-toggle jp-sidebar-toggle-left"></button>
            </div>
            <aside id="jp-sidebar-right" class="jp-sidebar jp-sidebar-right jp-sidebar-mode-hover" data-sidebar="right">
                <div class="jp-sidebar-content">
                    <div class="jp-sidebar-content-scroll">${rightContent}
                        <div class="jp-sidebar-empty" id="jp-sidebar-empty-right" style="display: none;">Empty</div>
                    </div>
                </div>
                <button class="jp-sidebar-toggle jp-sidebar-toggle-close" id="jp-sidebar-toggle-close-right" style="display:none;">►</button>
            </aside>
            <div id="jp-sidebar-separator-right" class="jp-sidebar-separator jp-sidebar-separator-right" data-sidebar="right">
                <button class="jp-sidebar-toggle jp-sidebar-toggle-right"></button>
            </div>
            <div id="main-content">Main content</div>
        </div>
        <div class="jp-sidebar-backdrop" id="jp-sidebar-backdrop"></div>
    `;
}

function resetSidebars() {
    ['left', 'right'].forEach(side => {
        if (sidebars._emptyObservers[side]) {
            sidebars._emptyObservers[side].disconnect();
            sidebars._emptyObservers[side] = null;
        }
    });
    sidebars._initialized = false;
    sidebars._config = null;
    sidebars._main = null;
    sidebars._emptyState = { left: false, right: false };
    sidebars._emptyRefreshScheduled = { left: false, right: false };
    sidebars._reflowTarget = { left: null, right: null };
    sidebars._preferredStates = { left: null, right: null };
    sidebars._preferredStateApplied = { left: false, right: false };
    sidebars._userManuallyToggledAfterPreference = { left: false, right: false };
    window.localStorage.clear();
    window.sessionStorage.clear();
}

function initSidebars(overrides = {}) {
    const config = {
        left: {
            enabled: true,
            mode: 'toggle',
            initState: 'closed',
            width: 250,
            behavior: 'reflow',
            hideIfEmpty: true
        },
        right: {
            enabled: false,
            mode: 'hover',
            initState: 'closed',
            width: 250,
            behavior: 'overlay',
            hideIfEmpty: true
        },
        mobile: {
            breakpoint: 768,
            width: '85%',
            swipeEnabled: true
        },
        ...overrides
    };
    sidebars.init(config);
}

const waitForEmptyRefresh = () => new Promise(resolve => setTimeout(resolve, 20));

describe('jPulse.UI.sidebars hideIfEmpty', () => {

    beforeEach(() => {
        buildSidebarDom();
        resetSidebars();
    });

    afterEach(() => {
        document.body.innerHTML = '';
    });

    test('hides the complete sidebar affordance when only an empty page skeleton exists', () => {
        initSidebars();

        const sidebar = document.getElementById('jp-sidebar-left');
        const separator = document.getElementById('jp-sidebar-separator-left');
        const emptyMessage = document.getElementById('jp-sidebar-empty-left');

        expect(sidebars.refreshEmptyState('left')).toBe(true);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(separator.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(sidebar.getAttribute('aria-hidden')).toBe('true');
        expect(emptyMessage.style.display).toBe('none');
    });

    test('shows the sidebar when the page component has meaningful content', () => {
        buildSidebarDom({ leftContent: '<div class="docs-nav">Documentation navigation</div>' });
        resetSidebars();
        initSidebars();

        const sidebar = document.getElementById('jp-sidebar-left');
        const component = document.getElementById('jp-sidebar-page-component-left');

        expect(sidebars.refreshEmptyState('left')).toBe(false);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(false);
        expect(component.classList.contains('jp-sidebar-page-component-empty')).toBe(false);
        expect(component.getAttribute('data-jp-sidebar-empty')).toBe('false');
    });

    test('reacts dynamically while preserving open state and width', async () => {
        initSidebars();

        const sidebar = document.getElementById('jp-sidebar-left');
        const main = document.querySelector('.jp-main');
        window.localStorage.setItem('jpulse-sidebar-left-width', '321');

        sidebars.open('left');
        expect(window.sessionStorage.getItem('jpulse-sidebar-left-state')).toBe('open');
        expect(sidebar.classList.contains('jp-sidebar-open')).toBe(true);
        expect(main.classList.contains('jp-sidebar-reflow-active-left')).toBe(false);

        const handle = sidebars.initComponent('sidebar.pageComponentLeft', {
            content: '<div>Docs navigation</div>'
        });
        expect(handle).toBeTruthy();
        await waitForEmptyRefresh();

        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(false);
        expect(sidebar.classList.contains('jp-sidebar-open')).toBe(true);
        expect(main.classList.contains('jp-sidebar-reflow-active-left')).toBe(true);

        handle.setContent('');
        await waitForEmptyRefresh();

        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(sidebar.classList.contains('jp-sidebar-open')).toBe(true);
        expect(window.sessionStorage.getItem('jpulse-sidebar-left-state')).toBe('open');
        expect(window.localStorage.getItem('jpulse-sidebar-left-width')).toBe('321');
        expect(main.classList.contains('jp-sidebar-reflow-active-left')).toBe(false);
    });

    test('toc shell with title and back-to-top but no heading items counts as empty', () => {
        buildSidebarDom({
            rightContent: `
                <div class="jp-sidebar-component jp-sidebar-toc" data-jp-sidebar-empty="true">
                    <div class="jp-sidebar-component-title">Table of Contents</div>
                    <a href="#" class="jp-sidebar-toc-top-link">Back to top</a>
                    <div class="jp-sidebar-toc-empty jp-hidden">No headings</div>
                </div>`
        });
        resetSidebars();
        initSidebars({
            right: {
                enabled: true,
                mode: 'hover',
                initState: 'closed',
                width: 250,
                behavior: 'overlay',
                hideIfEmpty: true
            }
        });

        const sidebar = document.getElementById('jp-sidebar-right');
        const separator = document.getElementById('jp-sidebar-separator-right');
        const hoverZone = document.querySelector('.jp-sidebar-hover-zone[data-sidebar="right"]');

        expect(sidebars.refreshEmptyState('right')).toBe(true);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(separator.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(hoverZone).toBeTruthy();
        expect(hoverZone.classList.contains('jp-sidebar-unavailable')).toBe(true);
    });

    test('custom component fallback ignores shell text but counts visible content', () => {
        buildSidebarDom({
            rightContent: `
                <div class="jp-sidebar-component custom-component">
                    <div class="jp-sidebar-component-title">Custom</div>
                    <div class="jp-sidebar-empty">No entries</div>
                </div>`
        });
        resetSidebars();
        initSidebars({
            right: {
                enabled: true,
                mode: 'toggle',
                initState: 'closed',
                width: 250,
                behavior: 'reflow',
                hideIfEmpty: true
            }
        });

        expect(sidebars.refreshEmptyState('right')).toBe(true);

        const component = document.querySelector('.custom-component');
        component.insertAdjacentHTML('beforeend', '<div class="actual-entry">Actual entry</div>');
        expect(sidebars.refreshEmptyState('right')).toBe(false);
    });

    test('custom component explicit empty marker overrides visible fallback heuristics', () => {
        buildSidebarDom({
            rightContent: `
                <div class="jp-sidebar-component custom-component" data-jp-sidebar-empty="true">
                    <div>This text would otherwise count as content</div>
                </div>`
        });
        resetSidebars();
        initSidebars({
            right: {
                enabled: true,
                mode: 'toggle',
                initState: 'closed',
                width: 250,
                behavior: 'reflow',
                hideIfEmpty: true
            }
        });

        expect(sidebars.refreshEmptyState('right')).toBe(true);

        const component = document.querySelector('.custom-component');
        component.setAttribute('data-jp-sidebar-empty', 'false');
        expect(sidebars.refreshEmptyState('right')).toBe(false);
    });

    test('hideIfEmpty composes with always mode without reflow impact while empty', () => {
        initSidebars({
            left: {
                enabled: true,
                mode: 'always',
                initState: 'closed',
                width: 250,
                behavior: 'reflow',
                hideIfEmpty: true
            }
        });

        const sidebar = document.getElementById('jp-sidebar-left');
        const main = document.querySelector('.jp-main');

        expect(sidebars.refreshEmptyState('left')).toBe(true);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(true);
        expect(main.classList.contains('jp-sidebar-reflow-active-left')).toBe(false);

        const component = document.getElementById('jp-sidebar-page-component-left');
        component.innerHTML = '<div>Always-mode navigation</div>';
        expect(sidebars.refreshEmptyState('left')).toBe(false);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(false);
        expect(main.classList.contains('jp-sidebar-reflow-active-left')).toBe(true);
    });

    test('hideIfEmpty false keeps chrome available and shows the legacy empty message', () => {
        initSidebars({
            left: {
                enabled: true,
                mode: 'toggle',
                initState: 'closed',
                width: 250,
                behavior: 'reflow',
                hideIfEmpty: false
            }
        });

        const sidebar = document.getElementById('jp-sidebar-left');
        const emptyMessage = document.getElementById('jp-sidebar-empty-left');

        expect(sidebars.refreshEmptyState('left')).toBe(true);
        expect(sidebar.classList.contains('jp-sidebar-unavailable')).toBe(false);
        expect(emptyMessage.style.display).toBe('block');
    });
});

// EOF webapp/tests/unit/utils/jpulse-ui-sidebars.test.js
