const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createRequire} = require('node:module');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

test('patched HTML parsers still compile templates and resolve assets', async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'alexandria-html-security-'));
    t.after(() => fs.rmSync(directory, {recursive: true, force: true}));
    fs.writeFileSync(path.join(directory, 'entry.js'), "module.exports = require('./example.html');");
    fs.writeFileSync(path.join(directory, 'example.html'), '<!doctype html><html><head><title>Compatibility</title></head><body><img src="./logo.svg"><p>Parser compatibility marker</p></body></html>');
    fs.writeFileSync(path.join(directory, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>');
    const compiler = webpack({
        mode: 'production', context: directory, entry: './entry.js',
        output: {path: path.join(directory, 'dist')},
        module: {rules: [{test: /\.html$/, loader: require.resolve('html-loader')}, {test: /\.svg$/, type: 'asset/resource'}]},
        plugins: [new HtmlWebpackPlugin({template: './example.html'})]
    });
    try {
        const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
        assert.equal(stats.hasErrors(), false, stats.toString({all: false, errors: true}));
        const html = fs.readFileSync(path.join(directory, 'dist/index.html'), 'utf8');
        assert.ok(html.includes('Parser compatibility marker'));
        assert.match(html, /src="[^"<>]+\.svg"/);
    } finally {
        await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
    }
});

test('patched HTML error-rendering dependencies keep readable diagnostics', () => {
    const pluginRequire = createRequire(require.resolve('html-webpack-plugin'));
    const PrettyError = pluginRequire('pretty-error');
    const output = new PrettyError().render(new Error('Error formatting compatibility marker'));
    assert.ok(output.includes('Error formatting compatibility marker'));
    assert.ok(output.includes('DependencyToolchain.test.cjs'));
});
