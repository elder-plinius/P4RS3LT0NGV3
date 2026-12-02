#!/usr/bin/env node

const assert = require('assert');
const path = require('path');

const transforms = require(path.resolve(__dirname, '../src/transformers/loader-node.js'));
const bcd = transforms.bcd;

for (const sample of ['hello world', 'Hello World 123', 'tab\tand\nnewline', 'café ünï', 'Hello 🌞', '日本語']) {
    assert.strictEqual(bcd.reverse(bcd.func(sample)), sample, `bcd round trip failed for ${JSON.stringify(sample)}`);
}

assert.strictEqual(bcd.reverse(''), '');

console.log('BCD round trip tests passed');
