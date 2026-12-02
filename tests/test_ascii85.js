#!/usr/bin/env node

// ASCII85 must match the Adobe-style reference encoding for every tail length,
// including a final group whose top bit is set (non-ASCII UTF-8 bytes).
const assert = require('assert');
const path = require('path');

const transforms = require(path.join(__dirname, '..', 'src/transformers/loader-node.js'));
const ascii85 = transforms.ascii85;

// Reference values from Python: base64.a85encode(text.encode(), adobe=True)
const cases = [
    ['', '<~~>'],
    ['a', '<~@/~>'],
    ['abc', '<~@:E^~>'],
    ['abcd', '<~@:E_W~>'],
    ['é', '<~_l3~>'],
    ['ÿ', '<~_nQ~>'],
    ['abcdé', '<~@:E_W_l3~>'],
    ['hi 😊', '<~BPAUYT9tK~>'],
    ['日本語', '<~k*Mq,S?1qSSc~>'],
    ['\0\0\0\0', '<~z~>']
];

for (const [text, expected] of cases) {
    assert.strictEqual(ascii85.func(text), expected, `encode ${JSON.stringify(text)}`);
    assert.strictEqual(ascii85.reverse(expected), text, `decode ${JSON.stringify(text)}`);
}

console.log('ASCII85 tests passed');
