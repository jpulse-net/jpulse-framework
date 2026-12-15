/**
 * @name            jPulse Framework / Site / WebApp / Tests / Integration / Hello Todo
 * @tagline         Starter integration test for the HelloTodo MVC example
 * @description     Exercises the real controller and model with external services isolated
 * @file            site/webapp/tests/integration/hello-todo.integration.test.js
 * @version         2.0.29
 * @release         2026-12-14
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
} from '../helpers/example-availability.js';

const example = resolveExampleFiles([
    'site/webapp/controller/helloTodo.js',
    'site/webapp/controller/helloWebsocket.js',
    'site/webapp/model/helloTodo.js'
]);
const describeExample = example.available ? describe : describe.skip;

describeExample(exampleSuiteName('HelloTodo MVC integration starter', example.missing), () => {
    const documents = [];
    let CommonUtils;
    let HelloTodoController;
    let HelloWebsocketController;
    let LogController;
    let previousCommonUtils;
    let previousDatabase;
    let previousLogController;

    const collection = {
        countDocuments: jest.fn(async (filter) => {
            if (filter.completed === true) {
                return documents.filter(document => document.completed).length;
            }
            return documents.length;
        }),
        find: jest.fn(() => ({
            sort: () => ({
                toArray: async () => [...documents].sort(
                    (left, right) => right.createdAt - left.createdAt
                )
            })
        })),
        findOne: jest.fn(async (filter) => (
            documents.find(document => document._id === filter._id) || null
        )),
        insertOne: jest.fn(async (document) => {
            const insertedId = `todo-${documents.length + 1}`;
            documents.push({
                ...document,
                _id: insertedId
            });
            return {
                insertedId
            };
        })
    };

    beforeAll(async () => {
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

        previousDatabase = global.Database;
        previousLogController = global.LogController;
        previousCommonUtils = global.CommonUtils;
        global.Database = {
            getDb: () => ({
                collection: () => collection
            })
        };
        global.LogController = LogController;
        global.CommonUtils = CommonUtils;

        jest.resetModules();
        jest.doMock('../../controller/helloWebsocket.js', () => ({
            __esModule: true,
            default: HelloWebsocketController
        }));
        HelloTodoController = (await import('../../controller/helloTodo.js')).default;
    });

    beforeEach(() => {
        documents.length = 0;
        jest.clearAllMocks();
    });

    afterAll(() => {
        global.Database = previousDatabase;
        global.LogController = previousLogController;
        global.CommonUtils = previousCommonUtils;
    });

    test('creates through the controller and lists through the real model', async () => {
        const createReq = {
            body: {
                title: '  Exercise the MVC flow  '
            },
            session: {
                user: {
                    username: 'alice',
                    firstName: 'Alice',
                    lastName: 'Example'
                }
            }
        };
        const createRes = {
            json: jest.fn()
        };

        await HelloTodoController.apiCreate(createReq, createRes);

        const createPayload = createRes.json.mock.calls[0][0];
        expect(createPayload.success).toBe(true);
        expect(createPayload.data).toMatchObject({
            _id: 'todo-1',
            title: 'Exercise the MVC flow',
            username: 'alice',
            completed: false
        });
        expect(HelloWebsocketController.broadcastTodoCreated).toHaveBeenCalledWith(
            createPayload.data,
            'alice',
            createReq
        );

        const listReq = {};
        const listRes = {
            json: jest.fn()
        };
        await HelloTodoController.api(listReq, listRes);

        expect(listRes.json).toHaveBeenCalledWith({
            success: true,
            data: [
                createPayload.data
            ],
            stats: {
                total: 1,
                completed: 0,
                pending: 1
            },
            message: 'Retrieved 1 todos successfully'
        });
        expect(CommonUtils.sendError).not.toHaveBeenCalled();
    });
});

// EOF site/webapp/tests/integration/hello-todo.integration.test.js
