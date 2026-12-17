/**
 * @name            jPulse Framework / Site / WebApp / Tests / Unit / Model / Hello Todo
 * @tagline         Starter unit tests for the HelloTodo example model
 * @description     Demonstrates testing a site model without a live database
 * @file            site/webapp/tests/unit/model/hello-todo.test.js
 * @version         2.0.31
 * @release         2026-12-16
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import { afterAll, beforeAll, describe, expect, jest, test } from '@jest/globals';
import {
    exampleSuiteName,
    resolveExampleFiles
} from '../../helpers/example-availability.js';

const example = resolveExampleFiles([
    'site/webapp/model/helloTodo.js'
]);
const describeExample = example.available ? describe : describe.skip;

describeExample(exampleSuiteName('HelloTodo model starter', example.missing), () => {
    let HelloTodoModel;
    let previousDatabase;

    beforeAll(async () => {
        previousDatabase = global.Database;
        global.Database = {
            getDb: jest.fn()
        };
        jest.resetModules();
        HelloTodoModel = (await import('../../../model/helloTodo.js')).default;
    });

    afterAll(() => {
        global.Database = previousDatabase;
    });

    test('declares the fields required by the MVC example', () => {
        expect(HelloTodoModel.schema.title).toEqual({
            type: 'string',
            required: true
        });
        expect(HelloTodoModel.schema.username).toEqual({
            type: 'string',
            required: true
        });
        expect(HelloTodoModel.schema.completed).toEqual({
            type: 'boolean',
            default: false
        });
    });

    test('validates required fields without touching MongoDB', () => {
        expect(() => HelloTodoModel.validate({
            title: 'Learn site testing',
            username: 'guest'
        })).not.toThrow();
        expect(() => HelloTodoModel.validate({
            title: '',
            username: 'guest'
        })).toThrow(/title must be a non-empty string/);
    });

    test('applies stable defaults to a new todo', () => {
        const todo = HelloTodoModel.applyDefaults({
            title: 'Learn site testing',
            username: 'guest'
        });

        expect(todo.completed).toBe(false);
        expect(todo.userFirstName).toBe('');
        expect(todo.userLastName).toBe('');
        expect(todo.createdAt).toBeInstanceOf(Date);
        expect(todo.updatedAt).toBeInstanceOf(Date);
    });
});

// EOF site/webapp/tests/unit/model/hello-todo.test.js
