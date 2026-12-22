import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source = await readFile(new URL('../src/services/ClientErrorService.js', import.meta.url), 'utf8');
const { createClientErrorService } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const listeners = {}, requests = [];
let ok = false, now = 1800000000000;
const originalNow = Date.now;
Date.now = () => now;
const browser = {
    location: { href: 'https://example.com/app/private?token=secret', origin: 'https://example.com' },
    crypto: { randomUUID: () => '12345678-1234-1234-1234-123456789012' },
    addEventListener: (name, listener) => { listeners[name] = listener; },
    setInterval() {}, setTimeout() {}, clearTimeout() {},
    fetch: async (url, options) => { requests.push({ url, ...options }); return { ok }; }
};
try {
    const service = createClientErrorService(browser);
    service.configure('wss://example.com/app/_alexandria/push?currentSession=secret');
    const error = { name: 'TypeError', message: 'password secret@example.com',
        stack: 'TypeError: password\n at account (https://example.com/app/main.js?token=secret:12:34)' };
    listeners.error({ error }); listeners.unhandledrejection({ reason: error });
    await service.flush();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://example.com/app/_alexandria/client-errors');
    assert.match(requests[0].body, /TypeError\t2\t\d+\tmain.js:12:34/);
    assert.doesNotMatch(requests[0].body, /secret|password|account|example|private/);
    await service.flush(); assert.equal(requests.length, 1);
    now += 30000; ok = true; await service.flush();
    assert.equal(requests[0].body, requests[1].body);
    now += 30000; await service.flush(); assert.equal(requests.length, 2);
    for (let i = 0; i < 30; i++) service.capture({ name: 'Error', stack: 'Error\n at https://example.com/f' + i + '.js:1:1' });
    await service.flush();
    assert.equal(requests[2].body.split('\n').length, 21);
    assert.ok(Buffer.byteLength(requests[2].body) < 16384);
    console.log('Client errors: privacy, batching, deduplication, retry and buffer checks passed');
    async function report(errors) {
        const sent = [], handlers = {};
        const service = createClientErrorService({...browser,
            addEventListener(name, fn) {handlers[name] = fn;},
            fetch: async (url, options) => {sent.push(options.body); return {ok: true};}});
        service.configure('wss://example.com/app/_alexandria/push');
        for (const error of errors) service.capture(error);
        await service.flush();
        return {sent, handlers, service};
    }
    const stack = 'RangeError\n at recurse (https://example.com/roomTemplate.js:2:7130019)';
    const messages = await report([
        {name:'RangeError',message:'Maximum call stack size exceeded',stack},
        {name:'RangeError',message:'Maximum call stack size exceeded',stack},
        {name:'RangeError',message:'Invalid array length',stack}
    ]);
    const records = messages.sent[0].split('\n').slice(1).map(line => line.split('\t'));
    assert.equal(records.length, 2);
    assert.equal(records[0][1], '2');
    assert.equal(records[0][4], 'Maximum call stack size exceeded');
    assert.equal(records[1][4], 'Invalid array length');
    const filtered = await report([{name:'Error', message:'Failure\n\t at https://example.com/private?token=URLSECRET user@mail.test password="TOP SECRET" access_token=TOKENVALUE Authorization: Bearer abc.xyz cookie=sessionValue\u2028next\u202e', stack}]);
    assert.equal(filtered.sent[0].split('\n').length, 2);
    assert.equal(filtered.sent[0].split('\n')[1].split('\t').length, 5);
    assert.doesNotMatch(filtered.sent[0], /example|mail\.test|URLSECRET|TOP|TOKENVALUE|abc\.xyz|sessionValue|\u2028|\u202e/);
    const hugeStack = 'Error\n' + Array.from({length:6}, () => 'at https://example.com/' + 'a'.repeat(61) + '.js:9999999:9999999').join('\n');
    const full = await report(Array.from({length:20},(_,i) => ({name:'AggregateError',message: i + '界'.repeat(500),stack: hugeStack})));
    assert.equal(full.sent[0].split('\n').length,21);
    assert.ok(Buffer.byteLength(full.sent[0]) <= 16384);
    for (const line of full.sent[0].split('\n').slice(1)) assert.ok(Buffer.byteLength(line.split('\t')[4]) <= 256);
    const fallback = await report([]);
    fallback.handlers.error({message:'Maximum call stack size exceeded'});
    fallback.handlers.unhandledrejection({reason:{message:{secret:'DO NOT SEND'},toString(){throw Error('must not stringify');}}});
    fallback.service.capture({get message(){throw Error('bad getter');}});
    await fallback.service.flush();
    assert.match(fallback.sent[0],/Maximum call stack size exceeded/);
    assert.doesNotMatch(fallback.sent[0],/DO NOT SEND|bad getter/);
    console.log('Client error messages: RangeError detail, distinct messages, redaction, Unicode limits, worst-case batch and event fallback passed');

} finally { Date.now = originalNow; }
