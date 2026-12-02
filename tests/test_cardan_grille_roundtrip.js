#!/usr/bin/env node

const assert = require('assert');
const path = require('path');

const transforms = require(path.resolve(__dirname, '../src/transformers/loader-node.js'));
const cardan = transforms.cardan_grille;

// The default 4x4 grille uses all 16 cells across its four rotations.
const full = 'attackatdawnnowx';
assert.strictEqual(cardan.reverse(cardan.func(full)), full);

const short = 'hello';
const decoded = cardan.reverse(cardan.func(short));
assert.strictEqual(decoded.length, 16, 'each grid cell is read once');
assert.ok(decoded.startsWith(short));

const flat = { outputFormat: 'flat' };
assert.strictEqual(cardan.reverse(cardan.func(full, flat), flat), full);

console.log('Cardan grille round trip tests passed');
