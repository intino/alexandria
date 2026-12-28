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

function pushConnection() {
    const env = browser(), sockets = [], clock = {now: 0}, errors = [];
    class Socket {
        constructor() {sockets.push(this);}
        send() {}
    }
    class FakeDate extends Date {
        static now() {return clock.now;}
    }
    const service = load('services/PushService.js', 'PushService', {
        ...env, WebSocket: Socket, Blob: class {}, Date: FakeDate, ClientErrorService: null, console: {log() {}}
    });
    service.openConnection('Default', 'ws://test');
    return {service, clock, errors,
        receive: name => sockets[0].onmessage({data: JSON.stringify({n: name, p: {}})}),
        runTimers() {
            const pending = [...env.timers.values()];
            env.timers.clear();
            pending.forEach(fn => {try {fn();} catch (error) {errors.push(error.message);}});
        }};
}

test('an expired push message gets a last delivery attempt and is dropped if nobody handles it', () => {
    const {service, clock, receive, runTimers} = pushConnection();
    let deliveries = 0;
    receive('late');
    receive('removed');
    runTimers();
    assert.equal(service.pendingIncomingMessages.length, 2);
    clock.now = 3000;
    service.listen('late', () => ++deliveries > 0);
    runTimers();
    assert.equal(deliveries, 1);
    assert.equal(service.pendingIncomingMessages.length, 0);
});

test('a failing push listener is reported and does not block later messages', () => {
    const {service, errors, receive, runTimers} = pushConnection();
    let deliveries = 0;
    receive('broken');
    service.listen('broken', () => {throw new Error('broken listener');});
    service.listen('healthy', () => ++deliveries > 0);
    runTimers();
    receive('healthy');
    runTimers();
    runTimers();
    assert.equal(deliveries, 1);
    assert.deepEqual(errors, ['broken listener']);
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

test('Collabora keeps one frame across refreshes and removes it on hide and close without launch timers', () => {
    const env = browser();
    let submissions = 0;
    env.document.createElement = () => ({setAttribute() {}, remove() {
        if (this.parentNode) {
            this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
            this.parentNode = null;
        }
    }});
    const Editor = load('displays/components/DocumentEditorCollabora.js', 'DocumentEditorCollabora', {
        AbstractDocumentEditorCollabora: Base, DocumentEditorCollaboraNotifier: class {}, DocumentEditorCollaboraRequester: class {}, ...env
    });
    for (let cycle = 0; cycle < 20; cycle++) {
        const view = new Editor({id: 'editor'});
        view.state.visible = true;
        const info = {editorUrl: '/editor', documentUrl: '/document', accessToken: 'token'};
        view.refresh(info);
        const holder = {children: [], appendChild(frame) {this.children.push(frame); frame.parentNode = this;}};
        view.frameHolder.current = holder;
        view.form.current = {submit() {submissions++;}};
        view.render();
        assert.equal(holder.children.length, 0, 'render has no side effects');
        view.componentDidMount();
        const firstFrame = holder.children[0], before = submissions;
        for (let refresh = 0; refresh < 20; refresh++) {
            view.refresh(info);
            view.render();
            view.componentDidUpdate();
            assert.equal(holder.children.length, 1);
            assert.equal(holder.children[0], firstFrame, 'unchanged document keeps the editor and unsaved content');
        }
        assert.equal(submissions, before);
        view.refresh({...info, documentUrl: '/another-document'});
        view.componentDidUpdate();
        assert.equal(holder.children.length, 1);
        assert.equal(firstFrame.parentNode, null);
        assert.notEqual(holder.children[0], firstFrame);
        view.state.visible = false;
        view.componentDidUpdate();
        assert.equal(holder.children.length, 0);
        view.state.visible = true;
        view.componentDidUpdate();
        assert.equal(holder.children.length, 1);
        view.componentWillUnmount();
        view.componentDidUpdate();
        assert.equal(holder.children.length, 0);
        assert.equal(view.editorFrame, null);
        assert.equal(env.timers.size, 0);
        assert.equal(view.detached, true);
    }
});

test('HTML callbacks release closed owners in either order and restore existing globals', () => {
    const env = browser(), calls = [];
    const {Viewer, registry} = load('displays/components/HtmlViewer.js', '({Viewer: HtmlViewer, registry: operationCallbacks})', {
        AbstractHtmlViewer: Base, HtmlViewerNotifier: class {},
        HtmlViewerRequester: class {constructor(view) {this.view = view;} execute() {calls.push(this.view.props.id);}}, ...env
    });
    const original = () => {};
    env.window.sharedOperation = original;
    for (let cycle = 0; cycle < 20; cycle++) {
        const first = new Viewer({id: 'first'}), second = new Viewer({id: 'second'});
        first.refreshOperations(['sharedOperation', 'firstOnly']);
        second.refreshOperations(['sharedOperation']);
        first.componentDidMount();
        const handler = env.window.sharedOperation;
        for (let i = 0; i < 20; i++) first.componentDidUpdate();
        assert.equal(env.window.sharedOperation, handler);
        second.componentDidMount();
        env.window.sharedOperation();
        assert.equal(calls.at(-1), 'second');
        if (cycle % 2 === 0) {
            second.componentWillUnmount();
            env.window.sharedOperation();
            assert.equal(calls.at(-1), 'first');
            first.componentWillUnmount();
        } else {
            first.componentWillUnmount();
            env.window.sharedOperation();
            assert.equal(calls.at(-1), 'second');
            second.componentWillUnmount();
        }
        assert.equal(env.window.sharedOperation, original);
        assert.equal(Object.hasOwn(env.window, 'firstOnly'), false);
        assert.equal(first.operationHandlers.size + second.operationHandlers.size, 0);
        assert.equal(registry.size, 0);
        assert.equal(first.detached && second.detached, true);
        assert.equal(env.timers.size, 0);
    }
    const view = new Viewer({});
    view.refreshOperations(['removed', 'external']);
    view.componentDidMount();
    const external = () => {};
    env.window.external = external;
    view.refreshOperations(['external']);
    view.componentDidUpdate();
    assert.equal(Object.hasOwn(env.window, 'removed'), false);
    view.componentWillUnmount();
    assert.equal(env.window.external, external, 'does not delete another owner outside the viewer');
    assert.equal(registry.size, 0);
});

test('HTML content effect replaces content once per change and clears it on close with no delayed tasks', () => {
    const env = browser();
    let effect, cleanup, dependencies, writes = 0;
    const node = {content: '', set innerHTML(value) {this.content = value;},
        appendChild(fragment) {this.content += fragment; writes++;}};
    const ref = {current: node};
    env.document.createRange = () => ({createContextualFragment: html => html});
    const Inner = load('displays/components/HtmlViewer.js', 'HtmlViewerInnerHTML', {
        AbstractHtmlViewer: Base, ...env, useRef: () => ref,
        useEffect(fn, deps) {
            if (dependencies && dependencies[0] === deps[0]) return;
            dependencies = deps;
            effect = fn;
        }
    });
    function commit() {
        if (!effect) return;
        if (cleanup) cleanup();
        cleanup = effect();
        effect = null;
    }
    for (let cycle = 0; cycle < 20; cycle++) {
        dependencies = null;
        ref.current = node;
        Inner({id: 'html', html: '<div>document</div>'});
        assert.equal(node.content, '');
        commit();
        const before = writes;
        for (let i = 0; i < 20; i++) {Inner({id: 'html', html: '<div>document</div>'}); commit();}
        assert.equal(writes, before);
        Inner({id: 'html', html: '<div>new document</div>'});
        commit();
        assert.equal(node.content, '<div>new document</div>');
        ref.current = null;
        cleanup();
        cleanup = null;
        assert.equal(node.content, '');
        assert.equal(env.timers.size, 0);
    }
});

function xmlViewer(env) {
    const requests = [];
    const Viewer = load('displays/components/File.js', 'File', {
        AbstractFile: Base, FileNotifier: class {}, FileRequester: class {}, ...env
    });
    const view = new Viewer({value: '/document.xml', mimeType: 'application/xml', classes: {}});
    view.state.visible = true;
    view.translate = text => text;
    view._createHttpRequest = () => {
        const request = {status: 200, readyState: 1, open() {}, send() {this.pending = true;},
            abort() {this.pending = false; this.aborted = true;},
            complete(text) {this.pending = false; this.responseText = text; this.readyState = 4; this.onreadystatechange?.();}};
        requests.push(request);
        return request;
    };
    return {view, requests};
}

test('XML refresh cancels the previous request, ignores late responses and closes without pending work', () => {
    const env = browser();
    for (let cycle = 0; cycle < 20; cycle++) {
        const {view, requests} = xmlViewer(env);
        view._renderXml();
        assert.equal(requests.length, 0, 'render does not start requests');
        view.componentDidMount();
        for (let i = 0; i < 20; i++) {view._renderXml(); view.componentDidUpdate();}
        assert.equal(requests.length, 1);
        for (let i = 0; i < 20; i++) {
            const previous = requests.at(-1), late = previous.onreadystatechange;
            view.refresh({value: '/document-' + i + '.xml', mimeType: 'application/xml'});
            view.componentDidUpdate();
            assert.equal(previous.aborted, true);
            assert.equal(previous.onreadystatechange, null);
            previous.responseText = 'stale'; previous.readyState = 4;
            late();
            assert.equal(view.state.data, null);
            assert.equal(requests.filter(r => r.pending).length, 1);
        }
        const request = requests.at(-1), late = request.onreadystatechange;
        view.componentWillUnmount();
        request.readyState = 4; request.responseText = 'closed';
        late();
        view.componentDidUpdate();
        assert.equal(view.state.data, null);
        assert.equal(requests.filter(r => r.pending).length, 0);
        assert.equal(view.dataRequest, null);
        assert.equal(request.onreadystatechange, null);
        assert.equal(request.onerror, null);
        assert.equal(request.onabort, null);
        assert.equal(request.ontimeout, null);
        assert.equal(view.detached, true);
        assert.equal(env.timers.size, 0);
    }
});

test('XML completion releases handlers and hiding or changing format cancels pending requests', () => {
    const env = browser();
    const {view, requests} = xmlViewer(env);
    view.componentDidMount();
    requests[0].complete('<document/>');
    assert.equal(view.state.data, '<document/>');
    assert.equal(view.dataRequest, null);
    assert.equal(requests[0].onreadystatechange, null);
    view.componentDidUpdate();
    assert.equal(requests.length, 1);
    view.refresh({value: '/another.xml', mimeType: 'application/xml'});
    view.componentDidUpdate();
    view.state.visible = false;
    view.componentDidUpdate();
    assert.equal(requests.at(-1).aborted, true);
    view.state.visible = true;
    view.componentDidUpdate();
    const pending = requests.at(-1);
    view.refresh({value: '/document.pdf', mimeType: 'application/pdf'});
    view.componentDidUpdate();
    assert.equal(pending.aborted, true);
    assert.equal(requests.filter(r => r.pending).length, 0);
    view.componentWillUnmount();
});

test('XML network failures release references and handlers without updating a closed viewer', () => {
    for (const event of ['onerror', 'onabort', 'ontimeout']) {
        const {view, requests} = xmlViewer(browser());
        view.componentDidMount();
        const request = requests[0];
        request.pending = false;
        request[event]();
        assert.equal(view.dataRequest, null);
        for (const handler of ['onreadystatechange', 'onerror', 'onabort', 'ontimeout']) assert.equal(request[handler], null);
        assert.equal(view.state.data, null);
        view.componentWillUnmount();
    }
});
