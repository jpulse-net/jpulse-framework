/**
 * @name            jPulse Framework / Site / WebApp / Tests / Unit / View / Hello Todo
 * @tagline         Starter unit tests for the HelloTodo example views
 * @description     Demonstrates fast structural checks for site-rendered views
 * @file            site/webapp/tests/unit/view/hello-todo.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import fs from 'fs';
import { describe, expect, test } from '@jest/globals';
import {
    exampleSuiteName,
    resolveExampleFiles
} from '../../helpers/example-availability.js';

const example = resolveExampleFiles([
    'site/webapp/view/hello-todo/index.shtml',
    'site/webapp/view/hello-todo/todo-app.shtml'
]);
const describeExample = example.available ? describe : describe.skip;

describeExample(exampleSuiteName('HelloTodo view starter', example.missing), () => {
    test('overview teaches the site MVC boundaries', () => {
        const content = fs.readFileSync(example.paths[0], 'utf8');

        expect(content).toContain('Model-View-Controller (MVC) Pattern');
        expect(content).toContain('Model</strong> lives on the <em>server</em>');
        expect(content).toContain('View</strong> logic lives in the <em>browser</em>');
        expect(content).toContain('Controller</strong> lives on the <em>server</em>');
    });

    test('application view uses framework includes and APIs', () => {
        const content = fs.readFileSync(example.paths[1], 'utf8');

        expect(content).toContain('{{file.include "jpulse-header.tmpl"}}');
        expect(content).toContain('jPulse.dom.ready');
        expect(content).toContain('jPulse.api.call');
        expect(content).toContain('/api/1/helloTodo');
    });
});

// EOF site/webapp/tests/unit/view/hello-todo.test.js
