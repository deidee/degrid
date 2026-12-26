'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const sass = require('sass');

const root = path.resolve(__dirname, '..');
const scss = path.join(root, 'scss');
const cases = [
    {name: 'degrid', fractions: 560, offsets: 553, flex: false},
    {name: 'degrid-compat', fractions: 560, offsets: 553, flex: true},
    {name: 'degrid-12', fractions: 322, offsets: 315, flex: false},
    {name: 'main', fractions: 560, offsets: 553, flex: false}
];

function compact(css) {
    return css.replace(/\s+/g, '');
}

function assertCount(css, re, count, label) {
    assert.equal((css.match(re) || []).length, count, label);
}

const results = {};

for (const spec of cases) {
    const file = path.join(scss, spec.name + '.scss');
    const expanded = sass.compile(file, {style: 'expanded'}).css;
    const min = sass.compile(file, {style: 'compressed'}).css;
    const c = compact(expanded);

    assertCount(expanded, /\.col(?:-(?:s|m|l|xl|xxl|3xl))?-\d+o\d+\s*\{/g,
        spec.fractions, spec.name + ': fractions');
    assertCount(expanded, /\.offset(?:-(?:s|m|l|xl|xxl|3xl))?-\d+o\d+\s*\{/g,
        spec.offsets, spec.name + ': offsets');
    assertCount(expanded, /\.cols(?:-(?:s|m|l|xl|xxl|3xl))?-\d+\s*\{/g,
        112, spec.name + ': multicolumn selectors');
    for (const bp of [300, 600, 900, 1200, 1500, 1800]) {
        assert.ok(c.includes('@media(min-width:' + bp + 'px)'), spec.name + ': breakpoint ' + bp);
    }
    assert.ok(!c.includes('.col-2o4{'), spec.name + ': unreduced fraction');
    assert.ok(c.includes('.col-l-3o4{'), spec.name + ': 3/4 at l');
    assert.ok(c.includes('.cols-3xl-16{'), spec.name + ': independent multicolumn vocabulary');

    if (spec.flex) {
        assert.ok(c.includes('.col-l-3o4{flex:0075%;max-width:75%;}'), 'legacy width');
        assert.ok(c.includes('.col-l{flex:100%;}'), 'legacy automatic width');
        assert.ok(!c.includes('grid-template-columns:subgrid'), 'legacy must not emit subgrid');
    } else {
        assert.ok(c.includes('grid-template-columns:subgrid'), 'nested subgrid');
        assert.ok(c.includes('--degrid-tracks:12'), 'shared track count');
        assert.ok(c.includes('.col-l-3o4{--degrid-fraction:calc(3/4);}') ||
            c.includes('.col-l-3o4{--degrid-fraction:0.75;}'), 'fraction mapping');
        assert.ok(c.includes('.offset-1o6{--degrid-shift:'), 'offset mapping');
        assert.ok(c.includes('.col-9o16{') === (spec.name !== 'degrid-12'), 'denominator 16 availability');
    }

    assert.ok(Buffer.byteLength(min) < Buffer.byteLength(expanded), spec.name + ': minification');

    results[spec.name] = {
        expanded: Buffer.byteLength(expanded),
        minified: Buffer.byteLength(min),
        gzip: zlib.gzipSync(min, {level: 9}).length
    };

    // If Gulp has already been run, check its actual files as well.
    for (const [suffix, expected] of [['.css', expanded], ['.min.css', min]]) {
        const output = path.join(root, 'css', spec.name + suffix);
        if (fs.existsSync(output)) {
            assert.equal(fs.readFileSync(output, 'utf8').trim(), expected.trim(), 'stale or different build: ' + output);
        }
    }
}

// Verify configuration through the public module interface.
const configured = sass.compileString(
    '@use "degrid" with ($engine: flex, $columns: 4, $enable-offsets: false, $gutter: 2rem);',
    {loadPaths: [scss]}
).css;
assert.ok(configured.includes('.col-3o4'));
assert.ok(!configured.includes('.col-1o5'));
assert.ok(!configured.includes('.offset-1o2'));
assert.ok(/padding-left:\s*1rem/.test(configured));

console.table(results);
console.log('PASS: Sass compilation, vocabulary, engine selection and minification.');
console.log('Browser geometry is not covered by this test.');
