const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/displays/components/BaseSlider.js'), 'utf8');
const declaration = source.match(/const styles = theme => \([\s\S]*?\n\}\);/)[0];
const styles = new Function(declaration + '\nreturn styles;')()({palette: {primary: {main: '#1976d2'}}});

test('slider thumb keeps MUI centering without legacy positional offsets', () => {
    for (const property of ['marginTop', 'marginLeft', 'top', 'left', 'transform']) {
        assert.equal(styles.thumb[property], undefined, property);
    }
    assert.equal(styles.thumb.height, styles.thumb.width);
    assert.equal(styles.track.height, styles.rail.height);
});
