const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');

test('labelled date errors use the application theme format and themes without it keep their defaults', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/displays/components/DateEditable.js'), 'utf8');
    const declaration = source.slice(source.indexOf('const styles ='), source.indexOf('\nclass DateEditable'));
    const tokens = fs.readFileSync(path.join(__dirname, '../src/displays/components/ThemeTokens.js'), 'utf8').replace(/^export /gm, '');
    const {themeFormat} = vm.runInNewContext(tokens + '\n;({themeFormat})');
    const styles = vm.runInNewContext(declaration + '\n;styles', {
        outlinedFieldStyles: () => ({}), errorFieldStyles: () => ({}), fieldErrorStyles: () => ({}),
        fieldPalette: () => ({borderRadius: '8px'}), themeFormat,
    });
    const theme = {palette: {mode: 'light', secondary: {main: '#123'}, text: {disabled: '#888'}, primary: {main: '#456'}, common: {white: '#fff'}}, typography: {caption: {fontSize: 12}}};
    assert.equal(Object.keys(styles(theme).labelledError).length, 0);
    const format = {top: '12px', bottom: '0', transform: 'none', display: 'flex', alignItems: 'center'};
    theme.formats = {dateErrorStyle: format};
    assert.equal(styles(theme).labelledError, format);
    theme.palette.mode = 'dark';
    theme.darkFormats = {dateErrorStyle: format};
    assert.equal(styles(theme).labelledError, format);
});

function field() {
    let source = fs.readFileSync(path.join(__dirname, '../src/displays/components/DateEditable.js'), 'utf8')
        .replace(/^import[\s\S]*?;/gm, '')
        .replace(/^export default .*;$/gm, '')
        .replace(/^DisplayFactory\.register.*;$/gm, '');
    source = babel.transformSync(source, {configFile: false, babelrc: false,
        presets: [require.resolve('@babel/preset-env'), require.resolve('@babel/preset-react')]}).code;
    const element = {style: {display: 'none'}, textContent: ''};
    const DateEditable = vm.runInNewContext(source + '\n;DateEditable', {
        AbstractDateEditable: class {},
        document: {getElementById: () => element},
    });
    const view = Object.create(DateEditable.prototype);
    view.props = {id: 'date'};
    const translations = fs.readFileSync(path.join(__dirname, '../../ui/src/io/intino/alexandria/ui/documentation/I18n.tara'), 'utf8');
    const dictionary = Object.fromEntries([...translations.matchAll(/Translation\("([^"]*)", "([^"]*)"\)/g)]
        .map(match => [match[1], match[2]]));
    view.translate = message => dictionary[message] || message;
    return {view, element};
}

test('intermediate date errors stay hidden while typing or moving between date sections', () => {
    const {view, element} = field();
    view.handleFocus();
    view.handleError('minDate');
    assert.equal(element.style.display, 'none');
    view.handleBlur({currentTarget: {contains: () => true}, relatedTarget: {}});
    view.handleError('invalidDate');
    assert.equal(element.style.display, 'none');
    view.handleError(null);
    view.handleBlur({currentTarget: {contains: () => false}, relatedTarget: null});
    assert.equal(element.style.display, 'none');
    assert.equal(element.textContent, '');
});

test('a remaining error is shown on leaving and hidden on resuming editing', () => {
    const {view, element} = field();
    view.handleFocus();
    view.handleError('minDate');
    view.handleBlur({currentTarget: {contains: () => false}, relatedTarget: null});
    assert.equal(element.style.display, 'flex');
    view.handleFocus();
    assert.equal(element.style.display, 'none');
});

test('a valid date clears an already visible error', () => {
    const {view, element} = field();
    view.handleError('maxDate');
    assert.equal(element.style.display, 'flex');
    view.handleError(null);
    assert.equal(view.lastError, null);
    assert.equal(element.style.display, 'none');
    assert.equal(element.textContent, '');
});

test('all picker errors have readable Spanish messages and unknown errors have a fallback', () => {
    const {view, element} = field();
    const expected = {
        invalidDate: 'Introduce una fecha u hora válida.',
        minDate: 'La fecha es anterior a la mínima permitida.',
        maxDate: 'La fecha es posterior a la máxima permitida.',
        disablePast: 'Elige una fecha u hora que no esté en el pasado.',
        disableFuture: 'Elige una fecha u hora que no esté en el futuro.',
        shouldDisableDate: 'Esta fecha no está disponible.',
        shouldDisableMonth: 'Este mes no está disponible.',
        shouldDisableYear: 'Este año no está disponible.',
        minTime: 'La hora es anterior a la mínima permitida.',
        maxTime: 'La hora es posterior a la máxima permitida.',
        minutesStep: 'Elige una hora con un intervalo de minutos permitido.',
        'shouldDisableTime-hours': 'Esta hora no está disponible.',
        'shouldDisableTime-minutes': 'Este minuto no está disponible.',
        'shouldDisableTime-seconds': 'Este segundo no está disponible.',
        unknownError: 'Revisa la fecha u hora introducida.'
    };
    for (const [code, message] of Object.entries(expected)) {
        view.handleError(code);
        assert.equal(element.textContent, message, code);
    }
});
