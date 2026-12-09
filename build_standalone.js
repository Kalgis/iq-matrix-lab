'use strict';

var fs = require('fs');
var path = require('path');

var trainerDir = __dirname;
var outFile = path.resolve(trainerDir, '..', 'mensa-trainer-standalone.html');

function readUtf8(name) {
  return fs.readFileSync(path.join(trainerDir, name), 'utf8');
}

var html = readUtf8('index.html');
var css = readUtf8('styles.css');
var engineJs = readUtf8('engine.js');
var cfitJs = readUtf8('cfit_engine.js');
var extremeJs = readUtf8('extreme_engine.js');
var appJs = readUtf8('app.js');

// Remove manifest & favicon links (not valid in standalone file:// single-file download)
html = html.replace(/^\s*<link rel="manifest"[^>]*>\r?\n?/m, '');
html = html.replace(/^\s*<link rel="icon"[^>]*>\r?\n?/m, '');

// Rewrite local Atlas link to hosted GitHub Pages Atlas in standalone single-file build
html = html.replace(
  'href="atlas.html"',
  'href="https://kalgis.github.io/iq-matrix-lab/atlas.html" target="_blank" rel="noopener"'
);

html = html.replace(
  'href="drill.html"',
  'href="https://kalgis.github.io/iq-matrix-lab/drill.html" target="_blank" rel="noopener"'
);

// Inline stylesheet safely with function replacer
html = html.replace('<link rel="stylesheet" href="styles.css" />', function () {
  return '<style>\n' + css + '\n  </style>';
});

// Inline all 4 scripts in order safely (function replacers prevent $-token corruption)
var bundleScript =
  '<script>\n' +
  engineJs + '\n' +
  cfitJs + '\n' +
  extremeJs + '\n' +
  appJs + '\n' +
  '  </script>';

html = html.replace(
  /\s*<script src="engine\.js"><\/script>\s*<script src="cfit_engine\.js"><\/script>\s*<script src="extreme_engine\.js"><\/script>\s*<script src="app\.js"><\/script>/,
  function () {
    return '\n  ' + bundleScript;
  }
);

fs.writeFileSync(outFile, html, 'utf8');
var kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log('Standalone bundle built: ' + outFile + ' (' + kb + ' KB)');
