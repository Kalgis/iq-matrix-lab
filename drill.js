(function (globalScope) {
  'use strict';

  // =====================================================================
  // Warsztat Naprawczy v2 — pełne matryce 3×3 (dedukcja z W1 i W2),
  // progresywne podpowiedzi na żądanie, analiza "Co się stało?" + Diff.
  // Czysta logika (generatory) działa też w Node do weryfikacji.
  // =====================================================================

  var THEME_KEY = 'mensa_prep_trainer_theme_v1';
  var LOG_KEY = 'mensa_drill_log_v2';
  var CFG_KEY = 'mensa_drill_cfg_v1';

  var INK = '#0f172a';
  var AMBER = '#d97706';
  var BLUE = '#0284c7';
  var RED = '#dc2626';
  var GREEN = '#16a34a';
  var MUTED = '#64748b';

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    var out = a.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = rnd(i + 1);
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function bitsV(n, len) {
    var v = new Array(len);
    for (var i = 0; i < len; i++) v[i] = 0;
    var c = 0;
    while (c < n) { var k = rnd(len); if (!v[k]) { v[k] = 1; c++; } }
    return v;
  }
  function oneHot(i, len) {
    var v = new Array(len);
    for (var j = 0; j < len; j++) v[j] = j === i ? 1 : 0;
    return v;
  }
  function F(t, v) { return { t: t, v: v }; }
  function figKey(f) { return f.t + ':' + f.v.join(''); }
  function arrEq(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var GRID_COORDS = [
    'lewy-górny (1,1)', 'góra-środek (1,2)', 'prawy-górny (1,3)',
    'lewy-środek (2,1)', 'środek (2,2)', 'prawy-środek (2,3)',
    'lewy-dolny (3,1)', 'dół-środek (3,2)', 'prawy-dolny (3,3)'
  ];
  var SPOKE_COORDS = [
    '12:00 (0°)', '1:30 (45°)', '3:00 (90°)', '4:30 (135°)',
    '6:00 (180°)', '7:30 (225°)', '9:00 (270°)', '10:30 (315°)'
  ];
  var TRI_COORDS = [
    'lewy-górny (1)', 'prawy-górny (2)', 'lewy-dolny (3)', 'prawy-dolny (4)'
  ];
  function coordLabel(type, idx) {
    if (idx === null || idx === undefined || idx < 0) return 'wybrany element';
    if (type === 'w') return SPOKE_COORDS[idx] || ('szprycha ' + idx);
    if (type === 's') return TRI_COORDS[idx] || ('pole ' + (idx + 1));
    return GRID_COORDS[idx] || ('pole ' + (idx + 1));
  }

  // ---------- transformacje ----------
  var GT = {
    id: function (v) { return v.slice(); },
    rotCW: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[c * 3 + (2 - r)] = v[r * 3 + c]; return o; },
    rotCCW: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[(2 - c) * 3 + r] = v[r * 3 + c]; return o; },
    rot180: function (v) { return v.slice().reverse(); },
    flipH: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[r * 3 + (2 - c)] = v[r * 3 + c]; return o; },
    flipV: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[(2 - r) * 3 + c] = v[r * 3 + c]; return o; }
  };

  var TF_SHORT = {
    id: 'bez zmian',
    rotCW: '↻ 90°',
    rotCCW: '↺ 90°',
    rot180: '180°',
    flipH: 'lustro L↔P',
    flipV: 'lustro G↔D'
  };
  var TF_DESC = {
    id: 'bez zmian',
    rotCW: 'obrót ↻ 90° (w prawo)',
    rotCCW: 'obrót ↺ 90° (w lewo)',
    rot180: 'obrót 180°',
    flipH: 'odbicie lustrzane L↔P (pionowa oś)',
    flipV: 'odbicie lustrzane G↔D (pozioma oś)'
  };

  function rotW(v, k) {
    var o = new Array(8);
    for (var i = 0; i < 8; i++) o[(((i + k) % 8) + 8) % 8] = v[i];
    return o;
  }
  function rotWLabel(k) {
    if (k === 0) return 'bez zmian';
    if (k === 2) return '↻ 90°';
    if (k === -2) return '↺ 90°';
    if (k === 4) return '180°';
    return (k > 0 ? '↻ ' : '↺ ') + (Math.abs(k) * 45) + '°';
  }
  function applyOp(op, x, y) {
    var o = new Array(x.length);
    for (var i = 0; i < x.length; i++) {
      o[i] = op === 'xor' ? (x[i] ^ y[i]) : (op === 'and' ? (x[i] & y[i]) : (x[i] | y[i]));
    }
    return o;
  }

  var OPN = { xor: 'XOR', and: 'AND', or: 'OR' };
  var OPS = { xor: '⊕', and: '∧', or: '∨' };
  var OP_DESC = {
    xor: 'XOR (wspólne pola znikają)',
    and: 'AND (zostają tylko wspólne pola)',
    or: 'OR (suma wszystkich pól)'
  };

  // ---------- opcje odpowiedzi ----------
  function mutateFig(f) {
    var v = f.v.slice();
    var i = rnd(v.length);
    if (f.t === 's') v[i] = (v[i] + 1 + rnd(2)) % 3;
    else v[i] = v[i] ? 0 : 1;
    return F(f.t, v);
  }

  function buildOptions(ansFig, cands, total) {
    var seen = {};
    seen[figKey(ansFig)] = 1;
    var opts = [{ fig: ansFig, correct: true, err: null }];
    var trap = 0;
    var shuf = shuffle(cands);
    for (var i = 0; i < shuf.length && opts.length < total; i++) {
      var c = shuf[i];
      var k = figKey(c[0]);
      if (seen[k]) continue;
      seen[k] = 1;
      opts.push({ fig: c[0], correct: false, err: c[1] });
      trap++;
    }
    var guard = 0;
    while (opts.length < total && guard++ < 400) {
      var m = mutateFig(ansFig);
      if (m.t !== 's' && sum(m.v) < 1) continue;
      var k2 = figKey(m);
      if (seen[k2]) continue;
      seen[k2] = 1;
      opts.push({ fig: m, correct: false, err: 'Błąd pojedynczego elementu / nieuwaga przy składaniu' });
    }
    return { opts: shuffle(opts), trap: trap };
  }

  function buildTextOptions(correctObj, distractorObjs, total) {
    var seen = {};
    seen[correctObj.text] = 1;
    var list = [{ text: correctObj.text, correct: true, err: null }];
    var shuf = shuffle(distractorObjs);
    for (var i = 0; i < shuf.length && list.length < total; i++) {
      var d = shuf[i];
      if (seen[d.text]) continue;
      seen[d.text] = 1;
      list.push({ text: d.text, correct: false, err: d.err });
    }
    return shuffle(list);
  }

  function trCands(A, chosen) {
    var out = [];
    var chosenRot = chosen.indexOf('rot') === 0;
    ['rotCW', 'rotCCW', 'rot180', 'flipH', 'flipV'].forEach(function (n) {
      if (n === chosen) return;
      var nRot = n.indexOf('rot') === 0;
      var err = chosenRot && nRot ? 'Zły kierunek lub kąt obrotu' :
                (!chosenRot && !nRot ? 'Zła oś odbicia lustrzanego' :
                (chosenRot ? 'Lustro zamiast obrotu' : 'Obrót zamiast lustra'));
      out.push([F('g', GT[n](A)), err]);
    });
    out.push([F('g', A.slice()), 'Brak przekształcenia']);
    return out;
  }

  function bestAtomElimination(options, ansFig) {
    var distractors = [];
    for (var i = 0; i < options.length; i++) if (!options[i].correct) distractors.push(options[i]);
    if (!distractors.length) return null;
    var bestIdx = 0;
    var bestCount = -1;
    var len = ansFig.v.length;
    for (var idx = 0; idx < len; idx++) {
      var elim = 0;
      for (var d = 0; d < distractors.length; d++) {
        if (distractors[d].fig.v[idx] !== ansFig.v[idx]) elim++;
      }
      if (elim > bestCount) { bestCount = elim; bestIdx = idx; }
    }
    return {
      idx: bestIdx,
      name: coordLabel(ansFig.t, bestIdx),
      elim: bestCount,
      totalDistractors: distractors.length
    };
  }

  // ---------- elementy pomocnicze do klatek i podpowiedzi ----------
  function IT(f, l, tk, hi, tk2) { return { f: f, l: l, tk: tk, hi: hi, tk2: tk2 }; }
  function SEP(t) { return { sep: t }; }
  var BR = { br: true };
  var QF = { t: 'q', v: [] };

  function cancelHi(x, y) {
    var h = {};
    for (var i = 0; i < x.length; i++) if (x[i] && y[i]) h[i] = 'cancel';
    return h;
  }

  function pickTrackedBit(a, transformed, finalC) {
    // Preferuj bit w `a`, którego obraz w `transformed` jest widoczny także w `finalC`
    for (var i = 0; i < a.length; i++) {
      if (a[i] && transformed[i] === undefined) continue;
      if (a[i]) return i;
    }
    return a.indexOf(1);
  }

  function pickGridTrackedBit(A, tfn, C) {
    var first = -1;
    for (var i = 0; i < 9; i++) {
      if (!A[i]) continue;
      if (first === -1) first = i;
      var pos = GT[tfn](oneHot(i, 9)).indexOf(1);
      if (C[pos]) return { aIdx: i, tIdx: pos, survives: true };
    }
    var p = first >= 0 ? GT[tfn](oneHot(first, 9)).indexOf(1) : 0;
    return { aIdx: first, tIdx: p, survives: !!C[p] };
  }

  function pickWheelTrackedSpoke(W, k, C) {
    var first = -1;
    for (var i = 0; i < 8; i++) {
      if (!W[i]) continue;
      if (first === -1) first = i;
      var pos = ((i + k) % 8 + 8) % 8;
      if (C[pos]) return { sIdx: i, tIdx: pos, survives: true };
    }
    var p = first >= 0 ? (((first + k) % 8 + 8) % 8) : 0;
    return { sIdx: first, tIdx: p, survives: !!C[p] };
  }

  // =====================================================================
  // REGUŁY PROGRESJI W WIERSZU (rot / mir)
  // =====================================================================
  var SEQ_ROT_RULES = [
    { id: 'CW_CW', label: 'Każdy krok: obrót ↻ 90° (Kol.1 → ↻90° → Kol.2 → ↻90° → Kol.3)', s1: 'rotCW', s2: 'rotCW' },
    { id: 'CCW_CCW', label: 'Każdy krok: obrót ↺ 90° (Kol.1 → ↺90° → Kol.2 → ↺90° → Kol.3)', s1: 'rotCCW', s2: 'rotCCW' },
    { id: 'CW_180', label: 'Kol.1 → ↻ 90° → Kol.2 → 180° → Kol.3', s1: 'rotCW', s2: 'rot180' },
    { id: 'CCW_180', label: 'Kol.1 → ↺ 90° → Kol.2 → 180° → Kol.3', s1: 'rotCCW', s2: 'rot180' }
  ];
  var SEQ_MIR_RULES = [
    { id: 'FH_FV', label: 'Kol.1 → lustro L↔P → Kol.2 → lustro G↔D → Kol.3', s1: 'flipH', s2: 'flipV' },
    { id: 'FV_FH', label: 'Kol.1 → lustro G↔D → Kol.2 → lustro L↔P → Kol.3', s1: 'flipV', s2: 'flipH' },
    { id: 'FH_CW', label: 'Kol.1 → lustro L↔P → Kol.2 → obrót ↻ 90° → Kol.3', s1: 'flipH', s2: 'rotCW' },
    { id: 'FV_CCW', label: 'Kol.1 → lustro G↔D → Kol.2 → obrót ↺ 90° → Kol.3', s1: 'flipV', s2: 'rotCCW' }
  ];
  var ALL_SEQ_RULES = SEQ_ROT_RULES.concat(SEQ_MIR_RULES);

  function evalSeqRule(rule, A) {
    var B = GT[rule.s1](A);
    var C = GT[rule.s2](B);
    return [A, B, C];
  }

  // =====================================================================
  // GENERATOR 1 & 2: ROTACJA / LUSTRO W MATRYCY 3×3
  // =====================================================================
  function genSeqMatrix(isMirror, optionCount) {
    var pool = isMirror ? SEQ_MIR_RULES : SEQ_ROT_RULES;
    var optN = optionCount || 8;
    for (var tries = 0; tries < 600; tries++) {
      var rule = pick(pool);
      var A1 = bitsV(4, 9), A2 = bitsV(4, 9), A3 = bitsV(4, 9);
      var r1 = evalSeqRule(rule, A1);
      var r2 = evalSeqRule(rule, A2);
      var r3 = evalSeqRule(rule, A3);

      // Kolumny muszą się różnić od siebie w każdym wierszu
      if (arrEq(r1[0], r1[1]) || arrEq(r1[1], r1[2]) || arrEq(r3[1], r3[2])) continue;

      // Sprawdź jednoznaczność reguły na podstawie W1 i W2 względem WSZYSTKICH 8 reguł rot/mir
      var ambiguous = false;
      for (var ri = 0; ri < ALL_SEQ_RULES.length; ri++) {
        var other = ALL_SEQ_RULES[ri];
        if (other.id === rule.id) continue;
        var o1 = evalSeqRule(other, A1);
        var o2 = evalSeqRule(other, A2);
        if (arrEq(o1[1], r1[1]) && arrEq(o1[2], r1[2]) && arrEq(o2[1], r2[1]) && arrEq(o2[2], r2[2])) {
          ambiguous = true; break;
        }
      }
      if (ambiguous) continue;

      // Dystraktory dla C3
      var cands = [];
      ['rotCW', 'rotCCW', 'rot180', 'flipH', 'flipV', 'id'].forEach(function (tf) {
        if (tf === rule.s2) return;
        var v = GT[tf](r3[1]);
        var msg = tf === 'id' ? 'Skopiowano B3 bez drugiego kroku' :
                  'Błędny krok B3 → C3 (' + TF_SHORT[tf] + ' zamiast ' + TF_SHORT[rule.s2] + ')';
        cands.push([F('g', v), msg]);
      });
      cands.push([F('g', GT[rule.s1](r3[0])), 'Zastosowano tylko krok 1 od A3']);

      var fin = buildOptions(F('g', r3[2]), cands, optN);
      if (fin.trap < 4) continue;

      // Atom śledzony w W1, W2, W3
      var tk1_a = A1.indexOf(1);
      var tk1_b = GT[rule.s1](oneHot(tk1_a, 9)).indexOf(1);
      var tk1_c = GT[rule.s2](oneHot(tk1_b, 9)).indexOf(1);

      var tk2_a = A2.indexOf(1);
      var tk2_b = GT[rule.s1](oneHot(tk2_a, 9)).indexOf(1);
      var tk2_c = GT[rule.s2](oneHot(tk2_b, 9)).indexOf(1);

      var tk3_a = A3.indexOf(1);
      var tk3_b = GT[rule.s1](oneHot(tk3_a, 9)).indexOf(1);
      var tk3_c = GT[rule.s2](oneHot(tk3_b, 9)).indexOf(1);

      var rows = [
        [F('g', r1[0]), F('g', r1[1]), F('g', r1[2])],
        [F('g', r2[0]), F('g', r2[1]), F('g', r2[2])],
        [F('g', r3[0]), F('g', r3[1]), F('g', r3[2])]
      ];
      var rowTracks = [
        [{ tk: tk1_a }, { tk: tk1_b }, { tk: tk1_c }],
        [{ tk: tk2_a }, { tk: tk2_b }, { tk: tk2_c }],
        [{ tk: tk3_a }, { tk: tk3_b }, { tk: null }]
      ];

      var ruleText = 'W każdym wierszu: ' + rule.label + '.';
      var deduction = [
        'Wiersz 1: śledź pomarańczowy atom w A1 (' + coordLabel('g', tk1_a) + ') → w B1 jest w ' + coordLabel('g', tk1_b) + ' (' + TF_SHORT[rule.s1] + '), a w C1 ląduje w ' + coordLabel('g', tk1_c) + ' (' + TF_SHORT[rule.s2] + ').',
        'Wiersz 2 potwierdza dokładnie tę samą kolejność kroków (' + TF_SHORT[rule.s1] + ', potem ' + TF_SHORT[rule.s2] + ') i wyklucza pozostałe możliwości.',
        'Wiersz 3: wystarczy przenieść 1–2 atomy z B3 przez ' + TF_DESC[rule.s2] + ', aby wskazać C3.'
      ];

      var stageRuleOpts = buildTextOptions(
        { text: rule.label },
        pool.concat(isMirror ? SEQ_ROT_RULES.slice(0, 2) : SEQ_MIR_RULES.slice(0, 2)).filter(function (x) { return x.id !== rule.id; }).map(function (x) {
          return { text: x.label, err: 'Nie pasuje jednocześnie do Wiersza 1 i Wiersza 2' };
        }),
        4
      );

      return {
        kind: isMirror ? 'mir' : 'rot',
        rows: rows,
        rowTracks: rowTracks,
        ansFig: F('g', r3[2]),
        hints: {
          atomText: 'W1: śledź pomarańczowy klocek z A1 (' + coordLabel('g', tk1_a) + '). Zobacz jak przeskakuje do B1 (' + coordLabel('g', tk1_b) + ') i C1 (' + coordLabel('g', tk1_c) + '), potem sprawdź W2.',
          ruleText: ruleText,
          intermediateItems: [
            IT(F('g', r3[0]), 'A3', tk3_a),
            SEP(TF_SHORT[rule.s1] + ' →'),
            IT(F('g', r3[1]), 'B3', tk3_b),
            SEP(TF_SHORT[rule.s2] + ' →'),
            IT(QF, 'C3 = ?')
          ]
        },
        deduction: deduction,
        stages: [
          { title: 'Krok 1 — wywnioskuj regułę wiersza z W1 i W2', options: stageRuleOpts, type: 'text' },
          { title: 'Krok 2 — wybierz brakujący element C3 (?)', options: fin.opts, type: 'fig', finalStage: true }
        ],
        directTitle: 'Wywnioskuj regułę z W1 i W2 i wybierz brakujące C3 (?)',
        frames: [
          { items: [IT(F('g', r1[0]), 'A1', tk1_a), SEP('→'), IT(F('g', r1[1]), 'B1', tk1_b), SEP('→'), IT(F('g', r1[2]), 'C1', tk1_c)], cap: 'Dedukcja z W1: atom skacze ' + TF_SHORT[rule.s1] + ', a następnie ' + TF_SHORT[rule.s2] + ' (potwierdzone w W2).' },
          { items: [IT(F('g', r3[0]), 'A3', tk3_a), SEP(TF_SHORT[rule.s1] + ' →'), IT(F('g', r3[1]), 'B3', tk3_b)], cap: 'Wiersz 3: A3 przechodzi w B3 przez ' + TF_DESC[rule.s1] + '.' },
          { items: [IT(F('g', r3[1]), 'B3', tk3_b), SEP(TF_SHORT[rule.s2] + ' →'), IT(F('g', r3[2]), 'C3', tk3_c)], cap: 'Krok końcowy: stosujemy ' + TF_DESC[rule.s2] + ' na B3 — pomarańczowy atom wpada w ' + coordLabel('g', tk3_c) + '.' },
          { items: [IT(F('g', r3[0]), 'A3'), SEP('→'), IT(F('g', r3[1]), 'B3'), SEP('→'), IT(F('g', r3[2]), 'C3'), SEP('✓')], cap: 'Gotowy Wiersz 3. Sprawdź na teście 1–2 atomy z B3 — odrzucisz niemal wszystkie opcje.' }
        ]
      };
    }
    throw new Error('genSeqMatrix failed');
  }

  // =====================================================================
  // GENERATOR 3: NAKŁADANIE LOGICZNE (XOR / OR / AND) W 3×3
  // =====================================================================
  var ALL_TFS = ['id', 'rotCW', 'rotCCW', 'rot180', 'flipH', 'flipV'];
  var ALL_OPS = ['xor', 'or', 'and'];

  function evalCombo(target, tfn, op, A, B) {
    var x = target === 'A' ? GT[tfn](A) : A;
    var y = target === 'B' ? GT[tfn](B) : B;
    return applyOp(op, x, y);
  }

  function genXorMatrix(optionCount) {
    var optN = optionCount || 8;
    for (var tries = 0; tries < 500; tries++) {
      var op = pick(ALL_OPS);
      var cnt = op === 'and' ? 5 : 4;
      var A1 = bitsV(cnt, 9), B1 = bitsV(cnt, 9);
      var A2 = bitsV(cnt, 9), B2 = bitsV(cnt, 9);
      var A3 = bitsV(cnt, 9), B3 = bitsV(cnt, 9);
      var C1 = applyOp(op, A1, B1);
      var C2 = applyOp(op, A2, B2);
      var C3 = applyOp(op, A3, B3);
      if (sum(C1) < 1 || sum(C2) < 1 || sum(C3) < 2 || sum(C3) > 7) continue;

      // Musi się jednoznacznie odróżniać od innych op oraz od transformacji przed łączeniem
      var amb = false;
      for (var oi = 0; oi < ALL_OPS.length && !amb; oi++) {
        var op2 = ALL_OPS[oi];
        if (op2 !== op && arrEq(applyOp(op2, A1, B1), C1) && arrEq(applyOp(op2, A2, B2), C2)) amb = true;
      }
      if (!amb) {
        var checkTfs = ['rotCW', 'rotCCW', 'flipH', 'flipV'];
        for (var ti = 0; ti < checkTfs.length && !amb; ti++) {
          if (arrEq(evalCombo('A', checkTfs[ti], op, A1, B1), C1) && arrEq(evalCombo('A', checkTfs[ti], op, A2, B2), C2)) amb = true;
          if (arrEq(evalCombo('B', checkTfs[ti], op, A1, B1), C1) && arrEq(evalCombo('B', checkTfs[ti], op, A2, B2), C2)) amb = true;
        }
      }
      if (amb) continue;

      var cands = [];
      ALL_OPS.forEach(function (o2) {
        if (o2 !== op) cands.push([F('g', applyOp(o2, A3, B3)), 'Zła operacja: ' + OPN[o2] + ' zamiast ' + OPN[op]]);
      });
      cands.push([F('g', applyOp(op, GT.rotCW(A3), B3)), 'Niepotrzebnie obrócono A3']);
      cands.push([F('g', applyOp(op, GT.flipH(A3), B3)), 'Niepotrzebnie odbito A3 w lustrze']);
      cands.push([F('g', A3.slice()), 'Skopiowano A3 zamiast złożyć']);
      cands.push([F('g', B3.slice()), 'Skopiowano B3 zamiast złożyć']);
      var fin = buildOptions(F('g', C3), cands, optN);
      if (fin.trap < 4) continue;

      // Pole testowe w W1, W2, W3
      var tk1 = 0, tk2 = 0, tk3 = 0;
      for (var i = 0; i < 9; i++) {
        if (op === 'xor' && A1[i] && B1[i]) { tk1 = i; break; }
        if (op === 'and' && A1[i] && B1[i]) { tk1 = i; break; }
        if (op === 'or' && (A1[i] || B1[i])) { tk1 = i; break; }
      }
      for (i = 0; i < 9; i++) { if (A2[i] && B2[i]) { tk2 = i; break; } }
      for (i = 0; i < 9; i++) { if (A3[i] && B3[i]) { tk3 = i; break; } }

      var ovHi = op === 'xor' ? cancelHi(A3, B3) : null;
      var ruleText = 'Bez obrotów: Kol.3 = Kol.1 ' + OPS[op] + ' Kol.2 — ' + OP_DESC[op] + '.';
      var otherOps = ALL_OPS.filter(function (ox) { return ox !== op; });
      var stageRuleOpts = buildTextOptions(
        { text: 'Kol.3 = Kol.1 ' + OPS[op] + ' Kol.2 (' + OPN[op] + ', bez obrotu)' },
        [
          { text: 'Kol.3 = Kol.1 ' + OPS[otherOps[0]] + ' Kol.2 (' + OPN[otherOps[0]] + ')', err: 'Zła operacja logiczna w W1/W2' },
          { text: 'Kol.3 = Kol.1 ' + OPS[otherOps[1]] + ' Kol.2 (' + OPN[otherOps[1]] + ')', err: 'Zła operacja logiczna w W1/W2' },
          { text: 'Obrót A o ↻ 90°, potem ' + OPN[op] + ' z B', err: 'W1 i W2 nie wykonują żadnego obrotu' }
        ],
        4
      );

      return {
        kind: 'xor',
        rows: [[F('g', A1), F('g', B1), F('g', C1)], [F('g', A2), F('g', B2), F('g', C2)], [F('g', A3), F('g', B3), F('g', C3)]],
        rowTracks: [[{ tk: tk1 }, { tk: tk1 }, { tk: tk1 }], [{ tk: tk2 }, { tk: tk2 }, { tk: tk2 }], [{ tk: tk3 }, { tk: tk3 }, { tk: null }]],
        ansFig: F('g', C3),
        hints: {
          atomText: 'Spójrz na pomarańczowe pole (' + coordLabel('g', tk1) + ' w W1): jeśli świeci w A i B naraz — przy XOR znika, przy OR i AND zostaje.',
          ruleText: ruleText,
          intermediateItems: [IT(F('g', A3), 'A3', tk3), SEP(OPS[op]), IT(F('g', B3), 'B3', tk3), SEP('='), IT(QF, 'C3')]
        },
        deduction: [
          'Wiersz 1: porównaj to samo pole w A1, B1 i C1 (' + coordLabel('g', tk1) + '). Wspólny klocek w ' + (op === 'xor' ? 'C1 zniknął → XOR' : (op === 'and' ? 'C1 został, a pojedyncze zniknęły → AND' : 'C1 został razem z pojedynczymi → OR')) + '.',
          'Wiersz 2 potwierdza ' + OPN[op] + ' bez żadnych obrotów ani odbić.',
          'Wiersz 3: sprawdź 2–3 kluczowe pola A3 i B3 metodą ' + OPN[op] + '.'
        ],
        stages: [
          { title: 'Krok 1 — jaka operacja łączy Kol.1 i Kol.2 w W1 i W2?', options: stageRuleOpts, type: 'text' },
          { title: 'Krok 2 — wybierz wynik C3 (?)', options: fin.opts, type: 'fig', finalStage: true }
        ],
        directTitle: 'Odkryj regułę z W1 i W2 i znajdź brakujące C3 (?)',
        frames: [
          { items: [IT(F('g', A1), 'A1', tk1), SEP(OPS[op] + '?'), IT(F('g', B1), 'B1', tk1), SEP('='), IT(F('g', C1), 'C1', tk1)], cap: 'Test 1 pola w W1: porównaj A1 i B1 z C1 — rozpoznasz ' + OPN[op] + ' bez obrotu.' },
          { items: [IT(F('g', A3), 'A3', tk3), SEP(OPS[op]), IT(F('g', B3), 'B3', tk3)], cap: 'Wiersz 3: stosujemy dokładnie tę samą regułę ' + OP_DESC[op] + '.' },
          { items: [IT(F('g', A3), 'A3'), SEP(OPS[op]), IT(F('g', B3), 'B3'), SEP('='), IT(F('g', C3), 'C3', null, ovHi)], cap: op === 'xor' ? 'Czerwone × to wspólne pola A3 i B3 — w XOR znikają.' : OP_DESC[op] + '.' },
          { items: [IT(F('g', A3), 'A3'), SEP(OPS[op]), IT(F('g', B3), 'B3'), SEP('='), IT(F('g', C3), 'C3'), SEP('✓')], cap: 'Gotowy wynik C3.' }
        ]
      };
    }
    throw new Error('genXorMatrix failed');
  }

  // =====================================================================
  // GENERATOR 4 & 5: OBRÓT / LUSTRO + ŁĄCZENIE W MATRYCY 3×3
  // =====================================================================
  function genGridComboMatrix(isMirror, optionCount) {
    var optN = optionCount || 8;
    var tfs = isMirror ? ['flipH', 'flipV'] : ['rotCW', 'rotCW', 'rotCCW', 'rotCCW', 'rot180'];
    var ops = isMirror ? ['xor', 'xor', 'and', 'or'] : ['xor', 'xor', 'xor', 'or'];

    for (var tries = 0; tries < 900; tries++) {
      var target = rnd(10) < 7 ? 'A' : 'B';
      var tfn = pick(tfs);
      var op = pick(ops);
      var cnt = op === 'and' ? 5 : 4;

      var A1 = bitsV(cnt, 9), B1 = bitsV(cnt, 9);
      var A2 = bitsV(cnt, 9), B2 = bitsV(cnt, 9);
      var A3 = bitsV(cnt, 9), B3 = bitsV(cnt, 9);

      var C1 = evalCombo(target, tfn, op, A1, B1);
      var C2 = evalCombo(target, tfn, op, A2, B2);
      var T3 = GT[tfn](target === 'A' ? A3 : B3);
      var other3 = target === 'A' ? B3 : A3;
      if (arrEq(T3, target === 'A' ? A3 : B3)) continue;
      var C3 = applyOp(op, target === 'A' ? T3 : A3, target === 'B' ? T3 : B3);

      if (sum(C1) < 2 || sum(C2) < 2 || sum(C3) < 2 || sum(C3) > 7) continue;
      if (op === 'xor') {
        var hasOv = false;
        for (var i = 0; i < 9; i++) if (T3[i] && other3[i]) { hasOv = true; break; }
        if (!hasOv) continue;
      }

      // Pełna weryfikacja jednoznaczności na W1 i W2 względem WSZYSTKICH 33 reguł (id + A/B × 5 tfs × 3 ops)
      var amb = false;
      for (var oi = 0; oi < ALL_OPS.length && !amb; oi++) {
        var o2 = ALL_OPS[oi];
        if (arrEq(applyOp(o2, A1, B1), C1) && arrEq(applyOp(o2, A2, B2), C2)) { amb = true; break; }
        for (var ti = 1; ti < ALL_TFS.length; ti++) {
          var tf2 = ALL_TFS[ti];
          var tgs = ['A', 'B'];
          for (var gi = 0; gi < 2; gi++) {
            var tg2 = tgs[gi];
            if (tg2 === target && tf2 === tfn && o2 === op) continue;
            if (arrEq(evalCombo(tg2, tf2, o2, A1, B1), C1) && arrEq(evalCombo(tg2, tf2, o2, A2, B2), C2)) {
              amb = true; break;
            }
          }
          if (amb) break;
        }
      }
      if (amb) continue;

      var otherTf = isMirror ? (tfn === 'flipH' ? 'flipV' : 'flipH') : (tfn === 'rotCW' ? 'rotCCW' : (tfn === 'rotCCW' ? 'rotCW' : 'rotCW'));
      var otherTg = target === 'A' ? 'B' : 'A';
      var cands = [
        [F('g', applyOp(op, A3, B3)), 'Pominięto krok 1 — zwykłe ' + OPN[op] + ' bez przekształcenia ' + target],
        [F('g', evalCombo(target, otherTf, op, A3, B3)), isMirror ? 'Zła oś odbicia lustrzanego' : 'Obrót w złą stronę / zły kąt (' + TF_SHORT[otherTf] + ' zamiast ' + TF_SHORT[tfn] + ')'],
        [F('g', evalCombo(otherTg, tfn, op, A3, B3)), 'Przekształcono ' + otherTg + ' zamiast ' + target],
        [F('g', applyOp(op, GT[tfn](A3), GT[tfn](B3))), 'Przekształcono oba elementy A i B (a miało tylko ' + target + ')']
      ];
      ALL_OPS.forEach(function (ox) {
        if (ox !== op) cands.push([F('g', evalCombo(target, tfn, ox, A3, B3)), 'Zła operacja logiczna: ' + OPN[ox] + ' zamiast ' + OPN[op]]);
      });
      if (!isMirror && tfn !== 'rot180') cands.push([F('g', evalCombo(target, 'rot180', op, A3, B3)), 'Obrót o 180° zamiast 90°']);
      if (isMirror) cands.push([F('g', evalCombo(target, 'rot180', op, A3, B3)), 'Pomylono odbicie lustrzane z obrotem 180°']);

      var fin = buildOptions(F('g', C3), cands, optN);
      if (fin.trap < 5) continue;

      // Atom śledzony w A/B i gdzie trafia po T
      var src1 = target === 'A' ? A1 : B1;
      var src2 = target === 'A' ? A2 : B2;
      var src3 = target === 'A' ? A3 : B3;
      var tr1 = pickGridTrackedBit(src1, tfn, C1);
      var tr2 = pickGridTrackedBit(src2, tfn, C2);
      var tr3 = pickGridTrackedBit(src3, tfn, C3);

      var rows = [
        [F('g', A1), F('g', B1), F('g', C1)],
        [F('g', A2), F('g', B2), F('g', C2)],
        [F('g', A3), F('g', B3), F('g', C3)]
      ];
      var rowTracks = [
        [target === 'A' ? { tk: tr1.aIdx } : {}, target === 'B' ? { tk: tr1.aIdx } : {}, tr1.survives ? { tk: tr1.tIdx } : {}],
        [target === 'A' ? { tk: tr2.aIdx } : {}, target === 'B' ? { tk: tr2.aIdx } : {}, tr2.survives ? { tk: tr2.tIdx } : {}],
        [target === 'A' ? { tk: tr3.aIdx } : {}, target === 'B' ? { tk: tr3.aIdx } : {}, {}]
      ];

      var ruleSummary = target + ': ' + TF_SHORT[tfn] + ', ' + otherTg + ': bez zmian → ' + OPN[op];
      var ruleText = 'W każdym wierszu: element ' + target + ' przechodzi ' + TF_DESC[tfn] + ', ' + otherTg + ' zostaje bez zmian, a potem łączymy przez ' + OP_DESC[op] + '.';

      var T1 = GT[tfn](src1), T2 = GT[tfn](src2);
      var ovHi = op === 'xor' ? cancelHi(target === 'A' ? T3 : A3, target === 'B' ? T3 : B3) : null;
      var src3_it = IT(F('g', src3), target + '3', tr3.aIdx);
      var T3_it = IT(F('g', T3), 'T(' + target + '3)', tr3.tIdx);
      var other3_it = IT(F('g', other3), otherTg + '3');

      var stage1Opts = buildTextOptions(
        { text: ruleSummary },
        [
          { text: target + ': ' + TF_SHORT[otherTf] + ', ' + otherTg + ': bez zmian → ' + OPN[op], err: 'Zły kierunek lub oś przekształcenia — sprawdź W1 i W2' },
          { text: otherTg + ': ' + TF_SHORT[tfn] + ', ' + target + ': bez zmian → ' + OPN[op], err: 'Przekształca się ' + target + ', a nie ' + otherTg },
          { text: target + ': ' + TF_SHORT[tfn] + ', ' + otherTg + ': bez zmian → ' + OPN[op === 'xor' ? 'or' : 'xor'], err: 'W1/W2 pokazują operację ' + OPN[op] }
        ],
        4
      );
      var stage2Opts = buildOptions(F('g', T3), trCands(src3, tfn), 4);

      return {
        kind: isMirror ? 'mirxor' : 'rotxor',
        rows: rows,
        rowTracks: rowTracks,
        ansFig: F('g', C3),
        hints: {
          atomText: 'W1: w ' + target + '1 zobacz pomarańczowy klocek (' + coordLabel('g', tr1.aIdx) + '). ' +
            (tr1.survives
              ? 'Po ' + TF_SHORT[tfn] + ' ląduje w C1 na polu ' + coordLabel('g', tr1.tIdx) + ' (w ' + otherTg + '1 tam było pusto) — sprawdź to samo w W2!'
              : 'Po ' + TF_SHORT[tfn] + ' wpada na ' + coordLabel('g', tr1.tIdx) + ', gdzie w ' + otherTg + '1 też jest klocek (w XOR znika)!'),
          ruleText: ruleText,
          intermediateItems: target === 'A'
            ? [src3_it, SEP(TF_SHORT[tfn] + ' →'), T3_it, SEP(OPS[op] + ' ' + OPN[op]), other3_it, SEP('='), IT(QF, 'C3')]
            : [other3_it, SEP(OPS[op] + ' ' + OPN[op]), src3_it, SEP(TF_SHORT[tfn] + ' →'), T3_it, SEP('='), IT(QF, 'C3')]
        },
        deduction: [
          'Krok dedukcji (W1): zwykłe ' + OPN[op] + '(A1, B1) nie daje C1 — sprawdź jeden narożnik (np. ' + coordLabel('g', tr1.aIdx) + ' w ' + target + '1), gdzie pojawia się w C1 (' + coordLabel('g', tr1.tIdx) + ').',
          'Weryfikacja (W2): jedyną regułą pasującą jednocześnie do W1 i W2 jest: ' + ruleSummary + '.',
          'Wiersz 3: najpierw przekształć ' + target + '3 (' + TF_SHORT[tfn] + '), nie dotykaj ' + otherTg + '3, a potem złóż ' + OP_DESC[op] + '.'
        ],
        stages: [
          { title: 'Krok 1 — wywnioskuj z W1 i W2, co się dzieje przed łączeniem', options: stage1Opts, type: 'text' },
          { title: 'Krok 2 — jak wygląda samo ' + target + '3 po: ' + TF_SHORT[tfn] + '? (' + otherTg + '3 bez zmian)', items: [src3_it, SEP(TF_SHORT[tfn] + ' →'), IT(QF, 'T(' + target + '3)'), SEP(' |  ' + otherTg + '3:'), other3_it], options: stage2Opts.opts, type: 'fig' },
          { title: 'Krok 3 — złóż wynik (' + OPN[op] + ') i wybierz C3 (?)', extraItems: [T3_it, SEP(OPS[op] + ' ' + OPN[op]), other3_it, SEP('='), IT(QF, 'C3')], options: fin.opts, type: 'fig', finalStage: true }
        ],
        directTitle: 'Wywnioskuj z W1 i W2 (co się obraca/odbija i jak łączy), a potem znajdź C3 (?)',
        frames: [
          { items: [IT(F('g', A1), 'A1', target === 'A' ? tr1.aIdx : null), SEP(OPS[op]), IT(F('g', B1), 'B1', target === 'B' ? tr1.aIdx : null), SEP('='), IT(F('g', C1), 'C1', tr1.survives ? tr1.tIdx : null)], cap: 'Z W1 i W2 wynika: ' + ruleSummary + '. Pomarańczowy atom z ' + target + '1 zdradza przekształcenie.' },
          { items: [src3_it, SEP(TF_SHORT[tfn] + ' →'), T3_it, SEP(','), other3_it], cap: 'Wiersz 3 — Krok 1: najpierw przekształcamy samo ' + target + '3 (' + TF_DESC[tfn] + '). ' + otherTg + '3 czeka bez zmian.' },
          { items: [target === 'A' ? T3_it : other3_it, SEP(OPS[op]), target === 'B' ? T3_it : other3_it, SEP('='), IT(F('g', C3), 'C3', null, ovHi)], cap: 'Wiersz 3 — Krok 2: łączymy przez ' + OP_DESC[op] + (op === 'xor' ? ' (czerwone × znikają).' : '.') },
          { items: [target === 'A' ? T3_it : other3_it, SEP(OPS[op]), target === 'B' ? T3_it : other3_it, SEP('='), IT(F('g', C3), 'C3'), SEP('✓')], cap: 'Wynik C3. Jeśli pamiętasz o 2 osobnych krokach, unikasz 90% pułapek.' }
        ]
      };
    }
    throw new Error('genGridComboMatrix failed');
  }

  // =====================================================================
  // GENERATOR 6: PODWÓJNY OBRÓT + ŁĄCZENIE W 3×3 (SZPRYCHY)
  // =====================================================================
  var SPOKE_PAIRS = [[2, -2], [-2, 2], [2, 2], [-2, -2], [2, 0], [0, -2]];
  var SPOKE_KS = [-2, 0, 2, 4];

  function genSpokesMatrix(optionCount) {
    var optN = optionCount || 8;
    for (var tries = 0; tries < 900; tries++) {
      var pair = pick(SPOKE_PAIRS);
      var ka = pair[0], kb = pair[1];
      var op = pick(['xor', 'xor', 'or']);
      var A1 = bitsV(3, 8), B1 = bitsV(3, 8);
      var A2 = bitsV(3, 8), B2 = bitsV(3, 8);
      var A3 = bitsV(3, 8), B3 = bitsV(3, 8);

      var TA1 = rotW(A1, ka), TB1 = rotW(B1, kb), C1 = applyOp(op, TA1, TB1);
      var TA2 = rotW(A2, ka), TB2 = rotW(B2, kb), C2 = applyOp(op, TA2, TB2);
      var TA3 = rotW(A3, ka), TB3 = rotW(B3, kb), C3 = applyOp(op, TA3, TB3);

      if (sum(C1) < 2 || sum(C2) < 2 || sum(C3) < 2 || sum(C3) > 6) continue;
      if (op === 'xor') {
        var ov = false;
        for (var i = 0; i < 8; i++) if (TA3[i] && TB3[i]) { ov = true; break; }
        if (!ov) continue;
      }

      // Weryfikacja jednoznaczności względem WSZYSTKICH 32 kombinacji (ka', kb', op')
      var amb = false;
      for (var ai = 0; ai < SPOKE_KS.length && !amb; ai++) {
        for (var bi = 0; bi < SPOKE_KS.length && !amb; bi++) {
          for (var oi = 0; oi < 2; oi++) {
            var ka2 = SPOKE_KS[ai], kb2 = SPOKE_KS[bi], op2 = oi === 0 ? 'or' : 'xor';
            if (ka2 === ka && kb2 === kb && op2 === op) continue;
            if (arrEq(applyOp(op2, rotW(A1, ka2), rotW(B1, kb2)), C1) &&
                arrEq(applyOp(op2, rotW(A2, ka2), rotW(B2, kb2)), C2)) {
              amb = true; break;
            }
          }
        }
      }
      if (amb) continue;

      var opo = op === 'xor' ? 'or' : 'xor';
      var cands = [
        [F('w', applyOp(op, A3, B3)), 'Pominięto obroty A i B (złożono od razu)'],
        [F('w', applyOp(op, rotW(A3, -ka || 4), TB3)), 'Zły kierunek obrotu A (' + rotWLabel(-ka || 4) + ' zamiast ' + rotWLabel(ka) + ')'],
        [F('w', applyOp(op, TA3, rotW(B3, -kb || 4))), 'Zły kierunek obrotu B (' + rotWLabel(-kb || 4) + ' zamiast ' + rotWLabel(kb) + ')'],
        [F('w', applyOp(op, TA3, B3)), kb === 0 ? 'Złożono poprawnie B, ale błąd' : 'Nie obrócono koła B (' + rotWLabel(kb) + ')'],
        [F('w', applyOp(op, A3, TB3)), ka === 0 ? 'Złożono poprawnie A, ale błąd' : 'Nie obrócono koła A (' + rotWLabel(ka) + ')'],
        [F('w', applyOp(opo, TA3, TB3)), 'Zła operacja łączenia: ' + OPN[opo] + ' zamiast ' + OPN[op]],
        [F('w', applyOp(op, rotW(A3, 4), TB3)), 'Obrót A o 180° zamiast ' + rotWLabel(ka)],
        [F('w', applyOp(op, TA3, rotW(B3, 4))), 'Obrót B o 180° zamiast ' + rotWLabel(kb)]
      ];
      var fin = buildOptions(F('w', C3), cands, optN);
      if (fin.trap < 5) continue;

      var trA1 = pickWheelTrackedSpoke(A1, ka, C1);
      var trB1 = pickWheelTrackedSpoke(B1, kb, C1);
      var trA2 = pickWheelTrackedSpoke(A2, ka, C2);
      var trB2 = pickWheelTrackedSpoke(B2, kb, C2);
      var trA3 = pickWheelTrackedSpoke(A3, ka, C3);
      var trB3 = pickWheelTrackedSpoke(B3, kb, C3);

      var rows = [
        [F('w', A1), F('w', B1), F('w', C1)],
        [F('w', A2), F('w', B2), F('w', C2)],
        [F('w', A3), F('w', B3), F('w', C3)]
      ];
      var rowTracks = [
        [{ tk: trA1.sIdx }, { tk2: trB1.sIdx }, { tk: trA1.survives ? trA1.tIdx : null, tk2: trB1.survives ? trB1.tIdx : null }],
        [{ tk: trA2.sIdx }, { tk2: trB2.sIdx }, { tk: trA2.survives ? trA2.tIdx : null, tk2: trB2.survives ? trB2.tIdx : null }],
        [{ tk: trA3.sIdx }, { tk2: trB3.sIdx }, {}]
      ];

      var ruleShort = 'A: ' + rotWLabel(ka) + ', B: ' + rotWLabel(kb) + ' → ' + OPN[op];
      var ruleText = 'Koło A obraca się ' + rotWLabel(ka) + ', koło B obraca się ' + rotWLabel(kb) + ', potem składamy szprychy przez ' + OP_DESC[op] + '.';

      var A3_it = IT(F('w', A3), 'A3 (' + rotWLabel(ka) + ')', trA3.sIdx);
      var B3_it = IT(F('w', B3), 'B3 (' + rotWLabel(kb) + ')', null, null, trB3.sIdx);
      var TA3_it = IT(F('w', TA3), 'T(A3)', trA3.tIdx);
      var TB3_it = IT(F('w', TB3), 'T(B3)', null, null, trB3.tIdx);
      var ovHi = op === 'xor' ? cancelHi(TA3, TB3) : null;

      var stage1Opts = buildTextOptions(
        { text: ruleShort },
        [
          { text: 'A: ' + rotWLabel(-ka || 2) + ', B: ' + rotWLabel(kb) + ' → ' + OPN[op], err: 'Zły kierunek obrotu koła A' },
          { text: 'A: ' + rotWLabel(ka) + ', B: ' + rotWLabel(-kb || -2) + ' → ' + OPN[op], err: 'Zły kierunek obrotu koła B' },
          { text: 'A: ' + rotWLabel(ka) + ', B: ' + rotWLabel(kb) + ' → ' + OPN[opo], err: 'Operacja w W1/W2 to ' + OPN[op] + ', nie ' + OPN[opo] }
        ],
        4
      );

      var stages = [
        { title: 'Krok 1 — wywnioskuj z W1 i W2 obroty A i B oraz operację', options: stage1Opts, type: 'text' }
      ];
      if (ka !== 0) {
        var sA = buildOptions(F('w', TA3), [
          [F('w', A3), 'Brak obrotu A'],
          [F('w', rotW(A3, -ka)), 'Zły kierunek obrotu A'],
          [F('w', rotW(A3, 4)), 'Obrót o 180° zamiast 90°']
        ], 4);
        stages.push({ title: 'Krok 2a — koło A3 po obrocie ' + rotWLabel(ka), items: [A3_it, SEP(rotWLabel(ka) + ' →'), IT(QF, 'T(A3)')], options: sA.opts, type: 'fig' });
      }
      if (kb !== 0) {
        var sB = buildOptions(F('w', TB3), [
          [F('w', B3), 'Brak obrotu B'],
          [F('w', rotW(B3, -kb)), 'Zły kierunek obrotu B'],
          [F('w', rotW(B3, 4)), 'Obrót o 180° zamiast 90°']
        ], 4);
        stages.push({ title: 'Krok 2b — koło B3 po obrocie ' + rotWLabel(kb), items: [B3_it, SEP(rotWLabel(kb) + ' →'), IT(QF, 'T(B3)')], options: sB.opts, type: 'fig' });
      }
      stages.push({
        title: 'Finał — złóż T(A3) ' + OPS[op] + ' T(B3) (' + OPN[op] + ') i wybierz C3',
        extraItems: [TA3_it, SEP(OPS[op] + ' ' + OPN[op]), TB3_it, SEP('='), IT(QF, 'C3')],
        options: fin.opts,
        type: 'fig',
        finalStage: true
      });

      return {
        kind: 'spokes',
        rows: rows,
        rowTracks: rowTracks,
        ansFig: F('w', C3),
        hints: {
          atomText: 'W1: śledź pomarańczową szprychę z A1 (' + coordLabel('w', trA1.sIdx) + ') i niebieską z B1 (' + coordLabel('w', trB1.sIdx) + ') — zobacz o ile stopni przeskoczyły w C1, potem potwierdź w W2.',
          ruleText: ruleText,
          intermediateItems: [TA3_it, SEP(OPS[op] + ' ' + OPN[op]), TB3_it, SEP('='), IT(QF, 'C3')]
        },
        deduction: [
          'Wiersz 1: pomarańczowa szprycha A1 (' + coordLabel('w', trA1.sIdx) + ') po ' + rotWLabel(ka) + ' trafia na ' + coordLabel('w', trA1.tIdx) + '; niebieska z B1 (' + coordLabel('w', trB1.sIdx) + ') po ' + rotWLabel(kb) + ' trafia na ' + coordLabel('w', trB1.tIdx) + '.',
          'Wiersz 2 potwierdza dokładnie parę (' + ruleShort + ') i odrzuca obrót tylko jednego koła albo przeciwny zwrot.',
          'Wiersz 3: najpierw obróć osobno A3 i B3, a dopiero potem złóż szprychy przez ' + OPN[op] + '.'
        ],
        stages: stages,
        directTitle: 'Wywnioskuj z W1 i W2 obroty obu kół i sposób łączenia, potem znajdź C3 (?)',
        frames: [
          { items: [IT(F('w', A1), 'A1', trA1.sIdx), SEP('+'), IT(F('w', B1), 'B1', null, null, trB1.sIdx), SEP('→'), IT(F('w', C1), 'C1', trA1.survives ? trA1.tIdx : null, null, trB1.survives ? trB1.tIdx : null)], cap: 'Z W1 i W2: ' + ruleShort + '. Pomarańczowy = ślad A, niebieski = ślad B.' },
          { items: [A3_it, SEP(rotWLabel(ka) + ' →'), TA3_it, BR, B3_it, SEP(rotWLabel(kb) + ' →'), TB3_it], cap: 'Krok pośredni W3: obróć każde koło osobno, zanim nałożysz szprychy.' },
          { items: [TA3_it, SEP(OPS[op]), TB3_it, SEP('='), IT(F('w', C3), 'C3', null, ovHi)], cap: op === 'xor' ? 'Składanie XOR: czerwone przerywane szprychy występują w obu i znikają.' : 'Składanie OR: suma wszystkich szprych z T(A3) i T(B3).' },
          { items: [TA3_it, SEP(OPS[op]), TB3_it, SEP('='), IT(F('w', C3), 'C3'), SEP('✓')], cap: 'Wynik C3. Zamiast patrzeć na całe koło, sprawdź kierunek 12:00 i 3:00 — odrzucisz 6 z 8 opcji.' }
        ]
      };
    }
    throw new Error('genSpokesMatrix failed');
  }

  // =====================================================================
  // GENERATOR 7: 3 STANY (SET / MOD 3) W MATRYCY 3×3
  // =====================================================================
  var RULES = {
    SET: { label: 'SET — takie same zostają, różne dają trzeci brakujący stan', short: 'SET', fn: function (a, b) { return a === b ? a : 3 - a - b; } },
    ADD: { label: 'Suma mod 3 — (A + B) mod 3', short: 'Suma mod 3', fn: function (a, b) { return (a + b) % 3; } },
    SUB: { label: 'Różnica mod 3 — (A − B) mod 3', short: 'Różnica mod 3', fn: function (a, b) { return (a - b + 3) % 3; } }
  };
  var TRI_NAMES = ['pusty (0)', 'kreski (1)', 'pełny (2)'];
  function applyRule(r, A, B) {
    var out = new Array(4);
    for (var i = 0; i < 4; i++) out[i] = RULES[r].fn(A[i], B[i]);
    return out;
  }
  function randTri() { return [rnd(3), rnd(3), rnd(3), rnd(3)]; }

  function genMod3Matrix(optionCount) {
    var optN = optionCount || 8;
    var names = ['SET', 'ADD', 'SUB'];
    for (var tries = 0; tries < 800; tries++) {
      var rule = pick(names);
      var A1 = randTri(), B1 = randTri(), C1 = applyRule(rule, A1, B1);
      var A2 = randTri(), B2 = randTri(), C2 = applyRule(rule, A2, B2);
      var A3 = randTri(), B3 = randTri(), C3 = applyRule(rule, A3, B3);

      // Unikalność na W1 + W2
      var ok = true;
      for (var ni = 0; ni < names.length; ni++) {
        var n = names[ni];
        if (n === rule) continue;
        if (arrEq(applyRule(n, A1, B1), C1) && arrEq(applyRule(n, A2, B2), C2)) { ok = false; break; }
      }
      if (!ok) continue;

      // W3 daje różne wyniki dla różnych reguł
      var cSET = applyRule('SET', A3, B3);
      var cADD = applyRule('ADD', A3, B3);
      var cSUB = applyRule('SUB', A3, B3);
      if (arrEq(cSET, cADD) || arrEq(cADD, cSUB) || arrEq(cSET, cSUB)) continue;

      // Komórka rozróżniająca w W1 i W2
      var tk1 = 0, tk2 = 0;
      for (var i = 0; i < 4; i++) {
        var v0 = RULES.SET.fn(A1[i], B1[i]), v1 = RULES.ADD.fn(A1[i], B1[i]), v2 = RULES.SUB.fn(A1[i], B1[i]);
        if (v0 !== v1 && v1 !== v2 && v0 !== v2) { tk1 = i; break; }
      }
      for (i = 0; i < 4; i++) {
        if (RULES[rule].fn(A2[i], B2[i]) !== RULES[names[(names.indexOf(rule) + 1) % 3]].fn(A2[i], B2[i])) { tk2 = i; break; }
      }

      var cands = [];
      names.forEach(function (nx) {
        if (nx !== rule) cands.push([F('s', applyRule(nx, A3, B3)), 'Zastosowano regułę ' + RULES[nx].short + ' zamiast ' + RULES[rule].short]);
      });
      cands.push([F('s', A3.slice()), 'Skopiowano A3 bez łączenia']);
      cands.push([F('s', B3.slice()), 'Skopiowano B3 bez łączenia']);
      cands.push([F('s', [C3[1], C3[0], C3[2], C3[3]]), 'Zamieniono pola w wierszu']);

      var fin = buildOptions(F('s', C3), cands, optN);
      var stage1Opts = buildTextOptions(
        { text: RULES[rule].label },
        names.filter(function (nx) { return nx !== rule; }).map(function (nx) {
          return { text: RULES[nx].label, err: 'Nie zgadza się na komórce w W1 lub W2' };
        }).concat([{ text: 'Zwykły XOR (kreski ignorowane)', err: 'Wszystkie 3 stany biorą udział w działaniu' }]),
        4
      );

      var cell0Text = TRI_NAMES[A3[0]] + ' + ' + TRI_NAMES[B3[0]] + ' → ' + TRI_NAMES[C3[0]];

      return {
        kind: 'mod3',
        rows: [[F('s', A1), F('s', B1), F('s', C1)], [F('s', A2), F('s', B2), F('s', C2)], [F('s', A3), F('s', B3), F('s', C3)]],
        rowTracks: [[{ tk: tk1 }, { tk: tk1 }, { tk: tk1 }], [{ tk: tk2 }, { tk: tk2 }, { tk: tk2 }], [{ tk: 0 }, { tk: 0 }, {}]],
        ansFig: F('s', C3),
        hints: {
          atomText: 'Pusty = 0, kreski = 1, pełny = 2. Spójrz na pomarańczowe pole (' + coordLabel('s', tk1) + ') w W1: ' + A1[tk1] + ' + ' + B1[tk1] + ' daje ' + C1[tk1] + '. Zobacz na czym polega prawo w W1 i W2.',
          ruleText: 'Reguła z W1 i W2: ' + RULES[rule].label + ' (pusty=0, kreski=1, pełny=2).',
          intermediateItems: [
            SEP('0=pusty  1=kreski  2=pełny'),
            BR,
            IT(F('s', A3), 'A3 (pole 1)', 0),
            SEP('⊕'),
            IT(F('s', B3), 'B3 (pole 1)', 0),
            SEP('→'),
            SEP(cell0Text)
          ]
        },
        deduction: [
          'Kod liczbowy: pusty = 0, kreski = 1, pełny = 2.',
          'Wiersz 1 (' + coordLabel('s', tk1) + '): ' + A1[tk1] + ' i ' + B1[tk1] + ' dają ' + C1[tk1] + '; w połączeniu z Wierszem 2 jednoznacznie wskazuje to na ' + RULES[rule].short + '.',
          'Wiersz 3 (pole 1): ' + cell0Text + ' — samo to pole odrzuca 2/3 opcji.'
        ],
        stages: [
          { title: 'Krok 1 — jaka reguła 3-stanowa łączy W1 i W2?', options: stage1Opts, type: 'text' },
          { title: 'Krok 2 — zastosuj tę regułę w W3 i wybierz C3 (?)', options: fin.opts, type: 'fig', finalStage: true }
        ],
        directTitle: 'Odkryj regułę 3 stanów (0/1/2) z W1 i W2, potem policz C3 (?)',
        frames: [
          { items: [IT(F('s', A1), 'A1', tk1), SEP('+'), IT(F('s', B1), 'B1', tk1), SEP('='), IT(F('s', C1), 'C1', tk1)], cap: 'Krok 1: sprawdź 1 pomarańczową komórkę w W1 (' + A1[tk1] + ' i ' + B1[tk1] + ' → ' + C1[tk1] + ').' },
          { items: [IT(F('s', A2), 'A2', tk2), SEP('+'), IT(F('s', B2), 'B2', tk2), SEP('='), IT(F('s', C2), 'C2', tk2)], cap: 'Krok 2: potwierdź regułę na W2. Jedyną pasującą jest ' + RULES[rule].label + '.' },
          { items: [IT(F('s', A3), 'A3', 0), SEP('+'), IT(F('s', B3), 'B3', 0), SEP('='), IT(F('s', C3), 'C3', 0)], cap: 'Krok 3 (Wiersz 3): dla pola 1 mamy ' + cell0Text + '.' },
          { items: [IT(F('s', A3), 'A3'), SEP('+'), IT(F('s', B3), 'B3'), SEP('='), IT(F('s', C3), 'C3'), SEP('✓')], cap: 'Wynik C3 gotowy.' }
        ]
      };
    }
    throw new Error('genMod3Matrix failed');
  }

  // =====================================================================
  // REJESTR MODUŁÓW + MIESZANKA EXTREME
  // =====================================================================
  var MODULES = [
    { id: 'rot', icon: '🔄', title: 'Obrót w matrycy 3×3',
      gen: function (o) { return genSeqMatrix(false, o); },
      rule: 'Odkryj z W1 i W2 kolejne obroty (↻ 90°, ↺ 90°, 180°) i przenieś 1 atom z B3 do C3.',
      trap: 'Mylenie zwrotu ↻ / ↺ lub zgadywanie tylko z C1 bez sprawdzenia przejścia A→B.' },
    { id: 'mir', icon: '🪞', title: 'Lustro w matrycy 3×3',
      gen: function (o) { return genSeqMatrix(true, o); },
      rule: 'Sprawdź w W1 i W2, czy odbicie idzie w osi L↔P (pionowej) czy G↔D (poziomej), albo łączy się z obrotem.',
      trap: 'Pomylenie osi lustra lub wzięcie odbicia za obrót o 180°.' },
    { id: 'xor', icon: '⊕', title: 'Nakładanie logiczne 3×3',
      gen: function (o) { return genXorMatrix(o); },
      rule: 'Na 1 polu w W1 rozróżnij XOR (wspólne znikają), AND (zostają wspólne) i OR (suma).',
      trap: 'Traktowanie XOR jak OR albo doszukiwanie się obrotu tam, gdzie go nie ma.' },
    { id: 'rotxor', icon: '🔗', title: 'Obrót + Łączenie 3×3',
      gen: function (o) { return genGridComboMatrix(false, o); },
      rule: 'W1 i W2 pokazują, które pole (A czy B) obraca się przed XOR/OR. Najpierw obróć, dopiero potem składaj.',
      trap: 'Pominięcie obrotu, obrót w złą stronę lub obrócenie obu figur naraz — klasyk z Q30–Q39.' },
    { id: 'mirxor', icon: '🪞⊕', title: 'Lustro + Łączenie 3×3',
      gen: function (o) { return genGridComboMatrix(true, o); },
      rule: 'W1 i W2 zdradzają oś lustra (L↔P lub G↔D) i obiekt odbijany. Odbij najpierw, dopiero potem XOR/AND.',
      trap: 'Pomylona oś lustra, brak odbicia lub odbicie 180° zamiast lustrzanego.' },
    { id: 'spokes', icon: '🎡', title: 'Podwójny Obrót 3×3 (Szprychy)',
      gen: function (o) { return genSpokesMatrix(o); },
      rule: 'Koło A i koło B mogą kręcić się w różne strony! Śledź 1 szprychę z A (np. 12:00) i 1 z B, sprawdź kierunek w W1 i W2.',
      trap: 'Ten sam kierunek dla obu kół albo próba ogarnięcia wszystkich szprych naraz.' },
    { id: 'mod3', icon: '🎚️', title: '3 Stany: SET / Mod 3',
      gen: function (o) { return genMod3Matrix(o); },
      rule: 'Zapisz: pusty=0, kreski=1, pełny=2. W W1 i W2 rozróżnij SET (identyczne zostają) od sumy/różnicy mod 3.',
      trap: 'Traktowanie kreskowania jak XOR albo zgadywanie reguły tylko z pierwszego wiersza.' }
  ];
  var MOD_BY_ID = {};
  MODULES.forEach(function (m) { MOD_BY_ID[m.id] = m; });

  var MIX_WEIGHTS = [
    ['rotxor', 22], ['mirxor', 22], ['spokes', 26],
    ['mod3', 16], ['rot', 5], ['mir', 5], ['xor', 4]
  ];
  function genMix(optionCount) {
    var total = 0, i;
    for (i = 0; i < MIX_WEIGHTS.length; i++) total += MIX_WEIGHTS[i][1];
    var r = rnd(total), acc = 0, chosen = 'spokes';
    for (i = 0; i < MIX_WEIGHTS.length; i++) {
      acc += MIX_WEIGHTS[i][1];
      if (r < acc) { chosen = MIX_WEIGHTS[i][0]; break; }
    }
    var p = MOD_BY_ID[chosen].gen(optionCount);
    p.hideCategory = true;
    return p;
  }

  var DAYS = [
    { no: 1, title: 'Dzień 1 — Dedukcja 3×3 z krokami', time: '≈ 25 min', mode: 'stepwise', lock: 0,
      desc: 'Pełne matryce 3×3 w trybie rozbijania na kroki: najpierw odkrywasz regułę z W1 i W2, potem krok pośredni, na końcu wynik.',
      queue: [{ k: 'rot', n: 2 }, { k: 'mir', n: 2 }, { k: 'rotxor', n: 4 }, { k: 'mirxor', n: 4 }, { k: 'spokes', n: 4 }, { k: 'mod3', n: 3 }] },
    { no: 2, title: 'Dzień 2 — Matryce 3×3 + Mieszanka', time: '≈ 20 min', mode: 'matrix', lock: 30,
      desc: 'Jak na teście: czarno-białe matryce 3×3 i 8 opcji. Podpowiedzi (🔍 / 🧭 / 👁) bierzesz tylko wtedy, gdy utkniesz. Blokada 30 s przeciw strzelaniu.',
      queue: [{ k: 'rotxor', n: 3 }, { k: 'mirxor', n: 3 }, { k: 'spokes', n: 4 }, { k: 'mod3', n: 3 }, { k: 'mix', n: 5 }] },
    { no: 3, title: 'Dzień 3 — Lekki przegląd (Mieszanka)', time: '≤ 10 min', mode: 'matrix', lock: 0,
      desc: 'Krótka rozgrzewka mieszanych matryc 3×3 bez presji — podtrzymanie nawyku przed testem.',
      queue: [{ k: 'mix', n: 6 }] }
  ];

  // =====================================================================
  // RYSOWANIE SVG (standard + diff)
  // =====================================================================
  function drawFig(f, o) {
    o = o || {};
    var sz = o.size || 64;
    var hi = o.hi || {};
    var tk = (o.tk !== undefined && o.tk !== null) ? o.tk : -1;
    var tk2 = (o.tk2 !== undefined && o.tk2 !== null) ? o.tk2 : -1;
    var i, s = '<svg viewBox="0 0 60 60" width="' + sz + '" height="' + sz + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="58" height="58" rx="6" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>';
    if (!f || f.t === 'q') {
      return s + '<text x="30" y="40" font-size="30" font-weight="800" text-anchor="middle" fill="#64748b">?</text></svg>';
    }
    if (f.t === 'g') {
      s += '<line x1="21" y1="3" x2="21" y2="57" stroke="#e2e8f0"/><line x1="39" y1="3" x2="39" y2="57" stroke="#e2e8f0"/>' +
        '<line x1="3" y1="21" x2="57" y2="21" stroke="#e2e8f0"/><line x1="3" y1="39" x2="57" y2="39" stroke="#e2e8f0"/>';
      for (i = 0; i < 9; i++) {
        var x = 3 + (i % 3) * 18, y = 3 + Math.floor(i / 3) * 18;
        if (hi[i] === 'cancel') {
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="14" height="14" fill="#fee2e2" stroke="' + RED + '" stroke-width="1.4"/>' +
            '<path d="M' + (x + 4) + ' ' + (y + 4) + 'L' + (x + 14) + ' ' + (y + 14) + 'M' + (x + 14) + ' ' + (y + 4) + 'L' + (x + 4) + ' ' + (y + 14) + '" stroke="' + RED + '" stroke-width="1.8"/>';
        } else if (f.v[i]) {
          var col = i === tk ? AMBER : (i === tk2 ? BLUE : INK);
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="14" height="14" rx="2" fill="' + col + '"/>';
        }
      }
      return s + '</svg>';
    }
    if (f.t === 'w') {
      s += '<circle cx="30" cy="30" r="24" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>';
      for (i = 0; i < 8; i++) {
        var rad = (i * 45 - 90) * Math.PI / 180;
        var ex = (30 + 24 * Math.cos(rad)).toFixed(1), ey = (30 + 24 * Math.sin(rad)).toFixed(1);
        s += '<circle cx="' + ex + '" cy="' + ey + '" r="1.5" fill="#cbd5e1"/>';
      }
      for (i = 0; i < 8; i++) {
        var on = f.v[i] === 1, cancel = hi[i] === 'cancel';
        if (!on && !cancel) continue;
        var r2 = (i * 45 - 90) * Math.PI / 180;
        var x2 = (30 + 21 * Math.cos(r2)).toFixed(1), y2 = (30 + 21 * Math.sin(r2)).toFixed(1);
        var scol = cancel ? RED : (i === tk ? AMBER : (i === tk2 ? BLUE : INK));
        s += '<line x1="30" y1="30" x2="' + x2 + '" y2="' + y2 + '" stroke="' + scol + '" stroke-width="' + (cancel ? 2.4 : 3.4) + '" stroke-linecap="round"' + (cancel ? ' stroke-dasharray="3 3"' : '') + '/>';
      }
      s += '<circle cx="30" cy="30" r="2.6" fill="' + INK + '"/>';
      s += '<text x="30" y="9" font-size="6.5" font-weight="700" text-anchor="middle" fill="#64748b">12</text>';
      return s + '</svg>';
    }
    if (f.t === 's') {
      for (i = 0; i < 4; i++) {
        var cx = 6 + (i % 2) * 25, cy = 6 + Math.floor(i / 2) * 25;
        var fill = f.v[i] === 0 ? '#ffffff' : (f.v[i] === 1 ? 'url(#dHatch)' : INK);
        var bcol = i === tk ? AMBER : INK;
        s += '<rect x="' + cx + '" y="' + cy + '" width="22" height="22" rx="3" fill="' + fill + '" stroke="' + bcol + '" stroke-width="' + (i === tk ? 3.4 : 1.8) + '"/>';
      }
      return s + '</svg>';
    }
    return s + '</svg>';
  }

  function drawDiffFig(chosen, ans, o) {
    o = o || {};
    var sz = o.size || 72;
    var i, s = '<svg viewBox="0 0 60 60" width="' + sz + '" height="' + sz + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="58" height="58" rx="6" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>';
    if (ans.t === 'g') {
      s += '<line x1="21" y1="3" x2="21" y2="57" stroke="#e2e8f0"/><line x1="39" y1="3" x2="39" y2="57" stroke="#e2e8f0"/>' +
        '<line x1="3" y1="21" x2="57" y2="21" stroke="#e2e8f0"/><line x1="3" y1="39" x2="57" y2="39" stroke="#e2e8f0"/>';
      for (i = 0; i < 9; i++) {
        var x = 3 + (i % 3) * 18, y = 3 + Math.floor(i / 3) * 18;
        var c = chosen.v[i], a = ans.v[i];
        if (c && a) {
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="14" height="14" rx="2" fill="' + GREEN + '"/>';
        } else if (!c && a) {
          s += '<rect x="' + (x + 2.5) + '" y="' + (y + 2.5) + '" width="13" height="13" rx="2" fill="#dcfce7" stroke="' + GREEN + '" stroke-width="1.8" stroke-dasharray="2.5 2"/>' +
            '<path d="M' + (x + 9) + ' ' + (y + 5.5) + 'V' + (y + 12.5) + 'M' + (x + 5.5) + ' ' + (y + 9) + 'H' + (x + 12.5) + '" stroke="' + GREEN + '" stroke-width="1.8"/>';
        } else if (c && !a) {
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="14" height="14" rx="2" fill="#fee2e2" stroke="' + RED + '" stroke-width="1.6"/>' +
            '<path d="M' + (x + 4.5) + ' ' + (y + 4.5) + 'L' + (x + 13.5) + ' ' + (y + 13.5) + 'M' + (x + 13.5) + ' ' + (y + 4.5) + 'L' + (x + 4.5) + ' ' + (y + 13.5) + '" stroke="' + RED + '" stroke-width="1.8"/>';
        }
      }
      return s + '</svg>';
    }
    if (ans.t === 'w') {
      s += '<circle cx="30" cy="30" r="24" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>';
      for (i = 0; i < 8; i++) {
        var c2 = chosen.v[i], a2 = ans.v[i];
        if (!c2 && !a2) continue;
        var r2 = (i * 45 - 90) * Math.PI / 180;
        var x2 = (30 + 21 * Math.cos(r2)).toFixed(1), y2 = (30 + 21 * Math.sin(r2)).toFixed(1);
        if (c2 && a2) {
          s += '<line x1="30" y1="30" x2="' + x2 + '" y2="' + y2 + '" stroke="' + GREEN + '" stroke-width="3.4" stroke-linecap="round"/>';
        } else if (!c2 && a2) {
          s += '<line x1="30" y1="30" x2="' + x2 + '" y2="' + y2 + '" stroke="' + GREEN + '" stroke-width="3" stroke-dasharray="3 2.5" stroke-linecap="round"/>';
        } else {
          s += '<line x1="30" y1="30" x2="' + x2 + '" y2="' + y2 + '" stroke="' + RED + '" stroke-width="3" stroke-dasharray="2 2.5" stroke-linecap="round"/>';
        }
      }
      s += '<circle cx="30" cy="30" r="2.6" fill="' + INK + '"/>';
      return s + '</svg>';
    }
    if (ans.t === 's') {
      for (i = 0; i < 4; i++) {
        var cx = 6 + (i % 2) * 25, cy = 6 + Math.floor(i / 2) * 25;
        var match = chosen.v[i] === ans.v[i];
        var fill = ans.v[i] === 0 ? '#ffffff' : (ans.v[i] === 1 ? 'url(#dHatch)' : INK);
        s += '<rect x="' + cx + '" y="' + cy + '" width="22" height="22" rx="3" fill="' + fill + '" stroke="' + (match ? GREEN : RED) + '" stroke-width="2.8"/>';
        if (!match) {
          s += '<rect x="' + (cx + 1) + '" y="' + (cy + 13) + '" width="20" height="8" rx="2" fill="#fee2e2"/>' +
            '<text x="' + (cx + 11) + '" y="' + (cy + 19.5) + '" font-size="6.5" font-weight="800" text-anchor="middle" fill="' + RED + '">' + chosen.v[i] + '→' + ans.v[i] + '</text>';
        }
      }
      return s + '</svg>';
    }
    return s + '</svg>';
  }

  function itemsHtml(items, size, showTrack) {
    return items.map(function (it) {
      if (it.br) return '<div class="dr-br"></div>';
      if (it.sep !== undefined) return '<div class="dr-sep">' + esc(it.sep) + '</div>';
      var tk = (showTrack && it.tk !== undefined) ? it.tk : null;
      var tk2 = (showTrack && it.tk2 !== undefined) ? it.tk2 : null;
      return '<div class="dr-fig">' + drawFig(it.f, { size: size, hi: it.hi, tk: tk, tk2: tk2 }) + (it.l ? '<small>' + esc(it.l) + '</small>' : '') + '</div>';
    }).join('');
  }

  // =====================================================================
  // INTERFEJS UŻYTKOWNIKA
  // =====================================================================
  function loadCfg() {
    var def = { optCount: 8, defMode: 'matrix', lockSecs: 0 };
    try {
      var raw = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      if (raw && (raw.optCount === 6 || raw.optCount === 8)) def.optCount = raw.optCount;
      if (raw && (raw.defMode === 'matrix' || raw.defMode === 'stepwise')) def.defMode = raw.defMode;
      if (raw && [0, 20, 30, 45].indexOf(Number(raw.lockSecs)) !== -1) def.lockSecs = Number(raw.lockSecs);
    } catch (e) {}
    return def;
  }
  function saveCfg(cfg) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function initUI() {
    var $ = function (id) { return document.getElementById(id); };
    var cfg = loadCfg();
    var S = null;
    var lessons = {};
    var replay = { timerId: null, step: 0, paused: false };

    function applyTheme(theme) {
      var btn = $('btn-theme');
      if (theme === 'light') { document.body.classList.add('theme-light'); if (btn) btn.textContent = 'Motyw: Jasny'; }
      else { document.body.classList.remove('theme-light'); if (btn) btn.textContent = 'Motyw: Ciemny'; }
    }

    function stopTimers() {
      if (S && S.timerId) { clearInterval(S.timerId); S.timerId = null; }
      if (replay.timerId) { clearInterval(replay.timerId); replay.timerId = null; }
    }

    // ----- podgląd matrycy 3×3 -----
    function renderMatrixHtml(p, size, showTrack, revealAnswer) {
      var html = '<div class="dr-matrix-board">' +
        '<div class="dr-matrix-grid">' +
        '<div class="dr-mhdr"></div><div class="dr-mhdr">Kol. 1 (A)</div><div class="dr-mhdr">Kol. 2 (B)</div><div class="dr-mhdr">Kol. 3 (C)</div>';
      for (var r = 0; r < 3; r++) {
        html += '<div class="dr-mhdr dr-mr">' + 'W' + (r + 1) + '</div>';
        for (var c = 0; c < 3; c++) {
          var isQ = (r === 2 && c === 2 && !revealAnswer);
          var tr = (showTrack && p.rowTracks && p.rowTracks[r] && p.rowTracks[r][c]) ? p.rowTracks[r][c] : {};
          var fig = isQ ? QF : p.rows[r][c];
          html += '<div class="dr-mcell' + (isQ ? ' dr-mcell-q' : '') + '">' +
            drawFig(fig, { size: size, tk: tr.tk, tk2: tr.tk2 }) +
            '</div>';
        }
      }
      return html + '</div></div>';
    }

    // ----- lekcje animowane na stronie głównej -----
    function lessonCardHtml(elId) {
      return '<div class="dr-stage" id="' + elId + '-stage"></div>' +
        '<div class="atlas-caption" id="' + elId + '-cap" style="margin-top:8px;"></div>' +
        '<div class="dr-lpills" id="' + elId + '-pills">' + [0, 1, 2, 3].map(function (n) {
          return '<button type="button" class="atlas-step-btn" data-lstep="' + n + '" data-lel="' + elId + '">Krok ' + (n + 1) + '</button>';
        }).join('') +
        '<button type="button" class="atlas-step-btn" data-lpause="' + elId + '">⏸</button></div>';
    }
    function setLesson(elId, modOrMix) {
      var p = modOrMix.id === 'mix' ? genMix(cfg.optCount) : modOrMix.gen(cfg.optCount);
      lessons[elId] = { mod: modOrMix, p: p, step: 0, paused: false };
      renderLesson(elId);
    }
    function renderLesson(elId) {
      var L = lessons[elId];
      var stage = $(elId + '-stage');
      if (!L || !stage) return;
      var fr = L.p.frames[L.step];
      stage.innerHTML = '<div class="dr-row">' + itemsHtml(fr.items, 48, true) + '</div>';
      $(elId + '-cap').textContent = fr.cap;
      var pills = $(elId + '-pills');
      if (pills) {
        var bs = pills.querySelectorAll('[data-lstep]');
        for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', i === L.step);
        var pb = pills.querySelector('[data-lpause]');
        if (pb) pb.textContent = L.paused ? '▶' : '⏸';
      }
    }
    function lessonTick() {
      Object.keys(lessons).forEach(function (id) {
        var L = lessons[id];
        if (!L.paused && $(id + '-stage')) { L.step = (L.step + 1) % 4; renderLesson(id); }
      });
    }

    // ----- ustawienia + historia + karty -----
    function renderSettings() {
      $('dr-settings').innerHTML =
        '<div class="dr-set-group"><label>Opcje odpowiedzi:</label>' +
        '<button type="button" class="btn' + (cfg.optCount === 8 ? ' btn-primary' : '') + '" data-cfg-opt="8">8 opcji (jak Mensa)</button>' +
        '<button type="button" class="btn' + (cfg.optCount === 6 ? ' btn-primary' : '') + '" data-cfg-opt="6">6 opcji</button></div>' +
        '<div class="dr-set-group"><label>Tryb po kliknięciu modułu:</label>' +
        '<button type="button" class="btn' + (cfg.defMode === 'matrix' ? ' btn-primary' : '') + '" data-cfg-mode="matrix">Matryca 3×3 + podpowiedzi 💡</button>' +
        '<button type="button" class="btn' + (cfg.defMode === 'stepwise' ? ' btn-primary' : '') + '" data-cfg-mode="stepwise">Rozbijanie na kroki</button></div>' +
        '<div class="dr-set-group"><label>Blokada anty-strzelania:</label>' +
        [0, 20, 30, 45].map(function (sec) {
          return '<button type="button" class="btn' + (cfg.lockSecs === sec ? ' btn-primary' : '') + '" data-cfg-lock="' + sec + '">' + (sec ? sec + ' s' : 'Wył.') + '</button>';
        }).join('') + '</div>';
    }

    function renderHistory() {
      var box = $('dr-history');
      if (!box) return;
      var log = [];
      try { log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) {}
      if (!log.length) { box.hidden = true; return; }
      box.hidden = false;
      var last = log.slice(-6).reverse();
      box.innerHTML = '<div class="dr-mod-head"><h3 style="margin:0;">Ostatnie sesje Warsztatu</h3>' +
        '<button class="btn" type="button" data-act="clearlog" style="padding:4px 9px; font-size:0.78rem;">Wyczyść</button></div>' +
        '<table class="dr-table"><thead><tr><th>Data</th><th>Sesja</th><th>Wynik</th><th>Śr. czas</th><th>Podpowiedzi</th></tr></thead><tbody>' +
        last.map(function (x) {
          return '<tr><td>' + esc(x.at) + '</td><td>' + esc(x.label) + '</td><td>' + x.ok + '/' + x.n + ' (' + pct(x.ok, x.n) + '%)</td><td>' + x.avg + ' s</td><td>' + (x.hints || 0) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    function modTitle(id) {
      if (id === 'mix') return 'Mieszanka EXTREME 3×3';
      return MOD_BY_ID[id] ? MOD_BY_ID[id].title : id;
    }
    function modIcon(id) {
      if (id === 'mix') return '🎲';
      return MOD_BY_ID[id] ? MOD_BY_ID[id].icon : '🧩';
    }

    function renderPlan() {
      $('dr-plan').innerHTML = DAYS.map(function (d) {
        var rows = d.queue.map(function (q) {
          return '<li>' + modIcon(q.k) + ' ' + esc(modTitle(q.k)) + ' × ' + q.n + '</li>';
        }).join('');
        return '<article class="card dr-day">' +
          '<span class="pill">' + esc(d.time) + ' • ' + (d.mode === 'stepwise' ? 'Krok po kroku' : 'Matryca 3×3') + (d.lock ? ' • blokada ' + d.lock + 's' : '') + '</span>' +
          '<h3 style="margin:8px 0 4px;">' + esc(d.title) + '</h3>' +
          '<p class="muted" style="font-size:0.85rem; margin:0 0 6px;">' + esc(d.desc) + '</p>' +
          '<ul class="dr-ul">' + rows + '</ul>' +
          '<button class="btn btn-primary" type="button" data-day="' + d.no + '">▶ Start kolejki (Dzień ' + d.no + ')</button>' +
          '</article>';
      }).join('');
    }

    function renderModules() {
      var mixBanner = '<article class="card dr-mix-card">' +
        '<div class="dr-mod-head"><div><span class="pill">TRYB EGZAMINACYJNY Q28–Q39</span>' +
        '<h3 style="margin:6px 0 2px;">🎲 Mieszanka EXTREME 3×3 (odgadnij rodzinę!)</h3>' +
        '<p class="muted" style="margin:0; font-size:0.86rem;">Losuje najtrudniejsze kategorie (głównie Obroty+XOR, Lustro+XOR, Podwójne Szprychy i Mod 3) bez podpowiedzi, z jakiej są rodziny — dopóki sam nie użyjesz 🔍/🧭/👁.</p></div>' +
        '<div class="dr-btnrow" style="margin-top:0;">' +
        '<button class="btn btn-primary" type="button" data-prac="mix" data-m="matrix">▶ Start Mieszanki (6 zad.)</button>' +
        '<button class="btn" type="button" data-prac="mix" data-m="stepwise">🧩 Krok po kroku (6 zad.)</button>' +
        '</div></div></article>';

      var cards = MODULES.map(function (m) {
        return '<article class="card dr-mod">' +
          '<div class="dr-mod-head"><h3 style="margin:0;">' + m.icon + ' ' + esc(m.title) + '</h3>' +
          '<button class="btn" type="button" data-newex="' + m.id + '" style="padding:4px 9px; font-size:0.78rem;">🔀 Inny przykład</button></div>' +
          lessonCardHtml('les-' + m.id) +
          '<div class="atlas-meta-list" style="margin-top:8px;"><div><strong>Zasada:</strong> ' + esc(m.rule) + '</div><div><strong>Pułapka:</strong> ' + esc(m.trap) + '</div></div>' +
          '<div class="dr-btnrow">' +
          '<button class="btn btn-primary" type="button" data-prac="' + m.id + '" data-m="matrix">▶ Matryca 3×3 (5 zad.)</button>' +
          '<button class="btn" type="button" data-prac="' + m.id + '" data-m="stepwise">🧩 Krok po kroku (5 zad.)</button>' +
          '</div></article>';
      }).join('');

      $('dr-modules').innerHTML = mixBanner + cards;
      MODULES.forEach(function (m) { setLesson('les-' + m.id, m); });
    }

    // ----- sesja ćwiczeń -----
    function show(id, on) { var e = $(id); if (e) e.hidden = !on; }

    function startQueue(label, queue, mode, lockOverride, dayNo) {
      stopTimers();
      S = {
        label: label, dayNo: dayNo || 0, queue: queue, qi: 0, done: 0,
        mode: mode, lockSecs: lockOverride !== undefined ? lockOverride : cfg.lockSecs,
        optCount: cfg.optCount, results: [], timerId: null
      };
      show('dr-home', false); show('dr-summary', false); show('dr-run', true);
      showIntro();
      window.scrollTo(0, 0);
    }

    function curItem() { return S.queue[S.qi]; }

    function showIntro() {
      stopTimers();
      var it = curItem();
      var isMix = it.k === 'mix';
      var modObj = isMix ? { id: 'mix', icon: '🎲', title: 'Mieszanka EXTREME 3×3',
        rule: 'Na podstawie W1 i W2 najpierw rozpoznaj rodzinę reguły (obrót, lustro, podwójne szprychy, 3 stany), a potem wylicz C3.',
        trap: 'Zgadywanie z samego W3 bez weryfikacji na W1 i W2.' } : MOD_BY_ID[it.k];
      var modeTxt = S.mode === 'stepwise'
        ? 'Rozbijanie na kroki (Krok 1: dedukcja reguły → Krok 2: stan pośredni → Finał C3)'
        : 'Matryca 3×3 z progresywnymi podpowiedziami 💡 na żądanie (' + S.optCount + ' opcji)';

      $('dr-run').innerHTML =
        '<div class="card">' +
        '<div class="dr-runhead"><span class="pill">' + esc(S.label) + ' • moduł ' + (S.qi + 1) + '/' + S.queue.length + '</span>' +
        '<button class="btn" type="button" data-act="quit">✖ Zakończ</button></div>' +
        '<h2 style="margin:10px 0 4px;">' + modObj.icon + ' ' + esc(modObj.title) + ' — ' + it.n + ' zadań</h2>' +
        '<p class="muted" style="margin:0 0 10px; font-size:0.9rem;">Tryb: <strong>' + esc(modeTxt) + '</strong></p>' +
        lessonCardHtml('intro') +
        '<div class="atlas-meta-list" style="margin-top:8px;"><div><strong>Zasada:</strong> ' + esc(modObj.rule) + '</div><div><strong>Pułapka:</strong> ' + esc(modObj.trap) + '</div></div>' +
        (S.lockSecs > 0 && S.mode === 'matrix' ? '<p class="muted" style="font-size:0.85rem; margin-top:8px;">⏳ Blokada anty-strzelania: ' + S.lockSecs + ' s (możesz odblokować po 10 s, jeśli masz 100% pewności).</p>' : '') +
        '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="begin">Zaczynam →</button></div></div>';
      setLesson('intro', modObj);
    }

    function nextProblem() {
      var it = curItem();
      if (S.done >= it.n) {
        S.qi++; S.done = 0;
        if (S.qi >= S.queue.length) { showSummary(); return; }
        showIntro();
        return;
      }
      var p = it.k === 'mix' ? genMix(S.optCount) : MOD_BY_ID[it.k].gen(S.optCount);
      S.cur = p;
      S.stageIdx = 0;
      S.hintLevel = 0; // 0..3
      S.forceUnlocked = false;
      S.eliminated = {};
      S.answered = false;
      S.stageOk = [];
      S.t0 = Date.now();
      S.tStage = Date.now();
      renderProblem();
      window.scrollTo(0, 0);
    }

    function currentStage() {
      var st = S.cur.stages;
      if (S.mode === 'stepwise') return st[S.stageIdx];
      return st[st.length - 1];
    }

    function renderProblem() {
      stopTimers();
      var it = curItem();
      var p = S.cur;
      var st = currentStage();
      var isFinal = !!st.finalStage || S.mode === 'matrix';
      var showCat = !p.hideCategory || S.hintLevel >= 2 || S.answered;
      var headerTitle = showCat ? (MOD_BY_ID[p.kind].icon + ' ' + MOD_BY_ID[p.kind].title) : '🎲 Mieszanka EXTREME 3×3 (odgadnij rodzinę!)';
      var showTrack = S.hintLevel >= 1 || (S.mode === 'stepwise' && !isFinal);

      S.lockNow = (isFinal && S.mode === 'matrix' && !S.forceUnlocked) ? S.lockSecs : 0;

      var html = '<div class="card">' +
        '<div class="dr-runhead">' +
          '<span class="pill">' + esc(S.label) + ' • ' + esc(headerTitle) + ' • zad. ' + (S.done + 1) + '/' + it.n + '</span>' +
          '<div style="display:flex; gap:8px; align-items:center;">' +
            '<span class="pill" id="dr-clock">0 s</span>' +
            '<button class="btn" type="button" data-act="quit">✖ Zakończ</button>' +
          '</div>' +
        '</div>' +
        '<h3 style="margin:10px 0 8px;">' + esc(S.mode === 'matrix' ? p.directTitle : st.title) +
          (S.mode === 'stepwise' ? ' <span class="muted" style="font-size:0.82rem;">(krok ' + (S.stageIdx + 1) + '/' + p.stages.length + ')</span>' : '') +
        '</h3>';

      // Główna plansza 3×3
      html += renderMatrixHtml(p, 76, showTrack, false);

      // Dodatkowy kontekst etapu w trybie Stepwise
      if (S.mode === 'stepwise' && st.items) {
        html += '<div class="dr-step-box"><div class="dr-row">' + itemsHtml(st.items, 64, true) + '</div></div>';
      } else if (S.mode === 'stepwise' && st.extraItems) {
        html += '<div class="dr-step-box"><div class="muted" style="font-size:0.8rem; margin-bottom:4px;">Masz już krok pośredni W3 — złóż teraz całość:</div><div class="dr-row">' + itemsHtml(st.extraItems, 60, true) + '</div></div>';
      }

      // Pasek progresywnych podpowiedzi na żądanie (w trybie matrix zawsze, w stepwise pod finalnym krokiem)
      if (S.mode === 'matrix' || isFinal) {
        html += '<div class="dr-hint-dock">' +
          '<div class="dr-hint-btns">' +
            '<span class="muted" style="font-size:0.82rem;">Podpowiedzi (klawisz <kbd>H</kbd>):</span>' +
            '<button type="button" class="btn' + (S.hintLevel >= 1 ? ' btn-primary' : '') + '" data-hint="1">🔍 1. Wskaż 1 atom</button>' +
            '<button type="button" class="btn' + (S.hintLevel >= 2 ? ' btn-primary' : '') + '" data-hint="2">🧭 2. Odkryj regułę</button>' +
            '<button type="button" class="btn' + (S.hintLevel >= 3 ? ' btn-primary' : '') + '" data-hint="3">👁 3. Krok pośredni W3</button>' +
          '</div>';
        if (S.hintLevel >= 1) {
          html += '<div class="dr-hint-box">' +
            '<div><strong>🔍 Podpowiedź 1 (Śledź 1 element):</strong> ' + esc(p.hints.atomText) + '</div>' +
            (S.hintLevel >= 2 ? '<div style="margin-top:6px;"><strong>🧭 Podpowiedź 2 (Reguła z W1 i W2):</strong> ' + esc(p.hints.ruleText) + '</div>' : '') +
            (S.hintLevel >= 3 ? '<div style="margin-top:8px;"><strong>👁 Podpowiedź 3 (Stan pośredni w W3):</strong><div class="dr-row" style="margin-top:6px;">' + itemsHtml(p.hints.intermediateItems, 58, true) + '</div></div>' : '') +
          '</div>';
        }
        html += '</div>';
      }

      // Blokada + instrukcja skreślania
      html += '<div class="dr-meta-bar">' +
        '<span id="dr-lock" class="muted" style="font-size:0.84rem;"></span>' +
        (st.type === 'fig' ? '<span class="muted" style="font-size:0.8rem;">Wskazówka: prawy klik lub <b>✕</b> na opcji skreśla błędne litery.</span>' : '') +
      '</div>';

      // Siatka opcji (8 -> 4×2, 6 -> 3×2, 4 -> 4×1)
      var colsCls = st.type === 'text' ? 'dr-opts-text' : (st.options.length === 8 ? 'dr-opts-8' : (st.options.length === 4 ? 'dr-opts-4' : 'dr-opts-6'));
      html += '<div class="dr-opts ' + colsCls + '" id="dr-opts">' +
        st.options.map(function (o, i) {
          var elim = !!S.eliminated[i];
          var inner = st.type === 'text' ? '<span>' + esc(o.text) + '</span>' : drawFig(o.fig, { size: 74 });
          var elimBtn = st.type === 'fig' ? '<span class="dr-elim-btn" data-elim="' + i + '" title="Skreśl / przywróć opcję (prawy klik)">✕</span>' : '';
          return '<button type="button" class="dr-opt' + (elim ? ' dr-eliminated' : '') + '" data-opt="' + i + '"><b>' + (i + 1) + '</b>' + elimBtn + inner + '</button>';
        }).join('') +
      '</div><div id="dr-fb"></div></div>';

      $('dr-run').innerHTML = html;
      S.timerId = setInterval(tickClock, 200);
      tickClock();
    }

    function tickClock() {
      if (!S || S.answered) return;
      var clock = $('dr-clock');
      var el = Math.floor((Date.now() - S.t0) / 1000);
      if (clock) clock.textContent = el + ' s';
      var elapsedStage = (Date.now() - S.tStage) / 1000;
      var remain = S.lockNow - elapsedStage;
      var locked = remain > 0;
      var btns = document.querySelectorAll('.dr-opt');
      for (var i = 0; i < btns.length; i++) btns[i].disabled = locked;
      var lk = $('dr-lock');
      if (lk) {
        if (locked) {
          var unlockLink = elapsedStage >= 10 ? ' <button type="button" class="dr-linkbtn" data-act="forceunlock">Mam pewność — odblokuj</button>' : '';
          lk.innerHTML = '⏳ Analizuj spokojnie jeszcze <strong>' + Math.ceil(remain) + ' s</strong> (1 element naraz, skreślaj opcje prawym klikiem).' + unlockLink;
        } else {
          lk.textContent = '';
        }
      }
    }

    function toggleElim(idx) {
      if (!S || S.answered) return;
      S.eliminated[idx] = !S.eliminated[idx];
      var btn = document.querySelector('.dr-opt[data-opt="' + idx + '"]');
      if (btn) btn.classList.toggle('dr-eliminated', !!S.eliminated[idx]);
    }

    function setHint(lvl) {
      if (!S || S.answered) return;
      if (lvl > S.hintLevel) {
        S.hintLevel = lvl;
        renderProblem();
      }
    }

    function renderReplayFrame() {
      if (!S || !S.cur) return;
      var fr = S.cur.frames[replay.step];
      var st = $('dr-rep-stage');
      var cp = $('dr-rep-cap');
      var pl = $('dr-rep-pills');
      if (st) st.innerHTML = '<div class="dr-row">' + itemsHtml(fr.items, 54, true) + '</div>';
      if (cp) cp.textContent = fr.cap;
      if (pl) {
        var bs = pl.querySelectorAll('[data-rstep]');
        for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', i === replay.step);
        var pb = pl.querySelector('[data-rpause]');
        if (pb) pb.textContent = replay.paused ? '▶ Odtwórz' : '⏸ Pauza';
      }
    }

    function startExplainReplay() {
      if (replay.timerId) clearInterval(replay.timerId);
      replay.step = 0;
      replay.paused = false;
      renderReplayFrame();
      replay.timerId = setInterval(function () {
        if (!replay.paused && $('dr-rep-stage')) {
          replay.step = (replay.step + 1) % 4;
          renderReplayFrame();
        }
      }, 2200);
    }

    function answer(idx) {
      if (!S || S.answered) return;
      if (S.eliminated[idx]) { toggleElim(idx); return; }
      var st = currentStage();
      var remain = S.lockNow - (Date.now() - S.tStage) / 1000;
      if (remain > 0) return;
      var chosen = st.options[idx];
      if (!chosen) return;

      S.answered = true;
      if (S.timerId) { clearInterval(S.timerId); S.timerId = null; }

      var correctIdx = -1;
      var btns = document.querySelectorAll('.dr-opt');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        btns[i].classList.remove('dr-eliminated');
        if (st.options[i].correct) { btns[i].classList.add('dr-ok'); correctIdx = i; }
        else if (i === idx) btns[i].classList.add('dr-bad');
      }
      S.stageOk.push(!!chosen.correct);

      var isFinal = !!st.finalStage || S.mode === 'matrix';
      var fb = '';

      if (!isFinal) {
        fb += chosen.correct
          ? '<div class="dr-fb dr-fb-ok">✓ Dobry kierunek — dokładnie tego uczą W1 i W2.</div>'
          : '<div class="dr-fb dr-fb-bad">✗ Pomyłka: <strong>' + esc(chosen.err || 'inna opcja') + '</strong>. Poprawna odpowiedź jest na zielono.</div>';
        fb += '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="nextstage">Dalej do kroku ' + (S.stageIdx + 2) + ' (Enter) →</button></div>';
        $('dr-fb').innerHTML = fb;
        return;
      }

      // Finał: zapisz wynik + pokaż pełny panel "Co się stało?"
      var p = S.cur;
      var secs = (Date.now() - S.t0) / 1000;
      var finalOk = !!chosen.correct;
      S.results.push({
        kind: p.kind, ok: finalOk, secs: secs, hintLevel: S.hintLevel,
        mode: S.mode, stageOk: S.stageOk.slice(), err: finalOk ? null : chosen.err
      });
      S.done++;

      var modMeta = MOD_BY_ID[p.kind];
      var elimTip = bestAtomElimination(st.options, p.ansFig);

      fb += '<div class="dr-explain-card">';
      if (finalOk) {
        fb += '<div class="dr-verdict dr-verdict-ok">✓ Dobrze! (opcja #' + (idx + 1) + ' • ' + modMeta.icon + ' ' + esc(modMeta.title) + ' • czas ' + secs.toFixed(0) + ' s' + (S.hintLevel ? ' • podpowiedź ' + S.hintLevel : '') + ')</div>';
      } else {
        fb += '<div class="dr-verdict dr-verdict-bad">✗ Wybrałeś opcję #' + (idx + 1) + ' (poprawna: #' + (correctIdx + 1) + ') — pułapka: <strong>' + esc(chosen.err || 'błąd składania') + '</strong></div>';
        fb += '<div class="dr-diff-box">' +
          '<div class="dr-diff-title">Porównanie (Twój wybór vs Poprawna):</div>' +
          '<div class="dr-row">' +
            '<div class="dr-fig">' + drawFig(chosen.fig, { size: 70 }) + '<small>Twój wybór (#' + (idx + 1) + ')</small></div>' +
            '<div class="dr-sep">vs</div>' +
            '<div class="dr-fig">' + drawFig(p.ansFig, { size: 70 }) + '<small>Poprawna (#' + (correctIdx + 1) + ')</small></div>' +
            '<div class="dr-sep">→</div>' +
            '<div class="dr-fig">' + drawDiffFig(chosen.fig, p.ansFig, { size: 70 }) + '<small>Różnica</small></div>' +
          '</div>' +
          '<div class="dr-diff-legend">' +
            (p.ansFig.t === 's'
              ? '<span><b style="color:' + GREEN + ';">■</b> pole zgodne</span><span><b style="color:' + RED + ';">■</b> różnica (Twój→Popr.)</span>'
              : '<span><b style="color:' + GREEN + ';">■</b> zgodne</span><span><b style="color:' + GREEN + ';">＋</b> brakowało w Twoim</span><span><b style="color:' + RED + ';">✕</b> nadmiarowe w Twoim</span>') +
          '</div></div>';
      }

      fb += '<div class="dr-deduct-box">' +
        '<strong>Jak wywnioskować to z Wiersza 1 i Wiersza 2:</strong>' +
        '<ul>' + p.deduction.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
        (elimTip ? '<div class="dr-quickfilter"><strong>⚡ Szybki filtr 1-atomowy:</strong> samo sprawdzenie 1 elementu (<em>' + esc(elimTip.name) + '</em>) odrzuca <strong>' + elimTip.elim + ' z ' + elimTip.totalDistractors + '</strong> błędnych opcji!</div>' : '') +
      '</div>';

      fb += '<div class="dr-replay-box">' +
        '<div class="dr-mod-head" style="margin-bottom:6px;"><strong>▶ Co się stało w Wierszu 3? (animacja krok po kroku)</strong>' +
        '<div id="dr-rep-pills" class="dr-lpills" style="margin-top:0;">' +
          [0, 1, 2, 3].map(function (n) {
            return '<button type="button" class="atlas-step-btn" data-rstep="' + n + '">Krok ' + (n + 1) + '</button>';
          }).join('') +
          '<button type="button" class="atlas-step-btn" data-rpause="1">⏸ Pauza</button>' +
        '</div></div>' +
        '<div class="dr-stage" id="dr-rep-stage"></div>' +
        '<div class="atlas-caption" id="dr-rep-cap" style="margin-top:6px;"></div>' +
      '</div>';

      var isLast = S.done >= curItem().n && S.qi >= S.queue.length - 1;
      fb += '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="next">' +
        (isLast ? 'Zakończ i zobacz podsumowanie (Enter) →' : 'Następne zadanie (Enter) →') + '</button></div></div>';

      $('dr-fb').innerHTML = fb;
      startExplainReplay();
    }

    function nextStage() {
      S.stageIdx++;
      S.answered = false;
      S.eliminated = {};
      S.tStage = Date.now();
      renderProblem();
    }

    // ----- podsumowanie + raport -----
    function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
    function buildReport() {
      var byKind = {}, errs = {}, total = 0, okAll = 0, secsAll = 0, hintsAny = 0, hintSum = 0;
      S.results.forEach(function (r) {
        var k = byKind[r.kind] || (byKind[r.kind] = { n: 0, ok: 0, secs: 0, s1: 0, s1n: 0 });
        k.n++; k.secs += r.secs; if (r.ok) k.ok++;
        if (r.stageOk.length > 1) { k.s1n++; if (r.stageOk.slice(0, -1).every(Boolean)) k.s1++; }
        total++; secsAll += r.secs; if (r.ok) okAll++;
        if (r.hintLevel > 0) hintsAny++;
        hintSum += r.hintLevel;
        if (r.err) errs[r.err] = (errs[r.err] || 0) + 1;
      });
      var d = new Date();
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var dateStr = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var timeStr = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      var avg = total ? (secsAll / total) : 0;
      var errList = Object.keys(errs).sort(function (a, b) { return errs[b] - errs[a]; });
      var weakest = Object.keys(byKind).filter(function (k) { return pct(byKind[k].ok, byKind[k].n) < 70; })
        .map(function (k) { return MOD_BY_ID[k].title + ' (' + pct(byKind[k].ok, byKind[k].n) + '%)'; });
      var md = '# Raport Sesji — Warsztat Naprawczy 3×3 (' + S.label + ') (' + dateStr + ', ' + timeStr + ')\n\n' +
        '- **Wynik:** ' + okAll + '/' + total + ' (' + pct(okAll, total) + '%)\n' +
        '- **Format:** matryce 3×3 • ' + S.optCount + ' opcji • tryb: ' + (S.mode === 'stepwise' ? 'krok po kroku' : 'matryca 3×3') + '\n' +
        '- **Średni czas na zadanie:** ' + avg.toFixed(1) + 's\n' +
        '- **Zadania z podpowiedzią:** ' + hintsAny + '/' + total + ' (łącznie ' + hintSum + ' odsłon)\n' +
        '- **Najczęstsze błędy:** ' + (errList.length ? errList.slice(0, 3).map(function (e) { return e + ' (' + errs[e] + '×)'; }).join('; ') : 'brak') + '\n\n' +
        '## Rozbicie wg modułu\n\n| Moduł | Wynik | Skuteczność | Śr. czas | Kroki pośrednie OK |\n| :--- | :---: | :---: | :---: | :---: |\n';
      Object.keys(byKind).forEach(function (k) {
        var x = byKind[k];
        md += '| ' + MOD_BY_ID[k].title + ' | ' + x.ok + '/' + x.n + ' | ' + pct(x.ok, x.n) + '% | ' + (x.secs / x.n).toFixed(1) + 's | ' + (x.s1n ? x.s1 + '/' + x.s1n : '—') + ' |\n';
      });
      md += '\n## Wiersz do tabeli wyników (Markdown)\n\n| ' + dateStr + ' | Warsztat 3×3 — ' + S.label + ' | ' + okAll + '/' + total + ' (' + pct(okAll, total) + '%) | ' + avg.toFixed(1) + 's | ' +
        (weakest.length ? weakest.join(', ') : 'Brak') + ' | Do uzupełnienia |\n';
      return { md: md, byKind: byKind, errs: errs, errList: errList, total: total, okAll: okAll, avg: avg, hintsAny: hintsAny, hintSum: hintSum, dateStr: dateStr, timeStr: timeStr };
    }

    function showSummary() {
      stopTimers();
      show('dr-run', false); show('dr-summary', true);
      var rep = buildReport();
      S.report = rep;
      try {
        var log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
        log.push({ at: rep.dateStr + ' ' + rep.timeStr.slice(0, 5), label: S.label, ok: rep.okAll, n: rep.total, avg: Math.round(rep.avg * 10) / 10, hints: rep.hintsAny });
        localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-60)));
      } catch (e) {}
      var rows = Object.keys(rep.byKind).map(function (k) {
        var x = rep.byKind[k];
        return '<tr><td>' + MOD_BY_ID[k].icon + ' ' + esc(MOD_BY_ID[k].title) + '</td><td>' + x.ok + '/' + x.n + '</td><td>' + pct(x.ok, x.n) + '%</td><td>' + (x.secs / x.n).toFixed(1) + ' s</td><td>' + (x.s1n ? x.s1 + '/' + x.s1n : '—') + '</td></tr>';
      }).join('');
      var errsHtml = rep.errList.length ? '<ul class="dr-ul">' + rep.errList.slice(0, 5).map(function (e) { return '<li>' + esc(e) + ' — ' + rep.errs[e] + '×</li>'; }).join('') + '</ul>' : '<p class="muted">Brak błędów 🎉</p>';
      $('dr-summary').innerHTML = '<div class="card">' +
        '<h2 style="margin:0 0 6px;">Podsumowanie — ' + esc(S.label) + '</h2>' +
        '<p style="font-size:1.08rem;"><strong>' + rep.okAll + '/' + rep.total + '</strong> (' + pct(rep.okAll, rep.total) + '%) • ' + S.optCount + ' opcji • śr. ' + rep.avg.toFixed(1) + ' s • z podpowiedzią: ' + rep.hintsAny + '</p>' +
        '<table class="dr-table"><thead><tr><th>Moduł</th><th>Wynik</th><th>%</th><th>Śr. czas</th><th>Dedukcja / Kroki pośr.</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<h3>Najczęstsze pułapki</h3>' + errsHtml +
        '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="download">⬇ Pobierz raport .md</button>' +
        '<button class="btn" type="button" data-act="copy">📋 Kopiuj raport</button>' +
        '<button class="btn" type="button" data-act="home">← Wróć do warsztatu</button></div></div>';
      renderHistory();
    }

    function download() {
      var rep = S.report;
      var name = 'mensa-raport-' + rep.dateStr + '-' + rep.timeStr.replace(/:/g, '') + '.md';
      var blob = new Blob([rep.md], { type: 'text/markdown;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }
    function copyReport(btn) {
      var rep = S.report;
      function done() { if (btn) { btn.textContent = '✓ Skopiowano'; } }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(rep.md).then(done, function () { window.prompt('Skopiuj:', rep.md); });
      else window.prompt('Skopiuj:', rep.md);
    }
    function goHome() {
      stopTimers(); show('dr-run', false); show('dr-summary', false); show('dr-home', true); renderHistory();
    }

    // ----- zdarzenia -----
    document.addEventListener('contextmenu', function (ev) {
      var opt = ev.target.closest('.dr-opt');
      if (opt && S && !S.answered && !opt.disabled) {
        ev.preventDefault();
        toggleElim(Number(opt.getAttribute('data-opt')));
      }
    });

    document.addEventListener('click', function (ev) {
      var elimEl = ev.target.closest('[data-elim]');
      if (elimEl) {
        ev.stopPropagation();
        ev.preventDefault();
        toggleElim(Number(elimEl.getAttribute('data-elim')));
        return;
      }

      var t = ev.target.closest('button');
      if (!t) return;

      if (t.hasAttribute('data-cfg-opt')) {
        cfg.optCount = Number(t.getAttribute('data-cfg-opt')); saveCfg(cfg); renderSettings();
      } else if (t.hasAttribute('data-cfg-mode')) {
        cfg.defMode = t.getAttribute('data-cfg-mode'); saveCfg(cfg); renderSettings();
      } else if (t.hasAttribute('data-cfg-lock')) {
        cfg.lockSecs = Number(t.getAttribute('data-cfg-lock')); saveCfg(cfg); renderSettings();
      } else if (t.hasAttribute('data-day')) {
        var d = DAYS[Number(t.getAttribute('data-day')) - 1];
        startQueue(d.title, d.queue.slice(), d.mode, d.lock, d.no);
      } else if (t.hasAttribute('data-prac')) {
        var k = t.getAttribute('data-prac');
        var m = t.getAttribute('data-m') || cfg.defMode;
        var count = k === 'mix' ? 6 : 5;
        startQueue(modTitle(k), [{ k: k, n: count }], m, cfg.lockSecs, 0);
      } else if (t.hasAttribute('data-newex')) {
        setLesson('les-' + t.getAttribute('data-newex'), MOD_BY_ID[t.getAttribute('data-newex')]);
      } else if (t.hasAttribute('data-lstep')) {
        var id = t.getAttribute('data-lel');
        lessons[id].step = Number(t.getAttribute('data-lstep'));
        lessons[id].paused = true;
        renderLesson(id);
      } else if (t.hasAttribute('data-lpause')) {
        var pid = t.getAttribute('data-lpause');
        lessons[pid].paused = !lessons[pid].paused;
        renderLesson(pid);
      } else if (t.hasAttribute('data-rstep')) {
        replay.step = Number(t.getAttribute('data-rstep'));
        replay.paused = true;
        renderReplayFrame();
      } else if (t.hasAttribute('data-rpause')) {
        replay.paused = !replay.paused;
        renderReplayFrame();
      } else if (t.hasAttribute('data-hint')) {
        setHint(Number(t.getAttribute('data-hint')));
      } else if (t.hasAttribute('data-opt')) {
        answer(Number(t.getAttribute('data-opt')));
      } else if (t.hasAttribute('data-act')) {
        var a = t.getAttribute('data-act');
        if (a === 'begin') { delete lessons.intro; nextProblem(); }
        else if (a === 'next') nextProblem();
        else if (a === 'nextstage') nextStage();
        else if (a === 'forceunlock') { S.forceUnlocked = true; S.lockNow = 0; tickClock(); }
        else if (a === 'quit') { if (S.results.length) showSummary(); else goHome(); }
        else if (a === 'download') download();
        else if (a === 'copy') copyReport(t);
        else if (a === 'home') goHome();
        else if (a === 'clearlog') { try { localStorage.removeItem(LOG_KEY); } catch (e) {} renderHistory(); }
      } else if (t.id === 'btn-theme') {
        var next = document.body.classList.contains('theme-light') ? 'dark' : 'light';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!S || $('dr-run').hidden) return;
      if (ev.key >= '1' && ev.key <= '8') {
        var b = document.querySelector('.dr-opt[data-opt="' + (Number(ev.key) - 1) + '"]');
        if (b && !b.disabled) answer(Number(ev.key) - 1);
      } else if (ev.key === 'h' || ev.key === 'H') {
        if (!S.answered) setHint(Math.min(3, S.hintLevel + 1));
      } else if (ev.key === 'Enter') {
        var nb = document.querySelector('[data-act="next"], [data-act="nextstage"], [data-act="begin"]');
        if (nb) nb.click();
      }
    });

    try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark'); } catch (e) { applyTheme('dark'); }
    renderSettings();
    renderHistory();
    renderPlan();
    renderModules();
    setInterval(lessonTick, 2400);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      MODULES: MODULES, DAYS: DAYS, RULES: RULES, GT: GT,
      rotW: rotW, applyOp: applyOp, drawFig: drawFig, drawDiffFig: drawDiffFig,
      genMix: genMix, bestAtomElimination: bestAtomElimination, evalSeqRule: evalSeqRule, evalCombo: evalCombo
    };
  } else {
    globalScope.Drill = { MODULES: MODULES, DAYS: DAYS, genMix: genMix };
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
      else initUI();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
