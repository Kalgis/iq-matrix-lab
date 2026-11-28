'use strict';

var assert = require('assert');
var engine = require('./engine.js');
var cfit = require('./cfit_engine.js');
var extreme = require('./extreme_engine.js');

var FORBIDDEN_COLOR_TOKENS = ['#dc2626', '#2563eb', '#0f766e'];

function normalizeSvg(svg) {
  return svg.replace(/hatch_\d+/g, 'hatch_NORM');
}

function collectIds(svg) {
  var ids = [];
  var re = /\bid="([^"]+)"/g;
  var m;
  while ((m = re.exec(svg)) !== null) {
    ids.push(m[1]);
  }
  return ids;
}

function assertMonochromeSvg(s, label) {
  for (var i = 0; i < FORBIDDEN_COLOR_TOKENS.length; i++) {
    assert.strictEqual(
      s.indexOf(FORBIDDEN_COLOR_TOKENS[i]),
      -1,
      label + ': forbidden color giveaway found (' + FORBIDDEN_COLOR_TOKENS[i] + ')'
    );
  }
}

function validateSvgString(s, label, seenPuzzleIds) {
  assert.ok(s.indexOf('<svg ') === 0 && s.slice(-6) === '</svg>', label + ': invalid SVG wrapper');
  assert.ok(
    s.indexOf('<circle') !== -1 || s.indexOf('<rect') !== -1 || s.indexOf('<polygon') !== -1 || s.indexOf('<path') !== -1 || s.indexOf('<line') !== -1,
    label + ': SVG contains no geometric primitives'
  );
  assertMonochromeSvg(s, label);
  var ids = collectIds(s);
  for (var j = 0; j < ids.length; j++) {
    assert.ok(!seenPuzzleIds[ids[j]], label + ': duplicate SVG id collision: ' + ids[j]);
    seenPuzzleIds[ids[j]] = true;
  }
}

function validateMatrixPuzzle(q, expectedOptCount, label) {
  assert.ok(q && typeof q === 'object', label + ': puzzle object expected');
  assert.strictEqual(q.cells.length, 8, label + ': expected 8 matrix cells');
  assert.strictEqual(q.options.length, expectedOptCount, label + ': expected ' + expectedOptCount + ' options');
  assert.strictEqual(Number.isInteger(q.correctIndex), true, label + ': correctIndex must be integer');
  assert.ok(q.correctIndex >= 0 && q.correctIndex < expectedOptCount, label + ': correctIndex out of range');
  assert.ok(typeof q.hint === 'string' && q.hint.trim().length > 10, label + ': missing Polish hint');
  assert.ok(typeof q.explanation === 'string' && q.explanation.trim().length > 10, label + ': missing Polish explanation');

  var allSvgs = q.cells.concat(q.options);
  var seenPuzzleIds = {};
  for (var i = 0; i < allSvgs.length; i++) {
    validateSvgString(allSvgs[i], label, seenPuzzleIds);
  }

  var normOptions = q.options.map(normalizeSvg);
  assert.strictEqual(new Set(normOptions).size, expectedOptCount, label + ': duplicate normalized option SVG found');
  assert.strictEqual(
    normalizeSvg(q.options[q.correctIndex]),
    normalizeSvg(q.answerSvg),
    label + ': correctIndex does not match answerSvg'
  );
}

function validateCfitPuzzle(q, expectedOptCount, label) {
  assert.ok(q && typeof q === 'object', label + ': puzzle object expected');
  assert.strictEqual(q.options.length, expectedOptCount, label + ': expected ' + expectedOptCount + ' options');
  assert.ok(q.correctIndex >= 0 && q.correctIndex < expectedOptCount, label + ': correctIndex out of range');
  assert.ok(typeof q.hint === 'string' && q.hint.trim().length > 10, label + ': missing Polish hint');
  assert.ok(typeof q.explanation === 'string' && q.explanation.trim().length > 10, label + ': missing Polish explanation');

  var seenPuzzleIds = {};
  var extraSvgs = [];
  if (q.format === 'series') {
    assert.strictEqual(q.frames.length, 3, label + ': series must have 3 frames');
    extraSvgs = q.frames;
  } else if (q.format === 'matrix2x2') {
    assert.strictEqual(q.cells.length, 3, label + ': 2x2 matrix must have 3 cells');
    extraSvgs = q.cells;
  } else if (q.format === 'matrix3x3') {
    assert.strictEqual(q.cells.length, 8, label + ': 3x3 matrix must have 8 cells');
    extraSvgs = q.cells;
  } else if (q.format === 'conditions') {
    assert.ok(q.referenceSvg && q.solvedOptionSvg, label + ': missing conditions SVGs');
    assert.strictEqual(cfit.verifyConditionsPuzzle(q), true, label + ': topological geometry solver check failed');
    extraSvgs = [q.referenceSvg];
  } else if (q.format === 'classification') {
    assert.ok(q.prompt && q.prompt.length > 5, label + ': missing classification prompt');
  } else {
    assert.fail(label + ': unknown format ' + q.format);
  }

  var allSvgs = extraSvgs.concat(q.options);
  for (var i = 0; i < allSvgs.length; i++) {
    validateSvgString(allSvgs[i], label, seenPuzzleIds);
  }
  var normOptions = q.options.map(normalizeSvg);
  assert.strictEqual(new Set(normOptions).size, expectedOptCount, label + ': duplicate option SVG in CFIT puzzle');
}

var startMs = Date.now();
var totalTested = 0;

// 1. MatrixEngine: 8 categories x 3 levels x 10 runs x (8 options AND 6 options) = 480 puzzles
var optCounts = [8, 6];
for (var oi = 0; oi < optCounts.length; oi++) {
  var oc = optCounts[oi];
  for (var c = 0; c < engine.CATEGORIES.length; c++) {
    var cat = engine.CATEGORIES[c];
    for (var diff = 1; diff <= 3; diff++) {
      for (var run = 0; run < 10; run++) {
        var q = engine.generateQuestion(cat.id, diff, oc);
        validateMatrixPuzzle(q, oc, cat.id + ' L' + diff + ' (' + oc + 'opt) #' + run);
        totalTested += 1;
      }
    }
  }
}

// 2. Presets: Sprint (12), Raven (36 x 8opt), Norway (35 x 6opt)
engine.generateSprintSet(6).forEach(function (q, idx) { validateMatrixPuzzle(q, 6, 'Sprint6 #' + idx); totalTested += 1; });
engine.generateExamSet('raven', 8).forEach(function (q, idx) { validateMatrixPuzzle(q, 8, 'Raven #' + idx); totalTested += 1; });
engine.generateExamSet('norway', 6).forEach(function (q, idx) { validateMatrixPuzzle(q, 6, 'Norway6 #' + idx); totalTested += 1; });

// 3. CfitEngine individual categories: 4 categories x 3 levels x 15 runs = 180 puzzles
var cfitExpectedOpts = { cfit_series: 6, cfit_classification: 5, cfit_matrices: 6, cfit_conditions: 5 };
for (var cc = 0; cc < cfit.CATEGORIES.length; cc++) {
  var ccat = cfit.CATEGORIES[cc];
  for (var cdiff = 1; cdiff <= 3; cdiff++) {
    for (var crun = 0; crun < 15; crun++) {
      var cq = cfit.generatePracticeCfit(ccat.id, cdiff);
      validateCfitPuzzle(cq, cfitExpectedOpts[ccat.id], ccat.id + ' L' + cdiff + ' #' + crun);
      totalTested += 1;
    }
  }
}

// 4. Full 4-subtest CFIT batteries x 3 runs = 150 puzzles
for (var b = 0; b < 3; b++) {
  var battery = cfit.generateCfitBattery();
  assert.strictEqual(battery.length, 4, 'Battery must have 4 subtests');
  assert.deepStrictEqual(battery.map(function (blk) { return blk.questions.length; }), [13, 14, 13, 10]);
  assert.deepStrictEqual(battery.map(function (blk) { return blk.durationSec; }), [180, 240, 180, 150]);
  assert.deepStrictEqual(battery.map(function (blk) { return blk.optionCount; }), [6, 5, 6, 5]);
  for (var s = 0; s < battery.length; s++) {
    var blk = battery[s];
    for (var qi = 0; qi < blk.questions.length; qi++) {
      validateCfitPuzzle(blk.questions[qi], blk.optionCount, 'Battery#' + b + ' S' + (s + 1) + ' Q' + qi);
      totalTested += 1;
    }
  }
}

// 5. ExtremeEngine: 5 categories x 15 runs x (8 options AND 6 options) + 2 Extreme Challenge sets = 174 puzzles
for (var eoi = 0; eoi < optCounts.length; eoi++) {
  var eoc = optCounts[eoi];
  for (var ec = 0; ec < extreme.CATEGORIES.length; ec++) {
    var ecat = extreme.CATEGORIES[ec];
    for (var erun = 0; erun < 15; erun++) {
      var eq = extreme.generateExtremeQuestion(ecat.id, eoc);
      assert.strictEqual(eq.difficulty, 4, ecat.id + ': expected difficulty 4');
      validateMatrixPuzzle(eq, eoc, ecat.id + ' (' + eoc + 'opt) #' + erun);
      totalTested += 1;
    }
  }
}
for (var xset = 0; xset < 2; xset++) {
  var xqs = extreme.generateExtremeChallengeSet(8);
  assert.strictEqual(xqs.length, 12, 'Extreme Challenge must have 12 questions');
  xqs.forEach(function (q, idx) { validateMatrixPuzzle(q, 8, 'ExtremeSet#' + xset + ' Q' + idx); totalTested += 1; });
  var rqs = extreme.generateRotMergeDrillSet(8);
  assert.strictEqual(rqs.length, 10, 'RotMerge Drill must have 10 questions');
  rqs.forEach(function (q, idx) { validateMatrixPuzzle(q, 8, 'RotMerge#' + xset + ' Q' + idx); totalTested += 1; });
}

var elapsedMs = Date.now() - startMs;
console.log('VERIFICATION PASS: ' + totalTested + ' puzzles validated in ' + elapsedMs + 'ms (Zero color giveaways + Matrix 6/8-opt + CFIT monochrome + Extreme Level 4).');
