# jPulse Docs / jPulse.UI Widget Reference v2.0.31

Complete reference documentation for all `jPulse.UI.*` widgets available in the jPulse Framework front-end JavaScript library.

**🎯 Live Examples:** See the [UI Widgets Examples](/jpulse-examples/ui-widgets.shtml) page for interactive demonstrations of all widgets with working code.

**💡 Quick Links:**
- [Toast Notifications](#toast-notifications) - Non-blocking slide-down messages
- [Dialog Widgets](#dialog-widgets) - Modal dialogs (alert, info, success, confirm)
- [Floating Panel Widget](#floating-panel-widget) - Non-modal, draggable, resizable persisted panels
- [Collapsible Components](#collapsible-components) - Expandable/collapsible sections
- [Accordion Component](#accordion-component) - Grouped sections with mutual exclusion
- [Tab Interface](#tab-interface) - Navigation and panel tabs
- [Input utilities: input widgets, set/get form data)](#input-utilities-input-widgets-setget-form-data) - tagInput widget, jpSelect widget, segment widget, setAllValues/getAllValues, setFormData/getFormData
- [Source Code Display](#source-code-display) - Syntax-highlighted code blocks
- [Tooltip Component](#tooltip-component) - Helpful tooltips on any element
- [Pagination Helper](#pagination-helper) - Cursor-based pagination state management
- [Heading Anchor Links](#heading-anchor-links) - GitHub-style anchor links for deep linking

---

## Toast Notifications

Display non-blocking slide-down messages with smooth animations and intelligent stacking.

### Basic Usage

```javascript
// Success, error, info, and warning messages
jPulse.UI.toast.success('Operation completed successfully!'); // 3s duration
jPulse.UI.toast.error('Please check your input and try again.'); // 6s duration
jPulse.UI.toast.info('Your session will expire in 5 minutes.'); // 3s duration
jPulse.UI.toast.warning('This action cannot be undone.'); // 5s duration

// Custom duration (overrides config defaults)
jPulse.UI.toast.show('Custom message', 'info', 10000);

// Clear all toast notifications
jPulse.UI.toast.clearAll();
```

### API Reference

#### `jPulse.UI.toast.show(message, type, options)`
Show a toast notification with custom type and options.

**Parameters:**
- `message` (string): The message to display
- `type` (string): Message type: `'info'`, `'error'`, `'success'`, `'warning'` (default: `'info'`)
- `options` (object|number): Options object or duration in ms (for backward compatibility)
  - `duration` (number): Auto-hide duration in ms (default: error=8s, others=5s)
  - `link` (string): Optional URL for a clickable link
  - `linkText` (string): Text for the link (default: `'Learn more'`)

**Returns:** `Element` - The created toast message element

**Examples:**
```javascript
// Simple message
jPulse.UI.toast.show('Hello world', 'info');

// With custom duration
jPulse.UI.toast.show('Processing...', 'info', 10000);

// With link
jPulse.UI.toast.show('Enable 2FA to secure your account.', 'error', {
    link: '/settings/security',
    linkText: 'Set up now'
});

// With link and custom duration
jPulse.UI.toast.show('New features available!', 'info', {
    duration: 10000,
    link: '/changelog',
    linkText: 'See what\'s new'
});
```

#### `jPulse.UI.toast.success(message, options)`
Show success toast notification (green styling, 5s default).

#### `jPulse.UI.toast.error(message, options)`
Show error toast notification (red styling, 8s default).

#### `jPulse.UI.toast.info(message, options)`
Show info toast notification (blue styling, 5s default).

#### `jPulse.UI.toast.warning(message, options)`
Show warning toast notification (yellow styling, 5s default).

#### `jPulse.UI.toast.clearAll()`
Clear all currently displayed toast notifications.

### Configuration

Toast defaults are defined in `webapp/app.conf`, can be overridden in `site/webapp/app.conf`:

```javascript
view: {
    jPulse: {
        UI: {
            toast: {
                minWidth: 200,
                maxWidth: 800,
                minMarginLeftRight: 20,
                duration: {
                    info: 3000,      // ms
                    warning: 5000,   // ms
                    error: 8000,     // ms
                    success: 3000    // ms
                }
            }
        }
    }
}
```

### Features
- **Non-blocking**: Messages overlay content without shifting page layout
- **Dismiss button**: Each toast has a small [×] button in the upper-right; click dismisses it immediately (useful when error toasts would otherwise block the UI for their full duration). Button has aria-label "Dismiss" and is keyboard-focusable.
- **Smooth animations**: 0.6s slide transitions from behind header
- **Dynamic stacking**: Multiple messages stack intelligently with 5px gaps
- **Responsive design**: Adapts to screen size using `appConfig.view.jPulse.UI.toast` settings
- **Independent timing**: Each message respects its configured duration without interference

---

## Dialog Widgets

Modal dialogs for user interactions with draggable headers, stacking support, and customizable styling.

### Alert Dialog

Show alert dialog with red header styling.

```javascript
// Simple usage
await jPulse.UI.alertDialog('This is an alert message!');

// With title as 2nd parameter (string)
await jPulse.UI.alertDialog('Warning: This action cannot be undone.', 'Warning');

// With options object
await jPulse.UI.alertDialog('Custom alert message', {
    title: 'Custom Alert',
    minWidth: 400,
    minHeight: 200
});
```

**API:** `jPulse.UI.alertDialog(message, titleOrOptions)`

**Parameters:**
- `message` (string): The message to display (supports simple HTML)
- `titleOrOptions` (string|Object): Title string or options object (if object, title is in `options.title`)

**Returns:** `Promise<void>` - Resolves when dialog is closed

### Info Dialog

Show info dialog with blue header styling.

```javascript
// Simple usage
await jPulse.UI.infoDialog('This is an informational message.');

// With title as 2nd parameter (string) - NEW in v1.0.4
await jPulse.UI.infoDialog('Operation details here.', 'Information');

// With options object
await jPulse.UI.infoDialog('<p>This dialog supports <b>HTML content</b>.</p>', {
    title: 'Custom Content',
    minWidth: 400,
    minHeight: 200
});
```

**API:** `jPulse.UI.infoDialog(message, titleOrOptions)`

**Parameters:** Same as `alertDialog()`

**Returns:** `Promise<void>` - Resolves when dialog is closed

### Success Dialog

Show success dialog with green header styling. **New in v1.0.4**

```javascript
// With title as 2nd parameter
await jPulse.UI.successDialog('Operation completed successfully!', 'Success');

// With options object
await jPulse.UI.successDialog('Data saved successfully.', {
    title: 'Success',
    minWidth: 350
});
```

**API:** `jPulse.UI.successDialog(message, titleOrOptions)`

**Parameters:** Same as `alertDialog()`

**Returns:** `Promise<void>` - Resolves when dialog is closed

### Confirm Dialog

Show confirm dialog with custom buttons and callbacks. Most flexible dialog option.

```javascript
// Simple confirmation with array of buttons
const result = await jPulse.UI.confirmDialog({
    title: 'Confirm Action',
    message: 'Are you sure you want to proceed?',
    buttons: ['Cancel', 'Yes, Continue'],
    defaultButton: 'Yes, Continue'  // optional; last button is default when omitted
});

if (result.button === 'Yes, Continue') {
    // User confirmed
    console.log('Confirmed:', result.confirmed); // true
    console.log('Button index:', result.buttonIndex); // 1
}

// Advanced: Custom callbacks with button objects
const result = await jPulse.UI.confirmDialog({
    title: 'Delete Files',
    message: 'Select files to delete:',
    buttons: {
        'Cancel': () => false, // Close dialog
        'Delete Selected': async (dialog) => {
            // Custom logic - can prevent dialog from closing
            const checkboxes = dialog.querySelectorAll('input:checked');
            if (checkboxes.length === 0) {
                await jPulse.UI.alertDialog('Please select at least one file.');
                return { dontClose: true }; // Keep dialog open
            }
            return true; // Close dialog
        }
    },
    onOpen: (dialog) => {
        // Called synchronously after dialog is in the DOM, before animation. Use to init widgets in dynamic message HTML.
        jPulse.UI.input.initAll(dialog);
    },
    onClose: () => {
        // Called when dialog closes
    }
});
```

**API:** `jPulse.UI.confirmDialog(options)`

**Parameters:**
- `options` (Object): Configuration options
  - `title` (string): Dialog title (default: i18n `confirmDialog.title` or 'Confirm')
  - `message` (string): Dialog message (default: 'Are you sure?')
  - `buttons` (Array|Object): Button configuration
    - Array: `['Cancel', 'OK']` - Returns result with `button`, `confirmed`, `buttonIndex`
    - Object: `{ 'Cancel': () => {}, 'OK': () => {} }` - Custom callbacks
  - `defaultButton` (number|string): Index or label of the default button (default: last button)
    - The default button: receives initial focus if no inputs are present; is activated by Enter key; has a visible at-rest ring indicator
  - `type` (string): Dialog type for styling: `'alert'`, `'info'`, `'success'`, `'confirm'` (default: `'confirm'`)
  - `width` (number|string): Dialog width
  - `minWidth` (number): Minimum dialog width (default: 400)
  - `height` (number|string): Dialog height
  - `minHeight` (number): Minimum dialog height (default: 200)
  - `zIndex` (number): Custom z-index (default: auto-calculated). Omitted or `null` uses automatic stacking; any other value is applied (including **`0`**, v1.6.39+). The automatic floor is 5000, and a dialog opened on top of another adds 50.
  - `onOpen` (Function): Callback when dialog opens; receives `dialog` element. Fired **synchronously** after the dialog is appended to the DOM and **before** any open animation — use it to initialize widgets (e.g. `jPulse.UI.input.initAll(dialog)`) when `message` contains dynamic HTML with jpSelect, slider, or other input widgets.
  - `onClose` (Function): Callback when dialog closes; fired on **all** close paths — footer button click, the header ×, ESC key, and programmatic close. Not called when an object-style button callback returns `{ dontClose: true }` or throws (see below).

**Returns:** `Promise<Object>` - Resolves with user choice:
- `confirmed` (boolean): True if user clicked a non-cancel button
- `button` (string): The button text that was clicked
- `buttonIndex` (number): Index of clicked button (for array buttons)
- `cancelled` (boolean): True if the dialog was closed with the ESC key or the header ×. Both return `button: 'ESC'`

### Header close button

Every dialog — alert, info, success, and confirm, including a confirm dialog that only supplies custom message HTML — has a × at the right of the header. Clicking it dismisses like Escape: `{ confirmed: false, button: 'ESC', cancelled: true }`. It does not press the default footer button and it does not run an object-style button callback. Alert, info, and success ignore that result and resolve with no value. Only the top dialog closes.

The title truncates when it is long. Pressing the ×, or any control in the header actions, does not drag the dialog.

### Site header controls

`jPulse.UI.addDialogHeaderButton(dialog, options)` inserts a control before the ×. Call it from `onOpen`. Each call sits to the right of the previous one and to the left of the ×.

```javascript
onOpen: (dialog) => {
    jPulse.UI.addDialogHeaderButton(dialog, {
        text: '?',
        href: '/jpulse-examples/ui-widgets.shtml#dialog-example-panel',
        ariaLabel: 'Help',
        tooltip: 'Help'
    });
}
```

**Parameters:**
- `dialog` (Element): The dialog element passed to `onOpen`
- `options.text` (string): Visible label. Empty text adds nothing
- `options.href` (string): When non-empty, the control is a link that opens in a new tab. `onClick` is not used
- `options.onClick` (Function): Used when `href` is absent. Renders a button. The click runs the function and does not dismiss the dialog. From that function, `dialog.querySelector('.jp-dialog-close').click()` dismisses like Escape
- `options.ariaLabel` (string): `aria-label`
- `options.tooltip` (string): Tooltip text, shown below the control

**Returns:** the inserted element, or `null` when nothing was added.

A control the helper cannot express is an element with class `jp-dialog-header-btn`, appended into `.jp-dialog-header-actions` before `.jp-dialog-close`.

### Dialog Features
- **Header ×**: Present on every dialog. Same result as ESC
- **Draggable headers**: All dialogs can be dragged by their header. The header actions are not a drag handle
- **Mobile-friendly sizing**: On small or short screens, dialogs stay within the visible area so users are not stuck with clipped or sideways-scrolling modals. You usually do not need extra `onOpen` sizing for typical phone layouts—the framework adjusts for you.
- **Background scroll lock**: While at least one modal is open, the framework locks page scrolling (`overflow: hidden` on `html` and `body`, `overscroll-behavior: none`, and optional `padding-right` to offset the missing scrollbar) so trackpad/touch/wheel does not scroll the content behind the overlay. Restored when the last dialog in the stack closes.
- **Dialog stacking**: Multiple dialogs stack with automatic z-index management; only the topmost dialog responds to keyboard events. Alert, info, success, and confirm share one floor at 5000. A dialog opened on top of another starts 50 higher than the current top overlay. Content inside the dialog uses local z-index 0–48. A menu portaled out of the dialog uses offset 40 of that dialog.
- **HTML support**: Message content supports simple HTML (site owner controlled)
- **Keyboard navigation** (all dialog types):
  - **Enter**: activates the default button (last button, or `defaultButton` option); excluded inside `<textarea>` and contenteditable surfaces. Enter or Space on a focused header control activates that control instead
  - **ESC** and the header ×: close the dialog with `cancelled: true` and `button: 'ESC'`
  - **Letter keys**: first letter of each button label activates it (e.g. `o` → OK, `c` → Cancel); inactive while focus is in an input/select/textarea or contenteditable surface
  - **Left / Right arrows**: move focus between buttons in the button row
  - **Up / Down / Page Up / Page Down**: With focus in a **`<textarea>`** or **contenteditable surface**, keys are left entirely to the browser (line/caret movement and in-field scrolling). With focus in an **`<input>`** (except `type="number"` / `type="range"`), scroll-type keys use `preventDefault` only so the **page behind the modal does not scroll** while other keys still reach the field (e.g. tagInput suggestions). With focus on a **jpSelect** trigger (or its portaled dropdown), **Enter / Space / arrows** reach the widget. With focus on other controls (e.g. dialog buttons), Up/Down are consumed so the background does not scroll.
  - **Tab / Shift+Tab**: cycle through all focusable elements (inputs + buttons); wraps at boundaries
- **Focus management**: Initial focus goes to first `<input>`/`<select>` in the dialog, or the default button if no inputs are present; focus is restored to the triggering element when the dialog closes
- **Default button styling**: default button has a visible at-rest ring indicator; all buttons have an enhanced focus ring
- **Button shortcut underline**: the shortcut letter (first letter of label) is underlined in the button text
- **i18n support**: Default titles and buttons from translation system
- **Object-button callback errors**: If an object-style button callback throws or rejects, the dialog stays open (`shouldClose = false`, same as `{ dontClose: true }`), `console.error` is logged, and an error toast shows `error.message` (or the thrown string, or `Unexpected error`). The confirm promise stays pending until a later close or ESC. Array-style `buttons: ['Cancel', 'OK']` is unchanged.

---

## Floating Panel Widget

A non-modal, draggable, resizable panel that remembers its geometry and open state in `localStorage`, stacks with other panels by last-active time, and animates to and from a consumer-rendered launcher button. The same `create()` call works in a jPulse MPA page and in a Vue SPA component.

**Open state persists across page loads.** If storage is empty, `defaults.open` is used; a stored `false` stays closed. This matches the surprising-but-intended default: a panel the user left open is still open after reload.

### Basic Usage

```javascript
const notes = jPulse.UI.floatPanel.create({
    id: 'notes',
    el: '#notesPanel',
    launcher: '#notesLauncher',
    cascade: true,
    defaults: { x: null, y: null, w: 360, h: 260, open: false }
});

document.getElementById('notesLauncher').addEventListener('click', () => {
    notes.toggle();
});
```

`x: null` / `y: null` place the panel at the bottom-right (then clamped). `cascade: true` offsets a panel that would otherwise open exactly on top of one already at that default position.

### HTML Structure

The widget decorates existing markup. It never adds or removes child nodes in the panel body (resize handles are the only exception, and only when `resizeHandles.mode` is `'inject'`).

```html
<button type="button" id="notesLauncher" class="jp-btn jp-btn-primary jp-float-panel-launcher">
    Notes
</button>

<aside id="notesPanel" class="jp-float-panel" role="dialog" aria-labelledby="notesTitle">
    <div class="jp-float-panel-header" data-jp-panel-drag>
        <h3 id="notesTitle" class="jp-float-panel-title">Notes</h3>
        <button type="button" class="jp-float-panel-header-btn" data-jp-panel-close>&times;</button>
    </div>
    <div class="jp-float-panel-body">
        Panel content
    </div>
</aside>
```

The launcher stays yours to render, style, and label. The widget only reads its bounding rect for the ghost animation and returns focus to it on close. Framework CSS ships `.jp-float-panel-launcher` (`position: relative`). A numeric mark on a launcher is `jp-count-badge`, the same corner count any positioned button can use.

Place the panel element where `position: fixed` is viewport-relative. An ancestor with `transform`, `filter`, or `perspective` (including a `.jp-panel` inside an animated tab strip) traps `fixed` positioning — append the panel to `document.body` if needed.

### `create(options)`

**API:** `jPulse.UI.floatPanel.create(options)` → handle | `null` (`id` is required)

| Option | Type | Default | Description |
|---|---|---|---|
| `id` | string | — | Required registry key |
| `el` | Element \| selector | omitted | Uncontrolled (MPA): widget writes `left` / `top` / `width` / `height` / `z-index` and state classes. Omit for controlled (SPA) mode |
| `launcher` | Element \| selector | — | Reference-only; used for the ghost animation and focus return |
| `storageKey` | string | `jp:floatPanel:<id>` | Persistence key |
| `group` | string | `'default'` | Scope for `mobile.exclusive` |
| `aboveDialogs` | boolean | `false` | Paint this panel in the 6000–6999 band, above dialogs. Fixed when the panel is created. A default panel stays in 3000–3999 and does not cover a dialog that is already open |
| `defaults` | `{ x, y, w, h, open }` | `{ x: null, y: null, w: 360, h: 280, open: false }` | Used when storage is empty, malformed, or throws. Null `x` / `y` → bottom-right |
| `minWidth` / `minHeight` | number | `240` / `160` | Resize floor; a viewport smaller than the minimum still yields a usable rect |
| `margin` | number | `8` | Inset from all four viewport edges |
| `topOffset` | string \| number | `'--jp-header-height'` | Extra top inset (CSS variable name or pixels). Falls back to `50` when the variable is missing |
| `cascade` | boolean \| `{ offsetX, offsetY }` | `false` | Offset when another panel already occupies the default position. `true` uses `{ offsetX: -48, offsetY: -48 }` |
| `dragHandle` | selector \| Element | `'[data-jp-panel-drag]'` | Pointer-drag target. Arrow-key nudge is listened on the panel itself while it has programmatic focus |
| `dragIgnore` | selector | `'button, a, input, select, textarea, [data-jp-panel-close]'` | Suppresses a drag started on a matching descendant |
| `resizeHandles` | `{ mode, dirs }` | `{ mode: 'inject', dirs: [n,ne,e,se,s,sw,w,nw] }` | `'inject'` appends eight grip nodes onto `el` — fine when `el` is not a virtual-DOM tree. `'manual'` binds existing `[data-jp-panel-resize]` nodes (required when `el` is Vue-owned). `false` disables handles |
| `mobile` | `{ breakpoint, mode, heightRatio, exclusive }` | `{ breakpoint: 768, mode: 'sheet', heightRatio: 0.55, exclusive: false }` | Below `breakpoint`, a bottom sheet at `heightRatio` of the **safe** viewport (`window` minus `env(safe-area-inset-top/bottom)`). Side inset is 4px plus left/right safe-area so the page remains visible as background; the sheet sits above `safe-area-inset-bottom`. Drag and resize are suppressed. `exclusive` closes other **open panels in the same `group`**, on `open()` and on every resize while any open member is exclusive and below its own `breakpoint`. The front-most open panel (highest `lastActiveAt`) survives; the rest are `hardClose()`d. A panel with `autoResize: false` neither triggers the resize pass nor is closed by it. `mobile: false` disables the sheet. iOS reports non-zero insets only when the page uses `viewport-fit=cover` |
| `animate` | `{ durationMs }` | `{ durationMs: 300 }` | Ghost animation length. Themeable via `--jp-float-panel-anim-ms` (default `300ms`). Bypassed under `prefers-reduced-motion` |
| `persistDebounceMs` | number | `300` | Debounce for `localStorage` writes. `0` writes immediately |
| `autoResize` | boolean | `true` | Participate in the shared `window` resize listener |
| `storage` | `{ getItem, setItem }` | `localStorage` | Adapter for sites that disagree with device-local persistence |
| `nextTick` | Function | — | Awaited before reading the launcher rect (Vue `nextTick`) |
| `onChange` | `(rect, meta) => void` | — | Fires after geometry or state changes. `rect` is `{ x, y, w, h, zIndex }` |
| `onOpen` / `onClose` / `onRaise` | Function | — | Lifecycle callbacks; receive the handle |

### Handle API

| Method | Returns | Description |
|---|---|---|
| `open()` | `Promise<void>` | Opens and raises. Settles after the ghost animation (immediately under `prefers-reduced-motion` or `durationMs: 0`). Calls during an in-flight animation are **queued** (last action wins) |
| `close()` | `Promise<void>` | Closes; focus returns to the launcher. Also queue-aware |
| `toggle()` | `Promise<void>` | `open()` or `close()` |
| `raise()` | void | Updates `lastActiveAt` and restacks |
| `hardClose()` | void | Closes immediately; removes an in-flight ghost |
| `isOpen()` | boolean | Current open state |
| `isFront()` | boolean | True when this is the front-most **open** panel |
| `getRect()` | `{ x, y, w, h, zIndex }` | Display rect (the mobile sheet rect while in sheet mode) |
| `setRect({ x, y, w, h })` | rect | Sets and clamps the desktop rect |
| `reclamp()` | rect | Re-clamps. On a viewport resize, preserves distance from the nearer edge, then clamps |
| `startDrag(evt)` | void | Begin a drag from a pointer event (no-op on mobile or non-primary button) |
| `startResize(evt, dir)` | void | Begin a resize (`n` / `ne` / `e` / `se` / `s` / `sw` / `w` / `nw`) |
| `style()` | object | `{ position, left, top, width, height, zIndex, display }` for `:style="panel.style()"` |
| `state` | object | Live `{ x, y, w, h, open, lastActiveAt, zIndex, mobile, dragging, resizing }` (read-only by convention) |
| `destroy()` | void | Removes listeners and the registry entry |

### Module API

| Method | Description |
|---|---|
| `jPulse.UI.floatPanel.get(id)` | Handle or `null` |
| `jPulse.UI.floatPanel.list()` | Open panels, front-most first |
| `jPulse.UI.floatPanel.front()` | Front-most open handle, or `null` |
| `jPulse.UI.floatPanel.closeFront()` | Closes the front panel (used by the shared Escape listener). Returns a promise |
| `jPulse.UI.floatPanel.reclampAll()` | Edge-preserving reclamp of every panel |

One shared `window` resize listener serves all panels. One shared `document` keydown listener calls `closeFront()`, and returns early while `document.querySelector('.jp-dialog-show')` matches — so an open dialog wins Escape. There is no central Escape registry; listener order cannot express that rule.

### MPA versus SPA

**Uncontrolled (MPA):** pass `el`. The widget writes position styles and toggles `--mobile` / `--dragging` / `--resizing` / `--front`. It does not add or remove child nodes in the panel body and does not stash state on the element (unlike `jPulse.UI.accordion`).

**Controlled (SPA):** omit `el` and pass `onChange(rect, meta)`. The widget touches no component DOM. The ghost `<div>` is appended to `document.body` (outside any component-managed subtree). Bind the returned style object:

```javascript
// Vue 3 example
const panel = jPulse.UI.floatPanel.create({
    id: 'chat',
    launcher: '#chatLauncher',
    onChange: () => { /* trigger render */ },
    nextTick: () => vueApp.$nextTick()
});
```

```html
<aside class="jp-float-panel"
       :class="{
           'jp-float-panel--mobile': panel.state.mobile,
           'jp-float-panel--front': panel.isFront()
       }"
       :style="panel.style()"
       role="dialog"
       aria-labelledby="chatTitle">
    ...
</aside>
```

`launcher` is still an element or selector — resolve it yourself if the button is inside the Vue tree. Pass `nextTick` so the widget waits for a flush before reading the launcher rect.

**Vue must not fight the widget.** `resizeHandles.mode: 'inject'` (the default) `appendChild`s eight `.jp-float-panel-resize` nodes onto `el`. When `el` is a Vue `Teleport` (or any VNode root), the next patch rebuilds from VNodes and drops those grips — corners work once, then vanish after a reactive update, and the panel cannot be resized. Use `resizeHandles: { mode: 'manual' }` and keep the eight `data-jp-panel-resize` nodes in the Vue template. A panel whose root is appended to `document.body` outside Vue can keep inject.

A widget handle (or a `jPulse.ws` handle) is not reactive state. Keep it out of `data()` / `reactive()`, or wrap it in `markRaw()`. Destroy the panel on unmount when the component remounts — the registry keys on `id`, and a fresh `data()` does not remove the old entry. This is guidance; storing the handle on `data()` has not been seen to break `toggle` / `destroy`.

### Z-index bands

Each layer owns offsets 0–49. The next layer starts 50 higher:

`base = bandStart + index * 50`

Index 0 owns `base` through `base + 49`. Index 1 owns `base + 50` through `base + 99`. Index 2 owns `base + 100` through `base + 149`.

| Band | Z-index | What lives there |
|---|---|---|
| Header and page chrome | 1000–1999 | The site header stays at 1000. A menu opened from the page, outside any panel or dialog, is 4500 so it paints above float panels and below dialogs |
| Site layer under panels | 2000–2999 | A full-screen site surface that should sit under the default float panels, such as a spreadsheet |
| Float panels | 3000–3999 | Default panels, ordered by last use. Index 0 is 3000–3049, index 1 is 3050–3099, index 2 is 3100–3149. The last slot is index 19 at 3950–3999. A 21st panel shares that last slot |
| Site layer over panels | 4000–4999 | A full-screen site surface that should cover the default panels, such as an image viewer, and the menus that belong to it. An open hover sidebar is 4400 and its separator is 4401. The mobile navigation menu is 4310 and its dimmer is 4300 |
| Dialogs | 5000–5999 | Alert and confirm share this floor. The first dialog is 5000. The next starts 50 above the current top. Pass `zIndex` to override, including `0` |
| Panels above dialogs | 6000–6999 | Panels created with `aboveDialogs: true`. Same 50-step slots, starting at 6000 |
| Toasts | 7000–7999 | Toast messages, whether or not a dialog is open |
| Spare | 8000–8999 | Unused |
| Tooltips | 9000–9999 | Tooltip popups |

Offset 0 is the panel or dialog element. Offsets 1–48 are private: site content inside the panel or dialog uses a local z-index in that range, and the stacking context keeps it inside the layer. Offset 49 is reserved for the framework. Resize handles use local z-index 49. The open/close ghost is appended to `document.body` at `base + 49`, so it paints above its own panel and below the next layer.

A menu moved to `document.body` (a jpSelect dropdown, tag suggestions, the user menu, or the site nav menu) uses offset 40 of the layer that opened it when that layer is a panel or dialog. The front panel has the highest base in its band, so its menu paints above the other panels in that band and below the next band. A click raises the panel before the menu opens. A menu opened from the page is 4500: above every default float panel, and below dialogs. The user menu is moved to `document.body` when it opens, because the header's own layer would otherwise keep it under the panels.

A sidebar that stays open stays at 895, under float panels. A hover sidebar, while it is open on a wide viewport, is 4400 and its separator is 4401: above those panels, below page menus and dialogs. The hover strip stays at 894, so a panel or a full-screen layer keeps that edge. On a narrow viewport every sidebar is an overlay at 900 and stays under the panels.

The mobile navigation menu is 4310 and its dimmer is 4300, above float panels and below page menus and dialogs. Both start at the header height, so the header and the hamburger button stay in front.

`aboveDialogs` is a create option. It is not saved with the panel's geometry. Raise and drag stay in the band chosen at create time. Opening a panel does not cover a dialog that is already open unless that panel was created with `aboveDialogs: true`.

Panels are still clamped below the header by `topOffset`, so they do not cover the header even though their band is above 1000.

### Keyboard

Where a panel is painted and where the keyboard goes are separate. A click on a panel raises it among the panels in its band and puts the keyboard there. A click on a field leaves the caret in the field. A click on blank chrome focuses the panel root so the arrow keys can nudge it. Tabbing into a panel raises it and leaves the caret where it landed. Escape closes the panel that contains the focused element. Pass `el` so that lookup can see the panel. An open menu inside that panel (a jpSelect list, or tag suggestions) takes the first Escape. When focus is outside every panel, Escape is left alone. An open dialog still takes Escape. Opening a full-screen site layer does not move focus onto a panel that happens to be painted above it. The site focuses that layer itself.

### Features

- **Non-modal**: no focus trap; the page underneath stays usable
- **Persistence**: `localStorage` only (device-specific). The `storage` adapter covers a site that disagrees. Legacy `openedAt` is still read as `lastActiveAt`
- **Ghost animation**: double-`requestAnimationFrame` commit, `transitionend` plus a timeout safety net, bypassed under `prefers-reduced-motion`. No launcher (or a launcher that has gone away) falls back to a center-scale animation
- **N-panel stack**: adding a third panel needs no new code
- **Mobile sheet**: 4px plus left/right safe-area, `heightRatio` of the safe viewport, lifted by `safe-area-inset-bottom`; group-scoped `exclusive` also holds on viewport resize (front-most survives)
- **Keyboard**: a click or Tab raises the panel that received it. A field keeps the caret. Blank chrome focuses the panel root so the arrow keys can nudge it. Escape closes the panel that contains focus. An open menu inside the panel takes the first Escape. Focus outside every panel leaves Escape alone. An open dialog still takes Escape
- **Accessibility**: consumer supplies `role="dialog"` and a label; the widget sets the close-button and resize-handle labels from i18n. Headings inside `.jp-float-panel` and `.jp-dialog` do not get heading-anchor copy icons

---

## Collapsible Components

Expandable/collapsible sections with smooth animations and programmatic control.

### Basic Usage

```javascript
// Register a collapsible section and get handle
const securityCollapsible = jPulse.UI.collapsible.register('securitySection', {
    initOpen: false,
    onOpen: () => {
        // Show password fields when opened
        const passwordFields = document.getElementById('passwordFields');
        jPulse.dom.show(passwordFields);
    },
    onClose: () => {
        // Hide password fields when closed
        jPulse.dom.hide(document.getElementById('passwordFields'));
    }
});

// Use the handle for programmatic control
if (securityCollapsible.isExpanded()) {
    securityCollapsible.collapse();
}

securityCollapsible.expand();
securityCollapsible.toggle();
```

### HTML Structure

```html
<div id="securitySection" class="jp-collapsible">
    <h3>Security Settings</h3>
    <div class="jp-collapsible-content">
        <!-- Collapsible content here -->
    </div>
</div>
```

### API Reference

#### `jPulse.UI.collapsible.register(elementId, config)`

**Parameters:**
- `elementId` (string): The ID of the `.jp-collapsible` element
- `config` (Object): Configuration options
  - `initOpen` (boolean): Whether to start expanded (default: `false`)
  - `onOpen` (Function): Callback when opened
  - `onClose` (Function): Callback when closed

**Returns:** `Object` - Handle object with methods:
- `elementId`: The element ID
- `toggle()`: Toggle expanded/collapsed state
- `expand()`: Expand the section
- `collapse()`: Collapse the section
- `isExpanded()`: Returns `true` if currently expanded

### Features
- **Smooth animations**: CSS transitions for expand/collapse
- **Arrow indicators**: Automatic arrow rotation based on state
- **Event callbacks**: `onOpen` and `onClose` hooks
- **Programmatic control**: Full API for JavaScript control

---

## Accordion Component

Grouped sections with mutual exclusion (only one section open at a time).

### Basic Usage

```javascript
// Register an accordion with automatic decoration detection
const demoAccordion = jPulse.UI.accordion.register('demo-accordion', {
    exclusive: true,        // Only one section open at a time
    initOpen: 0,            // Index of section to open initially (null = none)
    onSectionChange: (openIndex, clickedIndex) => {
        console.log(`Section ${clickedIndex} clicked, ${openIndex} is now open`);
    }
});

// Programmatic control
demoAccordion.openSection(1);      // Open section at index 1
demoAccordion.closeAll();          // Close all sections
const openIndex = demoAccordion.getOpenSection(); // Get currently open section index
```

### HTML Structure

```html
<div id="demo-accordion" class="jp-accordion">
    <div class="jp-accordion-section">
        <h4>Getting Started</h4>
        <div class="jp-accordion-content">
            <p>Content for getting started section...</p>
        </div>
    </div>
    <div class="jp-accordion-section">
        <h4>Advanced Features</h4>
        <div class="jp-accordion-content">
            <p>Content for advanced features section...</p>
        </div>
    </div>
</div>
```

### API Reference

#### `jPulse.UI.accordion.register(elementId, options)`

**Parameters:**
- `elementId` (string): The ID of the `.jp-accordion` element
- `options` (Object): Configuration options
  - `exclusive` (boolean): Only one section open at a time (default: `true`)
  - `initOpen` (number|null): Index of section to open initially (default: `null`)
  - `onSectionChange` (Function): Callback when section changes
    - Parameters: `(openIndex, clickedIndex)`

**Returns:** `Object` - Handle object with methods:
- `elementId`: The element ID
- `openSection(index)`: Open section at specified index
- `closeAll()`: Close all sections
- `getOpenSection()`: Get currently open section index (returns `-1` if none)

### Features
- **Mutual exclusion**: Only one section open at a time (configurable)
- **Automatic decoration**: Detects accordion structure from HTML
- **Smooth animations**: CSS transitions for section expand/collapse
- **Event callbacks**: `onSectionChange` hook for section transitions

---

## Tab Interface

Navigation tabs (URL-based) and panel tabs (content switching) with automatic type detection.

### Basic Usage

#### Navigation Tabs (URL-based)

```javascript
// Register navigation tabs that link to different URLs
const navTabs = jPulse.UI.tabs.register('main-nav-tabs', {
    tabs: [
        { id: 'home', label: 'Home', url: '/' },
        { id: 'docs', label: 'Documentation', url: '/docs/' },
        { id: 'api', label: 'API', url: '/api/' }
    ],
    linkActiveTab: true,  // Make active tab clickable
    responsive: 'scroll'  // Scroll on mobile, wrap on desktop
});

// Programmatic control
navTabs.activateTab('docs');
const activeTab = navTabs.getActiveTab();
```

#### Panel Tabs (Content switching)

```javascript
// Register panel tabs that switch content panels
const panelTabs = jPulse.UI.tabs.register('content-tabs', {
    tabs: [
        { id: 'overview', label: 'Overview', panelId: 'overview-panel' },
        { id: 'details', label: 'Details', panelId: 'details-panel' },
        { id: 'settings', label: 'Settings', panelId: 'settings-panel' }
    ],
    activeTab: 'overview',
    slideAnimation: true
});
```

### HTML Structure

#### Navigation Tabs
```html
<div id="main-nav-tabs" class="jp-tabs"></div>
<!-- Tabs are automatically generated -->
```

#### Panel Tabs
```html
<div id="content-tabs" class="jp-tabs">
    <div class="jp-tabs-panels">
        <div id="overview-panel" class="jp-tabs-panel">
            Overview content here
        </div>
        <div id="details-panel" class="jp-tabs-panel">
            Details content here
        </div>
    </div>
</div>
```

### API Reference

#### `jPulse.UI.tabs.register(elementId, options, activeTabId)`

**Parameters:**
- `elementId` (string): The ID of the `.jp-tabs` element
- `options` (Object): Configuration options
  - `tabs` (Array): Array of tab objects:
    - Navigation tabs: `{ id, label, url, icon? }` — optional `icon` is trusted HTML (see Features)
    - Panel tabs: `{ id, label, panelId, icon? }` — optional `icon` is trusted HTML (see Features)
  - `activeTab` (string|null): Active tab ID (default: `null`, auto-detected from URL for nav tabs)
  - `linkActiveTab` (boolean): Make active tab clickable for nav tabs (default: `false`)
  - `responsive` (string): Responsive behavior: `'scroll'` or `'wrap'` (default: `'scroll'`)
  - `onTabChange` (Function): Callback when tab changes
  - `panelWidth` (number|string): Panel container width (panel tabs only)
  - `panelHeight` (number|string): Panel container height (panel tabs only)
  - `slideAnimation` (boolean): Enable slide animation for panel tabs (default: `true`)
- `activeTabId` (string|null): Override active tab (optional, overrides `options.activeTab`)

**Returns:** `Object` - Handle object with methods:
- `elementId`: The element ID
- `tabType`: `'navigation'` or `'panel'`
- `activateTab(tabId)`: Activate specified tab
- `getActiveTab()`: Get currently active tab ID
- `refresh()`: Refresh tab interface
- `destroy()`: Clean up tab interface

### Features
- **Automatic type detection**: Detects navigation vs panel tabs from configuration
- **URL-based activation**: Navigation tabs auto-activate based on current URL. Panel tabs open from a matching URL hash on arrival (`/admin/config.shtml#ai-tab`). The hash wins over the caller's default tab. Clicking a tab does not change the URL. A hash that is not a tab id in the group (a heading anchor) is left alone. Schema tabs use `{blockKey}-tab`. Plugin-config tabs use the tab-label slug plus `-tab` (`Providers` → `#providers-tab`).
- **Responsive design**: Scroll on mobile, wrap on desktop
- **Slide animations**: Smooth transitions for panel tabs
- **Icon support**: Optional `icon` on each tab object — **trusted HTML** from server-side schema (same mental model as nav icons: plain text/emoji or inline SVG markup). The label string is always escaped; only `icon` is inserted as markup.

---

## Input utilities: input widgets, set/get form data

Input widgets and form-data helpers under `jPulse.UI.input`: tagInput for list-in-one-input (e.g. roles), jpSelect for enhanced single/multi-select with search and select all/clear all, and setAllValues, getAllValues / setFormData, getFormData for schema-driven config forms. See also [Schema-driven config forms](front-end-development.md#-schema-driven-config-forms) in the Front-End Development Guide.

### tagInput widget

Manage a list of items (tags/chips) in a single `<input>`: type a word and press Enter to add a tag; each tag has an "x" to remove. Value is stored as comma-space string in the input element; init and read like any HTML input.

#### `jPulse.UI.input.tagInput.init(selectorOrElement)`

Enhance an existing `<input>` as a tagInput. The element remains the value store (e.g. for getFormData). Add `data-taginput` and optionally `data-pattern` (e.g. `[a-z0-9_-]+` for roles).

**Parameters:** `selectorOrElement` (string|Element) - CSS selector or DOM element

**Example:**
```javascript
const input = document.querySelector('#roles');
jPulse.UI.input.tagInput.init(input);
// After populateForm:
jPulse.UI.input.initAll(configForm);
```

#### `jPulse.UI.input.tagInput.parseValue(str)`

Static: string → array. Splits on newline, CR, or comma; trims; filters empty; dedupes; sorts. Use when reading for getFormData or getAllValues.

**Parameters:** `str` (string) - Comma-space or newline-separated string

**Returns:** `Array<string>`

**Example:** `jPulse.UI.input.tagInput.parseValue('admin, user, root')` → `['admin', 'root', 'user']`

#### `jPulse.UI.input.tagInput.formatValue(arr)`

Static: array → comma-space string. Sorts then joins with `', '`. Use when setting in setFormData or setAllValues.

**Parameters:** `arr` (Array) - Array of strings

**Returns:** `string`

**Example:** `jPulse.UI.input.tagInput.formatValue(['admin', 'user'])` → `'admin, user'`

#### `jPulse.UI.input.tagInput.setSuggestions(selectorOrElement, suggestions)`

Attach a **string-array suggestion pool** to an **already initialized** tagInput (call after `init()` or `initAll()`). The framework renders a filtered dropdown (body portal, same stacking as jpSelect), updates as the user types, and supports keyboard (ArrowDown opens the full list minus already-added tags; ArrowUp/Down navigate; Enter picks highlighted; Escape closes) and mouse (`mousedown` on a row). Pass `null` or `[]` to remove suggestions and tear down listeners/DOM.

**Parameters:** `selectorOrElement` (string|Element) — the same value-store `<input>` passed to `init`. `suggestions` (`string[]` | `null`) — pool of tag strings, or clear.

**Optional attributes on the value input:** `data-suggest-min` — minimum **trimmed** length of the typing buffer before the input-filtered list opens (default `2`). ArrowDown still opens the full list (minus tags already on the chip list) regardless of length. While the dropdown is open, the wrapper has `data-suggest-open="1"` (optional hook for site code). **`confirmDialog` / modals:** `_trapFocus` allows keys to reach `<input>` / `<textarea>` / contenteditable surfaces so tag suggestions and rich-text editors work; **`<textarea>`** and contenteditable surfaces do not use `preventDefault` on arrow/page keys (native line/caret behavior). For **`<input>`** (not `number`/`range`), scroll keys use `preventDefault` only so the page behind the overlay does not scroll.

**Example:**
```javascript
jPulse.UI.input.initAll(dialog);
const tagsInput = dialog.querySelector('#my-tags');
const allTags = ['foo', 'bar', 'baz']; // from your app data
jPulse.UI.input.tagInput.setSuggestions(tagsInput, allTags);
```

#### `jPulse.UI.input.initAll(container?)`

Namespace-level: inits all input widget types in container (e.g. `[data-taginput]` → tagInput.init, `select[data-jpselect]` → jpSelect.init, `select[data-jpcombo]` → jpCombo.init, `input[data-slider]` → slider.init, `.jp-segment` → segment.init, `input[data-field-grid]` → fieldGrid row sync). One call after populateForm; no listing ids. `.jp-segment` is also initialized on DOM ready.

**Parameters:** `container` (Element|undefined) - Form or container; defaults to `document` if omitted

---

### jpSelect widget

Enhance a native `<select>` or `<select multiple>` with a custom dropdown: optional search filter, optional "Select all" / "Clear all" for multi-select, and checkboxes per option in multi mode. Multi-select trigger caption: when selected labels fit (measured off-screen), shows them joined by the locale separator; otherwise shows "N selected" or "All selected". The native select stays in the DOM and remains the value source for setAllValues/getAllValues and setFormData/getFormData.

**Dropdown placement:** The dropdown panel is appended to `document.body` and positioned with `position: fixed` from the trigger's `getBoundingClientRect()`, so it appears above modal dialogs and is not clipped by `overflow: hidden` on the dialog or other containers. When there is insufficient space below the trigger, the dropdown opens upward (viewport-aware flip). Use `onOpen(dialog)` in `confirmDialog` and call `jPulse.UI.input.initAll(dialog)` so jpSelect and other widgets in the dialog message are initialized after the HTML is injected. **Keyboard (trigger):** **Enter** and **Space** toggle the panel; **ArrowDown** and **ArrowUp** open when closed, or focus the search field (if enabled) or the option list when the panel is already open. **Modal dialogs:** `_trapFocus` defers keys to jpSelect so the default dialog button is not activated by **Enter** while the trigger is focused (v1.6.36+).

#### `jPulse.UI.input.jpSelect.init(selectorOrElement, options?)`

Enhance an existing `<select>` as jpSelect. Add `data-jpselect` to the select. Single vs multi is inferred from the `multiple` attribute.

**Parameters:**
- `selectorOrElement` (string|Element) - Select element or CSS selector
- `options` (Object, optional):
  - `search` (boolean) - Show search input in dropdown (default: false)
  - `searchPlaceholder` (string) - Placeholder for search; default from i18n `view.ui.input.jpSelect.searchPlaceholder`
  - `selectAll` (boolean) - (Multi only) Show "Select all" / "Clear all" (default: false)
  - `placeholder` (string) - When nothing selected show "Select…"; default from `placeholder` attribute or i18n
  - `captionFormatSome` (string) - (Multi) e.g. '%NUM% selected'; default from i18n
  - `captionFormatAll` (string) - (Multi) e.g. 'All selected'; default from i18n
  - `separator` (string) - (Multi) Separator between selected labels in trigger (e.g. ', ' or '、'); default from i18n `view.ui.input.jpSelect.separator`
  - `onOptionPreview` (function) - Optional callback `(value, label)` fired when the user hovers over or keyboard-navigates to an option; called with `(null, null)` when leaving the list or closing the dropdown so the consumer can revert the preview (e.g. show live icon preview)

**Keyboard:** When the dropdown is open, focus is on the search field (if present) or the option list. ArrowDown/ArrowUp from the search field move focus to the list. In the list: ArrowUp/ArrowDown move the highlight between options; Home/End jump to first/last; Enter or Space select the highlighted option; Escape closes and returns focus to the trigger; Tab closes the dropdown.

**Example:**
```javascript
const sel = document.querySelector('select[data-jpselect]');
jPulse.UI.input.jpSelect.init(sel, { search: true, selectAll: true });
// Or after populateForm:
jPulse.UI.input.initAll(configForm);
```

**Value contract:** Single select → value is a string; multi select → value is an array of option values. setAllValues/getAllValues and setFormData/getFormData handle both; no special handling needed in the view.

---

### jpCombo widget

Enhance a native `<select>` with combo-box behavior (v1.6.44+): the user can pick from the dropdown suggestion list, pick and then modify the value, or type a value from scratch. The native select stays in the DOM and remains the value source of truth.

**Visual structure:** An `<input type="text">` (editable, shows the current value) and a dropdown arrow `<button>` are rendered side-by-side as a single composed field. The dropdown opens on arrow click or ArrowDown/Up from the input.

**Extra-option state machine:** When the current value is not in the original `<option>` list, a `[data-jpcombo-extra]` option is added to the native select and selected — so `.value` and `getAllValues` always return the correct string. When the user picks an original list option, the extra option is removed. Two states, two transitions, no ambiguity.

**Dropdown placement:** Same portal strategy as jpSelect — appended to `document.body`, `position: fixed`, viewport-aware flip. Reuses all `jp-jpselect-dropdown` CSS for the list, options, and search input.

**Keyboard (text input):** **ArrowDown / ArrowUp** open the dropdown. **Enter** commits the current input value (or picks the highlighted dropdown option if open). **Escape** closes the dropdown if open, or reverts to the last committed value if closed. On **blur**, the current input value is committed automatically.

**Keyboard (dropdown):** ArrowDown/Up navigate; Home/End jump to first/last; Enter or Space pick the highlighted option; Escape closes and returns focus to the text input; Tab closes the dropdown.

#### `jPulse.UI.input.jpCombo.init(selectorOrElement, options?)`

Enhance an existing `<select>` as jpCombo. Add `data-jpcombo` to the select.

**Parameters:**
- `selectorOrElement` (string|Element) - Select element or CSS selector
- `options` (Object, optional):
  - `search` (boolean) - Show search filter input in dropdown (default: false)
  - `searchPlaceholder` (string) - Placeholder for search; default from i18n `view.ui.input.jpSelect.searchPlaceholder`
  - `allowCustom` (boolean) - Allow values not in the original option list (default: true). When `false`, a non-list value reverts to the last committed value on blur or Enter.
  - `onOptionPreview` (function) - Optional callback `(value, label)` fired when the user hovers over or keyboard-navigates to an option; also fills the text input with the previewed value for live feedback. Called with `(null, null)` when leaving the list or closing the dropdown; the text input reverts to the actual committed value.
  - `onCustomValue` (function) - Optional callback `(value)` fired when the user commits a value not present in the original option list. Useful for validation or auto-formatting.

**HTML:** `placeholder` is read directly from the `<select placeholder="...">` attribute and forwarded to the text input — no widget option needed.

**Example:**
```html
<select id="linked-map" data-jpcombo data-path="linkedMap" placeholder="Pick or type a map route">
    <option value="">— none —</option>
    <option value="/map/quickstart">Quickstart</option>
    <option value="/map/advanced">Advanced</option>
</select>
```
```javascript
const sel = document.querySelector('select[data-jpcombo]');
jPulse.UI.input.jpCombo.init(sel, { search: true });
// Or after populateForm:
jPulse.UI.input.initAll(configForm);
```

**Value contract:** Value is always a string — whatever is in the text input (either a list value or a free-form custom value). `setAllValues`/`getAllValues` and `setFormData`/`getFormData` handle it transparently: `setAllValues` calls the internal `_jpComboSetValue` hook which adds the extra option for non-list values before assigning; `getAllValues` reads `el.value` as for any other input.

```javascript
// Saving: read both fields separately (no need to parse a compound value)
const linkedMap = document.querySelector('#linked-map').value;  // e.g. '/map/quickstart#general'

// Or via getAllValues with data-path:
const data = jPulse.UI.input.getAllValues(form);
// data.linkedMap === '/map/quickstart#general'
```

**`initAll` convention:** Add `data-jpcombo` (and `data-path`) to the `<select>`. jpCombo fields do **not** need `data-jpselect` — the two widgets are independent.

---

### slider widget

Horizontal slider for a single integer value. The value is always shown inside the thumb (pill/rounded rect that grows for larger numbers like 100). Optional **default** value shows a small vertical tick on the track (only when default is set); use for “reset to default” and to indicate where that would land.

**Element:** Use a regular `<input type="number">` with `data-slider`. Optional data attributes: `data-slider-min`, `data-slider-max`, `data-slider-step`, `data-slider-default`, `data-slider-suffix`. The input remains the value store; `setAllValues` / `getAllValues` read and write it like any other input (no `data-slider-value`). The **suffix** is appended to the value shown in the thumb only (e.g. `data-slider-suffix="%"` → "120%"; `data-slider-suffix=" ms"` → "500 ms"); the stored value stays numeric.

#### `jPulse.UI.input.slider.init(selectorOrElement, options?)`

**Parameters:**
- `selectorOrElement` (string|Element) — Input element or CSS selector
- `options` (Object, optional): `min`, `max`, `step` (default 1), `default` (optional; for reset + tick), `showValue` (default true), `suffix` (string; appended to thumb label, e.g. `"%"` or `" ms"`)

**Keyboard:** When the slider track has focus, Arrow Left / Arrow Down decrease by one step; Arrow Right / Arrow Up increase by one step.

**Events:** `input` fires on every value change; `change` fires on commit (mouseup/touchend, keyup after arrow).

**Example:**
```html
<input type="number" id="volume" data-slider data-path="config.volume"
    data-slider-min="0" data-slider-max="100" data-slider-step="5" data-slider-default="50" value="50">
```
```javascript
jPulse.UI.input.slider.init(document.querySelector('#volume'));
// Or after populateForm:
jPulse.UI.input.initAll(configForm);
```

If `data-slider-default` (or `options.default`) is set, a small vertical line is drawn on the track at that value. If default is not set, no tick is shown.

**Schema-driven forms:** When rendering forms from a schema (e.g. `jPulse.UI.tabs.renderTabsAndPanelsFromSchema` with config or plugin schema), you can use **`inputType: 'slider'`** on a field to render a slider instead of a plain number input. The field should have `type: 'number'` and may include `min`, `max`, `step`, `default` (for the default tick), and `suffix` (for the thumb label, e.g. `"%"` or `" ms"`). The rendered input will have `data-slider` and the appropriate `data-slider-*` attributes; call `jPulse.UI.input.initAll(form)` after populating so the slider is initialized. Supported schema inputTypes for form rendering include: `checkbox`, `tagInput`, `textarea`, `number`, **`slider`**, `select`, `jpSelect`, `jpCombo`, `radio`, **`segment`**, `checkboxGroup`, **`fieldGrid`**, **`custom`**, `help`, `separator`, `button`, `password`, `text`, `email`, `url`, `tel`.

---

### segment widget

A single choice drawn as one track. Both labels stay visible. The selected segment uses the primary fill. An unselected segment has no fill. The control is a native radio group, so `setAllValues`, `getAllValues`, `setFormData`, `getFormData`, and `showWhen` read it the same way they read `inputType: 'radio'`.

`jp-btn-group` stays a row of independent actions. `jp-btn-nav-group` stays a path with arrows.

**Markup:**

```html
<div class="jp-segment jp-segment-sm" aria-label="Layout">
    <label class="jp-segment-item">
        <input type="radio" name="layout" value="grouped" checked>
        <span>Grouped</span>
    </label>
    <label class="jp-segment-item">
        <input type="radio" name="layout" value="flat">
        <span>Flat</span>
    </label>
</div>
```

`jp-segment-sm` matches the height of `.jp-btn-sm`. The default size matches a form field (about 42px, in line with `.jp-jpselect-trigger`). `jp-segment-equal` makes every segment as wide as the widest label, and the track stays only as wide as that row. The track stays on one row. When the labels do not fit, it scrolls sideways. Focus draws the same ring a form input uses, around the track.

**Keyboard:** Tab lands on the selected radio. Left and Right move the selection, wrap, and skip a disabled radio. Home and End move to the first and last enabled radio. Enter still submits the form.

**`jPulse.UI.input.segment.init(element)`** binds Home/End and, when `name` is missing, assigns one generated name to that group. A second call on the same element does nothing. `initAll(root)` finds every `.jp-segment` under `root` (document when `root` is omitted). DOM ready calls `initAll()`, and `jPulse.UI.input.initAll` does too.

**`set(element, value)`** selects that value and does not dispatch `change`. An unknown or disabled value leaves the current selection. **`value(element)`** returns the checked value, or `''`. `element` may be the group element or a selector.

The widget does not read or write `localStorage`. A toolbar page that wants to remember the choice does this. `set` does not dispatch `change`, so restoring on load does not write the key again:

```javascript
const key = 'jp:layout';
const saved = localStorage.getItem(key);
if (saved) jPulse.UI.input.segment.set(segment, saved);
segment.addEventListener('change', (event) => {
    localStorage.setItem(key, event.target.value);
});
```

**Schema:** `type: 'string'`, `inputType: 'segment'`, same `options` shape as `radio`. Flat keys: `size: 'sm'`, `equal: true`. An option `disabled: true` disables that radio. `disabled: true` on the field disables the group. `data-path` and `required` go on the first radio. `plugin.json` `type: 'segment'` normalizes like `radio`.

```javascript
layout: {
    type: 'string',
    inputType: 'segment',
    label: 'Layout',
    default: 'grouped',
    size: 'sm',
    equal: true,
    options: [
        { value: 'grouped', label: 'Grouped' },
        { value: 'flat', label: 'Flat' }
    ]
}
```

---

### setAllValues / getAllValues

Set or read form field values by `data-path`. No schema; use when you have a flat or known data shape.

#### `jPulse.UI.input.setAllValues(form, data)`

Set all form field values from a data object. For each field with `data-path`, assigns value from `data` by path. **Checkboxes:** sets `el.checked` from value (true/false). **SELECT multiple:** sets `selected` on options whose value is in the array. **tagInput:** uses `tagInput.formatValue(value)` then sets `el.value`. **slider:** sets `el.value` then calls `el._jpSliderSetValue(value)` so the thumb/fill/tick update. **jpCombo:** calls the internal `_jpComboSetValue` hook which adds a `[data-jpcombo-extra]` option when the value is not in the original option list, then selects it — so a previously saved custom value survives the load/save roundtrip. **Others:** sets `el.value` from `String(value)`. **jpSelect:** native select is updated; caption refreshes automatically.

**Parameters:**
- `form` (HTMLFormElement|Element) - Form or container
- `data` (Object) - Data keyed by path (e.g. `{ general: { roles: ['admin', 'user'] }, email: { adminEmail: 'a@b.com' } }`)

**Example:** `jPulse.UI.input.setAllValues(configForm, formData);`

#### `jPulse.UI.input.getAllValues(form)`

Build a data object from form fields. For each field with `data-path`: **checkboxes** → `el.checked` (boolean); **SELECT multiple** → `Array.from(el.selectedOptions).map(o => o.value)`; **tagInput** → `tagInput.parseValue(el.value)`; **others** → `el.value`. Assigns into result by path (setByPath).

**Parameters:** `form` (HTMLFormElement|Element) - Form or container

**Returns:** `Object` - Data keyed by path

**Example:** `const data = jPulse.UI.input.getAllValues(configForm);`

**Convention:** Fields need `data-path` (e.g. `data-path="general.roles"`). tagInput fields also need `data-taginput`. jpSelect fields need `data-jpselect` on the select. jpCombo fields need `data-jpcombo` on the select. Slider fields need `data-slider` on the input.

---

### setFormData / getFormData

One-line populate and get with schema: applies defaults, coercion (number, boolean), and normalize (e.g. lowercase) from the schema. Use when you have a complete schema (e.g. from API with `includeSchema: true`).

#### `jPulse.UI.input.setFormData(form, data, schema)`

Applies schema defaults and `normalize` to `data`, then calls `setAllValues(form, result)`. Use for populateForm when you have config + schema. For `inputType: 'fieldGrid'`, array values are JSON-stringified before setting the hidden proxy field.

**Parameters:**
- `form` (HTMLFormElement|Element) - Form or container
- `data` (Object) - Config data (e.g. `config.data`)
- `schema` (Object) - Resolved schema with `schema.data` (block definitions with field defs)

**Example:** `jPulse.UI.input.setFormData(configForm, config.data, configSchema);`

#### `jPulse.UI.input.getFormData(form, schema)`

Calls `getAllValues(form)`, then coerces by `schema.type` (number, boolean) and applies `schema.normalize`. Returns `{ data: result }` for API payload. For `inputType: 'fieldGrid'`, the hidden field's JSON string is parsed back to a JS array.

**Parameters:**
- `form` (HTMLFormElement|Element) - Form or container
- `schema` (Object) - Resolved schema with `schema.data`

**Returns:** `Object` - `{ data: Object }` suitable for PUT /api/1/config

Untouched sensitive fields (mask or empty, not edited after load) are omitted so a save cannot overwrite a stored secret with the mask.

**Example:** `const payload = jPulse.UI.input.getFormData(configForm, configSchema); await jPulse.api.put('/api/1/config', payload);`

**When to use:** Use **setFormData/getFormData** when you have a complete schema and want one-line set/get with defaults and coercion. Use **setAllValues/getAllValues** when you have no schema or apply defaults yourself.

**Schema inputTypes:** Fields in the schema can set `inputType` to control how they are rendered: `checkbox`, `tagInput`, `textarea`, `number`, `slider`, `select`, `jpSelect`, `jpCombo`, `radio`, `segment`, `checkboxGroup`, `fieldGrid`, `help`, `separator`, `email`, `url`, `tel`, `password`, `button`, or `text`. For `inputType: 'slider'`, the field may also specify `min`, `max`, `step`, and `default` (for the default tick); the rendered input is then initialized via `jPulse.UI.input.initAll(form)`. For `inputType: 'fieldGrid'`, see [fieldGrid — structured typed-column grid](#fieldgrid--structured-typed-column-grid).

---

## Schema-Driven Form Generator

The schema-form generator (`jPulse.UI.tabs.renderTabsAndPanelsFromSchema` + `_renderSchemaBlockFields` + `jPulse.schemaForm.*`) builds a complete tabs+forms UI from a single schema definition. Async option loading, lifecycle hooks, declarative conditional visibility, and the `jPulse.schemaForm` handler registry all land on the same field surface. Used by `/admin/config.shtml` and `/admin/plugin-config.shtml`.

### `type` vs `inputType` (orthogonal)

- **`type`** — declares the **data type** for value coercion: `'string'`, `'number'`, `'boolean'`, `'array'`. Consumed by `getFormData` (parseInt for numbers, boolean coerce, etc.).
- **`inputType`** — declares the **rendering widget**. Consumed by `_renderSchemaBlockFields`.

These are independent. `{ type: 'string', inputType: 'jpCombo' }` says "the value is a string, render it with the typeable combo widget". `{ type: 'number', inputType: 'slider' }` says "the value is a number, render it as a slider".

### Supported `inputType` values

| `inputType` | Rendering | Notes |
|-------------|-----------|-------|
| `text` | `<input type="text">` | Default when nothing else matches |
| `password` | Sensitive widget (configured / not configured + Reveal), unless `sensitive: false` | See [Sensitive password fields](#sensitive-password-fields) |
| `email` / `url` / `tel` | `<input type="…">` | Browser-native validation |
| `textarea` | `<textarea>` | Honors `rows` (default 3); always full-width |
| `number` | `<input type="number">` | Use `type: 'number'` for value coercion |
| `slider` | jPulse slider | Honors flat `min`, `max`, `step`, `default`, `suffix` |
| `checkbox` | Single `<input type="checkbox">` | Default for `type: 'boolean'` |
| `radio` | Group of `<input type="radio">` from `options` | Honors `layout: 'horizontal'` |
| `segment` | Connected track of radios (`.jp-segment`) | Same `options` as `radio`. Flat `size: 'sm'`, `equal: true`. See [segment widget](#segment-widget) |
| `checkboxGroup` | Group of checkboxes from `options` | Multi-value array via `name="…[]"` |
| `select` | Native `<select>` | Default when `options` / `enum` present |
| `jpSelect` | Searchable enhanced select widget | Honors flat `search`, `selectAll`, `searchPlaceholder`, `multiple` |
| `jpCombo` | Typeable combo widget (free entry by default) | Honors flat `search`, `searchPlaceholder`, `allowCustom` |
| `multiselect` | **Alias** — rewritten internally to `jpSelect` + `multiple: true` | Back-compat for plugin.json |
| `tagInput` | `<input>` with comma-separated tag chips | Stores array |
| `fieldGrid` | Typed-column table (`.jp-field-grid`) | Stores array of row objects; see [fieldGrid section](#fieldgrid--structured-typed-column-grid) |
| `help` | `<div class="jp-schema-help">` | Inline info (not toast `.jp-alert`); honors `content` (sanitized HTML); not a field |
| `separator` | `<div class="jp-divider">` | Honors `label`; not a field |
| `button` | `<button class="jp-btn jp-btn-secondary">` | Honors `action`, `callback`, `title` |

### Sensitive password fields

`inputType: 'password'` implies `sensitive: true` (override with `sensitive: false` for a plain password input with only the show/hide eye).

When the field is sensitive:

- API value `********` → empty input, placeholder **Configured**, **Reveal** visible, eye hidden
- API value `""` → placeholder **Not configured**, no Reveal
- **Reveal** calls a single-field GET (it does not unmask a value already in the DOM). Set the URL on the form: `data-jp-secret-reveal="/api/1/config/_default/secret?path={path}"` (config) or `data-jp-secret-reveal="/api/1/plugin/${name}/config/secret?field={field}"` (plugin). `{path}` and `{field}` are substituted from the field.
- Reveal does not mark the field dirty. A user edit does. `getFormData()` omits an untouched sensitive field so Save cannot write the mask back.

`jPulse.UI.input.initAll()` calls `initSensitiveFields`. `jPulse.UI.input.SENSITIVE_MASK` is `'********'` and must match the server constant.

### Flat widget tuning keys (top-level on the field def)

Common widget options live as **flat keys on the field def** (matches the existing `slider` precedent — `min`, `max`, `step`, `default`, `suffix` are all flat). No nested `widgetOptions` wrapper needed for the 99% case.

| Key | Applies to | Effect |
|-----|------------|--------|
| `multiple` | `jpSelect`, `select` | Renders `<select multiple>` for multi-value selection |
| `search` | `jpSelect`, `jpCombo` | Adds a search box at the top of the dropdown |
| `searchPlaceholder` | `jpSelect`, `jpCombo` | Placeholder text for the search box |
| `selectAll` | `jpSelect` (when `multiple`) | Adds a "Select all" toggle in the dropdown |
| `allowCustom` | `jpCombo` (default `true`) | Set to `false` to make it a searchable-select that reverts non-list typing |
| `placeholder` | text-like + selects | `<input placeholder>` / placeholder option for combo |
| `required` | text/select/textarea/number/radio/segment | Adds HTML5 `required` (skipped for hidden fields, see `showWhen`) |
| `size` | `segment` | `'sm'` adds `jp-segment-sm` so the track matches `.jp-btn-sm`. Default matches a form field |
| `equal` | `segment` | `true` adds `jp-segment-equal`. Each segment is as wide as the widest label |
| `readonly` | text-like | `readonly` attribute |

For uncommon, advanced widget callbacks (`onOptionPreview`, `onCustomValue`, `separator`, `captionFormatSome` / `captionFormatAll`), reach via `onInit(ctx)` and mutate `ctx.widgetOptions` before widget init runs.

### fieldGrid — structured typed-column grid

Use **`inputType: 'fieldGrid'`** when admins need a table of typed columns whose value is a **JSON array of row objects** — filter rules, column mappings, pipeline stage options, etc. The grid grows and shrinks organically as the user types (no Add/Delete buttons).

```javascript
filters: {
    label: 'Filter Grid',
    type: 'array',              // optional; value is an array of row objects
    inputType: 'fieldGrid',
    emptyRows: 2,               // trailing empty rows to maintain (default 2)
    maxRows: 16,                // maximum total rows in the table (default 16)
    columns: [
        { id: 'col', label: 'Column', inputType: 'text',   width: '35%', placeholder: 'Column name' },
        { id: 'op',  label: 'Op',     inputType: 'select', width: '15%',
          options: [{ value: '==', label: '==' }, { value: '!=', label: '!=' }], default: '==' },
        { id: 'val', label: 'Value',  inputType: 'text',   width: '50%' }
    ],
    help: 'Add one filter per row.'
}
```

**Stored value shape:** `[{ col: 'status', op: '==', val: 'open' }, …]` — each object has keys matching `columns[].id`. Empty rows (all text/number cells blank) are **never persisted**.

**Field-level keys:**

| Key | Default | Purpose |
|-----|---------|---------|
| `columns[]` | `[]` | Column defs: `{ id, label, inputType, width?, placeholder?, options?, default? }` |
| `emptyRows` | `2` | Number of empty trailing rows to keep at the bottom |
| `maxRows` | `16` | Cap on total rows (data + empty buffer) |

**Column `inputType` values:** `text`, `number`, `select`, `checkbox` only. Cell controls are **native** (`<input>`, `<select>`) — no `jpSelect` / `jpCombo` inside table cells. Empty/trailing rows always render with a **blank** `select` (`selectedIndex = -1`), so a column `default` does **not** pre-fill otherwise-empty rows or leak in as data; the `default` applies only to populated/initial data. `width` defaults to `'auto'`.

**How it works:**

- Renderer emits a full-width `<table class="jp-field-grid">` plus one hidden `<input class="jp-edit-field" data-field-grid>` that holds the JSON string.
- `initAll` wires cell `input`/`change` events → serializes non-empty rows → updates the hidden field → dispatches a bubbling `change`.
- `setFormData` JSON-stringifies array values before `setAllValues`; `getFormData` parses back to a JS array (falls back to `[]` on parse error).
- Always full-width (`jp-schema-field-full`); call `jPulse.UI.input.initAll(form)` after populate (or use `renderTabsAndPanelsFromSchema`, which calls it).

### Lifecycle hooks: `loadOptions` and `onInit`

Both accept either a function (for JS schemas) or a registry-name string (for `plugin.json`). String names resolve via `jPulse.schemaForm.resolve(name)`: registry first, then a fall-back walk of the dotted path on `window` (back-compat with `data-callback` / `data-action`).

#### `loadOptions(ctx) → Promise<Array<{value,label}>>`

Asynchronously populates options for `select` / `jpSelect` / `jpCombo` fields. While the Promise is pending the wrapper has `.jp-form-input-loading` (spinner). On rejection the wrapper gets `.jp-schema-field-error` and the original static options remain as a fallback.

```javascript
{
    label: 'Region',
    type: 'string',
    inputType: 'jpCombo',
    placeholder: 'Select a region or enter custom URL',
    loadOptions: async (ctx) => {
        const res = await fetch('/api/1/regions');
        const data = await res.json();
        return data.map(r => ({ value: r.url, label: r.name }));
    }
}
```

#### `onInit(ctx)`

Generic lifecycle hook that runs **after** `loadOptions` settles and **before** widget init. Useful for advanced widget configuration via `ctx.widgetOptions`, programmatic value tweaks, or reaching the rare widget callbacks not exposed as flat keys.

```javascript
{
    label: 'Build target',
    type: 'string',
    inputType: 'jpSelect',
    options: [{ value: 'esm' }, { value: 'cjs' }, { value: 'iife' }],
    onInit: (ctx) => {
        // Mutate the (internal) widgetOptions before jpSelect.init is called
        ctx.widgetOptions.onOptionPreview = (v, l) => {
            console.log('hover', v, l);
        };
    }
}
```

#### `ctx` shape

| Property | Type | Notes |
|----------|------|-------|
| `field` | Element | The `<input>` / `<select>` element |
| `fieldDef` | Object | The schema field def |
| `value` | * | Current value (from data, or `default`) |
| `formEl` | Element | Form root (auto-detected via `closest('form')`) |
| `blockKey` | string | Block key (e.g. `'general'`) |
| `path` | string | Fully-qualified path (e.g. `'general.region'`) |
| `schema` | Object | Full resolved schema (with `.data`) |
| `widgetOptions` | Object | **Mutable** — pre-seeded from flat data-attributes; passed to `jpSelect.init` / `jpCombo.init` after `onInit` returns |

### `showWhen` — declarative conditional visibility

Hide / show a field based on the value of one or more other fields. Avoids re-implementing change-listener boilerplate per plugin. Declared as an attribute on the field def; framework wires up the listeners and toggles `.jp-schema-field-hidden` on the wrapper.

```javascript
// Simple equals (cover ~90% of cases):
{ id: 'viewportWidth', type: 'number',
  showWhen: { field: 'fit', equals: ['scale-fit', 'scale-fill'] } }

// notEquals (inverse):
{ id: 'fallback', type: 'text',
  showWhen: { field: 'mode', notEquals: 'auto' } }

// Compound — all must match:
{ id: 'region', type: 'string', inputType: 'select',
  showWhen: { all: [
      { field: 'cloud', equals: 'aws' },
      { field: 'enabled', equals: true }
  ] } }

// Compound — any matches:
{ id: 'note', inputType: 'help', content: '...',
  showWhen: { any: [
      { field: 'mode', equals: 'debug' },
      { field: 'verbose', equals: true }
  ] } }
```

**Field paths:** Bare names (`'fit'`) are resolved against the **current block**; dotted paths (`'general.fit'`) are taken as-is. Cross-block references work both ways.

**Hidden field behavior:**

- The widget instance is **preserved** (no teardown / re-init) — toggling `display: none` only.
- The value is **still serialized** by `getFormData` (predictable HTML-form behavior). Site code may ignore stale values or use them when the watched field flips back.
- Native HTML5 `required` validation is **automatically skipped** for hidden fields: `_setFieldVisibility` removes the `required` attribute (caches it on `data-jp-required-cache`) and restores it when the field is shown again.
- `loadOptions` and `onInit` still run for hidden fields so they're ready when shown.

**Operators in v1:** `equals`, `notEquals` (each accepts a scalar or an array — match if any element matches). Compounds: `all`, `any`. Function-form `showWhen: (ctx) => boolean`, `truthy` / `falsy`, `contains` (array values), and deeper nesting are reserved for follow-up — use `onInit` as the v1 escape hatch.

### `jPulse.schemaForm.*` API

Public surface for working with the schema-form generator outside of `renderTabsAndPanelsFromSchema`.

#### Handler registry

| Method | Purpose |
|--------|---------|
| `register(name, fn)` | Register a named handler. Throws on duplicate; call `unregister` first to override. |
| `unregister(name)` | Remove a registered handler. Idempotent. |
| `resolve(name)` | Look up a handler — registry first, then `window`-rooted dotted path. Returns `null` when unknown. |

Use the registry to attach handlers without polluting `window`:

```javascript
jPulse.schemaForm.register('myplugin.loadRegions', async (ctx) => {
    const res = await fetch('/api/1/myplugin/regions');
    return await res.json();
});
```

Then reference by name in `plugin.json` (which can't contain functions):

```json
{ "id": "region", "type": "jpCombo", "loadOptions": "myplugin.loadRegions" }
```

#### Render helpers

| Method | Purpose |
|--------|---------|
| `applyOptions(fieldEl, options, currentValue)` | Replace `<option>`s on a `<select>`, preserving the current value if present in the new list. |
| `setLoading(wrapEl, on)` | Toggle the spinner on a `.jp-schema-field` wrapper. |
| `setError(wrapEl, msg)` | Add inline error styling and an error message. |
| `runPostRender(formEl, schema, data)` | Public alias for the post-render pipeline. Call this after `setFormData` + `initAll` when rendering schema fields outside of `renderTabsAndPanelsFromSchema` (e.g. plugin-config single-block path). Returns a Promise. |

#### Conditional visibility

| Method | Purpose |
|--------|---------|
| `evalShowWhen(condition, formEl)` | Evaluate a condition tree against current form values. Returns `boolean`. |
| `setupShowWhen(formEl)` | Walk `[data-jp-show-when]` wrappers, perform initial evaluation, install delegated listeners. Idempotent — safe to re-call. |

`renderTabsAndPanelsFromSchema` calls `setupShowWhen` automatically as the last step of its post-render pipeline. Call manually if you build form fields by hand.

#### Plugin.json adapter

| Method | Purpose |
|--------|---------|
| `pluginSchemaToBlocks(configSchema, currentValues)` | Convert flat `plugin.json` schema array → `{ schema, data }` block structure consumable by `renderTabsAndPanelsFromSchema`. Groups fields by `tab` (default `'General'`); applies the legacy → unified type normalization table. |
| `flattenBlockValues(blockData)` | Inverse: `{ blockKey: { …fields } }` → flat `{ …fields }` (for save). |

### `plugin.json` legacy `type` → unified `(type, inputType)` normalization

When `pluginSchemaToBlocks` adapts a flat plugin.json schema, it normalizes legacy single-`type` field defs to the unified two-key shape consumed by `_renderSchemaBlockFields`:

| Legacy `plugin.json` `type` | Unified `(type, inputType)` |
|------------------------------|------------------------------|
| `text` / `password` / `email` / `url` / `tel` / `textarea` | `string` + `inputType: <same>` |
| `select` / `radio` / `segment` / `jpSelect` / `jpCombo` | `string` + `inputType: <same>` |
| `number` | `number` (no `inputType`) |
| `slider` | `number` + `inputType: 'slider'` |
| `boolean` / `checkbox` | `boolean` (no `inputType`) |
| `multiselect` | `array` + `inputType: 'multiselect'` (alias rewritten to `jpSelect`+`multiple` by renderer) |
| `checkbox-group` / `checkboxGroup` | `array` + `inputType: 'checkboxGroup'` |
| `tagInput` | `array` + `inputType: 'tagInput'` |
| `custom` | `custom` + `inputType: 'custom'` — plugin-supplied renderer, see [Custom Field Renderers](../plugins/creating-plugins.md#custom-field-renderers) |
| `help` / `separator` | `inputType: <same>` (no data type — non-field) |
| `hidden` | **Skipped** (not rendered) |

Existing plugin.json schemas continue to work unchanged. The adapter also strips the per-field `id` (it becomes the block-key in the unified shape) and `tab` (it determines block placement and `_meta.tabLabel`). Fields with no `id` (`help` / `separator`) are assigned a synthetic block key internally so they still render — they carry no value, so they're excluded from `getFormData`/`setFormData` and never appear in the flat payload sent to `PUT /api/1/plugin/:name/config`.

---

## Source Code Display

Syntax-highlighted code blocks with copy-to-clipboard functionality.

### Basic Usage

```html
<!-- Automatic initialization on page load -->
<div class="jp-source-code" data-lang="javascript">
    function hello() {
        console.log('Hello, world!');
    }
</div>

<!-- With copy button -->
<div class="jp-source-code" data-lang="python" data-show-copy="true">
    def hello():
        print("Hello, world!")
</div>

<!-- Show language label -->
<div class="jp-source-code" data-lang="html" data-show-lang="true">
    <div>Hello, world!</div>
</div>
```

### JavaScript API

```javascript
// Initialize all source code blocks on page
jPulse.UI.sourceCode.initAll();

// Initialize a specific element
const codeElement = document.querySelector('.jp-source-code');
jPulse.UI.sourceCode.init(codeElement);
```

### HTML Attributes

- `data-lang`: Language for syntax highlighting (e.g., `'javascript'`, `'python'`, `'html'`, `'css'`)
- `data-show-copy`: Show copy-to-clipboard button (default: `true`, set to `'false'` to hide)
- `data-show-lang`: Show language label (default: `false`, set to `'true'` to show)

### Features
- **Syntax highlighting**: Automatic syntax highlighting based on language
- **Copy to clipboard**: One-click copy functionality
- **Language labels**: Optional language indicator
- **Auto-initialization**: Automatically initializes on page load

---

## Tooltip Component

Display helpful tooltips on any element with simple HTML attributes. Tooltips support HTML content, automatic positioning, and work seamlessly on both desktop and mobile devices.

### Basic Usage

```html
<!-- Basic tooltip -->
<button class="jp-tooltip" data-tooltip="Save your changes">Save</button>

<!-- HTML content -->
<span class="jp-tooltip" data-tooltip="<strong>Important:</strong> Read this first">Info</span>

<!-- Position override -->
<button class="jp-tooltip"
        data-tooltip="Tooltip on top"
        data-tooltip-position="top">Hover</button>

<!-- Delay -->
<button class="jp-tooltip"
        data-tooltip="Delayed tooltip"
        data-tooltip-delay="500">Hover</button>

<!-- Stays open so the text can be selected. An author link keeps its attributes. -->
<button class="jp-tooltip"
        data-tooltip="Open the <a href='/docs/autosave' target='_blank'>autosave notes</a>.">Saved</button>
```

### API Reference

#### `jPulse.UI.tooltip.initAll(container)`

Initialize all tooltip elements on the page or within a container.

**Parameters:**
- `container` (HTMLElement|string|null, optional): Container element or selector. If null, searches entire document.

**Examples:**
```javascript
// Initialize all tooltips on the page (automatic on DOM ready)
jPulse.UI.tooltip.initAll();

// Initialize tooltips within a specific container (e.g., dialog)
jPulse.UI.tooltip.initAll('.my-dialog-container');
jPulse.UI.tooltip.initAll(document.getElementById('my-dialog'));
```

#### `jPulse.UI.tooltip.init(elementOrContainer)`

Initialize a single tooltip element or all tooltips within a container.

**Parameters:**
- `elementOrContainer` (HTMLElement|string): Element with `.jp-tooltip` class, or container selector/element.

**Examples:**
```javascript
// Initialize a single element
const button = document.querySelector('.jp-tooltip');
jPulse.UI.tooltip.init(button);

// Initialize all tooltips in a container (by selector)
jPulse.UI.tooltip.init('.my-dialog-container');

// Initialize all tooltips in a container (by element)
const dialog = document.getElementById('my-dialog');
jPulse.UI.tooltip.init(dialog);
```

#### `jPulse.UI.tooltip.closeActive()`

Programmatically close the currently active tooltip immediately. Cancels any pending show/hide timers and resets internal active state. Safe to call when no tooltip is active (no-op).

**Parameters:** None.

**Returns:** Nothing.

**Examples:**
```javascript
// Close the active tooltip when the user starts panning a canvas
canvas.addEventListener('pointerdown', () => {
    jPulse.UI.tooltip.closeActive();
    startPanning();
});

// Close tooltip on any custom event (e.g., opening a sidebar)
sidebar.addEventListener('jp-sidebar-open', () => {
    jPulse.UI.tooltip.closeActive();
});
```

### HTML Attributes

- `class="jp-tooltip"`: Required class to enable tooltip functionality
- `data-tooltip`: Tooltip content (supports HTML)
- `data-tooltip-position`: Optional position override (`top`, `bottom`, `left`, `right`, or `auto` for automatic)
- `data-tooltip-delay`: Optional delay in milliseconds before showing tooltip (overrides config default)

### Configuration

Tooltip defaults are defined in `webapp/app.conf`, can be overridden in `site/webapp/app.conf`:

```javascript
view: {
    jPulse: {
        UI: {
            tooltip: {
                position: 'auto',    // 'auto' (default), 'top', 'bottom', 'left', 'right'
                openDelay: 200,      // ms (default: 200)
                closeDelay: 200      // ms (default: 200)
            }
        }
    }
}
```

**Configuration Options:**
- `position`: Default position for tooltips (`'auto'` uses smart positioning based on viewport)
- `openDelay`: Default delay before showing tooltip (milliseconds)
- `closeDelay`: Default delay before hiding tooltip (milliseconds, allows moving mouse between trigger and tooltip)

Individual tooltips can override these defaults using `data-tooltip-position` and `data-tooltip-delay` attributes.

### Features

- **HTML Content Support**: All tooltip content is treated as HTML, allowing rich formatting. An HTML table stays inside the popup (300px, or 250px under 768px). Columns before the last stay as wide as their text. A word that does not fit in the last column is cut with an ellipsis; words with spaces still wrap. An `<a href>` in the content is a link. `href`, `target`, `rel`, and its other attributes stay as written. The link is underlined in the theme primary color, including after a visit
- **Selectable text**: While the pointer is over the open tooltip, it stays open and the text can be selected and copied. A drag that starts in the tooltip keeps it open until the mouse button is released
- **Smart Positioning**: Automatically positions tooltip to stay within viewport bounds. After the box is shifted, the arrow stays pointed at the trigger (not the center of the tooltip).
- **Mobile Support**: On touch devices, tooltips appear on tap instead of hover
- **Keyboard Accessibility**: Tooltips appear on focus. One Escape closes the open tooltip and leaves it closed, including while the pointer is over the target or inside the tooltip. That Escape does not also close a dialog underneath. With no link, Tab moves to the next element. With one or more links, Tab moves through those links in source order, then to the element after the target. Shift+Tab walks that path backward
- **ARIA Attributes**: Automatically adds `aria-describedby` and `role="tooltip"` for screen readers
- **Auto-initialization**: Automatically initializes on page load
- **Container Support**: Initialize tooltips within specific containers (useful for dynamic content like dialogs)

### Accessibility

Tooltips are fully accessible:
- **Keyboard Navigation**: Tooltips appear when elements receive focus via Tab key. Tab does not move into a tooltip that has no link. When the tooltip contains a link, Tab moves to that link, and another Tab leaves to the next element on the page. Enter on the target still activates the target. A target that cannot take focus, such as a `<span>` without a tabindex, is not added to the tab order
- **Screen Readers**: ARIA attributes (`aria-describedby`, `role="tooltip"`) are automatically added
- **Dismissal**: One Escape closes the tooltip. It stays closed until the pointer leaves and comes back, or focus leaves the target and comes back
- **Mobile**: Tap outside tooltip or press Escape to dismiss

### Examples

```html
<!-- Basic usage -->
<button class="jp-btn jp-tooltip" data-tooltip="Click to save">Save</button>

<!-- HTML content with formatting -->
<span class="jp-tooltip"
      data-tooltip="<strong>Warning:</strong> This action cannot be undone">
    Delete
</span>

<!-- Position control -->
<button class="jp-tooltip"
        data-tooltip="Tooltip on top"
        data-tooltip-position="top">Top</button>

<!-- Delayed tooltip -->
<button class="jp-tooltip"
        data-tooltip="Appears after 500ms"
        data-tooltip-delay="500">Delayed</button>

<!-- Author link. href and target stay as written. -->
<button class="jp-tooltip"
        data-tooltip="Open the <a href='/docs/autosave' target='_blank'>autosave notes</a>.">Saved</button>

<!-- Dynamic content (e.g., in dialog) -->
<script>
// After creating dialog with tooltips, initialize them
jPulse.UI.tooltip.init('.my-dialog-container');
</script>
```

---

## Pagination Helper

Client-side pagination state management for cursor-based and offset-based pagination in admin views.

### Basic Usage

```javascript
// Create pagination state
let paginationState = jPulse.UI.pagination.createState();

// Update state from API response
jPulse.UI.pagination.updateState(paginationState, response.pagination);

// Update button disabled states
jPulse.UI.pagination.updateButtons(paginationState, 'prevBtn', 'nextBtn');

// Format range display: "Showing 1-50 of 238"
const rangeText = jPulse.UI.pagination.formatRange(
    paginationState,
    itemCount,
    'Showing %START%-%END% of %TOTAL%'
);
```

### API Reference

#### `jPulse.UI.pagination.createState()`
Create a new, clean pagination state object.

**Returns:** `object` - Initial state with `nextCursor`, `prevCursor`, `total`, `hasMore`, `currentStart`

#### `jPulse.UI.pagination.resetState(state)`
Reset pagination state to initial values.

**Parameters:**
- `state` (object): The pagination state object to reset

#### `jPulse.UI.pagination.updateState(state, paginationData)`
Update pagination state from an API response.

**Parameters:**
- `state` (object): The current pagination state object
- `paginationData` (object): The pagination object from API response

#### `jPulse.UI.pagination.formatRange(state, count, template)`
Format the pagination range string.

**Parameters:**
- `state` (object): The current pagination state object
- `count` (number): Number of items on the current page
- `template` (string): i18n template string (e.g., `'Showing %START%-%END% of %TOTAL%'`)

**Returns:** `string` - Formatted range string

#### `jPulse.UI.pagination.updateButtons(state, prevBtnId, nextBtnId)`
Update the disabled state of pagination buttons.

**Parameters:**
- `state` (object): The current pagination state object
- `prevBtnId` (string): ID of the previous button
- `nextBtnId` (string): ID of the next button

#### `jPulse.UI.pagination.setupButtons(config)`
Set up event listeners for pagination buttons.

**Parameters:**
- `config.state` (object): The pagination state object
- `config.prevBtn` (string): ID of the previous button
- `config.nextBtn` (string): ID of the next button
- `config.loadFn` (Function): Function to call for loading data
- `config.getFilters` (Function): Function to get current filters
- `config.getCount` (Function): Function to get current page item count
- `config.pageSize` (number): Number of items per page

### Complete Example

```javascript
// Initialize state
let paginationState = jPulse.UI.pagination.createState();
let pageSize = 50;

// Setup button listeners
jPulse.UI.pagination.setupButtons({
    state: paginationState,
    prevBtn: 'prevPage',
    nextBtn: 'nextPage',
    loadFn: loadData,
    getFilters: () => currentFilters,
    getCount: () => document.querySelectorAll('#tableBody tr').length,
    pageSize: pageSize
});

// After API call
async function loadData(filters, cursor) {
    const params = new URLSearchParams();
    params.append('limit', pageSize);
    if (cursor) params.append('cursor', cursor);

    const result = await jPulse.api.get('/api/1/data/search?' + params);
    if (result.success) {
        displayData(result.data);
        updatePagination(result.pagination);
    }
}

function updatePagination(pagination) {
    jPulse.UI.pagination.updateState(paginationState, pagination);
    jPulse.UI.pagination.updateButtons(paginationState, 'prevPage', 'nextPage');

    const count = document.querySelectorAll('#tableBody tr').length;
    document.getElementById('pageInfo').textContent =
        jPulse.UI.pagination.formatRange(paginationState, count, i18nShowingResults);
}
```

### Features
- **Stateless cursors**: All state encoded in cursor tokens from API
- **Bidirectional navigation**: Support for both next and previous page
- **Range display**: Formatted "Showing X-Y of Z" with i18n support
- **Button management**: Automatic disabled state based on cursor availability

---

## Heading Anchor Links

GitHub-style anchor links automatically added to all headings (h1-h6) across all jPulse pages, enabling deep linking and easy content sharing.

### Features
- **Automatic**: Works on all pages (Markdown docs, Handlebars templates, dynamic content)
- **GitHub-Compatible**: Follows GitHub's heading anchor algorithm
- **Unicode Support**: Preserves non-English characters (Japanese, Chinese, etc.)
- **Configurable**: Enable/disable, customize heading levels, replace the default flat SVG link icon
- **Flush-Left Headings**: Heading text keeps its natural alignment; no framework-added left indentation
- **Clipping-Safe Visual Control**: The visible copy button is a singleton fixed-position element that can overlap cards and panels without being clipped by nested `overflow: hidden` containers
- **Accessible**: Visually hidden per-heading links preserve keyboard and screen-reader access

### Basic Usage

The feature is **automatic** - no code required! Just use headings in your content:

```html
<h2>My Section Title</h2>
```

Users will see a flat link copy control just outside the left boundary of the heading on hover, with a 4px gap and vertically centered on the first line of heading text. The icon inherits the control color, so it changes to the theme primary color when the button is highlighted. Clicking it:
- Updates the URL with the anchor link
- Copies the full URL to clipboard
- Shows a success toast notification

Only one visual copy control is active at a time. For wrapped headings, it remains aligned with the first text row rather than the vertical center of the whole heading box. It hides when the pointer or focus leaves the heading, when scrolling occurs in the page or a nested scroll container, on resize/navigation, and when the underlying content is replaced. The real per-heading anchor links remain in DOM order as visually hidden semantic controls, so keyboard and screen-reader users can still activate the same copy behavior.

![Heading anchor link in action](./images/anchor-link-on-hover-700.png)

*Screenshot showing: (1) Click the anchor icon to create a link, (2) Confirmation toast appears, (3) URL updates with anchor fragment*

### Examples

**English Heading:**
- Heading: `## Framework Architecture`
- Anchor: `#framework-architecture`

**Unicode Heading:**
- Heading: `## 日本語のドキュメント`
- Anchor: `#日本語のドキュメント`

**Duplicate Headings:**
- First: `#overview`
- Second: `#overview-1`
- Third: `#overview-2`

### Configuration

Heading anchor defaults are defined in `webapp/app.conf`, can be overridden in `site/webapp/app.conf`:

```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                enabled: true,                  // Enable/disable feature
                levels: [1, 2, 3, 4, 5, 6],     // Which heading levels (all by default)
                // icon omitted: default is a flat SVG link icon using currentColor
            }
        }
    }
}
```

**Disable Feature:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                enabled: false
            }
        }
    }
}
```

**Only Process h1-h3:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                levels: [1, 2, 3]
            }
        }
    }
}
```

**Custom Icon:**
```javascript
view: {
    jPulse: {
        UI: {
            headingAnchors: {
                icon: '#'  // Use # instead of the default SVG icon
            }
        }
    }
}
```

### API Reference

#### `jPulse.UI.headingAnchors.init(options)`

Manually initialize heading anchors (usually automatic).

**Parameters:**
- `options` (object): Configuration options
  - `enabled` (boolean): Enable/disable feature (default: `true`)
  - `levels` (number[]): Heading levels to process (default: `[1,2,3,4,5,6]`)
  - `icon` (string): Trusted text or HTML/SVG markup to display (default: flat SVG link icon)

Headings inside `.jp-float-panel`, `.jp-dialog`, and `[contenteditable="true"]` content are skipped — a panel or dialog title is not a document section, and editor content must not be mutated by the framework.

**Example:**
```javascript
// Disable for specific page
jPulse.UI.headingAnchors.init({ enabled: false });

// Only process h1 and h2
jPulse.UI.headingAnchors.init({ levels: [1, 2] });
```

### Accessibility

- **ARIA Labels**: Descriptive labels for screen readers (`Link to [heading text]`)
- **Keyboard Navigation**: Visually hidden semantic anchor links remain focusable in normal DOM order; focusing one shows the visual copy control for that heading
- **Visual Feedback**: Singleton copy control on hover/focus and target highlighting (yellow flash on navigation)
- **Screen Reader Friendly**: Semantic per-heading links remain part of the document structure

### Browser Support

- Modern browsers with Clipboard API support
- Graceful degradation for older browsers (URL updates, but clipboard may not work)
- Unicode URL support (all modern browsers)

### Related Documentation
- [Style Reference](style-reference.md#heading-anchor-links) - CSS customization
- [Site Customization](site-customization.md#view-configuration) - Configuration guide

---

## Markdown Rendering

`jPulse.markdown` is not part of `jPulse.UI`, but it is the framework's client-side rendering counterpart to many widgets documented here: `jPulse.markdown.createRenderer(options)` renders markdown (with optional LaTeX math, wiki-bracket links, and custom inline tokens) into HTML you place in panels, dialogs, or any container. See [Front-End Development - Markdown and LaTeX Math](front-end-development.md#markdown-and-latex-math) for the full API.

## Additional UI Components

### Navigation System

Site navigation with dropdown menus, mobile hamburger menu, and role-based access control. See [Navigation Documentation](front-end-development.md#navigation-system) for details.

### Breadcrumbs

Automatic breadcrumb trail generation based on current URL and navigation structure. See [Breadcrumbs Documentation](front-end-development.md#breadcrumbs) for details.

**Navigation Customization:** See [Site Navigation Guide](site-navigation.md) for customizing the navigation structure used by breadcrumbs.

---

## Sidebars

Flexible left and right sidebars with component-based architecture, responsive design, and extensive configuration options.

### Quick Overview

The sidebar system provides left/right sidebars with multiple display modes, component-based architecture, and seamless desktop/mobile experiences.

**Features:**
- Left and right sidebar support
- Display modes: 'toggle' (user controls), 'always' (always visible), and 'hover' (desktop hover-to-open)
- Optional `hideIfEmpty` availability for pages without meaningful sidebar content
- Built-in components: site navigation, table of contents, page-specific content
- Responsive design (desktop reflow/overlay, mobile fixed overlay)
- User preferences (custom widths, programmatic toggle control)
- Page preferred state (pages can request sidebar open/closed)
- Desktop: Drag-to-resize, double-click toggle, toggle buttons
- Mobile: Swipe gestures, touch-optimized, fixed overlay

### JavaScript API - jPulse.UI.sidebars

Complete API reference for programmatic sidebar control.

#### Control Methods

```javascript
// Open/close sidebars
jPulse.UI.sidebars.open('left');    // Open left sidebar
jPulse.UI.sidebars.close('right');  // Close right sidebar
jPulse.UI.sidebars.toggle('left');  // Toggle left sidebar

// Get sidebar state
const state = jPulse.UI.sidebars.getState('left');  // Returns 'open' or 'closed'

// Force layout recalculation
jPulse.UI.sidebars.layoutAll();                     // Clears cache by default
jPulse.UI.sidebars.layoutAll({ useCache: true });   // Reuse cache (performance optimization)

// Re-evaluate hideIfEmpty availability after unusual async content flows
jPulse.UI.sidebars.refreshEmptyState('left');       // Returns boolean empty state
jPulse.UI.sidebars.refreshEmptyState();             // Refreshes both; returns { left, right }
```

Sidebar content mutations are observed automatically, so `refreshEmptyState()` is rarely needed. When `hideIfEmpty` hides a sidebar, the user's saved width and open/closed state are preserved for when meaningful content appears.

#### Page Preferred State

Pages can request a preferred sidebar state (user can disable programmatic toggle):

```javascript
// Set preferred state (applies on page load if user allows)
jPulse.UI.sidebars.setPreferredState('left', 'open');    // Request open
jPulse.UI.sidebars.setPreferredState('left', 'closed');  // Request closed
jPulse.UI.sidebars.setPreferredState('left', null);      // No preference

// Example: Docs page requests left sidebar open
jPulse.dom.ready(() => {
    jPulse.UI.sidebars.setPreferredState('left', 'open');
});
```

#### Component Initialization

Initialize page-specific components with dynamic content:

```javascript
// Initialize component
const component = jPulse.UI.sidebars.initComponent('sidebar.pageComponentLeft', {
    content: '<ul><li>Item 1</li><li>Item 2</li></ul>',  // HTML content
    onLoad: (element) => {  // Callback after content set
        console.log('Component loaded:', element);
    }
});

// Returns handle object with methods:
// - getElement(): Get component DOM element
// - setContent(html): Update component content
// - getContent(): Get current content HTML
// - refresh(): Trigger refresh (calls onLoad if defined)

// Later: Update content
if (component) {
    component.setContent('<ul><li>Updated content</li></ul>');
    component.refresh();
}
```

#### Custom Sidebar Location

Position sidebars after specific elements (e.g., below tab bar):

```javascript
// Attach sidebar to custom container
jPulse.UI.sidebars.attachLeftSidebarTo('#jpulse-docs-container');
jPulse.UI.sidebars.attachRightSidebarTo('#custom-wrapper');

// Sidebar will be inserted as first child of specified container
// Reflow padding applies to the custom container
```

#### User Preferences

Access and modify user preferences (stored in localStorage):

```javascript
// Get user preference
const width = jPulse.UI.sidebars.getUserPreference('jpulse-sidebar-left-width');
const allowToggle = jPulse.UI.sidebars.getUserPreference('jpulse-allow-programmatic-toggle');

// Set user preference
jPulse.UI.sidebars.setUserPreference('jpulse-sidebar-left-width', 300);
jPulse.UI.sidebars.setUserPreference('jpulse-allow-programmatic-toggle', false);

// Get all preferences
const prefs = jPulse.UI.sidebars.getUserPreferences();
```

### Complete Documentation

For comprehensive sidebar documentation including configuration, components, mobile UX, and examples, see:

- **[Sidebars Guide](sidebars.md)** - Complete guide to using and configuring sidebars
- **[Sidebar Components Guide](sidebar-components.md)** - Creating custom sidebar components

---

## Related Documentation

- **[Front-End Development Guide](front-end-development.md)** - Complete guide with examples and best practices
- **[Sidebars Guide](sidebars.md)** - Sidebar system documentation
- **[Sidebar Components Guide](sidebar-components.md)** - Custom component development
- **[Style Reference](style-reference.md)** - Complete `jp-*` CSS framework
- **[UI Widgets Examples](/jpulse-examples/ui-widgets.shtml)** - Interactive demonstrations

---

*For questions about UI widgets, create an issue with the "ui-widgets" label.*
