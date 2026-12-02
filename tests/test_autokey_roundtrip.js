#!/usr/bin/env node

const assert = require('assert');
const path = require('path');

const transforms = require(path.resolve(__dirname, '../src/transformers/loader-node.js'));
const autokey = transforms.autokey;

const samples = [
    'HELLO WORLD',
    'hello world',
    'Hello World 123',
    'The quick brown fox',
    'Zebra: quick, brown fox!'
];

for (const sample of samples) {
    for (const key of [undefined, 'KEY', 'secret']) {
        const options = key === undefined ? undefined : { key };
        const encoded = autokey.func(sample, options);
        assert.strictEqual(
            autokey.reverse(encoded, options),
            sample,
            `autokey round trip failed for ${JSON.stringify(sample)} with key ${key}`
        );
    }
}

console.log('Autokey round trip tests passed');
