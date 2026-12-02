#!/usr/bin/env node

const assert = require('assert');
const path = require('path');

const transforms = require(path.resolve(__dirname, '../src/transformers/loader-node.js'));
const homoglyph = transforms.homoglyph;

for (const sample of ['Hello', 'HELLO NAME', 'Nothing', 'Names and Hats', 'hello world']) {
    assert.strictEqual(
        homoglyph.reverse(homoglyph.func(sample)),
        sample,
        `homoglyph round trip failed for ${JSON.stringify(sample)}`
    );
}

console.log('Homoglyph round trip tests passed');
