const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');

const source = fs.readFileSync(process.env.GRID_SOURCE || path.join(__dirname, '../src/displays/components/Grid.js'), 'utf8');
const handlers = ['handleRowClick', 'handleCellClick'].map(name => {
    const match = source.match(new RegExp('    ' + name + ' = [\\s\\S]*?\\n    };'));
    assert.ok(match, name + ' must exist');
    return match[0];
}).join('\n');

function fixture() {
    const navigation = [];
    const clicks = [];
    const menus = [];
    const Grid = new Function('history', 'return class {' + handlers + '}')({push: address => navigation.push(address)});
    const grid = new Grid();
    const column = {name: 'destination', type: 'Link'};
    const cell = {value: 'Open record', index: 3, address: '/record/42'};
    const row = {selectable: true, destination: cell};
    grid.state = {columns: [column]};
    grid.rowValue = value => value.value;
    grid.rowIndex = value => value.index;
    grid.rowAddress = value => value.address;
    grid.columnIndex = name => grid.state.columns.findIndex(column => column.name === name);
    grid.cellValues = (row, name) => row.cellValues?.[name];
    grid.openValues = key => menus.push(key);
    grid.requester = {cellClick: value => clicks.push(value), selection: () => assert.fail('Navigation must not select a row')};
    const event = {target: {tagName: 'TD'}, detail: 1, nativeEvent: {isTrusted: true}, stopPropagation() {this.stopped = true;}};
    const clickCell = () => grid.handleRowClick(3, row, {key: 'destination', type: 'Link'}, event);
    return {grid, column, cell, row, event, clickCell, navigation, clicks, menus};
}

test('clicking the empty part of a link cell navigates without selecting', () => {
    const f = fixture();
    f.clickCell();
    assert.deepEqual(f.navigation, ['/record/42']);
    assert.deepEqual(f.clicks, [{column: 'destination', columnIndex: 0, row: 'Open record', rowIndex: 3}]);
    assert.equal(f.event.stopped, true);
});

for (const detail of [0, 1]) {
    test(`the link itself navigates for ${detail === 0 ? 'keyboard' : 'pointer'} activation`, () => {
        const f = fixture();
        f.event.detail = detail;
        f.grid.handleCellClick(f.column, {row: f.row, value: f.cell}, f.event);
        assert.deepEqual(f.navigation, ['/record/42']);
        assert.equal(f.clicks.length, 1);
    });
}

test('cells with several links open the existing chooser', () => {
    const f = fixture();
    f.row.cellValues = {destination: [{key: 'a'}, {key: 'b'}]};
    f.clickCell();
    assert.deepEqual(f.menus, ['destination:3']);
    assert.deepEqual(f.navigation, []);
    assert.deepEqual(f.clicks, []);
});

test('an empty link collection does not navigate or select', () => {
    const f = fixture();
    f.row.cellValues = {destination: []};
    f.clickCell();
    assert.deepEqual(f.menus, []);
    assert.deepEqual(f.clicks, []);
});

test('non-interactive rows and untrusted events are ignored', () => {
    const f = fixture();
    f.row.selectable = false;
    f.clickCell();
    f.row.selectable = true;
    f.event.nativeEvent.isTrusted = false;
    f.clickCell();
    assert.deepEqual(f.clicks, []);
});

test('checkbox clicks are not intercepted by cell navigation', () => {
    const f = fixture();
    f.event.target.tagName = 'INPUT';
    f.clickCell();
    assert.deepEqual(f.clicks, []);
});

test('links without an address still dispatch their existing action', () => {
    const f = fixture();
    f.cell.address = null;
    f.clickCell();
    assert.deepEqual(f.navigation, []);
    assert.equal(f.clicks.length, 1);
});
