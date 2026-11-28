#!/usr/bin/env node

/**
 * Locks Transforms-tab autoTransform behaviour for mixed emoji + text,
 * and the single watcher path (no duplicate @input handler, debounce only
 * above 5000 characters).
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const projectRoot = path.join(__dirname, '..');

const storage = new Map();
const sandbox = {
    window: {},
    console,
    Intl,
    setTimeout,
    clearTimeout,
    localStorage: {
        getItem(key) { return storage.has(key) ? storage.get(key) : null; },
        setItem(key, value) { storage.set(key, String(value)); },
        removeItem(key) { storage.delete(key); }
    }
};
vm.createContext(sandbox);

const emojiUtilsCode = fs.readFileSync(path.join(projectRoot, 'js/utils/emoji.js'), 'utf8');
const toolCode = fs.readFileSync(path.join(projectRoot, 'js/tools/Tool.js'), 'utf8');
const transformToolCode = fs.readFileSync(path.join(projectRoot, 'js/tools/TransformTool.js'), 'utf8');
vm.runInContext(emojiUtilsCode, sandbox);
vm.runInContext(toolCode + '\nglobalThis.Tool = Tool;\n', sandbox);
vm.runInContext(transformToolCode + '\nglobalThis.TransformTool = TransformTool;\n', sandbox);

const EmojiUtils = sandbox.window.EmojiUtils;
const transformsTemplate = fs.readFileSync(path.join(projectRoot, 'templates/transforms.html'), 'utf8');

function preChangeAutoTransform(input, func, opts) {
    const segments = EmojiUtils.splitEmojis(input);
    const transformedSegments = segments.map(segment => {
        if (segment.length > 1 || /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}]/u.test(segment)) {
            return segment;
        }
        return func(segment, opts);
    });
    return EmojiUtils.joinEmojis(transformedSegments);
}

function distort(text) {
    return String(text).replace(/[a-z]/g, function(ch) {
        return ch.toUpperCase();
    }).replace(/[^\x00-\x7F]/g, '#');
}

function createContext() {
    const tool = new sandbox.TransformTool();
    const ctx = Object.assign(tool.getVueData(), { activeTab: 'transforms' });
    const methods = tool.getVueMethods();
    Object.keys(methods).forEach(function(name) {
        ctx[name] = methods[name].bind(ctx);
    });
    const watchers = tool.getVueWatchers();
    ctx.runTransformInputWatcher = watchers.transformInput.bind(ctx);
    return ctx;
}

function delay(ms) {
    return new Promise(function(resolve) {
        setTimeout(resolve, ms);
    });
}

async function main() {
    assert.ok(!transformsTemplate.includes('@input="autoTransform"'), 'transform inputs should not call autoTransform on input; the watcher is the only path');

    const mixed = 'Hello 🌞 World';
    const expectedMixed = preChangeAutoTransform(mixed, distort, {});
    assert.ok(expectedMixed.includes('🌞'), 'reference autoTransform keeps the emoji segment');
    assert.ok(!expectedMixed.includes('#'), 'reference autoTransform does not run distort on the emoji segment');
    assert.notStrictEqual(distort(mixed), expectedMixed, 'whole-string distort differs from the segment path');

    const ctx = createContext();
    ctx.activeTransform = { name: 'Distort', func: distort };
    ctx.transformInput = mixed;
    ctx.autoTransform();
    assert.strictEqual(ctx.transformOutput, expectedMixed, 'autoTransform mixed emoji output matches the pre-change segment path');

    const watched = createContext();
    watched.activeTransform = { name: 'Distort', func: distort };
    watched.transformInput = mixed;
    watched.transformOutput = '';
    watched.runTransformInputWatcher();
    assert.strictEqual(watched.transformOutput, expectedMixed, 'watcher mixed emoji output matches the pre-change autoTransform path');

    const plain = 'Hello World';
    const plainCtx = createContext();
    plainCtx.activeTransform = { name: 'Distort', func: distort };
    plainCtx.transformInput = plain;
    plainCtx.autoTransform();
    assert.strictEqual(plainCtx.transformOutput, distort(plain), 'text with no emoji is transformed in one call');

    const shortCtx = createContext();
    shortCtx.activeTransform = { name: 'Upper', func: function(text) { return text.toUpperCase(); } };
    shortCtx.transformInput = 'ab';
    shortCtx.transformOutput = '';
    shortCtx.runTransformInputWatcher();
    assert.strictEqual(shortCtx.transformOutput, 'AB', 'short input updates immediately');

    const boundaryCtx = createContext();
    boundaryCtx.activeTransform = { name: 'Upper', func: function(text) { return text.toUpperCase(); } };
    boundaryCtx.transformInput = 'a'.repeat(5000);
    boundaryCtx.transformOutput = '';
    boundaryCtx.runTransformInputWatcher();
    assert.strictEqual(boundaryCtx.transformOutput, 'A'.repeat(5000), '5000 characters stay immediate');

    const longCtx = createContext();
    let longCalls = 0;
    longCtx.transformRefreshLexemeAnalysis = function() { longCalls += 1; };
    longCtx.autoTransform = function() {
        longCalls += 1;
        this.transformOutput = 'ran';
    };
    longCtx.transformInput = 'a'.repeat(5001);
    longCtx.transformOutput = '';
    longCtx.runTransformInputWatcher();
    assert.strictEqual(longCalls, 0, 'input longer than 5000 characters does not run transform work immediately');
    assert.strictEqual(longCtx.transformOutput, '', 'debounced paste leaves output unchanged until the timer');
    await delay(150);
    assert.strictEqual(longCalls, 2, 'debounced watcher runs lexeme analysis and autoTransform once');
    assert.strictEqual(longCtx.transformOutput, 'ran', 'debounced watcher fills output');

    console.log('Transform paste path tests passed');
}

main().catch(function(error) {
    console.error(error);
    process.exit(1);
});
