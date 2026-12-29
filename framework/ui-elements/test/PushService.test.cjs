const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function connection() {
    const sockets = [];
    class Socket {
        constructor() { this.sent = []; sockets.push(this); }
        send(encoded) {
            const message = JSON.parse(decodeURIComponent(encoded));
            if (this.failOn === message.id) throw new Error('Socket send failed');
            this.sent.push(message.id);
            if (this.onSend) this.onSend(message);
        }
    }
    const source = fs.readFileSync(path.join(__dirname, '../src/services/PushService.js'), 'utf8')
        .replace(/^import .*;$/gm, '').replace(/^export default .*;$/gm, '');
    const service = vm.runInNewContext(source + '\n;PushService', {
        WebSocket: Socket, ClientErrorService: null, console: {log() {}},
        window: {setInterval() {}, clearInterval() {}}
    });
    return {service, sockets,
        open(name) { service.openConnection(name, 'ws://test'); return sockets.at(-1); },
        flush(socket) {
            const send = service.send;
            let attempts = 0;
            // Stop the previous infinite loop without allocating an enormous array.
            service.send = function (...args) {
                assert.ok(++attempts <= 100, 'Queue draining must be bounded');
                return send.apply(this, args);
            };
            try { socket.onopen(); } finally { service.send = send; }
        },
        pending() { return Array.from(service.pendingMessages, p => p.message.id); }
    };
}

test('named reconnections replace Default and deliver pending messages exactly once', () => {
    const env = connection(), {service, sockets} = env;
    let socket = env.open('main');
    env.flush(socket);
    const expected = [];
    for (let i = 0; i < 20; i++) {
        socket.onclose({code: 1006});
        const next = sockets.at(-1);
        assert.equal(service.connections.Default, next);
        for (const app of [undefined, 'main']) {
            const id = 'message-' + expected.length;
            expected.push(id);
            service.send({id}, app);
        }
        env.flush(next);
        assert.deepEqual(next.sent, expected.slice(-2));
        assert.deepEqual(env.pending(), []);
        socket = next;
    }
    assert.deepEqual(sockets.flatMap(s => s.sent), expected);
});

test('draining one app retains disconnected destinations without growth, loss or duplicates', () => {
    const env = connection(), {service} = env;
    service.send({id: 'default'});
    service.send({id: 'other-1'}, 'other');
    service.send({id: 'main'}, 'main');
    service.send({id: 'other-2'}, 'other');
    const main = env.open('main');
    for (let i = 0; i < 20; i++) {
        env.flush(main);
        assert.deepEqual(env.pending(), ['other-1', 'other-2']);
        assert.deepEqual(main.sent, ['default', 'main']);
    }
    const other = env.open('other');
    env.flush(other);
    assert.equal(service.connections.Default, main);
    assert.deepEqual(other.sent, ['other-1', 'other-2']);
    assert.deepEqual(env.pending(), []);
    other.onclose({code: 1006});
    assert.equal(service.connections.Default, main);
    service.send({id: 'still-main'});
    assert.deepEqual(main.sent, ['default', 'main', 'still-main']);
});

test('explicit Default reconnection still delivers its queued messages once', () => {
    const env = connection();
    const first = env.open('Default');
    env.flush(first);
    first.onclose({code: 1006});
    env.service.send({id: 'retry'});
    const next = env.sockets.at(-1);
    env.flush(next);
    assert.deepEqual(next.sent, ['retry']);
    assert.deepEqual(env.pending(), []);
});

test('a disconnect during draining retains only unsent messages in order', () => {
    const env = connection();
    for (const id of ['one', 'two', 'three']) env.service.send({id});
    const socket = env.open('main');
    socket.onSend = () => { socket.ready = false; };
    env.flush(socket);
    assert.deepEqual(socket.sent, ['one']);
    assert.deepEqual(env.pending(), ['two', 'three']);
    socket.onSend = null;
    env.flush(socket);
    assert.deepEqual(socket.sent, ['one', 'two', 'three']);
    assert.deepEqual(env.pending(), []);
});

test('a send exception preserves the failed message and the remainder without resending successes', () => {
    const env = connection();
    env.service.send({id: 'unavailable'}, 'other');
    for (const id of ['one', 'two', 'three']) env.service.send({id});
    const socket = env.open('main');
    socket.failOn = 'two';
    assert.throws(() => env.flush(socket), /Socket send failed/);
    assert.deepEqual(socket.sent, ['one']);
    assert.deepEqual(env.pending(), ['unavailable', 'two', 'three']);
    socket.failOn = null;
    env.flush(socket);
    assert.deepEqual(socket.sent, ['one', 'two', 'three']);
    const other = env.open('other');
    env.flush(other);
    assert.deepEqual(other.sent, ['unavailable']);
    assert.deepEqual(env.pending(), []);
});

test('new messages queued during draining are not discarded', () => {
    const env = connection();
    env.service.send({id: 'one'});
    const socket = env.open('main');
    socket.onSend = () => env.service.send({id: 'new'}, 'other');
    env.flush(socket);
    assert.deepEqual(socket.sent, ['one']);
    assert.deepEqual(env.pending(), ['new']);
    const other = env.open('other');
    env.flush(other);
    assert.deepEqual(other.sent, ['new']);
    assert.deepEqual(env.pending(), []);
});

test('repeated reconnections with mixed destinations grow the queue only by new unsent messages', () => {
    const env = connection();
    let main = env.open('main');
    const expectedMain = [], expectedOther = [];
    for (let i = 0; i < 40; i++) {
        expectedMain.push('main-' + i);
        expectedOther.push('other-' + i);
        env.service.send({id: expectedMain.at(-1)});
        env.service.send({id: expectedOther.at(-1)}, 'other');
        env.flush(main);
        assert.deepEqual(env.pending(), expectedOther);
        assert.deepEqual(env.sockets.flatMap(s => s.sent), expectedMain);
        main.onclose({code: 1006});
        main = env.sockets.at(-1);
    }
    env.flush(main);
    const other = env.open('other');
    env.flush(other);
    assert.deepEqual(other.sent, expectedOther);
    assert.deepEqual(env.sockets.filter(s => s.name === 'main').flatMap(s => s.sent), expectedMain);
    assert.deepEqual(env.pending(), []);
});

test('overlapping reconnections keep Default on its owning app regardless of open order', () => {
    const env = connection(), {service, sockets} = env;
    const main = env.open('main');
    const other = env.open('other');
    env.flush(main);
    env.flush(other);
    main.onclose({code: 1006});
    const nextMain = sockets.at(-1);
    other.onclose({code: 1006});
    const nextOther = sockets.at(-1);
    service.send({id: 'default'});
    service.send({id: 'main'}, 'main');
    service.send({id: 'other'}, 'other');

    // Opening the secondary connection first must leave the main queue pending.
    env.flush(nextOther);
    assert.equal(service.connections.Default, nextMain);
    assert.deepEqual(nextOther.sent, ['other']);
    assert.deepEqual(env.pending(), ['default', 'main']);
    env.flush(nextMain);
    assert.deepEqual(nextMain.sent, ['default', 'main']);
    assert.deepEqual(env.pending(), []);
    assert.deepEqual(sockets.flatMap(s => s.sent).sort(), ['default', 'main', 'other']);
});
