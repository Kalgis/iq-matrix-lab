'use strict';

// Test generatorów Warsztatu Naprawczego: niezmienniki dla tysięcy zadań.
var D = require('./drill.js');
var failures = 0;
function fail(msg) { failures++; if (failures < 20) console.error('FAIL: ' + msg); }

var N = 1500;
D.MODULES.forEach(function (m) {
  for (var n = 0; n < N; n++) {
    var p;
    try { p = m.gen(); } catch (e) { fail(m.id + ' gen threw: ' + e.message); continue; }
    if (p.kind !== m.id) fail(m.id + ' kind mismatch ' + p.kind);
    if (!p.frames || p.frames.length !== 4) fail(m.id + ' frames != 4');
    if (!p.stages || !p.stages.length) fail(m.id + ' no stages');
    p.stages.forEach(function (st, si) {
      var correct = st.options.filter(function (o) { return o.correct; }).length;
      if (correct !== 1) fail(m.id + ' stage ' + si + ' correct count ' + correct);
      var keys = {};
      st.options.forEach(function (o) {
        var k = o.fig ? (o.fig.t + o.fig.v.join('')) : o.text;
        if (keys[k]) fail(m.id + ' stage ' + si + ' duplicate option');
        keys[k] = 1;
        if (!o.correct && !o.err) fail(m.id + ' wrong option w/o err');
        if (o.fig) {
          var svg = D.drawFig(o.fig, { size: 60 });
          if (svg.indexOf('<svg') !== 0 || svg.indexOf('</svg>') < 0) fail('bad svg');
        }
      });
      var want = st.type === 'text' ? 3 : (st.options.length === 4 || st.options.length === 6 ? st.options.length : -1);
      if (want < 0 || st.options.length !== want) fail(m.id + ' odd option count ' + st.options.length);
    });
    var finalStage = p.stages[p.stages.length - 1];
    if (finalStage.type !== 'fig') fail(m.id + ' final stage not fig');
    if (finalStage.options.length !== 6) fail(m.id + ' final options != 6');
    if (p.stages.length > 1 && !p.direct) fail(m.id + ' multi-stage w/o direct');
  }
});

// Niezależna weryfikacja matematyki transformacji
var v = [1, 0, 0, 0, 0, 0, 0, 0, 0]; // lewy-górny
var cw = D.GT.rotCW(v).indexOf(1);
if (cw !== 2) fail('rotCW of top-left should be top-right (2), got ' + cw);
if (D.GT.rotCCW(v).indexOf(1) !== 6) fail('rotCCW of top-left should be bottom-left (6)');
if (D.GT.flipH(v).indexOf(1) !== 2) fail('flipH of top-left should be 2');
if (D.GT.flipV(v).indexOf(1) !== 6) fail('flipV of top-left should be 6');
if (D.GT.rot180(v).indexOf(1) !== 8) fail('rot180 of top-left should be 8');
var w = [1, 0, 0, 0, 0, 0, 0, 0];
if (D.rotW(w, 2).indexOf(1) !== 2) fail('wheel +2 should move 12:00 -> 3:00');
if (D.rotW(w, -2).indexOf(1) !== 6) fail('wheel -2 should move 12:00 -> 9:00');
for (var i = 0; i < 9; i++) {
  var oh = [0, 0, 0, 0, 0, 0, 0, 0, 0]; oh[i] = 1;
  var back = D.GT.rotCCW(D.GT.rotCW(oh));
  if (back.indexOf(1) !== i) fail('rotCCW(rotCW) not identity at ' + i);
}

if (failures) { console.error('DRILL FAILED: ' + failures); process.exit(1); }
console.log('DRILL VERIFIED: ' + D.MODULES.length + ' modules x ' + N + ' puzzles; 1 correct option/stage, unique options, valid SVG, transforms OK');
