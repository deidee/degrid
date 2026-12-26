# deGrid — experimental subgrid migration

Drop-in Sass sources and Gulp tasks for the existing `deidee/degrid` repository.
The layout vocabulary, breakpoints, containers, gutter model and public Sass
helpers are derived from deFlex 6.0.1. No JavaScript runs on the resulting
websites. The old deGrid `.c1o2` prototype is not the compatibility target;
the existing **deFlex** classes are.

## Install

1. Back up or commit the current `degrid` working tree.
2. Extract this archive into the **root of the degrid repository**, replacing
   `Gulpfile.js` and the matching files under `scss/`. Old `_column.scss`
   and `_grid.scss` from the abandoned prototype are not imported by the new
   entry point and can be removed after checking other local imports.
3. Keep the existing `package.json` and lock file. Install dependencies if
   needed: `npm ci` (or `npm install` if no valid lock file exists).
4. Build and verify:

   ```sh
   npx gulp sass
   node tests/verify.cjs
   ```

   Run `npx gulp sass:watch` to rebuild expanded and compressed outputs when
   source Sass changes. `npx gulp` also builds both sets.

The Gulp tasks compile each SCSS entry independently in expanded and compressed
mode; they do not compile the output CSS a second time. No dependencies or
generated artefacts are included in this archive.

## Which stylesheet should I load?

| Entry point | Compiled CSS (expanded / minified) | Engine | Fraction denominators |
|---|---|---|---|
| `scss/degrid.scss` | `css/degrid.css`, `css/degrid.min.css` | Grid + subgrid (experimental) | 1–16 |
| `scss/degrid-12.scss` | `css/degrid-12.css`, `css/degrid-12.min.css` | Grid + subgrid (experimental) | 1–12 |
| `scss/degrid-compat.scss` | `css/degrid-compat.css`, `css/degrid-compat.min.css` | Original deFlex engine | 1–16 |
| `scss/main.scss` | `css/main.css`, `css/main.min.css` | Alias of degrid | 1–16 |

Load **one** engine, not Grid and compatibility stylesheets together.
The compat stylesheet is the safe starting point when replacing deFlex on a page
without auditing its layout. The Grid stylesheet can be substituted on tested
pages without renaming any corresponding HTML classes. Switch back to the compat
stylesheet on pages with unsupported geometry. The 12-denominator build is
opt-in; audit all existing templates before removing denominators 13–16.
All builds retain `cols-1` through `cols-16` independently.

For Sass consumers, use one entry point:

```scss
@use "path/to/degrid/scss/degrid" as *;
```

Alternatively use the same public module in compatibility mode:

```scss
@use "path/to/degrid/scss/degrid" as * with (
  $engine: flex
);
```

Sass module configuration is public and the original `$base`, `$breakpoints`,
`$containers`, `$columns`, `$gutter`, `$enable-offsets`, `$enable-debug`,
`$enable-orders` and Bootstrap-style aliases remain available.
As in deFlex, `$enable-orders` is exposed but doesn't generate order classes.
The aliases keep their original definitions; `$grid-columns` remains the
fraction denominator limit for API compatibility, whereas `$tracks` is the
actual number of shared Grid tracks (12 by default).

The new variables:

```scss
$engine: grid !default;
$tracks: 12 !default;
$multicolumns: $columns !default;
```

Do not load multiple entry points into the same Sass compilation; the shared
module can only be configured once.

## What the Grid candidate does

The fractions remain relative to each row. A nested row that is a direct child
of a column, itself a direct child of a row, shares the parent tracks. For
example:

```html
<div class="container">
  <div class="row">
    <div class="col-l-5o6">
      <div class="row">
        <div class="col-l-1o5">Two underlying tracks</div>
        <div class="col-l-4o5">Eight underlying tracks</div>
      </div>
    </div>
    <div class="col-l-1o6">Two underlying tracks</div>
  </div>
</div>
```

The root rows use twelve tracks. The responsive classes assign a unitless
fraction, and the column calculates its track span from the available parent
tracks. Namespaced CSS custom properties (`--degrid-*`) avoid collisions
with other components. Gutters retain the existing padding and negative-margin
model, rather than adopting Grid gap. Multicolumn layouts are separate.
Offset classes reserve additional tracks and apply an equivalent percentage
inset for aligned, nonnested cases.

### Compatibility limitations (important)

The Grid build is **not** a mathematically identical replacement for every
deFlex layout. In particular:

- A fraction whose product with the available parent tracks is not an integer
  cannot be represented exactly by a Grid span. The browser may round it.
- Automatic `.col` widths are conservatively represented by full spans, so
  multiple automatic siblings and automatic classes that override earlier fixed
  widths are not equivalent in general.
- Offsets with fractional track counts, offsets inside nested subgrids,
  unusual gutters, intrinsic minimum sizes, and classes used outside the
  documented row / column structure need testing.
- A column hosting a direct nested row becomes a grid container; its other
  children span its tracks. This can change flow and margin behaviour for mixed
  content. An independent row starts a new twelve-track grid.
- Browsers without subgrid support need the compatibility stylesheet.

There is deliberately **no automatic CSS-only fallback detector**. CSS cannot
reliably identify every invalid fractional span and reproduce arbitrary
Flexbox distribution. The separate compatibility build is the explicit
rollback mechanism. The full Grid build preserves the legacy class names, not
every possible legacy geometry.

## Testing

`tests/verify.cjs` compiles all four entry points, checks the responsive
fraction and offset counts, public Sass configuration, independent
multicolumns, engine selection and actual minification. It also compares
Gulp outputs if they exist and prints byte sizes and gzip sizes. It does not
test browser geometry.

Use the previously supplied `experiments/degrid-subgrid-experiment.html`
to study the compatibility limits interactively. It models the same core
layout approach, but does not load the compiled CSS; test actual pages with
the new output before deployment. For meaningful size comparisons run
the included verification script against your installed Sass version.

No changes have been made to either GitHub repository by this package.
