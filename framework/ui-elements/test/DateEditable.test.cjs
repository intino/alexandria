const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const moment = require('moment');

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
        AbstractDateEditable: class {
            constructor(props) { this.props = props; this.state = {}; }
            setState(value) { Object.assign(this.state, value); }
        },
        React: {createRef: () => ({current: null})},
        DateEditableNotifier: class {},
        DateEditableRequester: class {},
        moment,
        window: {setTimeout: callback => callback()},
        document: {getElementById: () => element},
    });
    const view = new DateEditable({id: 'date'});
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

// Previous wire format: shift to UTC, then normalize weeks in the browser's zone.
function legacyValue(entered, week = false) {
    let value = moment(entered).utc().add(entered.utcOffset(), 'm').toDate();
    if (week) value = moment(value).startOf('week').toDate();
    return value.getTime();
}

test('typing the year preserves local dates and the previous wire value, including server echoes', () => {
    const {view} = field();
    const sent = [];
    view.requester.notifyChange = value => sent.push(value);
    for (const date of ['0002-10-09', '0020-10-09', '0202-10-09', '2022-10-09', '2026-01-15', '2026-07-15']) {
        const entered = moment(date + ' 00:00:00', 'YYYY-MM-DD HH:mm:ss', true);
        view.handleChange(entered);
        assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm:ss'), date + ' 00:00:00');
        assert.equal(sent.at(-1), legacyValue(entered));
        view.refresh(sent.at(-1));
        assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm:ss'), date + ' 00:00:00');
        assert.equal(entered.format('YYYY-MM-DD HH:mm:ss'), date + ' 00:00:00');
    }
});

test('date-time editing preserves hours, minutes, seconds and milliseconds', () => {
    const {view} = field();
    let sent;
    view.requester.notifyChange = value => sent = value;
    view.handleChange(moment('2026-07-15T23:45:12.345'));
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm:ss.SSS'), '2026-07-15 23:45:12.345');
    assert.equal(new Date(sent).toISOString(), '2026-07-15T23:45:12.345Z');
    view.refresh(sent);
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm:ss.SSS'), '2026-07-15 23:45:12.345');
});

test('week selection preserves the previous wire value and displays the selected local week', () => {
    const {view} = field();
    view.state.views = ['Week'];
    let sent;
    view.requester.notifyChange = value => sent = value;
    view.handleChange(moment('2022-10-12').locale('en'));
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm'), '2022-10-09 00:00');
    assert.equal(sent, legacyValue(moment('2022-10-12').locale('en'), true));
    view.refresh(sent);
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm'), '2022-10-09 00:00');
});

test('invalid input is ignored and clearing or defining an empty date still works', () => {
    const {view} = field();
    const sent = [];
    view.requester.notifyChange = value => sent.push(value);
    view.handleChange(moment.invalid());
    assert.equal(sent.length, 0);
    view.handleChange(null);
    assert.equal(sent.at(-1), null);
    assert.equal(view.state.value, null);
    assert.equal(view.state.empty, true);
    view.refresh(null);
    assert.equal(view.state.value, null);
    view.handleAllowEmpty({target: {checked: false}});
    assert.equal(view.state.empty, false);
    assert.equal(sent.at(-1), view.state.value.getTime());
    view.handleAllowEmpty({target: {checked: true}});
    assert.equal(sent.at(-1), null);
    assert.equal(view.state.empty, true);
});

test('server updates different from the last edit are applied, including after clearing', () => {
    const {view} = field();
    let sent;
    view.requester.notifyChange = value => sent = value;
    view.handleChange(moment('2020-10-10T11:01:00'));
    const previous = sent;
    view.refresh(Date.parse('2022-06-15T12:30:00Z'));
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm'), '2022-06-15 12:30');
    view.refresh(previous);
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm'), '2020-10-10 11:01');
    view.handleChange(null);
    view.refresh(Date.parse('2022-06-15T12:30:00Z'));
    assert.equal(moment(view.state.value).format('YYYY-MM-DD HH:mm'), '2022-06-15 12:30');
});

test('Enter keeps the previous server date even though the displayed state is now local', () => {
    const {view} = field();
    view.requester.notifyChange = () => {};
    let event;
    view.requester.notifyKeyPress = value => event = value;
    const entered = moment('2020-10-10T11:01:00');
    view.handleChange(entered);
    view.handleKeyDown({key: 'Enter'});
    assert.equal(event.value.getTime(), legacyValue(entered));
    view.refresh(legacyValue(entered));
    view.handleKeyDown({key: 'Enter'});
    const utc = new Date(legacyValue(entered));
    const previousRefresh = new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(),
        utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds(), utc.getUTCMilliseconds());
    assert.equal(event.value.getTime(), previousRefresh.getTime());
    view.handleChange(null);
    view.handleKeyDown({key: 'Enter'});
    assert.equal(event.value, null);
    view.refresh(Date.parse('2022-06-15T12:30:00Z'));
    view.handleKeyDown({key: 'Enter'});
    assert.equal(event.value.getTime(), view.state.value.getTime());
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
