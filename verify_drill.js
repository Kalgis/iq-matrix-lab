'use strict';

// Weryfikacja generatorów Warsztatu Naprawczego 3x3:
// - pełne matryce 3x3 (W1, W2, W3)
// - unikalność opcji i 1 poprawna opcja na etap (8 i 6 opcji)
// - komplet progresywnych podpowiedzi, dedukcji i animacji
// - poprawność drawFig i drawDiffFig
// - jednoznaczność reguł na W1 + W2 i szybkość generowania

var D = require('./drill.js');
var failures = 0;
function fail(msg) {
  failures++;
  if (failures <= 25) console.error('FAIL: ' + msg);
}

function sameArr(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

var tStart = Date.now();
var N = 400;

[8, 6].forEach(function (optCount) {
  D.MODULES.forEach(function (m) {
    for (var n = 0; n < N; n++) {
      var p;
      try { p = m.gen(optCount); } catch (e) { fail(m.id + ' (' + optCount + ' opt) threw: ' + e.message); continue; }

      if (p.kind !== m.id) fail(m.id + ' kind mismatch: ' + p.kind);
      if (!p.rows || p.rows.length !== 3) fail(m.id + ' rows.length != 3');
      else {
        for (var r = 0; r < 3; r++) {
          if (!p.rows[r] || p.rows[r].length !== 3) fail(m.id + ' row ' + r + ' length != 3');
        }
      }

      if (!p.ansFig || !sameArr(p.ansFig.v, p.rows[2][2].v) || p.ansFig.t !== p.rows[2][2].t) {
        fail(m.id + ' ansFig does not match rows[2][2]');
      }

      if (!p.hints || !p.hints.atomText || !p.hints.ruleText || !p.hints.intermediateItems || !p.hints.intermediateItems.length) {
        fail(m.id + ' incomplete hints');
      }
      if (!p.deduction || p.deduction.length < 2) fail(m.id + ' deduction missing');
      if (!p.frames || p.frames.length !== 4) fail(m.id + ' frames != 4');
      for (var fi = 0; fi < p.frames.length; fi++) {
        var fr = p.frames[fi];
        if (!fr.cap || !fr.items || !fr.items.length) fail(m.id + ' frame ' + fi + ' empty');
        fr.items.forEach(function (it) {
          if (it.f) {
            var svg = D.drawFig(it.f, { size: 50, tk: it.tk, tk2: it.tk2, hi: it.hi });
            if (svg.indexOf('<svg') !== 0 || svg.indexOf('</svg>') < 0) fail(m.id + ' invalid frame SVG');
          }
        });
      }

      if (!p.stages || p.stages.length < 2) fail(m.id + ' stages < 2');
      p.stages.forEach(function (st, si) {
        var corr = st.options.filter(function (o) { return o.correct; }).length;
        if (corr !== 1) fail(m.id + ' stage ' + si + ' correct count ' + corr);
        var seen = {};
        st.options.forEach(function (o) {
          var k = o.fig ? (o.fig.t + ':' + o.fig.v.join('')) : ('txt:' + o.text);
          if (seen[k]) fail(m.id + ' stage ' + si + ' duplicate option ' + k);
          seen[k] = 1;
          if (!o.correct && (!o.err || !String(o.err).trim())) fail(m.id + ' stage ' + si + ' wrong option without err');
          if (o.fig) {
            var svg = D.drawFig(o.fig, { size: 64 });
            if (svg.indexOf('<svg') !== 0 || svg.indexOf('</svg>') < 0) fail(m.id + ' invalid option svg');
          }
        });
        if (si === p.stages.length - 1) {
          if (st.type !== 'fig' || st.options.length !== optCount || !st.finalStage) {
            fail(m.id + ' final stage invalid (len=' + st.options.length + ', expected=' + optCount + ')');
          }
          var correctOpt = st.options.filter(function (o) { return o.correct; })[0];
          if (!correctOpt || !sameArr(correctOpt.fig.v, p.ansFig.v)) {
            fail(m.id + ' final correct option != ansFig');
          }
          var wrongOpt = st.options.filter(function (o) { return !o.correct; })[0];
          var diffSvg = D.drawDiffFig(wrongOpt.fig, p.ansFig, { size: 70 });
          if (diffSvg.indexOf('<svg') !== 0 || diffSvg.indexOf('</svg>') < 0) {
            fail(m.id + ' drawDiffFig invalid svg');
          }
          var best = D.bestAtomElimination(st.options, p.ansFig);
          if (!best || best.elim < 1) fail(m.id + ' bestAtomElimination failed');
        } else {
          if (st.options.length !== 4) fail(m.id + ' stage ' + si + ' options != 4');
        }
      });
    }
  });
});

// Weryfikacja Mieszanki EXTREME
var mixSeen = {};
for (var mi = 0; mi < 200; mi++) {
  var mp = D.genMix(8);
  if (!mp.hideCategory) fail('mix puzzle missing hideCategory');
  if (mp.stages[mp.stages.length - 1].options.length !== 8) fail('mix final options != 8');
  mixSeen[mp.kind] = (mixSeen[mp.kind] || 0) + 1;
}
if (Object.keys(mixSeen).length < 5) fail('mix distribution too narrow: ' + JSON.stringify(mixSeen));

// Niezależne testy matematyki transformacji i reguł
var v = [1, 0, 0, 0, 0, 0, 0, 0, 0];
if (D.GT.rotCW(v).indexOf(1) !== 2) fail('rotCW(TL) != TR(2)');
if (D.GT.rotCCW(v).indexOf(1) !== 6) fail('rotCCW(TL) != BL(6)');
if (D.GT.flipH(v).indexOf(1) !== 2) fail('flipH(TL) != TR(2)');
if (D.GT.flipV(v).indexOf(1) !== 6) fail('flipV(TL) != BL(6)');
if (D.GT.rot180(v).indexOf(1) !== 8) fail('rot180(TL) != BR(8)');
var w = [1, 0, 0, 0, 0, 0, 0, 0];
if (D.rotW(w, 2).indexOf(1) !== 2) fail('rotW(+2) 12:00 -> 3:00');
if (D.rotW(w, -2).indexOf(1) !== 6) fail('rotW(-2) 12:00 -> 9:00');
if (D.RULES.SET.fn(1, 1) !== 1 || D.RULES.SET.fn(0, 2) !== 1) fail('SET rule broken');
if (D.RULES.ADD.fn(2, 2) !== 1 || D.RULES.SUB.fn(0, 1) !== 2) fail('Mod 3 rule broken');
for (var idx = 0; idx < 9; idx++) {
  var oh = [0, 0, 0, 0, 0, 0, 0, 0, 0]; oh[idx] = 1;
  if (D.GT.rotCCW(D.GT.rotCW(oh)).indexOf(1) !== idx) fail('rotCCW(rotCW) != id at ' + idx);
}

var elapsed = Date.now() - tStart;
if (failures) {
  console.error('DRILL FAILED: ' + failures + ' error(s) in ' + elapsed + 'ms');
  process.exit(1);
}
if (elapsed > 5000) {
  console.error('DRILL TOO SLOW: ' + elapsed + 'ms (> 5000ms)');
  process.exit(1);
}
console.log('DRILL VERIFIED: ' + (2 * N * D.MODULES.length + 200) + ' puzzles (8 & 6 opt + mix) validated in ' + elapsed + 'ms');
