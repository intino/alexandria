const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const base = path.join(__dirname, '../src/displays/components');
function load(file, names, context = {}, stylesOnly = false) {
    let source = fs.readFileSync(path.join(base, file), 'utf8');
    if (stylesOnly) source = source.slice(0, source.indexOf('\nclass '));
    source = source.replace(/^import[\s\S]*?;/gm, '').replace(/^export /gm, '');
    return vm.runInNewContext(source + '\n;({' + names.join(',') + '})', {...context});
}

const fields = load('FieldStyles.js', ['fieldControlStyles', 'fieldPalette', 'outlinedFieldStyles', 'outlinedSurfaceStyles', 'outlinedFieldHighlightStyles'], {
    syncThemeCssVariables() {},
});

for (const mode of ['light', 'dark']) {
    const theme = {palette: {mode, primary: {main: '#1976d2', light: '#90caf9', dark: '#1565c0'}}};

    test(mode + ': shared controls keep the compact dimensions', () => {
        const styles = fields.fieldControlStyles;
        assert.equal(styles.height, '32px');
        assert.equal(styles.minHeight, '32px');
        assert.equal(styles.borderRadius, '8px');
        assert.equal(styles.padding, '5px 8px');
        assert.equal(styles.boxSizing, 'border-box');
    });

    test(mode + ': fields draw one border without an extra shadow at focus', () => {
        const styles = fields.outlinedFieldStyles(theme);
        assert.equal(styles['& .MuiOutlinedInput-notchedOutline'].borderWidth, '1px');
        assert.equal(styles['& .MuiInputBase-root.Mui-focused .MuiOutlinedInput-notchedOutline'].borderWidth, '1px');
        assert.equal(styles['& .MuiInputBase-root.Mui-focused'].boxShadow, 'none');
        assert.equal(fields.fieldPalette(theme).shadow, 'none');
        assert.equal(fields.outlinedSurfaceStyles(theme)['&:focus-within'].boxShadow, 'none');
        assert.equal(styles['& .MuiInputBase-inputMultiline'].height, 'auto');
    });

    test(mode + ': toggle options cannot fall back to the MUI pill shape', () => {
        const {styles} = load('SelectorToggleBox.js', ['styles'], fields, true);
        const group = styles(theme).group;
        const option = group['& .MuiToggleButton-root'];
        assert.equal(option.height, '32px');
        assert.equal(option.padding, '5px 8px');
        assert.equal(option.borderRadius, '8px !important');
        assert.equal(option.border, '1px solid var(--alex-field-border)');
        assert.equal(option.boxShadow, 'none');
        assert.equal(option.margin, 0);
        assert.equal(group['& .MuiToggleButton-root.Mui-selected'].borderColor, fields.fieldPalette(theme).focusColor);
    });

    test(mode + ': radio groups keep the same outline and allow several rows', () => {
        const {styles} = load('SelectorRadioBox.js', ['styles'], fields, true);
        const field = styles(theme).field;
        assert.equal(field.height, 'auto');
        assert.equal(field.minHeight, '32px');
        assert.equal(field.padding, '5px 8px');
        assert.equal(field.borderRadius, '8px');
        assert.equal(field.border, '1px solid var(--alex-field-border)');
    });

    for (const [file, factory] of [['SelectorComboBox.js', 'selectorComboBoxStyles'], ['SelectorCollectionBox.js', 'selectorCollectionBoxViewStyles']]) {
        for (const isDisabled of [false, true]) {
            test(mode + ': ' + file + ' multi-value chips fit one compact row, disabled=' + isDisabled, () => {
                const loaded = load(file, ['styles', factory], fields, true);
                const styles = loaded[factory](theme);
                const state = {isMulti: true, isDisabled, selectProps: {}};
                const container = styles.valueContainer({}, state);
                const chip = styles.multiValue({}, state);
                const label = loaded.styles(theme).multiValueLabel;
                const remove = styles.multiValueRemove({}, state);
                assert.equal(chip.height, '20px');
                assert.equal(label.height, '20px');
                assert.equal(label.lineHeight, '20px');
                assert.equal(label.padding, '0 6px');
                assert.equal(loaded.styles(theme).multiValueLabelReadonly.padding, '0 6px');
                assert.equal(remove.height, '20px');
                assert.equal(remove.padding, '0 4px');
                assert.equal(styles.input({}).lineHeight, '20px');
                assert.equal(container.boxSizing, 'border-box');
                assert.equal(container.padding, '5px 8px');
                assert.equal(container.height, 'auto');
                assert.equal(styles.control({}, state).minHeight, '32px');
                assert.ok(parseInt(chip.height) + 2 * parseInt(container.padding) <= 32);
            });
        }
    }

    for (const [file, option] of [['SelectorMenu.js', 'item'], ['SelectorListBox.js', 'item'], ['SelectorTransferBox.js', 'item'], ['SelectorTabs.js', 'tabRoot'], ['SelectorCheckBox.js', 'controlLabel']]) {
        test(mode + ': ' + file + ' uses the shared option dimensions', () => {
            const {styles} = load(file, ['styles'], fields, true);
            const control = styles(theme)[option];
            assert.equal(control.height, '32px');
            assert.equal(control.minHeight, '32px');
            assert.equal(control.borderRadius, '8px');
            assert.equal(control.padding, '5px 8px');
        });
    }
}

test('CSS keeps borders at 1px and does not add a focus shadow', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/components/fields.css'), 'utf8');
    assert.match(css, /--alex-field-height: 32px;/);
    assert.match(css, /--alex-field-radius: 8px;/);
    assert.match(css, /border-width: 1px !important;/);
    assert.doesNotMatch(css, /box-shadow: (?:inset 0 1px|0 0 0 4px)/);
    assert.match(css, /:focus-visible\s*\{/);
});

const textSource = fs.readFileSync(path.join(base, 'Text.js'), 'utf8');
const valueStyleBody = textSource.match(/valueStyle\(\) \{([\s\S]*?)\n\t\};/)[1];
const textValueStyle = vm.runInNewContext('(function () {' + valueStyleBody + '})', {
    fieldControlStyles: fields.fieldControlStyles,
});

test('highlighted text uses compact corners and preserves highlight colors', () => {
    const styles = textValueStyle.call({
        state: {highlighted: {accent: '#668f62', text: '#ffffff'}},
        style: () => ({borderRadius: '999px'}),
    });
    assert.equal(styles.height, '32px');
    assert.equal(styles.borderRadius, '8px');
    assert.equal(styles.padding, '5px 8px');
    assert.equal(styles.background, '#668f62');
    assert.equal(styles.color, '#ffffff');
    assert.equal(styles.marginInlineEnd, '6px');
    assert.equal(styles.marginBlockEnd, '6px');
});

test('plain text does not acquire a fixed height or padding', () => {
    const styles = textValueStyle.call({state: {highlighted: null}, style: () => ({color: '#123456'})});
    assert.equal(styles.color, '#123456');
    assert.equal(styles.height, undefined);
    assert.equal(styles.padding, undefined);
    assert.equal(styles.marginInlineEnd, undefined);
    assert.equal(styles.marginBlockEnd, undefined);
});

test('labelled fields reserve exterior space without increasing input height', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/components/fields.css'), 'utf8');
    assert.match(css, /\.MuiFormControl-root:not\(\.MuiFormControl-marginNormal\):has\(> \.MuiInputLabel-root:not\(:empty\)\)\s*\{\s*margin-top: 12px;/);
    assert.match(css, /--alex-field-height: 32px;/);
});

const dateSource = fs.readFileSync(path.join(base, 'DateEditable.js'), 'utf8');
const dateHighlightStyles = function () {return fields.outlinedFieldHighlightStyles(this.state.highlighted);};

test('date label shrink is controlled by MUI rather than forced CSS classes', () => {
    assert.doesNotMatch(dateSource, /MuiInputLabel-shrink|MuiFormLabel-filled/);
    assert.match(dateSource, /inputLabel:\s*\{\s*shrink:/);
    assert.equal((dateSource.match(/textField: textFieldSlotProps/g) || []).length, 3);
});

test('date highlight colors the input and its actual outline, without an overlay', () => {
    const styles = dateHighlightStyles.call({state: {highlighted: {accent: '#ffff00', text: '#123456'}}});
    const input = styles['&&& .MuiOutlinedInput-root, &&& .MuiPickersOutlinedInput-root'];
    assert.match(input.background, /#ffff00.*var\(--alex-field-bg\)/);
    assert.equal(input.boxShadow, 'none');
    const outline = styles['&&& .MuiOutlinedInput-notchedOutline, &&& .MuiPickersOutlinedInput-notchedOutline'];
    assert.match(outline.borderColor, /#ffff00.*var\(--alex-field-border\)/);
    assert.equal(styles['&&& .MuiInputBase-input, &&& .MuiPickersSectionList-sectionContent'].color, '#123456 !important');
    assert.doesNotMatch(dateSource, /renderHighlightSurface/);
});

test('dates without highlight retain their normal styles', () => {
    assert.equal(Object.keys(dateHighlightStyles.call({state: {highlighted: null}})).length, 0);
});

test('a text-only date highlight does not change the background or border', () => {
    const styles = dateHighlightStyles.call({state: {highlighted: {text: '#123456'}}});
    assert.equal(styles['&&& .MuiOutlinedInput-root, &&& .MuiPickersOutlinedInput-root'], undefined);
    assert.equal(Object.keys(styles).length, 1);
});

test('icon buttons inside fields do not retain negative edge margins', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/components/fields.css'), 'utf8');
    assert.match(css, /\.MuiInputAdornment-root \.MuiIconButton-root\s*\{\s*margin: 0 !important;/);
    assert.match(css, /\.MuiInputAdornment-root:has\(> \.MuiIconButton-root\)\s*\{\s*gap: 4px;/);
});

for (const file of ['NumberEditable.js', 'TextEditable.js', 'SelectorCheckBox.js', 'SelectorListBox.js']) {
    test(file + ': the outer wrapper containing the title has no highlight background', () => {
        const source = fs.readFileSync(path.join(base, file), 'utf8');
        assert.doesNotMatch(source, /<div[^\n]*highlightBackgroundStyle/);
        if (file === 'NumberEditable.js' || file === 'TextEditable.js') {
            assert.match(source, /sx=\{outlinedFieldHighlightStyles\(this.state.highlighted\)\}/);
            assert.doesNotMatch(source, /style: \{ borderRadius: "8px", \.\.\.this.highlightBackgroundStyle/);
        }
    });
}

test('all outlined fields share highlight styles scoped to the real input and notched border', () => {
    const styles = fields.outlinedFieldHighlightStyles({accent: '#ffff00'});
    assert.equal(Object.keys(styles).length, 2);
    assert.ok(Object.keys(styles).every(selector => !selector.includes('InputLabel') && !selector.includes('FormControl')));
    assert.equal(styles['&&& .MuiOutlinedInput-root, &&& .MuiPickersOutlinedInput-root'].boxShadow, 'none');
    assert.match(dateSource, /_highlightFieldStyles = \(\) => outlinedFieldHighlightStyles\(this.state.highlighted\)/);
});

for (const file of ['SelectorComboBox.js', 'SelectorCollectionBox.js']) {
    test(file + ': the floating label is anchored to its own form control', () => {
        const source = fs.readFileSync(path.join(base, file), 'utf8');
        assert.match(source, /className="MuiFormControl-root MuiTextField-root" style=\{\{[^}]*position:\s*['"]relative['"]/);
    });
}

test('selector notches use the same text scale as their floating labels', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/components/fields.css'), 'utf8');
    assert.match(css, /\.selector-collection-box \.MuiInputBase-root legend\s*\{\s*font-size: 0\.75em !important;/);
    assert.match(css, /\.selector-collection-box \.MuiInputBase-root legend > span\s*\{\s*display: inline-block !important;\s*padding: 0 5px;/);
});

test('split buttons have square inner corners and a compact menu trigger', () => {
    const css = fs.readFileSync(path.join(__dirname, '../res/styles/components/fields.css'), 'utf8');
    const source = fs.readFileSync(path.join(base, 'ActionSplit.js'), 'utf8');
    assert.match(css, /\.MuiButtonGroup-root\.MuiButtonGroup-horizontal > \.MuiButton-root\s*\{\s*border-radius: 0 !important;/);
    assert.match(css, /border-start-start-radius: 8px !important;/);
    assert.match(css, /border-end-start-radius: 8px !important;/);
    assert.match(css, /border-start-end-radius: 8px !important;/);
    assert.match(css, /border-end-end-radius: 8px !important;/);
    assert.match(css, /\.MuiButtonGroup-root > \.action-split-menu-button\s*\{\s*flex: 0 0 32px;\s*width: 32px;\s*min-width: 32px;/);
    assert.match(source, /className="action-split-menu-button"/);
    assert.match(source, /style=\{\{flex:1,minWidth:0\}\}/);
});
