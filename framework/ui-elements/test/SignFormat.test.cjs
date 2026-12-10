const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const components = path.join(__dirname, '../src/displays/components');

test('mount and refresh resend the Java signing configuration', () => {
    const source = fs.readFileSync(path.join(__dirname, '../../ui/src/io/intino/alexandria/ui/displays/components/SignAction.java'), 'utf8');
    for (const method of ['didMount', 'refresh']) {
        const body = source.match(new RegExp('public void ' + method + '\\(\\) \\{([\\s\\S]*?)\\n\\t\\}'))[1];
        assert.match(body, /notifier\.format\(format\.name\(\)\)/);
        assert.match(body, /notifier\.mode\(mode\.name\(\)\)/);
    }
});

test('document signing requests PAdES and returns the signed PDF unchanged', () => {
    const source = fs.readFileSync(path.join(components, 'autofirma/AutoFirmaBehavior.js'), 'utf8')
        .replace(/^import .*;\n/gm, '')
        .replace('export default AutoFirmaBehavior;', 'globalThis.factory = AutoFirmaBehavior;');
    let request;
    const pdf = Buffer.from('%PDF-1.7\nTest callback payload').toString('base64');
    const context = {AutoScript: {
        setServlets() {},
        sign(data, algorithm, format, params, success) {
            request = {data, format, params};
            success(pdf, 'certificate');
        }
    }};
    vm.runInNewContext(source, context);
    const behavior = context.factory({});
    behavior.execute = fn => fn(behavior);
    let result;
    behavior.signDocument('input', signature => result = signature, assert.fail, 'PAdES');
    assert.equal(request.format, 'PAdES');
    assert.equal(request.params, 'format=PAdES\nmode=implicit');
    assert.equal(result, pdf);
    behavior.signDocument('input', () => {}, assert.fail);
    assert.equal(request.format, 'CAdES');
});
