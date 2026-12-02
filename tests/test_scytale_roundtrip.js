#!/usr/bin/env node

const assert = require('assert');
const path = require('path');

const transforms = require(path.join(__dirname, '..', 'src/transformers/loader-node.js'));
const scytale = transforms.scytale;

const samples = ['ABCXYZ', 'HELLOWORLDX', 'THEQUICKBROWNFOX', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ABCDE', 'ABCDEF', 'A'];
const widths = [2, 3, 4, 5, 7, 10];

for (const text of samples) {
    for (const columns of widths) {
        const encoded = scytale.func(text, { columns });
        const decoded = scytale.reverse(encoded, { columns });
        assert.strictEqual(decoded, text, `scytale ${columns} columns: ${text} -> ${encoded} -> ${decoded}`);
    }
}

assert.strictEqual(scytale.func('ABCXYZ', { columns: 5 }), 'AZBCXY');
assert.strictEqual(scytale.reverse('AZBCXY', { columns: 5 }), 'ABCXYZ');

console.log(`scytale round trip: ${samples.length * widths.length + 2} checks passed`);
