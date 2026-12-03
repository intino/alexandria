const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const React = require('react');
const root = path.join(__dirname, '../src');

function load(file, name, scope) {
    let source = fs.readFileSync(path.join(root, file), 'utf8')
        .replace(/^import[\s\S]*?;/gm, '')
        .replace(/^export default class /gm, 'class ')
        .replace(/^export default .*;$/gm, '')
        .replace(/^export /gm, '')
        .replace(/^DisplayFactory\.register.*;$/gm, '');
    source = babel.transformSync(source, {configFile: false, babelrc: false,
        presets: [require.resolve('@babel/preset-env'), require.resolve('@babel/preset-react')]}).code;
    return vm.runInNewContext(source + '\n;' + name, {React, ...scope});
}

function browser() {
    const listeners = new Map(), timers = new Map();
    let next = 0;
    const target = {
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type).add(fn);
        },
        removeEventListener(type, fn) {listeners.get(type)?.delete(fn);},
        setTimeout(fn) {timers.set(++next, fn); return next;},
        clearTimeout(id) {timers.delete(id);},
        setInterval(fn) {timers.set(++next, fn); return next;},
        clearInterval(id) {timers.delete(id);},
    };
    return {window: target, document: target, timers,
        count: () => [...listeners.values()].reduce((n, set) => n + set.size, 0),
        fire: type => [...(listeners.get(type) || [])].forEach(fn => fn({key: 'x'}))};
}

class Base {
    constructor(props = {}) {this.props = props; this.state = {};}
    setState(value) {Object.assign(this.state, value);}
    componentDidMount() {}
    componentWillUnmount() {this.detached = true;}
}

test('popover closes its resize listener and delayed relocation', () => {
    const env = browser();
    const Popover = load('displays/components/BlockPopover.js', 'BlockPopover', {
        AbstractBlockPopover: Base, BlockPopoverNotifier: class {}, BlockPopoverRequester: class {}, ...env
    });
    const view = new Popover({});
    view.componentDidMount();
    view.relocateTimer = env.window.setTimeout(() => assert.fail('late relocation'));
    view.componentWillUnmount();
    assert.equal(env.count(), 0);
    assert.equal(env.timers.size, 0);
    assert.equal(view.detached, true);
});

test('image preview removes Escape listener and detached overlay on click and unmount', () => {
    const env = browser(), overlays = [];
    env.document.body = {
        appendChild(el) {el.parentNode = this; overlays.push(el);},
        removeChild(el) {overlays.splice(overlays.indexOf(el), 1); el.parentNode = null;}
    };
    env.document.createElement = () => ({style: {}, appendChild() {},
        addEventListener(type, fn) {this[type] = fn;}, removeEventListener(type) {delete this[type];}});
    const Image = load('displays/components/ImageEditable.js', 'ImageEditable', {
        AbstractImageEditable: Base, ImageEditableNotifier: class {}, ImageEditableRequester: class {}, ...env
    });
    const view = Object.create(Image.prototype);
    view.state = {value: 'image'};
    for (let i = 0; i < 20; i++) {
        view.handlePreview();
        assert.equal(env.count(), 1);
        overlays[0].click();
        assert.equal(overlays.length, 0);
        assert.equal(env.count(), 0);
    }
    view.handlePreview();
    view.componentWillUnmount();
    assert.equal(overlays.length, 0);
    assert.equal(env.count(), 0);
    assert.equal(view.detached, true);
});

test('Google loader removes shared-script error handlers and cancels load polling', () => {
    const env = browser();
    const script = {...env.window, getAttribute() {return 'loading';}};
    env.document.getElementById = () => script;
    const Loader = load('displays/components/geo/GoogleApiLoader.js', 'GoogleApiLoader', {I18nComponent: Base, ...env});
    const view = new Loader({});
    view.componentDidMount();
    view.handleScriptLoad();
    assert.equal(env.count(), 1);
    assert.equal(env.timers.size, 1);
    view.componentWillUnmount();
    view.handleScriptLoad();
    assert.equal(env.count(), 0);
    assert.equal(env.timers.size, 0);
});

test('closing chats clears listeners, globals and timers without removing another chat handler', () => {
    const env = browser();
    const Chat = load('displays/components/Chat.js', 'Chat', {
        AbstractChat: Base, ChatNotifier: class {}, ChatRequester: class {}, ...env
    });
    for (let i = 0; i < 20; i++) {
        const first = new Chat({}), second = new Chat({});
        first.componentDidMount();
        first.refreshEvents();
        first.scheduleChatTask(() => assert.fail('late callback'), 10);
        first.previousTimeout = env.window.setTimeout(() => assert.fail('late history'));
        second.componentDidMount();
        second.refreshEvents();
        first.componentWillUnmount();
        assert.equal(env.window.executeChatOperation, second.executeChatOperation);
        second.componentWillUnmount();
        assert.equal(env.window.executeChatOperation, undefined);
        assert.equal(env.timers.size, 0);
        assert.equal(env.count(), 0);
        assert.equal(first.detached, true);
    }
});

test('HTML operation callbacks preserve type, id and filename, and existing array arguments', () => {
    const env = browser(), calls = [];
    const Viewer = load('displays/components/HtmlViewer.js', 'HtmlViewer', {
        AbstractHtmlViewer: Base, HtmlViewerNotifier: class {},
        HtmlViewerRequester: class {execute(operation) {calls.push(operation);}}, ...env
    });
    const view = new Viewer({});
    view.state.operations = ['openExternalOperationDetails', 'executeExternalOperation', 'openExternalOperationFile'];
    view.refreshEvents();
    env.window.openExternalOperationDetails('Expediente', '42');
    env.window.executeExternalOperation('Expediente', '43');
    env.window.openExternalOperationFile('Expediente', '44', "Informe d'entrada.pdf");
    view.execute('array', ['Expediente', '45']);
    view.execute('scalar', '46');
    view.execute('empty');
    view.execute('null', null);
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
        {name: 'openExternalOperationDetails', params: ['Expediente', '42']},
        {name: 'executeExternalOperation', params: ['Expediente', '43']},
        {name: 'openExternalOperationFile', params: ['Expediente', '44', "Informe d'entrada.pdf"]},
        {name: 'array', params: ['Expediente', '45']},
        {name: 'scalar', params: ['46']},
        {name: 'empty', params: []},
        {name: 'null', params: []},
    ]);
});

test('reconnections release old ping timers, including terminal close', () => {
    const env = browser(), sockets = [];
    class Socket {
        constructor() {sockets.push(this);}
        send() {}
    }
    const service = load('services/PushService.js', 'PushService', {
        ...env, WebSocket: Socket, ClientErrorService: null, console: {log() {}}
    });
    service.openConnection('Default', 'ws://test');
    for (let i = 0; i < 20; i++) {
        const socket = sockets.at(-1);
        socket.onopen();
        assert.equal(env.timers.size, 1);
        socket.onclose({code: 1006});
        assert.equal(env.timers.size, 0);
    }
    service.retries.Default = 3;
    sockets.at(-1).onclose({code: 1006});
    assert.equal(env.timers.size, 0);
});

test('closing image removes resize listener and actual push subscriptions', () => {
    const env = browser();
    const service = load('services/PushService.js', 'PushService', {...env, ClientErrorService: null});
    const Notifier = load('../gen/displays/notifiers/Notifier.js', 'Notifier', {Application: {services: {pushService: service}}});
    const Display = load('displays/Display.js', 'Display', {PassiveView: Base, ...env});
    class ImageBase extends Base {
        componentWillUnmount() {Display.prototype.componentWillUnmount.call(this);}
    }
    const Image = load('displays/components/Image.js', 'Image', {
        AbstractImage: ImageBase, ImageNotifier: class {}, ImageRequester: class {}, ...env
    });
    let deliveries = 0;
    for (let i = 0; i < 20; i++) {
        const view = new Image({id: 'image', context: () => ''});
        view.notifier = new Notifier(view);
        view.notifier.when('test').execute(() => deliveries++);
        view.componentDidMount();
        assert.equal(env.count(), 1);
        view.componentWillUnmount();
        assert.equal(view.notifier.pushRegistrations.length, 0);
        assert.equal(env.count(), 0);
    }
    assert.equal(deliveries, 0);
});

test('closing shortcuts removes handlers and calls inherited cleanup', () => {
    const env = browser();
    const Actionable = load('displays/components/Actionable.js', 'Actionable', {AbstractActionable: Base, ...env});
    for (let i = 0; i < 20; i++) {
        const view = new Actionable({shortcut: {key: 'x'}});
        let executions = 0;
        view.execute = () => executions++;
        view.componentDidMount();
        view.registerShortcut();
        assert.equal(env.count(), 2);
        env.fire('keydown');
        assert.equal(executions, 1);
        view.componentWillUnmount();
        env.fire('keydown');
        assert.equal(executions, 1);
        assert.equal(env.count(), 0);
        assert.equal(view.detached, true);
        view.componentDidMount();
        assert.equal(env.count(), 2);
        view.componentWillUnmount();
        assert.equal(env.count(), 0);
    }
});

test('closing collections removes resize and cancels pending callbacks', () => {
    const env = browser();
    const Behavior = load('displays/components/behaviors/CollectionBehavior.js', 'CollectionBehavior', env);
    const Collection = load('displays/components/Collection.js', 'Collection', {AbstractCollection: Base, CollectionBehavior: Behavior, ...env});
    for (let i = 0; i < 20; i++) {
        const view = new Collection({});
        assert.equal(env.count(), 0);
        view.componentDidMount();
        env.fire('resize');
        view.itemsRenderedTimeout = env.window.setTimeout(() => assert.fail('late render'));
        view.selectTimeout = env.window.setTimeout(() => assert.fail('late selection'));
        assert.equal(env.timers.size, 3);
        view.componentWillUnmount();
        assert.equal(env.count(), 0);
        assert.equal(env.timers.size, 0);
        assert.equal(view.detached, true);
    }
});

test('template close manager is registered once and removed on unmount', () => {
    const env = browser();
    const Template = load('displays/components/Template.js', 'Template', {AbstractTemplate: Base, ...env});
    const view = new Template({});
    view.enableCloseManager();
    view.enableCloseManager();
    assert.equal(env.count(), 1);
    view.componentWillUnmount();
    assert.equal(env.count(), 0);
    assert.equal(view.detached, true);
});

test('base display cancels pending messages, closes loading snack and detaches notifier', () => {
    const env = browser();
    const Display = load('displays/Display.js', 'Display', {PassiveView: Base, ...env});
    let closed = null, detached = false;
    const view = {
        messageTimeout: env.window.setTimeout(() => assert.fail('late message')),
        snack: 'loading',
        props: {closeSnackbar: id => closed = id},
        notifier: {detached: () => detached = true}
    };
    Display.prototype.componentWillUnmount.call(view);
    assert.equal(env.timers.size, 0);
    assert.equal(closed, 'loading');
    assert.equal(detached, true);
});
