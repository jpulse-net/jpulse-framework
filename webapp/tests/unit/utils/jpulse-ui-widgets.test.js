/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / jPulse UI Widgets
 * @tagline         Unit Tests for jPulse.UI Dialog, Accordion, Tab, and Tooltip Widgets
 * @description     Tests for client-side UI widgets: alertDialog, infoDialog, accordion, tabs, tooltip
 * @file            webapp/tests/unit/utils/jpulse-ui-widgets.test.js
 * @version         2.0.30
 * @release         2026-12-15
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin, SWE-2.1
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

// Mock i18n for testing
global.window.i18n = {
    view: {
        ui: {
            alertDialog: {
                title: 'Alert',
                oKButton: 'OK'
            },
            infoDialog: {
                title: 'Information',
                oKButton: 'OK'
            }
        }
    }
};

// Load jpulse-common.js content and evaluate it in the window context
const jpulseCommonPath = path.join(process.cwd(), 'webapp/view/jpulse-common.js');
let jpulseCommonContent = fs.readFileSync(jpulseCommonPath, 'utf8');

// Replace Handlebars i18n template strings with actual values for testing
// This simulates what Handlebars does on the server side
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.alertDialog\.title\}\}/g, 'Alert');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.alertDialog\.oKButton\}\}/g, 'OK');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.infoDialog\.title\}\}/g, 'Information');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.infoDialog\.oKButton\}\}/g, 'OK');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.successDialog\.title\}\}/g, 'Success');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.successDialog\.oKButton\}\}/g, 'OK');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.view\.ui\.dialog\.close\}\}/g, 'Close');
// W-185: strip the unquoted subtree-embed token (would otherwise break JS parse when loaded raw)
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.controller\.handlebar\.date\.fromNow\}\}/g, '{}');
jpulseCommonContent = jpulseCommonContent.replace(/\{\{i18n\.keyNames\}\}/g, '{}'); // W-285: subtree embed, same treatment as fromNow

// Execute the code in the window context
const vm = require('vm');
const context = vm.createContext(window);
vm.runInContext(jpulseCommonContent, context);

describe('jPulse.UI Dialog Widgets (W-048)', () => {

    beforeEach(() => {
        // Clear document body for each test
        document.body.innerHTML = '';

        // Reset dialog stack
        if (window.jPulse && window.jPulse.UI) {
            window.jPulse.UI._dialogStack = [];
        }

        // Clear any existing timers
        jest.clearAllTimers();
    });

    afterEach(() => {
        // Clean up any remaining dialogs
        const overlays = document.querySelectorAll('.jp-dialog-overlay');
        overlays.forEach(overlay => overlay.remove());
    });

    describe('Alert Dialog', () => {
        test('should create alert dialog with correct structure', async () => {
            const dialogPromise = window.jPulse.UI.alertDialog('Test alert message');

            // Check if dialog was created
            const overlay = document.querySelector('.jp-dialog-overlay');
            expect(overlay).toBeTruthy();

            const dialog = overlay.querySelector('.jp-dialog');
            expect(dialog).toBeTruthy();
            expect(dialog.classList.contains('jp-dialog-alert')).toBe(true);

            // Check header
            const header = dialog.querySelector('.jp-dialog-header');
            expect(header).toBeTruthy();
            expect(header.classList.contains('jp-dialog-header-alert')).toBe(true);

            const title = header.querySelector('.jp-dialog-title');
            expect(title.textContent).toBe('Alert');

            // Check content
            const message = dialog.querySelector('.jp-dialog-message');
            expect(message.textContent).toBe('Test alert message');

            // Check button
            const button = dialog.querySelector('.jp-dialog-btn');
            expect(button).toBeTruthy();
            expect(button.textContent).toBe('OK');

            // Close dialog
            button.click();
            await dialogPromise;
        });

        test('should support custom title and options', async () => {
            const dialogPromise = window.jPulse.UI.alertDialog('Custom message', {
                title: 'Custom Alert',
                minWidth: 500
            });

            const dialog = document.querySelector('.jp-dialog');
            const title = dialog.querySelector('.jp-dialog-title');
            expect(title.textContent).toBe('Custom Alert');

            // Check custom styling
            expect(dialog.style.minWidth).toBe('500px');

            // Close dialog
            const button = dialog.querySelector('.jp-dialog-btn');
            button.click();
            await dialogPromise;
        });

        test('should support raw HTML content', async () => {
            const dialogPromise = window.jPulse.UI.alertDialog('<script>alert("xss")</script><b>Bold</b> and <i>italic</i>');

            const message = document.querySelector('.jp-dialog-message');
            // No sanitization - raw HTML is preserved
            expect(message.innerHTML).toBe('<script>alert("xss")</script><b>Bold</b> and <i>italic</i>');
            expect(message.innerHTML).toContain('<script>');

            // Close dialog
            const button = document.querySelector('.jp-dialog-btn');
            button.click();
            await dialogPromise;
        });

        test('should handle ESC key to close dialog', async () => {
            const dialogPromise = window.jPulse.UI.alertDialog('Test message');

            // Simulate ESC key press
            const escEvent = new KeyboardEvent('keydown', { key: 'Escape' });
            document.dispatchEvent(escEvent);

            await dialogPromise;

            // Wait for animation to complete (300ms timeout in _closeDialog)
            await new Promise(resolve => setTimeout(resolve, 350));

            // Dialog should be removed
            const overlay = document.querySelector('.jp-dialog-overlay');
            expect(overlay).toBeFalsy();
        });

        test('Escape closes only the top dialog when two are open', async () => {
            let firstSettled = false;
            const firstPromise = window.jPulse.UI.confirmDialog({
                message: 'First',
                buttons: ['Cancel', 'OK']
            }).then((result) => {
                firstSettled = true;
                return result;
            });
            const secondPromise = window.jPulse.UI.confirmDialog({
                message: 'Second',
                buttons: ['Cancel', 'Delete']
            });
            expect(window.jPulse.UI._dialogStack.length).toBe(2);

            document.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Escape',
                bubbles: true,
                cancelable: true
            }));
            const secondResult = await secondPromise;
            expect(secondResult.cancelled).toBe(true);
            expect(firstSettled).toBe(false);
            expect(window.jPulse.UI._dialogStack.length).toBe(1);

            document.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Escape',
                bubbles: true,
                cancelable: true
            }));
            const firstResult = await firstPromise;
            expect(firstResult.cancelled).toBe(true);
            expect(window.jPulse.UI._dialogStack.length).toBe(0);
        });
    });

    describe('Info Dialog', () => {
        test('should create info dialog with blue header', async () => {
            const dialogPromise = window.jPulse.UI.infoDialog('Test info message');

            const dialog = document.querySelector('.jp-dialog');
            expect(dialog.classList.contains('jp-dialog-info')).toBe(true);

            const header = dialog.querySelector('.jp-dialog-header');
            expect(header.classList.contains('jp-dialog-header-info')).toBe(true);

            const title = header.querySelector('.jp-dialog-title');
            expect(title.textContent).toBe('Information');

            // Close dialog
            const button = dialog.querySelector('.jp-dialog-btn');
            button.click();
            await dialogPromise;
        });
    });

    describe('Dialog Z-Index Management', () => {
        test('confirm starts at 5000', async () => {
            const confirmPromise = window.jPulse.UI.confirmDialog({
                message: 'Confirm',
                buttons: ['OK']
            });
            expect(document.querySelector('.jp-dialog-overlay').style.zIndex).toBe('5000');
            document.querySelector('.jp-dialog-btn').click();
            await confirmPromise;
        });

        test('alert and the next dialog are 5000 and 5050', async () => {
            const dialog1Promise = window.jPulse.UI.alertDialog('First dialog');
            const dialog2Promise = window.jPulse.UI.infoDialog('Second dialog');
            const overlays = document.querySelectorAll('.jp-dialog-overlay');
            expect(overlays.length).toBe(2);
            expect(overlays[0].style.zIndex).toBe('5000');
            expect(overlays[1].style.zIndex).toBe('5050');
            document.querySelectorAll('.jp-dialog-btn').forEach(button => button.click());
            await Promise.all([dialog1Promise, dialog2Promise]);
        });

        test('an explicit zIndex still wins, including 0', async () => {
            const customPromise = window.jPulse.UI.confirmDialog({
                message: 'Custom',
                buttons: ['OK'],
                zIndex: 0
            });
            expect(document.querySelector('.jp-dialog-overlay').style.zIndex).toBe('0');
            document.querySelector('.jp-dialog-btn').click();
            await customPromise;
        });

        test('toasts use 7000 and tooltips use 9000', () => {
            const cssPath = path.join(process.cwd(), 'webapp/view/jpulse-common.css');
            const css = fs.readFileSync(cssPath, 'utf8');
            const toastStart = css.indexOf('.jp-toast {');
            const toastSlice = css.slice(toastStart, css.indexOf('.jp-toast-close'));
            expect(toastSlice).toMatch(/z-index:\s*7000/);
            expect(css).not.toMatch(/z-index:\s*2100/);
            const tipStart = css.indexOf('.jp-tooltip-popup {');
            const tipSlice = css.slice(tipStart, tipStart + 500);
            expect(tipSlice).toMatch(/z-index:\s*9000/);
        });

        test('an open hover sidebar paints above float panels', () => {
            const cssPath = path.join(process.cwd(), 'webapp/view/jpulse-common.css');
            const css = fs.readFileSync(cssPath, 'utf8');
            const hoverStart = css.indexOf('.jp-sidebar-mode-hover.jp-sidebar-open {');
            expect(hoverStart).toBeGreaterThan(-1);
            const hoverSlice = css.slice(hoverStart, hoverStart + 500);
            expect(hoverSlice).toMatch(/z-index:\s*4400/);
            expect(hoverSlice).toMatch(/z-index:\s*4401/);
            const baseStart = css.indexOf('.jp-sidebar {');
            const baseSlice = css.slice(baseStart, baseStart + 700);
            expect(baseSlice).toMatch(/z-index:\s*895/);
            const zoneStart = css.indexOf('.jp-sidebar-hover-zone {');
            const zoneSlice = css.slice(zoneStart, zoneStart + 300);
            expect(zoneSlice).toMatch(/z-index:\s*894/);
        });

        test('the mobile menu paints above float panels and starts below the header', () => {
            const cssPath = path.join(process.cwd(), 'webapp/view/jpulse-common.css');
            const css = fs.readFileSync(cssPath, 'utf8');
            const overlayStart = css.indexOf('.jp-mobile-menu-overlay {');
            expect(overlayStart).toBeGreaterThan(-1);
            const overlaySlice = css.slice(overlayStart, overlayStart + 450);
            expect(overlaySlice).toMatch(/z-index:\s*4300/);
            expect(overlaySlice).toMatch(/top:\s*var\(--jp-header-height/);
            const menuStart = css.indexOf('\n.jp-mobile-menu {');
            expect(menuStart).toBeGreaterThan(-1);
            const menuSlice = css.slice(menuStart, menuStart + 550);
            expect(menuSlice).toMatch(/z-index:\s*4310/);
            expect(menuSlice).toMatch(/top:\s*var\(--jp-header-height/);
            expect(menuSlice).not.toMatch(/padding-top/);
        });
    });

    describe('confirmDialog - onClose callback (W-163)', () => {

        test('should call onClose when a button is clicked', async () => {
            const onClose = jest.fn();
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Confirm?',
                buttons: ['Cancel', 'OK'],
                onClose
            });

            const buttons = document.querySelectorAll('.jp-dialog-btn');
            buttons[1].click(); // OK
            await dialogPromise;

            expect(onClose).toHaveBeenCalledTimes(1);
        });

        test('should call onClose when ESC key is pressed', async () => {
            const onClose = jest.fn();
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Confirm?',
                buttons: ['Cancel', 'OK'],
                onClose
            });

            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            await dialogPromise;

            expect(onClose).toHaveBeenCalledTimes(1);
        });

        test('should not call onClose when dontClose is returned', async () => {
            const onClose = jest.fn();
            let callCount = 0;
            window.jPulse.UI.confirmDialog({
                message: 'Confirm?',
                buttons: {
                    'Stay': () => { callCount++; return { dontClose: true }; }
                },
                onClose
            });

            const button = document.querySelector('.jp-dialog-btn');
            button.click();
            await new Promise(resolve => setTimeout(resolve, 50));

            expect(callCount).toBe(1);      // button callback fired
            expect(onClose).not.toHaveBeenCalled(); // dialog stayed open
        });

        test('should work without onClose option (no error thrown)', async () => {
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Confirm?',
                buttons: ['Cancel', 'OK']
            });

            const buttons = document.querySelectorAll('.jp-dialog-btn');
            buttons[0].click(); // Cancel
            await dialogPromise;

            // No error thrown — test passes if we get here
        });

        test('should call onOpen synchronously after append, before animation (W-173)', async () => {
            const onOpen = jest.fn((dialog) => {
                const overlay = dialog.closest('.jp-dialog-overlay');
                expect(overlay).toBeTruthy();
                expect(overlay.classList.contains('jp-dialog-show')).toBe(false);
            });
            window.jPulse.UI.confirmDialog({
                message: 'Test',
                buttons: ['OK'],
                onOpen
            });

            expect(onOpen).toHaveBeenCalledTimes(1);
            const dialogEl = onOpen.mock.calls[0][0];
            expect(dialogEl).toBeTruthy();
            expect(dialogEl.nodeType).toBe(1);
            expect(dialogEl.classList.contains('jp-dialog')).toBe(true);

            const buttons = document.querySelectorAll('.jp-dialog-btn');
            buttons[0].click();
            await new Promise(r => setTimeout(r, 50));
        });
    });

    describe('Dialog header close button (W-276)', () => {

        test('alert, info, success, and confirm each have one close button', () => {
            window.jPulse.UI.alertDialog('Alert');
            window.jPulse.UI.infoDialog('Info');
            window.jPulse.UI.successDialog('Success');
            window.jPulse.UI.confirmDialog({
                title: 'Generic',
                message: '<p>Custom content</p>',
                buttons: ['Cancel', 'Save']
            });
            const dialogs = document.querySelectorAll('.jp-dialog');
            expect(dialogs.length).toBe(4);
            dialogs.forEach((dialog) => {
                const closeButtons = dialog.querySelectorAll('.jp-dialog-close');
                expect(closeButtons.length).toBe(1);
                expect(closeButtons[0].getAttribute('aria-label')).toBe('Close');
                expect(closeButtons[0].closest('.jp-dialog-header-actions')).toBeTruthy();
            });
            while (window.jPulse.UI._dialogStack.length) {
                const top = window.jPulse.UI._dialogStack[window.jPulse.UI._dialogStack.length - 1];
                top.dialog.querySelector('.jp-dialog-close').click();
            }
            expect(window.jPulse.UI._dialogStack.length).toBe(0);
        });

        test('close on an alert removes the dialog', async () => {
            const dialogPromise = window.jPulse.UI.alertDialog('Test message');
            document.querySelector('.jp-dialog-close').click();
            await dialogPromise;
            await new Promise(resolve => setTimeout(resolve, 350));
            expect(document.querySelector('.jp-dialog-overlay')).toBeFalsy();
        });

        test('close on a confirm matches Escape and is not the OK button', async () => {
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Proceed?',
                buttons: ['Cancel', 'OK']
            });
            document.querySelector('.jp-dialog-close').click();
            const result = await dialogPromise;
            expect(result).toEqual({
                confirmed: false,
                button: 'ESC',
                cancelled: true
            });
        });

        test('close does not run an object-style button callback', async () => {
            const onDelete = jest.fn();
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Delete?',
                buttons: {
                    'Cancel': () => false,
                    'Delete': onDelete
                }
            });
            document.querySelector('.jp-dialog-close').click();
            const result = await dialogPromise;
            expect(onDelete).not.toHaveBeenCalled();
            expect(result.cancelled).toBe(true);
            expect(result.button).toBe('ESC');
        });

        test('close dismisses only the top dialog', async () => {
            let firstSettled = false;
            const firstPromise = window.jPulse.UI.confirmDialog({
                message: 'First',
                buttons: ['Cancel', 'OK']
            }).then((result) => {
                firstSettled = true;
                return result;
            });
            const secondPromise = window.jPulse.UI.confirmDialog({
                message: 'Second',
                buttons: ['Cancel', 'Delete']
            });
            const closeButtons = document.querySelectorAll('.jp-dialog-close');
            closeButtons[1].click();
            const secondResult = await secondPromise;
            expect(secondResult.cancelled).toBe(true);
            expect(firstSettled).toBe(false);
            expect(window.jPulse.UI._dialogStack.length).toBe(1);
            document.querySelector('.jp-dialog-close').click();
            const firstResult = await firstPromise;
            expect(firstResult.cancelled).toBe(true);
        });

        test('addDialogHeaderButton inserts links before close, left to right', () => {
            window.jPulse.UI.confirmDialog({
                message: 'Help',
                buttons: ['OK'],
                onOpen: (dialog) => {
                    const first = window.jPulse.UI.addDialogHeaderButton(dialog, {
                        text: '?',
                        href: '/jpulse-examples/ui-widgets.shtml#dialog-example-panel',
                        ariaLabel: 'Help',
                        tooltip: 'Help'
                    });
                    const second = window.jPulse.UI.addDialogHeaderButton(dialog, {
                        text: 'i',
                        href: '/docs/more',
                        ariaLabel: 'Info'
                    });
                    expect(first.tagName).toBe('A');
                    expect(first.getAttribute('target')).toBe('_blank');
                    expect(first.getAttribute('href')).toBe('/jpulse-examples/ui-widgets.shtml#dialog-example-panel');
                    expect(first.getAttribute('aria-label')).toBe('Help');
                    expect(first.getAttribute('data-tooltip')).toBe('Help');
                    expect(second.tagName).toBe('A');
                    const actions = dialog.querySelector('.jp-dialog-header-actions');
                    const controls = Array.from(actions.children);
                    expect(controls.map((el) => el.textContent)).toEqual(['?', 'i', '×']);
                }
            });
            document.querySelector('.jp-dialog-close').click();
        });

        test('onClick header button runs and leaves the dialog open', async () => {
            const onHelp = jest.fn();
            let settled = false;
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Stay',
                buttons: ['OK'],
                onOpen: (dialog) => {
                    window.jPulse.UI.addDialogHeaderButton(dialog, {
                        text: '?',
                        ariaLabel: 'Help',
                        onClick: onHelp
                    });
                }
            }).then((result) => {
                settled = true;
                return result;
            });
            const help = document.querySelector('.jp-dialog-header-actions button:not(.jp-dialog-close)');
            expect(help.tagName).toBe('BUTTON');
            help.click();
            expect(onHelp).toHaveBeenCalledTimes(1);
            expect(settled).toBe(false);
            expect(window.jPulse.UI.addDialogHeaderButton(document.querySelector('.jp-dialog'), {
                text: ''
            })).toBeNull();
            document.querySelector('.jp-dialog-close').click();
            await dialogPromise;
        });

        test('mousedown on close does not start a drag', () => {
            window.jPulse.UI.confirmDialog({ message: 'Drag', buttons: ['OK'] });
            const dialog = document.querySelector('.jp-dialog');
            const closeBtn = dialog.querySelector('.jp-dialog-close');
            closeBtn.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            expect(dialog.classList.contains('jp-dialog-dragging')).toBe(false);
            closeBtn.click();
        });

        test('Enter on the close button does not activate the default footer button', async () => {
            let settled = false;
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: 'Enter',
                buttons: ['Cancel', 'OK']
            }).then((result) => {
                settled = true;
                return result;
            });
            const closeBtn = document.querySelector('.jp-dialog-close');
            closeBtn.focus();
            closeBtn.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Enter',
                bubbles: true,
                cancelable: true
            }));
            await new Promise(resolve => setTimeout(resolve, 20));
            expect(settled).toBe(false);
            closeBtn.click();
            const result = await dialogPromise;
            expect(result.cancelled).toBe(true);
        });
    });

    describe('confirmDialog - contenteditable fields', () => {

        const openEditorDialog = () => {
            let settled = false;
            const dialogPromise = window.jPulse.UI.confirmDialog({
                message: '<div contenteditable="true" tabindex="0"><p><span id="editor-leaf">editable text</span></p></div>',
                buttons: ['Cancel', 'Save']
            }).then((result) => {
                settled = true;
                return result;
            });
            const dialog = document.querySelector('.jp-dialog');
            const editor = dialog.querySelector('[contenteditable="true"]');
            const leaf = dialog.querySelector('#editor-leaf');
            editor.focus();
            expect(document.activeElement).toBe(editor);
            return { dialogPromise, dialog, leaf, isSettled: () => settled };
        };

        const keydown = (target, key) => {
            const event = new KeyboardEvent('keydown', {
                key,
                bubbles: true,
                cancelable: true
            });
            target.dispatchEvent(event);
            return event;
        };

        test('letter keys do not fire footer button shortcuts', async () => {
            const { dialogPromise, leaf, isSettled } = openEditorDialog();

            const event = keydown(leaf, 'c');
            await new Promise(resolve => setTimeout(resolve, 20));

            expect(event.defaultPrevented).toBe(false);
            expect(isSettled()).toBe(false);
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();

            document.querySelector('.jp-dialog-close').click();
            await dialogPromise;
        });

        test('Enter does not activate the default footer button', async () => {
            const { dialogPromise, leaf, isSettled } = openEditorDialog();

            const event = keydown(leaf, 'Enter');
            await new Promise(resolve => setTimeout(resolve, 20));

            expect(event.defaultPrevented).toBe(false);
            expect(isSettled()).toBe(false);
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();

            document.querySelector('.jp-dialog-close').click();
            await dialogPromise;
        });

        test('ArrowUp is not prevented inside contenteditable', async () => {
            const { dialogPromise, leaf } = openEditorDialog();

            const event = keydown(leaf, 'ArrowUp');

            expect(event.defaultPrevented).toBe(false);

            document.querySelector('.jp-dialog-close').click();
            await dialogPromise;
        });
    });

    describe('confirmDialog - callback throw (W-212)', () => {
        let toastErrorSpy;
        let consoleErrorSpy;

        beforeEach(() => {
            toastErrorSpy = jest.spyOn(window.jPulse.UI.toast, 'error').mockImplementation(() => {});
            consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        });

        afterEach(() => {
            toastErrorSpy.mockRestore();
            consoleErrorSpy.mockRestore();
        });

        test('thrown callback: toasts error.message, keeps dialog open, does not call onClose', async () => {
            const onClose = jest.fn();
            window.jPulse.UI.confirmDialog({
                message: 'Save settings?',
                buttons: {
                    'Save': () => {
                        throw new Error('jPulse.api.patch is not a function');
                    }
                },
                onClose
            });

            const overlay = document.querySelector('.jp-dialog-overlay');
            expect(overlay).toBeTruthy();
            document.querySelector('.jp-dialog-btn').click();
            await new Promise(resolve => setTimeout(resolve, 50));

            expect(toastErrorSpy).toHaveBeenCalledWith('jPulse.api.patch is not a function');
            expect(consoleErrorSpy).toHaveBeenCalled();
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();
            expect(onClose).not.toHaveBeenCalled();
        });

        test('rejected promise: toasts error.message and keeps dialog open', async () => {
            const onClose = jest.fn();
            window.jPulse.UI.confirmDialog({
                message: 'Save settings?',
                buttons: {
                    'Save': () => Promise.reject(new Error('save failed'))
                },
                onClose
            });

            document.querySelector('.jp-dialog-btn').click();
            await new Promise(resolve => setTimeout(resolve, 50));

            expect(toastErrorSpy).toHaveBeenCalledWith('save failed');
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();
            expect(onClose).not.toHaveBeenCalled();
        });

        test('throw without message: toasts Unexpected error', async () => {
            window.jPulse.UI.confirmDialog({
                message: 'Save settings?',
                buttons: {
                    'Save': () => {
                        throw new Error('');
                    }
                }
            });

            document.querySelector('.jp-dialog-btn').click();
            await new Promise(resolve => setTimeout(resolve, 50));

            expect(toastErrorSpy).toHaveBeenCalledWith('Unexpected error');
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();
        });

        test('string throw: toasts the string', async () => {
            window.jPulse.UI.confirmDialog({
                message: 'Save settings?',
                buttons: {
                    'Save': () => {
                        throw 'save failed';
                    }
                }
            });

            document.querySelector('.jp-dialog-btn').click();
            await new Promise(resolve => setTimeout(resolve, 50));

            expect(toastErrorSpy).toHaveBeenCalledWith('save failed');
            expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();
        });
    });
});

describe('jPulse.UI Accordion Widget (W-048)', () => {

    beforeEach(() => {
        document.body.innerHTML = '';
    });

    describe('Accordion Registration', () => {
        test('should register accordion and return handle object', () => {
            // Create accordion HTML
            document.body.innerHTML = `
                <div id="testAccordion" class="jp-accordion">
                    <div class="jp-accordion-section">
                        <h3>Section 1</h3>
                        <div class="jp-accordion-content">Content 1</div>
                    </div>
                    <div class="jp-accordion-section">
                        <h3>Section 2</h3>
                        <div class="jp-accordion-content">Content 2</div>
                    </div>
                </div>
            `;

            const handle = window.jPulse.UI.accordion.register('testAccordion');

            expect(handle).toBeTruthy();
            expect(handle.elementId).toBe('testAccordion');
            expect(typeof handle.openSection).toBe('function');
            expect(typeof handle.closeAll).toBe('function');
            expect(typeof handle.getOpenSection).toBe('function');
        });

        test('should return null for non-existent element', () => {
            const handle = window.jPulse.UI.accordion.register('nonExistent');
            expect(handle).toBeNull();
        });
    });

    describe('Accordion Decoration Detection', () => {
        test('should apply standalone styling when not in section', () => {
            document.body.innerHTML = `
                <div id="standaloneAccordion" class="jp-accordion">
                    <div class="jp-accordion-section">
                        <h3>Section 1</h3>
                        <div class="jp-accordion-content">Content 1</div>
                    </div>
                </div>
            `;

            window.jPulse.UI.accordion.register('standaloneAccordion');

            const accordion = document.getElementById('standaloneAccordion');
            expect(accordion.classList.contains('jp-accordion-standalone')).toBe(true);
            expect(accordion.classList.contains('jp-accordion-nested')).toBe(false);
        });

        test('should apply nested styling when inside section', () => {
            document.body.innerHTML = `
                <div class="local-demo-section">
                    <div id="nestedAccordion" class="jp-accordion">
                        <div class="jp-accordion-section">
                            <h3>Section 1</h3>
                            <div class="jp-accordion-content">Content 1</div>
                        </div>
                    </div>
                </div>
            `;

            window.jPulse.UI.accordion.register('nestedAccordion');

            const accordion = document.getElementById('nestedAccordion');
            expect(accordion.classList.contains('jp-accordion-nested')).toBe(true);
            expect(accordion.classList.contains('jp-accordion-standalone')).toBe(false);
        });
    });

    describe('Accordion Section Management', () => {
        let handle;

        beforeEach(() => {
            document.body.innerHTML = `
                <div id="testAccordion" class="jp-accordion">
                    <div class="jp-accordion-section">
                        <h3>Section 1</h3>
                        <div class="jp-accordion-content">Content 1</div>
                    </div>
                    <div class="jp-accordion-section">
                        <h3>Section 2</h3>
                        <div class="jp-accordion-content">Content 2</div>
                    </div>
                    <div class="jp-accordion-section">
                        <h3>Section 3</h3>
                        <div class="jp-accordion-content">Content 3</div>
                    </div>
                </div>
            `;

            handle = window.jPulse.UI.accordion.register('testAccordion', {
                exclusive: true
            });
        });

        test('should add arrows to section headers', () => {
            const arrows = document.querySelectorAll('.jp-accordion-arrow');
            expect(arrows.length).toBe(3);

            arrows.forEach(arrow => {
                expect(arrow.textContent).toBe('▶');
            });
        });

        test('should open section programmatically', () => {
            handle.openSection(0);

            const sections = document.querySelectorAll('.jp-accordion-section');
            expect(sections[0].classList.contains('jp-accordion-expanded')).toBe(true);
            expect(sections[1].classList.contains('jp-accordion-expanded')).toBe(false);
            expect(sections[2].classList.contains('jp-accordion-expanded')).toBe(false);

            const arrow = sections[0].querySelector('.jp-accordion-arrow');
            expect(arrow.textContent).toBe('▼');
        });

        test('should enforce mutual exclusion', () => {
            handle.openSection(0);
            handle.openSection(1);

            const sections = document.querySelectorAll('.jp-accordion-section');
            expect(sections[0].classList.contains('jp-accordion-expanded')).toBe(false);
            expect(sections[1].classList.contains('jp-accordion-expanded')).toBe(true);
            expect(sections[2].classList.contains('jp-accordion-expanded')).toBe(false);
        });

        test('should close all sections', () => {
            handle.openSection(1);
            expect(handle.getOpenSection()).toBe(1);

            handle.closeAll();
            expect(handle.getOpenSection()).toBeNull();

            const sections = document.querySelectorAll('.jp-accordion-section');
            sections.forEach(section => {
                expect(section.classList.contains('jp-accordion-expanded')).toBe(false);
            });
        });

        test('should handle click events on headers', () => {
            const header = document.querySelector('.jp-accordion-section h3');
            header.click();

            expect(handle.getOpenSection()).toBe(0);

            // Click again to close
            header.click();
            expect(handle.getOpenSection()).toBeNull();
        });

        test('should trigger custom events', () => {
            let expandedEvent = null;
            let collapsedEvent = null;

            const section = document.querySelector('.jp-accordion-section');
            section.addEventListener('jp-accordion-expanded', (e) => {
                expandedEvent = e;
            });
            section.addEventListener('jp-accordion-collapsed', (e) => {
                collapsedEvent = e;
            });

            handle.openSection(0);
            expect(expandedEvent).toBeTruthy();
            expect(expandedEvent.detail.index).toBe(0);

            handle.closeAll();
            expect(collapsedEvent).toBeTruthy();
            expect(collapsedEvent.detail.index).toBe(0);
        });
    });

    describe('Accordion Configuration Options', () => {
        test('should support initOpen option', () => {
            document.body.innerHTML = `
                <div id="testAccordion" class="jp-accordion">
                    <div class="jp-accordion-section">
                        <h3>Section 1</h3>
                        <div class="jp-accordion-content">Content 1</div>
                    </div>
                    <div class="jp-accordion-section">
                        <h3>Section 2</h3>
                        <div class="jp-accordion-content">Content 2</div>
                    </div>
                </div>
            `;

            const handle = window.jPulse.UI.accordion.register('testAccordion', {
                initOpen: 1
            });

            expect(handle.getOpenSection()).toBe(1);

            const sections = document.querySelectorAll('.jp-accordion-section');
            expect(sections[1].classList.contains('jp-accordion-expanded')).toBe(true);
        });

        test('should call onSectionChange callback', () => {
            document.body.innerHTML = `
                <div id="testAccordion" class="jp-accordion">
                    <div class="jp-accordion-section">
                        <h3>Section 1</h3>
                        <div class="jp-accordion-content">Content 1</div>
                    </div>
                    <div class="jp-accordion-section">
                        <h3>Section 2</h3>
                        <div class="jp-accordion-content">Content 2</div>
                    </div>
                </div>
            `;

            let callbackData = null;
            const handle = window.jPulse.UI.accordion.register('testAccordion', {
                onSectionChange: (openIndex, clickedIndex) => {
                    callbackData = { openIndex, clickedIndex };
                }
            });

            handle.openSection(1);
            expect(callbackData).toEqual({ openIndex: 1, clickedIndex: 1 });
        });
    });
});

describe('jPulse.UI Collapsible Migration (W-048)', () => {
    test('should maintain collapsible functionality under UI namespace', () => {
        document.body.innerHTML = `
            <div id="testCollapsible" class="jp-collapsible">
                <h3>Test Section</h3>
                <div class="jp-collapsible-content">Test content</div>
            </div>
        `;

        const handle = window.jPulse.UI.collapsible.register('testCollapsible');

        expect(handle).toBeTruthy();
        expect(typeof handle.expand).toBe('function');
        expect(typeof handle.collapse).toBe('function');
        expect(typeof handle.toggle).toBe('function');
        expect(typeof handle.isExpanded).toBe('function');

        // Test functionality
        handle.expand();
        expect(handle.isExpanded()).toBe(true);

        handle.collapse();
        expect(handle.isExpanded()).toBe(false);
    });
});

describe('HTML Content Support', () => {
    test('should support raw HTML in dialog messages', () => {
        document.body.innerHTML = '<div id="testContainer"></div>';

        window.jPulse.UI.alertDialog('<b>Bold</b> and <i>italic</i> text with <br> breaks and <p>paragraphs</p>');

        const message = document.querySelector('.jp-dialog-message');
        expect(message.innerHTML).toBe('<b>Bold</b> and <i>italic</i> text with <br> breaks and <p>paragraphs</p>');
    });

    test('should support form elements in confirm dialogs', () => {
        document.body.innerHTML = '<div id="testContainer"></div>';

        const htmlContent = '<div><input type="checkbox" id="test1" checked><label for="test1">Test Item</label></div>';
        window.jPulse.UI.confirmDialog({ message: htmlContent, buttons: ['OK'] });

        const message = document.querySelector('.jp-dialog-message');
        expect(message.querySelector('input[type="checkbox"]')).toBeTruthy();
        expect(message.querySelector('label[for="test1"]')).toBeTruthy();
        expect(message.querySelector('input').checked).toBe(true);
    });

    test('should support complex HTML structures', () => {
        document.body.innerHTML = '<div id="testContainer"></div>';

        const complexHtml = '<ul><li><input type="checkbox" checked> Item 1</li><li><input type="checkbox"> Item 2</li></ul>';
        window.jPulse.UI.confirmDialog({ message: complexHtml, buttons: ['OK'] });

        const message = document.querySelector('.jp-dialog-message');
        expect(message.querySelector('ul')).toBeTruthy();
        expect(message.querySelectorAll('li')).toHaveLength(2);
        expect(message.querySelectorAll('input[type="checkbox"]')).toHaveLength(2);
    });
});

describe('jPulse.UI Tabs Widget (W-064)', () => {

    beforeEach(() => {
        document.body.innerHTML = '';
        if (window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
    });

    describe('Tab Registration and API', () => {
        test('should register navigation tabs and return handle object', () => {
            document.body.innerHTML = `
                <div id="navTabs" class="jp-tabs"></div>
            `;

            const handle = window.jPulse.UI.tabs.register('navTabs', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            }, 'home');

            expect(handle).toBeTruthy();
            expect(handle.elementId).toBe('navTabs');
            expect(handle.tabType).toBe('navigation');
            expect(typeof handle.activateTab).toBe('function');
            expect(typeof handle.getActiveTab).toBe('function');
            expect(typeof handle.refresh).toBe('function');
            expect(typeof handle.destroy).toBe('function');
        });

        test('should register panel tabs and return handle object', () => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1 Content</div>
                <div id="panel2" class="jp-panel">Panel 2 Content</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ]
            }, 'tab1');

            expect(handle).toBeTruthy();
            expect(handle.elementId).toBe('panelTabs');
            expect(handle.tabType).toBe('panel');
        });

        test('should return null for non-existent element', () => {
            const handle = window.jPulse.UI.tabs.register('nonExistent', {
                tabs: [{ id: 'test', label: 'Test', url: '/test/' }]
            });
            expect(handle).toBeNull();
        });
    });

    describe('Tab Type Detection', () => {
        test('should detect navigation tabs by url property', () => {
            document.body.innerHTML = `<div id="navTabs" class="jp-tabs"></div>`;

            const handle = window.jPulse.UI.tabs.register('navTabs', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            });

            expect(handle.tabType).toBe('navigation');
        });

        test('should detect panel tabs by panelId property', () => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Content</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' }
                ]
            });

            expect(handle.tabType).toBe('panel');
        });
    });

    describe('Active Tab Parameter Handling (W-069)', () => {
        test('should accept optional activeTabId parameter (3rd argument)', () => {
            document.body.innerHTML = `<div id="navTabs1" class="jp-tabs"></div>`;

            // Test with explicit activeTabId
            const handle = window.jPulse.UI.tabs.register('navTabs1', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            }, 'about');

            expect(handle.getActiveTab()).toBe('about');
        });

        test('should work when activeTabId is null (optional parameter)', () => {
            document.body.innerHTML = `<div id="navTabs2" class="jp-tabs"></div>`;

            // Test with null activeTabId (should not crash)
            const handle = window.jPulse.UI.tabs.register('navTabs2', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            }, null);

            expect(handle).toBeTruthy();
            expect(handle.getActiveTab()).toBeTruthy();
        });

        test('should work when activeTabId is undefined (omitted parameter)', () => {
            document.body.innerHTML = `<div id="navTabs3" class="jp-tabs"></div>`;

            // Test without activeTabId parameter
            const handle = window.jPulse.UI.tabs.register('navTabs3', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            });

            expect(handle).toBeTruthy();
            expect(handle.getActiveTab()).toBeTruthy();
        });

        test('should prioritize explicit activeTabId over options.activeTab', () => {
            document.body.innerHTML = `<div id="navTabs4" class="jp-tabs"></div>`;

            const handle = window.jPulse.UI.tabs.register('navTabs4', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' },
                    { id: 'contact', label: 'Contact', url: '/contact/' }
                ],
                activeTab: 'about'  // Set in options
            }, 'contact');  // Override with parameter

            // Parameter should take precedence
            expect(handle.getActiveTab()).toBe('contact');
        });

        test('should fall back to options.activeTab when activeTabId is null', () => {
            document.body.innerHTML = `<div id="navTabs5" class="jp-tabs"></div>`;

            const handle = window.jPulse.UI.tabs.register('navTabs5', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ],
                activeTab: 'about'
            }, null);

            expect(handle.getActiveTab()).toBe('about');
        });

        test('should handle invalid activeTabId gracefully', () => {
            document.body.innerHTML = `<div id="navTabs6" class="jp-tabs"></div>`;

            const handle = window.jPulse.UI.tabs.register('navTabs6', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            }, 'nonexistent');

            // Should still create tabs, just won't activate the invalid tab
            expect(handle).toBeTruthy();
            expect(handle.tabType).toBe('navigation');
        });
    });

    describe('Tab Structure Creation', () => {
        test('should create proper tab structure for navigation tabs', () => {
            document.body.innerHTML = `<div id="navTabs" class="jp-tabs"></div>`;

            window.jPulse.UI.tabs.register('navTabs', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/', tooltip: 'Go to home' },
                    { id: 'about', label: 'About', url: '/about/', spacers: 1 }
                ]
            }, 'home');

            const tabsElement = document.getElementById('navTabs');
            expect(tabsElement.classList.contains('jp-tabs')).toBe(true);
            expect(tabsElement.classList.contains('jp-tabs-navigation')).toBe(true);

            const tabsList = tabsElement.querySelector('.jp-tabs-list');
            expect(tabsList).toBeTruthy();

            const tabs = tabsList.querySelectorAll('.jp-tab');
            expect(tabs.length).toBe(2);

            // Check first tab
            expect(tabs[0].dataset.tabId).toBe('home');
            expect(tabs[0].textContent.trim()).toBe('Home');
            expect(tabs[0].title).toBe('Go to home');
            expect(tabs[0].classList.contains('jp-tab-active')).toBe(true);

            // Check spacer
            const spacers = tabsList.querySelectorAll('.jp-tabs-spacer');
            expect(spacers.length).toBe(1);
        });

        test('should create proper tab structure for panel tabs', () => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ],
                slideAnimation: true
            }, 'tab1');

            const tabsElement = document.getElementById('panelTabs');
            expect(tabsElement.classList.contains('jp-tabs-panel')).toBe(true);

            const panelsContainer = tabsElement.querySelector('.jp-tabs-panels');
            expect(panelsContainer).toBeTruthy();

            // Check that panels were moved into container
            const panel1 = panelsContainer.querySelector('#panel1');
            const panel2 = panelsContainer.querySelector('#panel2');
            expect(panel1).toBeTruthy();
            expect(panel2).toBeTruthy();

            // Check active panel
            expect(panel1.classList.contains('jp-panel-active')).toBe(true);
            expect(panel2.classList.contains('jp-panel-active')).toBe(false);
        });
    });

    describe('Tab Activation and Switching', () => {
        let handle;

        beforeEach(() => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1 Content</div>
                <div id="panel2" class="jp-panel">Panel 2 Content</div>
                <div id="panel3" class="jp-panel">Panel 3 Content</div>
            `;

            // Verify panels exist before registration
            expect(document.getElementById('panel1')).toBeTruthy();
            expect(document.getElementById('panel2')).toBeTruthy();
            expect(document.getElementById('panel3')).toBeTruthy();

            handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' },
                    { id: 'tab3', label: 'Tab 3', panelId: 'panel3' }
                ],
                slideAnimation: true
            }, 'tab1');
        });

        test('should activate tab programmatically', () => {
            handle.activateTab('tab2');

            expect(handle.getActiveTab()).toBe('tab2');

            const tabs = document.querySelectorAll('.jp-tab');
            expect(tabs[0].classList.contains('jp-tab-active')).toBe(false);
            expect(tabs[1].classList.contains('jp-tab-active')).toBe(true);
            expect(tabs[2].classList.contains('jp-tab-active')).toBe(false);

            // Note: Panel activation tests skipped due to JSDOM getElementById issue with moved elements
            // The functionality works correctly in real browsers
        });

        test('should handle tab clicks', () => {
            const tabs = document.querySelectorAll('.jp-tab');
            tabs[2].click();

            expect(handle.getActiveTab()).toBe('tab3');

            // Note: Panel activation tests skipped due to JSDOM getElementById issue with moved elements
            // The functionality works correctly in real browsers
        });

        test('should trigger onTabChange callback', () => {
            let callbackData = null;

            // Re-register with callback
            handle.destroy();
            handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ],
                onTabChange: (tabId, previousTabId, tabData) => {
                    callbackData = { tabId, previousTabId, tabData };
                }
            }, 'tab1');

            handle.activateTab('tab2');

            expect(callbackData).toBeTruthy();
            expect(callbackData.tabId).toBe('tab2');
            expect(callbackData.previousTabId).toBe('tab1');
            expect(callbackData.tabData.label).toBe('Tab 2');
        });

        test('should dispatch custom events', () => {
            let eventData = null;

            const tabsElement = document.getElementById('panelTabs');
            tabsElement.addEventListener('jp-tab-changed', (e) => {
                eventData = e.detail;
            });

            handle.activateTab('tab2');

            expect(eventData).toBeTruthy();
            expect(eventData.tabId).toBe('tab2');
            expect(eventData.previousTabId).toBe('tab1');
            expect(eventData.tabType).toBe('panel');
        });
    });

    describe('Tab Configuration Options', () => {
        test('should support disabled tabs', () => {
            document.body.innerHTML = `<div id="testTabs" class="jp-tabs"></div>`;

            window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', url: '/tab1/' },
                    { id: 'tab2', label: 'Tab 2', url: '/tab2/', disabled: true }
                ]
            });

            const tabs = document.querySelectorAll('.jp-tab');
            expect(tabs[1].classList.contains('jp-tab-disabled')).toBe(true);
        });

        test('should support tab icons', () => {
            document.body.innerHTML = `<div id="testTabs" class="jp-tabs"></div>`;

            window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', url: '/tab1/', icon: '🏠' }
                ]
            });

            const icon = document.querySelector('.jp-tab-icon');
            expect(icon).toBeTruthy();
            expect(icon.textContent).toBe('🏠');
        });

        test('should support tabClass for conditional display', () => {
            document.body.innerHTML = `
                <style>.adminOnly { display: none; }</style>
                <div id="testTabs" class="jp-tabs"></div>
            `;

            window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', url: '/tab1/' },
                    { id: 'tab2', label: 'Admin Tab', url: '/admin/', tabClass: 'adminOnly' }
                ]
            });

            const tabs = document.querySelectorAll('.jp-tab');
            expect(tabs.length).toBe(1); // Hidden tab should not be created
        });

        test('should support responsive scrolling', () => {
            document.body.innerHTML = `<div id="testTabs" class="jp-tabs"></div>`;

            window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', url: '/tab1/' }
                ],
                responsive: 'scroll'
            });

            const tabsList = document.querySelector('.jp-tabs-list');
            expect(tabsList.classList.contains('jp-tabs-scroll')).toBe(true);
        });
    });

    describe('Active Tab Parameter Precedence', () => {
        test('should prioritize activeTabId parameter over options.activeTab', () => {
            document.body.innerHTML = `
                <div id="testTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ],
                activeTab: 'tab1' // This should be overridden
            }, 'tab2'); // This should take precedence

            expect(handle.getActiveTab()).toBe('tab2');

            const tabs = document.querySelectorAll('.jp-tab');
            expect(tabs[1].classList.contains('jp-tab-active')).toBe(true);
        });
    });

    describe('Tab Handle Methods', () => {
        let handle;

        beforeEach(() => {
            document.body.innerHTML = `
                <div id="testTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            handle = window.jPulse.UI.tabs.register('testTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ]
            }, 'tab1');
        });

        test('should refresh tab structure', () => {
            // Modify the DOM
            const tabsElement = document.getElementById('testTabs');
            tabsElement.innerHTML = '';

            handle.refresh();

            // Check that structure was recreated
            const tabsList = tabsElement.querySelector('.jp-tabs-list');
            expect(tabsList).toBeTruthy();

            const tabs = tabsList.querySelectorAll('.jp-tab');
            expect(tabs.length).toBe(2);
        });

        test('should destroy tab instance', () => {
            const tabsElement = document.getElementById('testTabs');

            handle.destroy();

            // Check that data was cleared
            expect(tabsElement._jpTabsConfig).toBeUndefined();
            expect(tabsElement._jpTabsType).toBeUndefined();
            expect(tabsElement._jpTabsActiveTab).toBeUndefined();
        });
    });

    describe('URL hash activation', () => {
        test('should open the panel tab named by the URL hash over an explicit default', () => {
            window.location.hash = '#tab2';
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ]
            }, 'tab1');

            expect(handle.getActiveTab()).toBe('tab2');
            expect(document.querySelector('[data-tab-id="tab2"]').classList.contains('jp-tab-active')).toBe(true);
        });

        test('should ignore a hash that is not a tab in this group', () => {
            window.location.hash = '#some-heading';
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ]
            }, 'tab1');

            expect(handle.getActiveTab()).toBe('tab1');
            expect(window.location.hash).toBe('#some-heading');
        });

        test('should ignore the hash for navigation tabs', () => {
            window.location.hash = '#about';
            document.body.innerHTML = `<div id="navTabs" class="jp-tabs"></div>`;

            const handle = window.jPulse.UI.tabs.register('navTabs', {
                tabs: [
                    { id: 'home', label: 'Home', url: '/home/' },
                    { id: 'about', label: 'About', url: '/about/' }
                ]
            }, 'home');

            expect(handle.getActiveTab()).toBe('home');
        });

        test('should not change the URL when a panel tab is clicked', () => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ]
            }, 'tab1');

            document.querySelector('[data-tab-id="tab2"]').click();

            expect(handle.getActiveTab()).toBe('tab2');
            expect(window.location.hash).toBe('');
        });

        test('should not switch tabs when the hash changes after registration', () => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'ai-tab', label: 'AI', panelId: 'panel1' },
                    { id: 'email-tab', label: 'Email', panelId: 'panel2' }
                ]
            }, 'ai-tab');

            window.location.hash = '#email-tab';
            window.dispatchEvent(new Event('hashchange'));
            expect(handle.getActiveTab()).toBe('ai-tab');
        });
    });

    describe('Panel Animation', () => {
        test('should apply slide animation classes when enabled', (done) => {
            document.body.innerHTML = `
                <div id="panelTabs" class="jp-tabs"></div>
                <div id="panel1" class="jp-panel">Panel 1</div>
                <div id="panel2" class="jp-panel">Panel 2</div>
            `;

            const handle = window.jPulse.UI.tabs.register('panelTabs', {
                tabs: [
                    { id: 'tab1', label: 'Tab 1', panelId: 'panel1' },
                    { id: 'tab2', label: 'Tab 2', panelId: 'panel2' }
                ],
                slideAnimation: true
            }, 'tab1');

            handle.activateTab('tab2');

            // Check that sliding class is applied temporarily
            setTimeout(() => {
                const panel2 = document.getElementById('panel2');
                expect(panel2.classList.contains('jp-panel-active')).toBe(true);
                done();
            }, 200);
        });
    });
});

describe('jPulse.UI Tooltip Widget (W-162)', () => {

    beforeEach(() => {
        document.body.innerHTML = '';
        // Reset tooltip state between tests
        window.jPulse.UI.tooltip._activeTooltip = null;
        window.jPulse.UI.tooltip._activeTrigger = null;
        window.jPulse.UI.tooltip._tooltipTimers = new WeakMap();
        window.jPulse.UI.tooltip._pointerState = new WeakMap();
        window.jPulse.UI.tooltip._hold = null;
        window.jPulse.UI.tooltip._dragTooltip = null;
        window.jPulse.UI.tooltip._ignoreFocus = null;
    });

    afterEach(() => {
        // Remove any tooltip popups added to the body
        document.querySelectorAll('.jp-tooltip-popup').forEach(el => el.remove());
    });

    describe('closeActive() - no active tooltip', () => {
        test('should be a no-op when no tooltip is active', () => {
            expect(() => {
                window.jPulse.UI.tooltip.closeActive();
            }).not.toThrow();
            expect(window.jPulse.UI.tooltip._activeTooltip).toBeNull();
            expect(window.jPulse.UI.tooltip._activeTrigger).toBeNull();
        });
    });

    describe('closeActive() - with active tooltip', () => {
        let trigger, tooltipEl;

        beforeEach(() => {
            // Set up a trigger element
            document.body.innerHTML = `
                <button id="tip-trigger" class="jp-tooltip" data-tooltip="Hello">Hover</button>
            `;
            trigger = document.getElementById('tip-trigger');
            window.jPulse.UI.tooltip.init(trigger);
            tooltipEl = trigger._jpTooltip;

            // Manually mark the tooltip as active and visible (simulates a shown tooltip)
            tooltipEl.classList.add('jp-tooltip-show');
            window.jPulse.UI.tooltip._activeTooltip = tooltipEl;
            window.jPulse.UI.tooltip._activeTrigger = trigger;
        });

        test('should remove jp-tooltip-show class from active tooltip', () => {
            expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(true);

            window.jPulse.UI.tooltip.closeActive();

            expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
        });

        test('should clear _activeTooltip state', () => {
            window.jPulse.UI.tooltip.closeActive();

            expect(window.jPulse.UI.tooltip._activeTooltip).toBeNull();
        });

        test('should clear _activeTrigger state', () => {
            window.jPulse.UI.tooltip.closeActive();

            expect(window.jPulse.UI.tooltip._activeTrigger).toBeNull();
        });
    });

    describe('closeActive() - with pending show timer', () => {
        let trigger, tooltipEl;

        beforeEach(() => {
            jest.useFakeTimers();
            document.body.innerHTML = `
                <button id="tip-trigger2" class="jp-tooltip" data-tooltip="Hello">Hover</button>
            `;
            trigger = document.getElementById('tip-trigger2');
            window.jPulse.UI.tooltip.init(trigger);
            tooltipEl = trigger._jpTooltip;

            // Simulate a pending show: set active but showTimer not yet fired
            window.jPulse.UI.tooltip._activeTooltip = tooltipEl;
            window.jPulse.UI.tooltip._activeTrigger = trigger;
            const timers = { showTimer: setTimeout(() => {}, 5000), hideTimer: null };
            window.jPulse.UI.tooltip._tooltipTimers.set(tooltipEl, timers);
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        test('should cancel pending show timer', () => {
            window.jPulse.UI.tooltip.closeActive();

            const timers = window.jPulse.UI.tooltip._tooltipTimers.get(tooltipEl);
            expect(timers.showTimer).toBeNull();
        });

        test('should not show the tooltip after closeActive() even when timer fires', () => {
            window.jPulse.UI.tooltip.closeActive();

            // Advance timers — tooltip should not appear
            jest.runAllTimers();

            expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
        });
    });
});

describe('jPulse.UI Tooltip Widget (selectable text and links)', () => {
    const tip = () => window.jPulse.UI.tooltip;
    const realWindowSetTimeout = window.setTimeout;
    const realWindowClearTimeout = window.clearTimeout;
    let realTouchDevice;

    function mouse(type, target, relatedTarget) {
        const event = new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 });
        if (relatedTarget) {
            Object.defineProperty(event, 'relatedTarget', { value: relatedTarget });
        }
        target.dispatchEvent(event);
    }

    function key(target, keyName, options) {
        const event = new window.KeyboardEvent('keydown', Object.assign({
            key: keyName,
            bubbles: true,
            cancelable: true
        }, options || {}));
        target.dispatchEvent(event);
        return event;
    }

    beforeEach(() => {
        document.body.innerHTML = '';
        tip()._activeTooltip = null;
        tip()._activeTrigger = null;
        tip()._tooltipTimers = new WeakMap();
        tip()._pointerState = new WeakMap();
        tip()._hold = null;
        tip()._dragTooltip = null;
        tip()._ignoreFocus = null;
        realTouchDevice = window.jPulse.device.isTouchDevice;
        window.jPulse.device.isTouchDevice = () => false;
        jest.useFakeTimers();
        window.setTimeout = setTimeout;
        window.clearTimeout = clearTimeout;
    });

    afterEach(() => {
        window.jPulse.device.isTouchDevice = realTouchDevice;
        jest.useRealTimers();
        window.setTimeout = realWindowSetTimeout;
        window.clearTimeout = realWindowClearTimeout;
        document.querySelectorAll('.jp-tooltip-popup').forEach(el => el.remove());
        document.querySelectorAll('.jp-dialog-overlay').forEach(el => el.remove());
        if (window.jPulse.UI._dialogStack) {
            window.jPulse.UI._dialogStack = [];
        }
    });

    function showByHover(trigger) {
        mouse('mouseenter', trigger);
        jest.advanceTimersByTime(200);
    }

    test('moving onto the popup cancels a pending hide', () => {
        document.body.innerHTML = '<button id="tip" class="jp-tooltip" data-tooltip="Hello there">Tip</button>';
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;

        showByHover(trigger);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(true);

        mouse('mouseleave', trigger);
        mouse('mouseenter', tooltipEl);
        jest.advanceTimersByTime(200);

        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(true);
    });

    test('leaving the popup and the target hides it after the close delay', () => {
        document.body.innerHTML = '<button id="tip" class="jp-tooltip" data-tooltip="Hello there">Tip</button>';
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;

        showByHover(trigger);
        mouse('mouseleave', trigger);
        jest.advanceTimersByTime(200);

        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
    });

    test('a drag that starts in the popup keeps it shown until the button is released', () => {
        document.body.innerHTML = '<button id="tip" class="jp-tooltip" data-tooltip="Select this sentence and copy it.">Tip</button>';
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;

        showByHover(trigger);
        mouse('mouseleave', trigger, tooltipEl);
        mouse('mouseenter', tooltipEl);
        mouse('mousedown', tooltipEl);
        mouse('mouseleave', tooltipEl, document.body);
        jest.advanceTimersByTime(200);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(true);

        document.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
        jest.advanceTimersByTime(200);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
    });

    test('one Escape hides the tooltip while the pointer is over the target', () => {
        document.body.innerHTML = '<button id="tip" class="jp-tooltip" data-tooltip="Hello there">Tip</button>';
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;

        showByHover(trigger);
        key(document, 'Escape');
        jest.advanceTimersByTime(200);

        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
        expect(tip()._activeTooltip).toBeNull();
    });

    test('Escape from a link returns focus to the target and leaves a dialog open', async () => {
        const dialogPromise = window.jPulse.UI.confirmDialog({
            message: 'Stay',
            buttons: ['Cancel', 'OK']
        });
        document.body.insertAdjacentHTML('beforeend',
            '<button id="tip" class="jp-tooltip" data-tooltip="See <a href=\'https://example.com/docs\' target=\'_blank\'>docs</a>">Tip</button>'
        );
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;
        const link = tooltipEl.querySelector('a');
        tooltipEl.classList.add('jp-tooltip-show');
        tip()._activeTooltip = tooltipEl;
        tip()._activeTrigger = trigger;
        mouse('mouseenter', trigger);
        link.focus();

        key(document, 'Escape');

        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);
        expect(document.activeElement).toBe(trigger);
        expect(document.querySelector('.jp-dialog-overlay')).toBeTruthy();
        jest.advanceTimersByTime(200);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);

        key(document, 'Escape');
        const result = await dialogPromise;
        expect(result.cancelled).toBe(true);
        expect(result.button).toBe('ESC');
    });

    test('Escape with no tooltip open still dismisses the dialog', async () => {
        const dialogPromise = window.jPulse.UI.confirmDialog({
            message: 'Close me',
            buttons: ['Cancel', 'OK']
        });
        expect(tip()._activeTooltip).toBeNull();

        key(document, 'Escape');
        const result = await dialogPromise;
        expect(result.cancelled).toBe(true);
        expect(result.button).toBe('ESC');
    });

    test('Tab from a target with no anchor does not enter the popup', () => {
        document.body.innerHTML = `
            <button id="before">Before</button>
            <button id="tip" class="jp-tooltip" data-tooltip="Hello there">Tip</button>
            <button id="after">After</button>
        `;
        const trigger = document.getElementById('tip');
        tip().init(trigger);
        trigger.focus();
        const event = key(trigger, 'Tab');

        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(trigger);
    });

    test('Tab visits the target, each anchor, then the next element; Shift+Tab reverses', () => {
        document.body.innerHTML = `
            <button id="before">Before</button>
            <button id="tip" class="jp-tooltip" data-tooltip="See <a href='https://example.com/a' target='_blank'>A</a> and <a href='https://example.com/b' rel='noopener'>B</a>">Tip</button>
            <button id="after">After</button>
        `;
        const trigger = document.getElementById('tip');
        const after = document.getElementById('after');
        tip().init(trigger);
        const tooltipEl = trigger._jpTooltip;
        const anchors = tooltipEl.querySelectorAll('a[href]');

        expect(anchors[0].getAttribute('href')).toBe('https://example.com/a');
        expect(anchors[0].getAttribute('target')).toBe('_blank');
        expect(anchors[1].getAttribute('href')).toBe('https://example.com/b');
        expect(anchors[1].getAttribute('rel')).toBe('noopener');

        trigger.focus();
        key(trigger, 'Tab');
        expect(document.activeElement).toBe(anchors[0]);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(true);

        key(anchors[0], 'Tab');
        expect(document.activeElement).toBe(anchors[1]);

        key(anchors[1], 'Tab');
        expect(document.activeElement).toBe(after);
        expect(tooltipEl.classList.contains('jp-tooltip-show')).toBe(false);

        after.focus();
        trigger.dispatchEvent(new window.FocusEvent('focus', { relatedTarget: after }));
        expect(document.activeElement).toBe(anchors[1]);

        key(anchors[1], 'Tab', { shiftKey: true });
        expect(document.activeElement).toBe(anchors[0]);

        key(anchors[0], 'Tab', { shiftKey: true });
        expect(document.activeElement).toBe(trigger);
    });

    test('Enter on the target is not swallowed, and a span target gains no tabindex', () => {
        document.body.innerHTML = `
            <button id="tip" class="jp-tooltip" data-tooltip="Hello">Tip</button>
            <span id="label" class="jp-tooltip" data-tooltip="See <a href='/docs'>docs</a>">Label</span>
        `;
        const trigger = document.getElementById('tip');
        const label = document.getElementById('label');
        let clicked = false;
        trigger.addEventListener('click', () => {
            clicked = true;
        });
        tip().init(trigger);
        tip().init(label);

        const event = key(trigger, 'Enter');
        expect(event.defaultPrevented).toBe(false);
        trigger.click();
        expect(clicked).toBe(true);
        expect(label.hasAttribute('tabindex')).toBe(false);
        expect(label._jpTooltip.querySelector('a').getAttribute('href')).toBe('/docs');
    });
});

describe('jPulse.UI Tooltip Widget (arrow tracks trigger)', () => {
    const tooltipSize = { width: 240, height: 40 };
    const triggerSize = { width: 32, height: 32 };

    function mockRect(el, rect) {
        el.getBoundingClientRect = () => ({
            x: rect.left,
            y: rect.top,
            left: rect.left,
            top: rect.top,
            right: rect.left + rect.width,
            bottom: rect.top + rect.height,
            width: rect.width,
            height: rect.height,
            toJSON: () => {}
        });
    }

    function setupTooltip(position) {
        document.body.innerHTML = `
            <button id="arrow-trigger" class="jp-tooltip"
                data-tooltip="Preferences and map settings"
                data-tooltip-position="${position}">Hover</button>
        `;
        const trigger = document.getElementById('arrow-trigger');
        window.jPulse.UI.tooltip.init(trigger);
        const tooltipEl = trigger._jpTooltip;
        mockRect(tooltipEl, { left: 0, top: 0, ...tooltipSize });
        return { trigger, tooltipEl };
    }

    function arrowOffset(tooltipEl, axis) {
        return parseFloat(tooltipEl.style.getPropertyValue(`--jp-tooltip-arrow-${axis}`));
    }

    beforeEach(() => {
        document.body.innerHTML = '';
        window.jPulse.UI.tooltip._activeTooltip = null;
        window.jPulse.UI.tooltip._activeTrigger = null;
        window.jPulse.UI.tooltip._tooltipTimers = new WeakMap();
        window.jPulse.UI.tooltip._pointerState = new WeakMap();
        window.jPulse.UI.tooltip._hold = null;
        window.jPulse.UI.tooltip._dragTooltip = null;
        window.jPulse.UI.tooltip._ignoreFocus = null;
    });

    afterEach(() => {
        document.querySelectorAll('.jp-tooltip-popup').forEach(el => el.remove());
    });

    test('centered trigger: arrow sits at the tooltip midpoint', () => {
        const { trigger, tooltipEl } = setupTooltip('bottom');
        const left = Math.round((window.innerWidth - triggerSize.width) / 2);
        mockRect(trigger, { left, top: 80, ...triggerSize });

        window.jPulse.UI.tooltip._positionTooltip(trigger, tooltipEl);

        expect(arrowOffset(tooltipEl, 'x')).toBe(tooltipSize.width / 2);
    });

    test('right-edge trigger: arrow tracks the button, not the tooltip center', () => {
        const { trigger, tooltipEl } = setupTooltip('bottom');
        const left = window.innerWidth - triggerSize.width - 12;
        mockRect(trigger, { left, top: 16, ...triggerSize });

        window.jPulse.UI.tooltip._positionTooltip(trigger, tooltipEl);

        const triggerCenterX = left + (triggerSize.width / 2);
        const tooltipLeft = parseFloat(tooltipEl.style.left) - (window.scrollX || 0);
        const expected = triggerCenterX - tooltipLeft;
        expect(arrowOffset(tooltipEl, 'x')).toBe(expected);
        expect(arrowOffset(tooltipEl, 'x')).not.toBe(tooltipSize.width / 2);
    });

    test('left-edge trigger: arrow tracks the button, not the tooltip center', () => {
        const { trigger, tooltipEl } = setupTooltip('top');
        mockRect(trigger, { left: 8, top: 80, ...triggerSize });

        window.jPulse.UI.tooltip._positionTooltip(trigger, tooltipEl);

        const triggerCenterX = 8 + (triggerSize.width / 2);
        const tooltipLeft = parseFloat(tooltipEl.style.left) - (window.scrollX || 0);
        const expected = triggerCenterX - tooltipLeft;
        expect(arrowOffset(tooltipEl, 'x')).toBe(expected);
        expect(arrowOffset(tooltipEl, 'x')).not.toBe(tooltipSize.width / 2);
    });

    test('bottom-edge left tooltip: vertical arrow tracks the button', () => {
        const { trigger, tooltipEl } = setupTooltip('left');
        const tall = { width: 240, height: 80 };
        mockRect(tooltipEl, { left: 0, top: 0, ...tall });
        const top = window.innerHeight - triggerSize.height - 12;
        mockRect(trigger, { left: 400, top, ...triggerSize });

        window.jPulse.UI.tooltip._positionTooltip(trigger, tooltipEl);

        const triggerCenterY = top + (triggerSize.height / 2);
        const tooltipTop = parseFloat(tooltipEl.style.top) - (window.scrollY || 0);
        const expected = triggerCenterY - tooltipTop;
        expect(arrowOffset(tooltipEl, 'y')).toBe(expected);
        expect(arrowOffset(tooltipEl, 'y')).not.toBe(tall.height / 2);
    });

    test('extreme clamp: arrow stays inset from the tooltip edge', () => {
        const { trigger, tooltipEl } = setupTooltip('bottom');
        mockRect(trigger, { left: window.innerWidth - 8, top: 16, width: 4, height: 32 });

        window.jPulse.UI.tooltip._positionTooltip(trigger, tooltipEl);

        expect(arrowOffset(tooltipEl, 'x')).toBe(tooltipSize.width - 16);
    });
});

// EOF webapp/tests/unit/utils/jpulse-ui-widgets.test.js
