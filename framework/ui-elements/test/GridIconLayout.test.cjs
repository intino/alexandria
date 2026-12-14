const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const React = require('react');
const root = path.join(__dirname, '../src/displays/components');
const source = fs.readFileSync(path.join(root, 'Grid.js'), 'utf8');
const render = source.match(/    renderGridBodyCell = [\s\S]*?\n    };/)[0];
const icon = source.match(/    isIconColumn = [^\n]+/)[0];
const code = babel.transformSync('class Grid {' + render + icon + '}\n;Grid', {
    configFile: false, babelrc: false, presets: [require.resolve('@babel/preset-react')]
}).code;
const Grid = vm.runInNewContext(code, {React, TableCell: 'td', GRID_LAYOUT_OPTIONS: {iconColumnWidth: 32}});

for (const type of ['Icon', 'MaterialIcon']) {
    for (const width of [20, 40, '10%']) {
        test(`${type} retains declared sizing ${width} with enough minimum space for its icon`, () => {
            const grid = new Grid();
            grid.handleRowClick = () => {};
            const column = {key: 'icon', type, cssWidth: width, relativeWidth: typeof width === 'string' ? 10 : null, formatter: () => 'icon'};
            const cell = grid.renderGridBodyCell(column, {icon: 'file'}, 0);
            assert.equal(cell.props.style.width, width);
            assert.equal(cell.props.style.minWidth, 32);
            assert.equal(cell.props.children.props.className, 'grid-icon-content');
            assert.equal(cell.props.children.props.children, 'icon');
        });
    }
}

test('narrow icon columns reserve 32px while wider configured columns remain unchanged', () => {
    const layoutSource = fs.readFileSync(path.join(root, 'GridColumnLayout.js'), 'utf8').replace(/^export /gm, '');
    const {layoutColumns, GRID_LAYOUT_OPTIONS} = vm.runInNewContext(layoutSource + '\n;({layoutColumns,GRID_LAYOUT_OPTIONS})');
    const columns = [{name: 'alarm', type: 'MaterialIcon', width: 20}, {name: 'type', type: 'Icon', width: 40}];
    const result = layoutColumns(columns, {natural: {}, content: {}}, 300, {}, GRID_LAYOUT_OPTIONS);
    assert.equal(result.widths.alarm, 32);
    assert.equal(result.widths.type, 40);
});

test('icons retain their 24px size and have vertical padding', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/grid.css'), 'utf8');
    const content = css.match(/\.grid-icon-content \{([^}]+)\}/)[1];
    assert.ok(content.includes('align-items: center;'));
    assert.ok(content.includes('justify-content: center;'));
    assert.ok(content.includes('width: 100%;'));
    assert.ok(content.includes('height: 24px;'));
    const images = css.match(/\.grid-icon-content svg \{([^}]+)\}/)[1];
    assert.ok(images.includes('width: 24px;'));
    assert.ok(images.includes('height: 24px;'));
    assert.ok(images.includes('max-width: 100%;'));
    assert.ok(images.includes('object-fit: contain;'));
    assert.ok(css.includes('padding-top: 4px !important;'));
    assert.ok(css.includes('padding-bottom: 4px !important;'));
});
