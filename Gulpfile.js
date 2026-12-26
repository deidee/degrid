'use strict';

const gulp = require('gulp');
const rename = require('gulp-rename');
const sass = require('gulp-sass')(require('sass'));

const entries = [
    './scss/main.scss',
    './scss/degrid.scss',
    './scss/degrid-compat.scss',
    './scss/degrid-12.scss'
];

const destination = './css';

function expanded() {
    return gulp.src(entries)
        .pipe(sass({outputStyle: 'expanded'}))
        .pipe(gulp.dest(destination));
}

function compressed() {
    // Always compile the original SCSS, never previously compiled CSS.
    return gulp.src(entries)
        .pipe(sass({outputStyle: 'compressed'}))
        .pipe(rename({suffix: '.min'}))
        .pipe(gulp.dest(destination));
}

const build = gulp.parallel(expanded, compressed);

function watch() {
    return gulp.watch('./scss/**/*.scss', build);
}

exports['sass:expanded'] = expanded;
exports['sass:compressed'] = compressed;
exports.sass = build;
exports['sass:watch'] = gulp.series(build, watch);
exports.default = build;
