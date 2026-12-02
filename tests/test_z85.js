#!/usr/bin/env node

// Z85 must encode any UTF-8 text (a first byte >= 0x80 used to give an empty
// result) and decode without depending on what was encoded earlier.
const assert = require('assert');
const path = require('path');

const transforms = require(path.join(__dirname, '..', 'src/transformers/loader-node.js'));
const z85 = transforms.z85;

// Reference values: Z85 alphabet, 4-byte groups, zero padded
const cases = [
    ['hello world!', 'xK#0@zY<mxA+]nf'],
    ['', ''],
    ['a', 've{oc'],
    ['ab', 'vpxip'],
    ['abc', 'vpAZD'],
    ['abcd', 'vpA.S'],
    ['abcde', 'vpA.SwDhYg'],
    ['é', '.(iRo'],
    ['ÿ', '.[MfK'],
    ['hi 😊', 'xLwQUPo$Go'],
    ['日本語', '>9I}bOug}OO=w-<'],
    ['abcdé', 'vpA.S.(iRo']
];

for (const [text, expected] of cases) {
    assert.strictEqual(z85.func(text), expected, `encode ${JSON.stringify(text)}`);
    assert.strictEqual(z85.reverse(expected), text, `decode ${JSON.stringify(text)}`);
}

// Decoding must not be cut to the length of an earlier encode
const long = z85.func('hello world!');
z85.func('hi');
assert.strictEqual(z85.reverse(long), 'hello world!');

console.log('Z85 tests passed');
