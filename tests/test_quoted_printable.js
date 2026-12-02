#!/usr/bin/env node

// Quoted-Printable must decode =XX escapes as UTF-8 bytes and must not split
// an =XX escape across a soft line break.
const assert = require('assert');
const path = require('path');

const transforms = require(path.join(__dirname, '..', 'src/transformers/loader-node.js'));
const qp = transforms.quoted_printable;

// Reference: Python quopri.decodestring
assert.strictEqual(qp.reverse('h=C3=A9llo'), 'héllo');
assert.strictEqual(qp.reverse('=E2=82=AC'), '€');
assert.strictEqual(qp.reverse('=F0=9F=98=8A x =3D1'), '😊 x =1');
assert.strictEqual(qp.reverse('caf=C3=A9 au lait'), 'café au lait');

assert.strictEqual(qp.func('héllo'), 'h=C3=A9llo');

for (const text of ['héllo wörld', '日本語', 'hi 😊', 'a=b', 'é'.repeat(60)]) {
    assert.strictEqual(qp.reverse(qp.func(text)), text, `round trip ${JSON.stringify(text)}`);
}

// Lines stay within 76 characters and never end inside an =XX escape
const lines = qp.func('a'.repeat(73) + 'é').split('\r\n');
assert.ok(lines.length > 1);
for (const line of lines) {
    assert.ok(line.length <= 76, `line too long: ${line.length}`);
    assert.ok(!/=[0-9A-F]?=$/.test(line), `escape split across lines: ${line}`);
}
assert.strictEqual(lines[1].startsWith('=C3'), true);

console.log('Quoted-Printable tests passed');
