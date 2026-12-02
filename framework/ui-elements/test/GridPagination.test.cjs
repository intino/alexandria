const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/displays/components/Grid.js'), 'utf8');
const names = ['handleScroll', 'scheduleNextPageCheck', 'loadNextPageIfRequired', 'addRows', 'clearContainer'];
const methods = names.map(name => {
    const match = source.match(new RegExp('    ' + name + ' = [\\s\\S]*?\\n    };'));
    assert.ok(match, name);
    return match[0];
}).join('\n');
const unmount = source.match(/    componentWillUnmount\(\) \{[\s\S]*?\n    };/)[0];

function fixture() {
    const timers = new Map();
    let id = 0;
    const window = {
        setTimeout(fn, delay) {timers.set(++id, {fn, delay}); return id;},
        clearTimeout(id) {timers.delete(id);},
        removeEventListener() {}
    };
    class Base {componentWillUnmount() {this.detached = true;}}
    const Grid = new Function('window', 'Base', 'return class extends Base {' + methods + unmount + '}')(window, Base);
    const grid = new Grid();
    grid.state = {rows: Array(20).fill({}), itemCount: 186, pageSize: 20, columns: [{name: 'id'}]};
    grid.pendingRows = [];
    grid.gridCanvasRef = {current: {scrollTop: 600, clientHeight: 400, scrollHeight: 1000}};
    const requests = [];
    grid.requester = {loadNextPage() {requests.push('next');}, changePage(page) {requests.push(['reload', page]);}};
    grid.setState = (update, done) => {Object.assign(grid.state, typeof update === 'function' ? update(grid.state) : update); if (done) done();};
    grid.saveHorizontalScroll = () => {};
    grid.showError = () => {};
    grid.rowInfo = (i, value) => value;
    const run = timer => {const t = timers.get(timer); timers.delete(timer); t.fn();};
    const rows = count => Array.from({length: count}, () => ({cells: [{value: 'row'}]}));
    return {grid, requests, timers, run, rows};
}

test('automatic check loads when already at the bottom with a visible scrollbar', () => {
    const {grid, requests} = fixture();
    grid.loadNextPageIfRequired();
    assert.deepEqual(requests, ['next']);
    grid.handleScroll({});
    assert.equal(requests.length, 1);
});

test('zoom/resize check fills a viewport and tolerates fractional scroll positions', () => {
    const {grid, requests} = fixture();
    Object.assign(grid.gridCanvasRef.current, {scrollTop: 0, scrollHeight: 200});
    grid.loadNextPageIfRequired();
    assert.equal(requests.length, 1);
    const f = fixture();
    f.grid.gridCanvasRef.current.scrollTop = 599.4;
    f.grid.loadNextPageIfRequired();
    assert.equal(f.requests.length, 1);
});

test('partial pages can continue without another scroll event', () => {
    const {grid, requests, rows, run} = fixture();
    grid.loadNextPageIfRequired();
    grid.addRows(rows(5));
    assert.equal(grid.state.rows.length, 25);
    run(grid.nextPageCheckTimer);
    assert.equal(requests.length, 2);
});

test('empty responses release the lock without an automatic request loop', () => {
    const {grid, requests} = fixture();
    grid.loadNextPageIfRequired();
    grid.addRows([]);
    assert.equal(grid.loadingNextPage, false);
    grid.loadNextPageIfRequired();
    assert.equal(requests.length, 1);
    grid.handleScroll({});
    assert.equal(requests.length, 2);
});

test('missing responses allow recovery by reloading instead of skipping a page', () => {
    const {grid, requests, run} = fixture();
    grid.loadNextPageIfRequired();
    run(grid.nextPageRequestTimer);
    assert.equal(grid.loadingNextPage, false);
    grid.handleScroll({});
    assert.deepEqual(requests, ['next', ['reload', 0]]);
});

test('a synchronous request error also releases the lock and requests a safe reload', () => {
    const {grid, requests, timers} = fixture();
    grid.requester.loadNextPage = () => {throw Error('offline');};
    grid.loadNextPageIfRequired();
    assert.equal(grid.loadingNextPage, false);
    assert.equal(timers.size, 0);
    grid.handleScroll({});
    assert.deepEqual(requests, [['reload', 0]]);
});

test('no request away from the bottom or once all rows are loaded', () => {
    const {grid, requests} = fixture();
    grid.gridCanvasRef.current.scrollTop = 0;
    grid.loadNextPageIfRequired();
    grid.state.itemCount = 20;
    grid.gridCanvasRef.current.scrollTop = 600;
    grid.loadNextPageIfRequired();
    assert.equal(requests.length, 0);
});

test('hidden grids retry measurement and closing cancels checks and in-flight timers', () => {
    const {grid, requests, timers} = fixture();
    grid.gridCanvasRef.current.clientHeight = 0;
    grid.loadNextPageIfRequired();
    assert.equal(timers.size, 1);
    grid.gridCanvasRef.current.clientHeight = 400;
    grid.loadNextPageIfRequired();
    grid.componentWillUnmount();
    assert.equal(timers.size, 0);
    grid.loadNextPageIfRequired();
    assert.equal(requests.length, 1);
    assert.equal(grid.detached, true);
});
