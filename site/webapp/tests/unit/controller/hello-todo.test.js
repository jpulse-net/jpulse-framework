/**
 * @name            jPulse Framework / Site / WebApp / Tests / Unit / Controller / Hello Todo
 * @tagline         Starter unit tests for the HelloTodo example controller
 * @description     Demonstrates isolated controller testing with local service mocks
 * @file            site/webapp/tests/unit/controller/hello-todo.test.js
 * @version         2.0.32
 * @release         2026-12-22
 * @repository      https://github.com/jpulse-net/jpulse-framework/tree/main/site/webapp/tests
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Cursor 3.32, GPT-Sol 5.6
 */

import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    jest,
    test
} from '@jest/globals';
import {
    exampleSuiteName,
    resolveExampleFiles
} from '../../helpers/example-availability.js';

const example = resolveExampleFiles([
    'site/webapp/controller/helloTodo.js',
    'site/webapp/controller/helloWebsocket.js',
    'site/webapp/model/helloTodo.js'
]);
const describeExample = example.available ? describe : describe.skip;

describeExample(exampleSuiteName('HelloTodo controller starter', example.missing), () => {
    let CommonUtils;
    let HelloTodoController;
    let HelloTodoModel;
    let HelloWebsocketController;
    let LogController;
    let previousCommonUtils;
    let previousLogController;

    beforeAll(async () => {
        HelloTodoModel = {
            create: jest.fn()
        };
        HelloWebsocketController = {
            broadcastTodoCreated: jest.fn()
        };
        LogController = {
            logChange: jest.fn(),
            logError: jest.fn(),
            logInfo: jest.fn(),
            logRequest: jest.fn()
        };
        CommonUtils = {
            sendError: jest.fn()
        };

        previousLogController = global.LogController;
        previousCommonUtils = global.CommonUtils;
        global.LogController = LogController;
        global.CommonUtils = CommonUtils;

        jest.resetModules();
        jest.doMock('../../../model/helloTodo.js', () => ({
            __esModule: true,
            default: HelloTodoModel
        }));
        jest.doMock('../../../controller/helloWebsocket.js', () => ({
            __esModule: true,
            default: HelloWebsocketController
        }));
        HelloTodoController = (await import('../../../controller/helloTodo.js')).default;
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterAll(() => {
        global.LogController = previousLogController;
        global.CommonUtils = previousCommonUtils;
    });

    test('declares public routes without manual route registration', () => {
        expect(HelloTodoController.routes).toEqual(expect.arrayContaining([
            expect.objectContaining({
                method: 'POST',
                path: '/api/1/helloTodo',
                handler: 'apiCreate',
                auth: 'none'
            }),
            expect.objectContaining({
                method: 'DELETE',
                path: '/api/1/helloTodo/:id',
                handler: 'apiDelete',
                auth: 'none'
            })
        ]));
    });

    test('returns the standard validation error when the title is empty', async () => {
        const req = {
            body: {
                title: '   '
            }
        };
        const res = {};

        await HelloTodoController.apiCreate(req, res);

        expect(CommonUtils.sendError).toHaveBeenCalledWith(
            req,
            res,
            400,
            'Title is required',
            'VALIDATION_ERROR'
        );
        expect(HelloTodoModel.create).not.toHaveBeenCalled();
    });

    test('creates and broadcasts a trimmed todo', async () => {
        const todo = {
            _id: 'todo-1',
            title: 'Learn site testing',
            username: 'alice'
        };
        const req = {
            body: {
                title: '  Learn site testing  '
            },
            session: {
                user: {
                    username: 'alice',
                    firstName: 'Alice',
                    lastName: 'Example'
                }
            }
        };
        const res = {
            json: jest.fn()
        };
        HelloTodoModel.create.mockResolvedValue(todo);

        await HelloTodoController.apiCreate(req, res);

        expect(HelloTodoModel.create).toHaveBeenCalledWith({
            title: 'Learn site testing',
            username: 'alice',
            userFirstName: 'Alice',
            userLastName: 'Example'
        });
        expect(LogController.logChange).toHaveBeenCalledWith(
            req,
            'helloTodo',
            'create',
            'todo-1',
            null,
            todo
        );
        expect(HelloWebsocketController.broadcastTodoCreated).toHaveBeenCalledWith(
            todo,
            'alice',
            req
        );
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            data: todo,
            message: 'Todo created successfully'
        });
    });
});

// EOF site/webapp/tests/unit/controller/hello-todo.test.js
