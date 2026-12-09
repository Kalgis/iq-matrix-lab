(function (globalScope) {
  'use strict';

  // =====================================================================
  // Warsztat Naprawczy — rozkład trudnych zadań EXTREME na kroki pośrednie.
  // Czysta logika (generatory) + UI. Generatory działają też w Node (test).
  // =====================================================================

  var THEME_KEY = 'mensa_prep_trainer_theme_v1';
  var LOG_KEY = 'mensa_drill_log_v1';
  var INK = '#0f172a';
  var AMBER = '#d97706';
  var RED = '#dc2626';
  var GREEN = '#16a34a';
  var BLUE = '#0284c7';

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function bitsV(n, len) {
    var v = [], i;
    for (i = 0; i < len; i++) v.push(0);
    var c = 0;
    while (c < n) { var k = rnd(len); if (!v[k]) { v[k] = 1; c++; } }
    return v;
  }
  function oneHot(i, len) {
    var v = [];
    for (var j = 0; j < len; j++) v.push(j === i ? 1 : 0);
    return v;
  }
  function F(t, v) { return { t: t, v: v }; }
  function key(f) { return f.t + ':' + f.v.join(''); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ---------- transformacje ----------
  var GT = {
    rotCW: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[c * 3 + (2 - r)] = v[r * 3 + c]; return o; },
    rotCCW: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[(2 - c) * 3 + r] = v[r * 3 + c]; return o; },
    rot180: function (v) { return v.slice().reverse(); },
    flipH: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[r * 3 + (2 - c)] = v[r * 3 + c]; return o; },
    flipV: function (v) { var o = new Array(9); for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o[(2 - r) * 3 + c] = v[r * 3 + c]; return o; }
  };
  var TF_SHORT = { rotCW: '↻ 90°', rotCCW: '↺ 90°', rot180: '180°', flipH: 'lustro L↔P', flipV: 'lustro G↔D' };
  var TF_LONG = {
    rotCW: 'Obrót 90° zgodnie z zegarem: lewy-górny róg → prawy-górny, prawy-górny → prawy-dolny, itd.',
    rotCCW: 'Obrót 90° przeciwnie do zegara: lewy-górny róg → lewy-dolny, lewy-dolny → prawy-dolny, itd.',
    rot180: 'Obrót 180°: każdy atom ląduje po przeciwnej stronie środka.',
    flipH: 'Lustro pionowe (L↔P): lewa kolumna zamienia się z prawą, środkowa zostaje.',
    flipV: 'Lustro poziome (G↔D): górny wiersz zamienia się z dolnym, środkowy zostaje.'
  };
  function rotW(v, k) {
    var o = new Array(8);
    for (var i = 0; i < 8; i++) o[(((i + k) % 8) + 8) % 8] = v[i];
    return o;
  }
  function applyOp(op, x, y) {
    return x.map(function (a, i) {
      var b = y[i];
      return op === 'xor' ? (a ^ b) : (op === 'and' ? (a & b) : (a | b));
    });
  }
  var OPN = { xor: 'XOR', and: 'AND', or: 'OR' };
  var OPS = { xor: '⊕', and: '∧', or: '∨' };
  var OP_CAP = {
    xor: 'XOR: pole świeci tylko wtedy, gdy świeci w DOKŁADNIE jednym obrazku — wspólne pola (czerwone ×) znikają.',
    and: 'AND: zostają tylko pola wspólne dla obu obrazków.',
    or: 'OR: suma — pole świeci, jeśli świeci w którymkolwiek obrazku.'
  };

  function rotLabel(k) { return k > 0 ? '↻ 90°' : '↺ 90°'; }

  // ---------- opcje odpowiedzi ----------
  function mutateFig(f) {
    var v = f.v.slice();
    var i = rnd(v.length);
    if (f.t === 's') v[i] = (v[i] + 1 + rnd(2)) % 3;
    else v[i] = v[i] ? 0 : 1;
    return F(f.t, v);
  }

  // cands: [[fig, errText], ...]; zwraca {opts, trap}
  function buildOptions(ansFig, cands, total) {
    var seen = {};
    seen[key(ansFig)] = 1;
    var opts = [{ fig: ansFig, correct: true, err: null }];
    var trap = 0;
    shuffle(cands.slice()).forEach(function (c) {
      if (opts.length >= total) return;
      var k = key(c[0]);
      if (seen[k]) return;
      seen[k] = 1;
      opts.push({ fig: c[0], correct: false, err: c[1] });
      trap++;
    });
    var guard = 0;
    while (opts.length < total && guard++ < 300) {
      var m = mutateFig(ansFig);
      var k2 = key(m);
      if (seen[k2]) continue;
      seen[k2] = 1;
      opts.push({ fig: m, correct: false, err: 'Pojedyncze pole / szprycha źle' });
    }
    shuffle(opts);
    return { opts: opts, trap: trap };
  }

  function trCands(A, chosen) {
    var out = [];
    var chosenRot = chosen.indexOf('rot') === 0;
    Object.keys(GT).forEach(function (n) {
      if (n === chosen) return;
      var nRot = n.indexOf('rot') === 0;
      var err;
      if (chosenRot && nRot) err = 'Zły kierunek lub kąt obrotu';
      else if (!chosenRot && !nRot) err = 'Zła oś lustra';
      else err = chosenRot ? 'Lustro zamiast obrotu' : 'Obrót zamiast lustra';
      out.push([F('g', GT[n](A)), err]);
    });
    out.push([F('g', A.slice()), 'Brak przekształcenia']);
    return out;
  }

  // ---------- elementy promptu ----------
  function IT(f, l, tk, hi) { return { f: f, l: l, tk: tk, hi: hi }; }
  function SEP(t) { return { sep: t }; }
  var BR = { br: true };
  var QF = { t: 'q', v: [] };

  function cancelHi(x, y) {
    var h = {};
    for (var i = 0; i < x.length; i++) if (x[i] && y[i]) h[i] = 'cancel';
    return h;
  }

  // =====================================================================
  // GENERATORY
  // =====================================================================

  // --- 1/2. pojedyncza transformacja (obrót / lustro) ---
  function genSingle(isMirror) {
    for (var tries = 0; tries < 400; tries++) {
      var A = bitsV(4, 9);
      var tfn = isMirror ? pick(['flipH', 'flipV']) : pick(['rotCW', 'rotCCW', 'rot180']);
      var TA = GT[tfn](A);
      if (key(F('g', TA)) === key(F('g', A))) continue;
      var b = buildOptions(F('g', TA), trCands(A, tfn), 6);
      if (b.trap < 4) continue;
      var tk = A.indexOf(1);
      var tk2 = GT[tfn](oneHot(tk, 9)).indexOf(1);
      var A_it = IT(F('g', A), 'A', tk);
      var TA_it = IT(F('g', TA), 'T(A)', tk2);
      var tfS = TF_SHORT[tfn];
      return {
        kind: isMirror ? 'mir' : 'rot',
        hasTrack: true,
        stages: [{
          title: 'Wybierz obraz A po przekształceniu: ' + tfS,
          items: [A_it, SEP(tfS + ' →'), IT(QF, '?')],
          options: b.opts, type: 'fig'
        }],
        direct: null,
        reveal: null,
        frames: [
          { items: [A_it], cap: 'Wybierz 1 atom (pomarańczowy). Resztę na razie ignoruj.' },
          { items: [A_it, SEP(tfS + ' →'), IT(QF, '?')], cap: TF_LONG[tfn] + ' Przenieś tylko ten atom.' },
          { items: [A_it, SEP(tfS + ' →'), TA_it], cap: 'Atom ląduje w polu pomarańczowym. Powtórz tę samą regułę dla 1–2 kolejnych atomów.' },
          { items: [IT(F('g', A), 'A'), SEP(tfS + ' →'), IT(F('g', TA), 'wynik'), SEP('✓')], cap: 'Szukaj opcji, w której KAŻDY atom jest w nowym miejscu — pozostałe odpadają po 1–2 atomach.' }
        ]
      };
    }
    throw new Error('genSingle failed');
  }

  // --- 3. A op B ---
  function genXor() {
    for (var tries = 0; tries < 400; tries++) {
      var A = bitsV(4, 9), B = bitsV(4, 9);
      var op = pick(['xor', 'and', 'or']);
      var ans = applyOp(op, A, B);
      if (sum(ans) < 2 || sum(ans) > 7) continue;
      var cands = [];
      ['xor', 'and', 'or'].forEach(function (o2) {
        if (o2 !== op) cands.push([F('g', applyOp(o2, A, B)), 'Zła operacja: ' + OPN[o2] + ' zamiast ' + OPN[op]]);
      });
      cands.push([F('g', A.slice()), 'Skopiowano samo A']);
      cands.push([F('g', B.slice()), 'Skopiowano samo B']);
      cands.push([F('g', applyOp(op, GT.flipH(A), B)), 'Niepotrzebnie odbito A']);
      var b = buildOptions(F('g', ans), cands, 6);
      if (b.trap < 4) continue;
      var items = [IT(F('g', A), 'A'), SEP(OPS[op] + ' ' + OPN[op]), IT(F('g', B), 'B'), SEP('='), IT(QF, '?')];
      var ovHi = op === 'xor' ? cancelHi(A, B) : null;
      return {
        kind: 'xor',
        hasTrack: false,
        stages: [{ title: 'Złóż A ' + OPS[op] + ' B (' + OPN[op] + ')', items: items, options: b.opts, type: 'fig' }],
        direct: null,
        reveal: null,
        frames: [
          { items: [IT(F('g', A), 'A'), SEP(OPS[op]), IT(F('g', B), 'B')], cap: 'Najpierw ustal operację (' + OPN[op] + '). ' + OP_CAP[op] },
          { items: [IT(F('g', A), 'A'), SEP(OPS[op]), IT(F('g', B), 'B'), SEP('='), IT(QF, '?')], cap: 'Sprawdzaj pole po polu, zaczynając od jednego rogu — po 2 polach odpadnie większość opcji.' },
          { items: [IT(F('g', A), 'A'), SEP(OPS[op]), IT(F('g', B), 'B'), SEP('='), IT(F('g', ans), 'wynik', null, ovHi)], cap: OP_CAP[op] },
          { items: [IT(F('g', A), 'A'), SEP(OPS[op]), IT(F('g', B), 'B'), SEP('='), IT(F('g', ans), 'wynik'), SEP('✓')], cap: 'Wynik gotowy. Przy XOR zawsze policz pola wspólne — to one znikają.' }
        ]
      };
    }
    throw new Error('genXor failed');
  }

  // --- 4/5. T(A) op B (obrót / lustro + łączenie) ---
  function genGridCombo(isMirror) {
    for (var tries = 0; tries < 600; tries++) {
      var A = bitsV(4, 9), B = bitsV(4, 9);
      var tfs = isMirror ? ['flipH', 'flipV'] : ['rotCW', 'rotCCW'];
      var tfn = pick(tfs);
      var other = tfs[0] === tfn ? tfs[1] : tfs[0];
      var op = pick(isMirror ? ['xor', 'and'] : ['xor', 'xor', 'or']);
      var TA = GT[tfn](A);
      var ans = applyOp(op, TA, B);
      if (key(F('g', TA)) === key(F('g', A))) continue;
      if (sum(ans) < 2 || sum(ans) > 7) continue;
      var cands = [
        [F('g', applyOp(op, A, B)), 'Nie przekształcono A — od razu ' + OPN[op]],
        [F('g', applyOp(op, GT[other](A), B)), isMirror ? 'Zła oś lustra' : 'Zły kierunek obrotu'],
        [F('g', applyOp(op, TA, GT[tfn](B))), 'Przekształcono też B (a miało zostać)']
      ];
      ['xor', 'and', 'or'].forEach(function (o2) {
        if (o2 !== op) cands.push([F('g', applyOp(o2, TA, B)), 'Zła operacja: ' + OPN[o2] + ' zamiast ' + OPN[op]]);
      });
      if (!isMirror) cands.push([F('g', applyOp(op, GT.rot180(A), B)), 'Obrót 180° zamiast 90°']);
      var fin = buildOptions(F('g', ans), cands, 6);
      if (fin.trap < 4) continue;
      var s1 = buildOptions(F('g', TA), trCands(A, tfn), 4);
      var tk = A.indexOf(1);
      var tk2 = GT[tfn](oneHot(tk, 9)).indexOf(1);
      var tfS = TF_SHORT[tfn];
      var A_it = IT(F('g', A), 'A', tk);
      var TA_it = IT(F('g', TA), 'T(A)', tk2);
      var B_it = IT(F('g', B), 'B');
      var ovHi = op === 'xor' ? cancelHi(TA, B) : null;
      return {
        kind: isMirror ? 'mirxor' : 'rotxor',
        hasTrack: true,
        stages: [
          { title: 'Krok 1 — jak wygląda A po: ' + tfS + '?', items: [A_it, SEP(tfS + ' →'), IT(QF, 'T(A)'), SEP('(B bez zmian)'), B_it], options: s1.opts, type: 'fig' },
          { title: 'Krok 2 — złóż T(A) ' + OPS[op] + ' B (' + OPN[op] + ')', items: [TA_it, SEP(OPS[op]), B_it, SEP('='), IT(QF, '?')], options: fin.opts, type: 'fig' }
        ],
        direct: {
          title: 'Wynik: A po ' + tfS + ', potem ' + OPN[op] + ' z B',
          items: [A_it, SEP(tfS + ', potem ' + OPS[op]), B_it, SEP('='), IT(QF, '?')]
        },
        reveal: [TA_it],
        frames: [
          { items: [A_it, B_it], cap: 'Dwa obrazy: A (zmienia się) i B (stały). Wybierz 1 atom w A (pomarańczowy).' },
          { items: [A_it, SEP(tfS + ' →'), TA_it, SEP(','), B_it], cap: 'KROK 1: ' + TF_LONG[tfn] + ' Najpierw przekształć A — dopiero potem łącz.' },
          { items: [TA_it, SEP(OPS[op]), B_it, SEP('='), IT(F('g', ans), 'wynik', null, ovHi)], cap: 'KROK 2: ' + OP_CAP[op] },
          { items: [TA_it, SEP(OPS[op]), B_it, SEP('='), IT(F('g', ans), 'wynik'), SEP('✓')], cap: 'Wynik. Pułapki: pominięty krok 1, zły kierunek, obrócone B, zła operacja — wszystkie są wśród opcji.' }
        ]
      };
    }
    throw new Error('genGridCombo failed');
  }

  // --- 6. Szprychy: A i B obracają się, potem łączenie ---
  function genSpokes() {
    for (var tries = 0; tries < 800; tries++) {
      var A = bitsV(3, 8), B = bitsV(3, 8);
      var combo = pick([[2, -2], [-2, 2], [2, 2], [-2, -2]]);
      var ka = combo[0], kb = combo[1];
      var TA = rotW(A, ka), TB = rotW(B, kb);
      var op = pick(['or', 'xor']);
      var ans = applyOp(op, TA, TB);
      var overlap = false;
      for (var i = 0; i < 8; i++) if (TA[i] && TB[i]) overlap = true;
      if (op === 'xor' && !overlap) continue;
      if (sum(ans) < 2) continue;
      var opo = op === 'xor' ? 'or' : 'xor';
      var cands = [
        [F('w', applyOp(op, A, B)), 'Brak obrotów'],
        [F('w', applyOp(op, rotW(A, -ka), TB)), 'Zły kierunek obrotu A'],
        [F('w', applyOp(op, TA, rotW(B, -kb))), 'Zły kierunek obrotu B'],
        [F('w', applyOp(op, TA, B)), 'Nie obrócono B'],
        [F('w', applyOp(op, A, TB)), 'Nie obrócono A'],
        [F('w', applyOp(opo, TA, TB)), 'Zła operacja: ' + OPN[opo] + ' zamiast ' + OPN[op]],
        [F('w', applyOp(op, rotW(A, 4), TB)), 'A obrócone o 180°']
      ];
      var fin = buildOptions(F('w', ans), cands, 6);
      if (fin.trap < 4) continue;
      var sA = buildOptions(F('w', TA), [[F('w', A), 'Brak obrotu A'], [F('w', rotW(A, -ka)), 'Zły kierunek obrotu A'], [F('w', rotW(A, 4)), '180° zamiast 90°']], 4);
      var sB = buildOptions(F('w', TB), [[F('w', B), 'Brak obrotu B'], [F('w', rotW(B, -kb)), 'Zły kierunek obrotu B'], [F('w', rotW(B, 4)), '180° zamiast 90°']], 4);
      var tkA = A.indexOf(1), tkB = B.indexOf(1);
      var tkA2 = (tkA + ka + 8) % 8, tkB2 = (tkB + kb + 8) % 8;
      var A_it = IT(F('w', A), 'A: ' + rotLabel(ka), tkA);
      var B_it = IT(F('w', B), 'B: ' + rotLabel(kb), tkB);
      var TA_it = IT(F('w', TA), 'T(A)', tkA2);
      var TB_it = IT(F('w', TB), 'T(B)', tkB2);
      var ovHi = op === 'xor' ? cancelHi(TA, TB) : null;
      return {
        kind: 'spokes',
        hasTrack: true,
        stages: [
          { title: 'Krok 1 — A po obrocie ' + rotLabel(ka), items: [A_it, SEP(rotLabel(ka) + ' →'), IT(QF, 'T(A)')], options: sA.opts, type: 'fig' },
          { title: 'Krok 2 — B po obrocie ' + rotLabel(kb), items: [B_it, SEP(rotLabel(kb) + ' →'), IT(QF, 'T(B)')], options: sB.opts, type: 'fig' },
          { title: 'Krok 3 — złóż T(A) ' + OPS[op] + ' T(B) (' + OPN[op] + ')', items: [TA_it, SEP(OPS[op]), TB_it, SEP('='), IT(QF, '?')], options: fin.opts, type: 'fig' }
        ],
        direct: {
          title: 'Wynik: A i B obracają się (strzałki), potem ' + OPN[op],
          items: [A_it, SEP(OPS[op]), B_it, SEP('='), IT(QF, '?')]
        },
        reveal: [TA_it, TB_it],
        frames: [
          { items: [A_it, B_it], cap: 'Oba koła się obracają — A: ' + rotLabel(ka) + ', B: ' + rotLabel(kb) + '. Zapamiętaj kierunki! Wybierz 1 szprychę w każdym.' },
          { items: [A_it, SEP(rotLabel(ka) + ' →'), TA_it, BR, B_it, SEP(rotLabel(kb) + ' →'), TB_it], cap: 'KROK 1–2: każda szprycha skacze o 2 miejsca (90°). Przenieś najpierw A, potem B.' },
          { items: [TA_it, SEP(OPS[op]), TB_it, SEP('='), IT(F('w', ans), 'wynik', null, ovHi)], cap: 'KROK 3: ' + (op === 'xor' ? 'XOR — szprychy wspólne (czerwone) znikają.' : 'OR — suma wszystkich szprych.') },
          { items: [TA_it, SEP(OPS[op]), TB_it, SEP('='), IT(F('w', ans), 'wynik'), SEP('✓')], cap: 'Zamiast patrzeć na 5 szprych, sprawdź jedną (12:00) — odpadnie 5 z 8 opcji.' }
        ]
      };
    }
    throw new Error('genSpokes failed');
  }

  // --- 7. 3 stany: SET / suma mod 3 / różnica mod 3 ---
  var RULES = {
    SET: { label: 'SET — takie same zostają, różne → trzeci stan', short: 'SET', fn: function (a, b) { return a === b ? a : 3 - a - b; } },
    ADD: { label: 'Suma mod 3 — (A + B) mod 3', short: 'Suma mod 3', fn: function (a, b) { return (a + b) % 3; } },
    SUB: { label: 'Różnica mod 3 — (A − B) mod 3', short: 'Różnica mod 3', fn: function (a, b) { return (a - b + 3) % 3; } }
  };
  function applyRule(r, A, B) { return A.map(function (a, i) { return RULES[r].fn(a, B[i]); }); }
  function randTri() { var v = []; for (var i = 0; i < 4; i++) v.push(rnd(3)); return v; }

  function genMod3() {
    var names = ['SET', 'ADD', 'SUB'];
    for (var tries = 0; tries < 1000; tries++) {
      var rule = pick(names);
      var ex = [];
      var i;
      for (i = 0; i < 2; i++) {
        var a = randTri(), b = randTri();
        ex.push({ A: a, B: b, C: applyRule(rule, a, b) });
      }
      var ok = true;
      names.forEach(function (n) {
        if (n === rule) return;
        var consistent = ex.every(function (e) { return key(F('s', applyRule(n, e.A, e.B))) === key(F('s', e.C)); });
        if (consistent) ok = false;
      });
      if (!ok) continue;
      var tA = randTri(), tB = randTri();
      var outs = names.map(function (n) { return key(F('s', applyRule(n, tA, tB))); });
      if (outs[0] === outs[1] || outs[1] === outs[2] || outs[0] === outs[2]) continue;
      var ans = applyRule(rule, tA, tB);
      // komórka rozróżniająca w przykładzie 1
      var tk = 0;
      for (i = 0; i < 4; i++) {
        var vals = names.map(function (n) { return RULES[n].fn(ex[0].A[i], ex[0].B[i]); });
        if (!(vals[0] === vals[1] && vals[1] === vals[2])) { tk = i; break; }
      }
      var cands = [];
      names.forEach(function (n) {
        if (n !== rule) cands.push([F('s', applyRule(n, tA, tB)), 'Zastosowano regułę: ' + RULES[n].short]);
      });
      var fin = buildOptions(F('s', ans), cands, 6);
      var ruleOpts = shuffle(names.map(function (n) {
        return { text: RULES[n].label, correct: n === rule, err: 'Pomylona reguła: ' + RULES[n].short };
      }));
      var rowEx = function (e, tkk) {
        return [IT(F('s', e.A), 'A', tkk), SEP('+'), IT(F('s', e.B), 'B', tkk), SEP('='), IT(F('s', e.C), 'C', tkk)];
      };
      var ex1 = rowEx(ex[0], tk), ex2 = rowEx(ex[1], tk);
      var testRow = [IT(F('s', tA), 'A'), SEP('+'), IT(F('s', tB), 'B'), SEP('='), IT(QF, '?')];
      var testRowAns = [IT(F('s', tA), 'A'), SEP('+'), IT(F('s', tB), 'B'), SEP('='), IT(F('s', ans), 'wynik'), SEP('✓')];
      return {
        kind: 'mod3',
        hasTrack: true,
        stages: [
          { title: 'Krok 1 — jaka reguła łączy A i B w C (w OBU przykładach)?', items: ex1.concat([BR], ex2), options: ruleOpts, type: 'text' },
          { title: 'Krok 2 — zastosuj regułę do nowej pary', items: ex1.concat([BR], ex2, [BR], testRow), options: fin.opts, type: 'fig' }
        ],
        direct: {
          title: 'Odkryj regułę z dwóch przykładów i policz ostatnią parę',
          items: ex1.concat([BR], ex2, [BR], testRow)
        },
        reveal: [SEP('Reguła: ' + RULES[rule].label)],
        frames: [
          { items: ex1, cap: 'Stany pola: pusty = 0, kreski = 1, pełny = 2. Zacznij od jednej komórki (pomarańczowa).' },
          { items: ex1.concat([BR], ex2), cap: 'Sprawdź tę komórkę w OBU przykładach. Jedna para „2 + 2” albo „1 + 1” zwykle rozstrzyga regułę.' },
          { items: ex1.concat([BR], [SEP('Reguła: ' + RULES[rule].short)]), cap: 'Pasuje do obu przykładów: ' + RULES[rule].label + '. Pozostałe reguły odpadają.' },
          { items: testRowAns, cap: 'Policz 1 komórkę nową regułą, skreśl opcje z innym stanem — zostaje jedna.' }
        ]
      };
    }
    throw new Error('genMod3 failed');
  }

  var MODULES = [
    { id: 'rot', icon: '🔄', title: 'Obrót atomu', gen: function () { return genSingle(false); },
      rule: 'Śledź JEDEN atom (pomarańczowy). 90° CW: lewy-górny → prawy-górny → prawy-dolny → lewy-dolny.',
      trap: 'Mylenie kierunku (CW/CCW) i obrotu 90° z 180°. Nie obracaj całego obrazu — tylko atom.' },
    { id: 'mir', icon: '🪞', title: 'Lustro', gen: function () { return genSingle(true); },
      rule: 'Lustro L↔P zamienia kolumny, lustro G↔D zamienia wiersze. Środek (oś) zostaje w miejscu.',
      trap: 'Pomylenie lustra z obrotem 180° i pomylenie osi pionowej z poziomą.' },
    { id: 'xor', icon: '⊕', title: 'XOR / AND / OR', gen: genXor,
      rule: 'XOR — wspólne pola znikają. AND — zostają tylko wspólne. OR — suma. Zawsze najpierw nazwij operację.',
      trap: 'Przy XOR zapomnienie, że pole wspólne GASNĄ; zamiana XOR z OR.' },
    { id: 'rotxor', icon: '🔗', title: 'Obrót + łączenie', gen: function () { return genGridCombo(false); },
      rule: 'Dwa kroki, nigdy jednocześnie: 1) przekształć A (atom po atomie), 2) dopiero potem XOR/OR z B.',
      trap: 'Pominięcie kroku 1, zły kierunek obrotu, obrócenie także B — to Twoje błędy z EXTREME.' },
    { id: 'mirxor', icon: '🪞⊕', title: 'Lustro + łączenie', gen: function () { return genGridCombo(true); },
      rule: 'Najpierw odbij A (wybierz oś!), potem XOR/AND z B. Wynik kroku 1 sprawdź, zanim go złożysz.',
      trap: 'Zła oś lustra i złożenie nieodbitego A z B.' },
    { id: 'spokes', icon: '🎡', title: 'Podwójny obrót (szprychy)', gen: genSpokes,
      rule: 'A i B obracają się (czasem w przeciwne strony). Obróć każde osobno, dopiero potem OR/XOR. Sprawdź 1 szprychę.',
      trap: 'Ten sam kierunek dla A i B oraz patrzenie na 5 szprych naraz — to Twoje 0/3 z dziś.' },
    { id: 'mod3', icon: '🎚️', title: '3 stany: SET / mod 3', gen: genMod3,
      rule: 'Odkryj regułę z dwóch przykładów (1 komórka, para „2+2”/„1+1”), potem policz ostatnią parę tą regułą.',
      trap: 'Traktowanie kreskowania i czerni jak zwykłego XOR; zgadywanie reguły z jednego przykładu.' }
  ];
  var MOD_BY_ID = {};
  MODULES.forEach(function (m) { MOD_BY_ID[m.id] = m; });

  var DAYS = [
    { no: 1, title: 'Dzień 1 — Widzę każdy krok', time: '≈ 25 min', lock: 0,
      desc: 'Pełne prowadzenie: pomarańczowy atom, każdy krok pośredni sprawdzany osobno. Cel: zobaczyć, GDZIE wpadasz w pułapkę.',
      queue: [{ k: 'rot', n: 4, m: 'guided' }, { k: 'mir', n: 4, m: 'guided' }, { k: 'rotxor', n: 4, m: 'guided' }, { k: 'mirxor', n: 4, m: 'guided' }, { k: 'spokes', n: 4, m: 'guided' }, { k: 'mod3', n: 3, m: 'guided' }] },
    { no: 2, title: 'Dzień 2 — Kroki na życzenie', time: '≈ 20 min', lock: 30,
      desc: 'Jedno pytanie na zadanie, kroki pośrednie tylko po kliknięciu 💡. Odpowiedź odblokowuje się po 30 s (cierpliwość jak na teście).',
      queue: [{ k: 'rotxor', n: 5, m: 'hint' }, { k: 'mirxor', n: 4, m: 'hint' }, { k: 'spokes', n: 5, m: 'hint' }, { k: 'mod3', n: 4, m: 'hint' }] },
    { no: 3, title: 'Dzień 3 — Bez podpowiedzi (lekko!)', time: '≤ 10 min', lock: 20,
      desc: 'Krótki test na świeżo, bez podpowiedzi i bez presji. To dzień lżejszy — zatrzymaj się po ostatnim zadaniu kolejki.',
      queue: [{ k: 'rotxor', n: 3, m: 'blind' }, { k: 'spokes', n: 3, m: 'blind' }, { k: 'mirxor', n: 2, m: 'blind' }] }
  ];

  // =====================================================================
  // RYSOWANIE
  // =====================================================================
  function drawFig(f, o) {
    o = o || {};
    var sz = o.size || 64;
    var hi = o.hi || {};
    var tk = (o.tk !== undefined && o.tk !== null) ? o.tk : -1;
    var i, s = '<svg viewBox="0 0 60 60" width="' + sz + '" height="' + sz + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="58" height="58" rx="6" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>';
    if (f.t === 'q') {
      return s + '<text x="30" y="40" font-size="30" font-weight="800" text-anchor="middle" fill="#94a3b8">?</text></svg>';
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
          s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="14" height="14" rx="2" fill="' + (i === tk ? AMBER : INK) + '"/>';
        }
      }
      return s + '</svg>';
    }
    if (f.t === 'w') {
      s += '<circle cx="30" cy="30" r="25" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>';
      for (i = 0; i < 8; i++) {
        var rad = (i * 45 - 90) * Math.PI / 180;
        var ex = (30 + 25 * Math.cos(rad)).toFixed(1), ey = (30 + 25 * Math.sin(rad)).toFixed(1);
        s += '<circle cx="' + ex + '" cy="' + ey + '" r="1.6" fill="#cbd5e1"/>';
      }
      for (i = 0; i < 8; i++) {
        var on = f.v[i] === 1, cancel = hi[i] === 'cancel';
        if (!on && !cancel) continue;
        var r2 = (i * 45 - 90) * Math.PI / 180;
        var x2 = (30 + 22 * Math.cos(r2)).toFixed(1), y2 = (30 + 22 * Math.sin(r2)).toFixed(1);
        s += '<line x1="30" y1="30" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (cancel ? RED : (i === tk ? AMBER : INK)) + '" stroke-width="' + (cancel ? 2.4 : 3.4) + '" stroke-linecap="round"' + (cancel ? ' stroke-dasharray="3 3"' : '') + '/>';
      }
      s += '<circle cx="30" cy="30" r="2.6" fill="' + INK + '"/>';
      s += '<text x="30" y="9" font-size="6.5" font-weight="700" text-anchor="middle" fill="#94a3b8">12</text>';
      return s + '</svg>';
    }
    if (f.t === 's') {
      for (i = 0; i < 4; i++) {
        var cx = 6 + (i % 2) * 25, cy = 6 + Math.floor(i / 2) * 25;
        var fill = f.v[i] === 0 ? '#ffffff' : (f.v[i] === 1 ? 'url(#dHatch)' : INK);
        s += '<rect x="' + cx + '" y="' + cy + '" width="22" height="22" rx="3" fill="' + fill + '" stroke="' + (i === tk ? AMBER : INK) + '" stroke-width="' + (i === tk ? 3.4 : 1.8) + '"/>';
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
      return '<div class="dr-fig">' + drawFig(it.f, { size: size, hi: it.hi, tk: tk }) + (it.l ? '<small>' + esc(it.l) + '</small>' : '') + '</div>';
    }).join('');
  }

  // =====================================================================
  // UI
  // =====================================================================
  function initUI() {
    var $ = function (id) { return document.getElementById(id); };
    var S = null;
    var lessons = {};
    var lessonIdx = 0;

    function applyTheme(theme) {
      var btn = $('btn-theme');
      if (theme === 'light') { document.body.classList.add('theme-light'); if (btn) btn.textContent = 'Motyw: Jasny'; }
      else { document.body.classList.remove('theme-light'); if (btn) btn.textContent = 'Motyw: Ciemny'; }
    }

    // ----- lekcje (animowane) -----
    function lessonCardHtml(elId, mod) {
      return '<div class="dr-stage" id="' + elId + '-stage"></div>' +
        '<div class="atlas-caption" id="' + elId + '-cap" style="margin-top:8px;"></div>' +
        '<div class="dr-lpills" id="' + elId + '-pills">' + [0, 1, 2, 3].map(function (n) {
          return '<button type="button" class="atlas-step-btn" data-lstep="' + n + '" data-lel="' + elId + '">Krok ' + (n + 1) + '</button>';
        }).join('') + '</div>';
    }
    function setLesson(elId, mod) {
      lessons[elId] = { mod: mod, p: mod.gen(), step: 0, paused: false };
      renderLesson(elId);
    }
    function renderLesson(elId) {
      var L = lessons[elId];
      var stage = $(elId + '-stage');
      if (!L || !stage) return;
      var fr = L.p.frames[L.step];
      stage.innerHTML = '<div class="dr-row">' + itemsHtml(fr.items, 50, true) + '</div>';
      $(elId + '-cap').textContent = fr.cap;
      var pills = $(elId + '-pills');
      if (pills) {
        var bs = pills.querySelectorAll('button');
        for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', i === L.step);
      }
    }
    function lessonTick() {
      Object.keys(lessons).forEach(function (id) {
        var L = lessons[id];
        if (!L.paused && $(id + '-stage')) { L.step = (L.step + 1) % 4; renderLesson(id); }
      });
    }

    // ----- plan dni -----
    function renderPlan() {
      $('dr-plan').innerHTML = DAYS.map(function (d) {
        var rows = d.queue.map(function (q) {
          return '<li>' + MOD_BY_ID[q.k].icon + ' ' + esc(MOD_BY_ID[q.k].title) + ' × ' + q.n + '</li>';
        }).join('');
        return '<article class="card dr-day">' +
          '<span class="pill">' + esc(d.time) + '</span>' +
          '<h3 style="margin:8px 0 4px;">' + esc(d.title) + '</h3>' +
          '<p class="muted" style="font-size:0.85rem; margin:0 0 6px;">' + esc(d.desc) + '</p>' +
          '<ul class="dr-ul">' + rows + '</ul>' +
          '<button class="btn btn-primary" type="button" data-day="' + d.no + '">▶ Start kolejki (Dzień ' + d.no + ')</button>' +
          '</article>';
      }).join('');
    }

    function renderModules() {
      $('dr-modules').innerHTML = MODULES.map(function (m) {
        return '<article class="card dr-mod">' +
          '<div class="dr-mod-head"><h3 style="margin:0;">' + m.icon + ' ' + esc(m.title) + '</h3>' +
          '<button class="btn" type="button" data-newex="' + m.id + '" style="padding:4px 9px; font-size:0.78rem;">🔀 Inny przykład</button></div>' +
          lessonCardHtml('les-' + m.id, m) +
          '<div class="atlas-meta-list" style="margin-top:8px;"><div><strong>Zasada:</strong> ' + esc(m.rule) + '</div><div><strong>Pułapka:</strong> ' + esc(m.trap) + '</div></div>' +
          '<div class="dr-btnrow">' +
          '<button class="btn btn-primary" type="button" data-prac="' + m.id + '" data-m="guided">Ćwicz 5 — z krokami</button>' +
          '<button class="btn" type="button" data-prac="' + m.id + '" data-m="hint">Z 💡 na życzenie</button>' +
          '<button class="btn" type="button" data-prac="' + m.id + '" data-m="blind">Bez podpowiedzi</button>' +
          '</div></article>';
      }).join('');
      MODULES.forEach(function (m) { setLesson('les-' + m.id, m); });
    }

    // ----- sesja ćwiczeń -----
    function show(id, on) { var e = $(id); if (e) e.hidden = !on; }
    function stopTimer() { if (S && S.timerId) { clearInterval(S.timerId); S.timerId = null; } }

    function startQueue(label, queue, lockOverride, dayNo) {
      stopTimer();
      S = { label: label, dayNo: dayNo || 0, queue: queue, qi: 0, done: 0, lockDefault: lockOverride, results: [], timerId: null, started: Date.now() };
      show('dr-home', false); show('dr-summary', false); show('dr-run', true);
      showIntro();
      window.scrollTo(0, 0);
    }

    function curItem() { return S.queue[S.qi]; }
    function curLock() {
      var it = curItem();
      return it.lock !== undefined ? it.lock : S.lockDefault;
    }

    function showIntro() {
      stopTimer();
      var it = curItem(), mod = MOD_BY_ID[it.k];
      var modeTxt = it.m === 'guided' ? 'z pełnym prowadzeniem (kroki + pomarańczowy atom)' : (it.m === 'hint' ? 'z krokami na życzenie (💡)' : 'bez podpowiedzi');
      $('dr-run').innerHTML =
        '<div class="card">' +
        '<div class="dr-runhead"><span class="pill">' + esc(S.label) + ' • moduł ' + (S.qi + 1) + '/' + S.queue.length + '</span>' +
        '<button class="btn" type="button" data-act="quit">✖ Zakończ</button></div>' +
        '<h2 style="margin:10px 0 4px;">' + mod.icon + ' ' + esc(mod.title) + ' — ' + it.n + ' zadań, ' + modeTxt + '</h2>' +
        lessonCardHtml('intro', mod) +
        '<div class="atlas-meta-list" style="margin-top:8px;"><div><strong>Zasada:</strong> ' + esc(mod.rule) + '</div><div><strong>Pułapka:</strong> ' + esc(mod.trap) + '</div></div>' +
        (curLock() > 0 && it.m !== 'guided' ? '<p class="muted" style="font-size:0.85rem;">⏳ Odpowiedź odblokuje się po ' + curLock() + ' s — używaj tego czasu na eliminację, nie na zgadywanie.</p>' : '') +
        '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="begin">Zaczynam →</button></div></div>';
      setLesson('intro', mod);
    }

    function nextProblem() {
      var it = curItem();
      if (S.done >= it.n) {
        S.qi++; S.done = 0;
        if (S.qi >= S.queue.length) { showSummary(); return; }
        showIntro();
        return;
      }
      var mod = MOD_BY_ID[it.k];
      S.cur = mod.gen();
      S.mode = it.m;
      S.stageIdx = 0;
      S.revealed = false;
      S.answered = false;
      S.stageOk = [];
      S.t0 = Date.now();
      S.tStage = Date.now();
      renderProblem();
    }

    function activeStages() {
      var p = S.cur;
      if (S.mode === 'guided') return p.stages;
      var last = p.stages[p.stages.length - 1];
      if (p.direct) return [{ title: p.direct.title, items: p.direct.items, options: last.options, type: last.type }];
      return [last];
    }

    function showTrackNow() {
      if (S.mode === 'guided') return true;
      return S.mode === 'hint' && S.revealed;
    }

    function renderProblem() {
      stopTimer();
      var it = curItem(), mod = MOD_BY_ID[it.k];
      var stages = activeStages();
      var st = stages[S.stageIdx];
      var isFinal = S.stageIdx === stages.length - 1;
      var lock = isFinal ? curLock() : 0;
      if (S.mode === 'guided') lock = isFinal ? Math.min(curLock(), 0) : 0;
      S.lockNow = lock;
      var html = '<div class="card">' +
        '<div class="dr-runhead"><span class="pill">' + esc(S.label) + ' • ' + mod.icon + ' ' + esc(mod.title) + ' • zad. ' + (S.done + 1) + '/' + it.n + '</span>' +
        '<span class="pill" id="dr-clock">0 s</span>' +
        '<button class="btn" type="button" data-act="quit">✖ Zakończ</button></div>' +
        '<h3 style="margin:10px 0 6px;">' + esc(st.title) + (stages.length > 1 ? ' <span class="muted" style="font-size:0.8rem;">(krok ' + (S.stageIdx + 1) + '/' + stages.length + ')</span>' : '') + '</h3>' +
        '<div class="dr-row dr-prompt">' + itemsHtml(st.items, 72, showTrackNow()) + '</div>';
      if (S.mode === 'hint') {
        var rev = S.cur.reveal;
        html += '<div class="dr-hintbar">' + (S.revealed
          ? ((rev ? '<div class="dr-row">' + itemsHtml(rev, 56, true) + '</div>' : '') + '<span class="muted" style="font-size:0.82rem;">💡 Podpowiedź użyta — pomarańczowy atom pokazuje, co śledzić.</span>')
          : '<button class="btn" type="button" data-act="hint">💡 Pokaż krok pośredni (liczone jako podpowiedź)</button>') + '</div>';
      }
      html += '<div id="dr-lock" class="muted" style="font-size:0.85rem; min-height:20px; margin-top:8px;"></div>' +
        '<div class="dr-opts ' + (st.type === 'text' ? 'dr-opts-text' : '') + '" id="dr-opts">' +
        st.options.map(function (o, i) {
          var inner = st.type === 'text' ? '<span>' + esc(o.text) + '</span>' : drawFig(o.fig, { size: 76 });
          return '<button type="button" class="dr-opt" data-opt="' + i + '"><b>' + (i + 1) + '</b>' + inner + '</button>';
        }).join('') + '</div>' +
        '<div id="dr-fb"></div></div>';
      $('dr-run').innerHTML = html;
      S.timerId = setInterval(tickClock, 200);
      tickClock();
    }

    function tickClock() {
      if (!S || S.answered) return;
      var clock = $('dr-clock');
      var el = Math.floor((Date.now() - S.t0) / 1000);
      if (clock) clock.textContent = el + ' s';
      var remain = S.lockNow - (Date.now() - S.tStage) / 1000;
      var btns = document.querySelectorAll('.dr-opt');
      var locked = remain > 0;
      for (var i = 0; i < btns.length; i++) btns[i].disabled = locked;
      var lk = $('dr-lock');
      if (lk) lk.textContent = locked ? '⏳ Myśl jeszcze ' + Math.ceil(remain) + ' s — śledź 1 atom, skreślaj opcje (nie zgaduj).' : '';
    }

    function answer(idx) {
      if (!S || S.answered) return;
      var stages = activeStages();
      var st = stages[S.stageIdx];
      var isFinal = S.stageIdx === stages.length - 1;
      var remain = S.lockNow - (Date.now() - S.tStage) / 1000;
      if (remain > 0) return;
      var chosen = st.options[idx];
      if (!chosen) return;
      S.answered = true;
      stopTimer();
      var btns = document.querySelectorAll('.dr-opt');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        if (st.options[i].correct) btns[i].classList.add('dr-ok');
        else if (i === idx) btns[i].classList.add('dr-bad');
      }
      S.stageOk.push(!!chosen.correct);
      S.lastErr = chosen.correct ? null : chosen.err;
      var fb = '';
      if (chosen.correct) fb += '<div class="dr-fb dr-fb-ok">✓ Dobrze.</div>';
      else fb += '<div class="dr-fb dr-fb-bad">✗ Pomyłka: <strong>' + esc(chosen.err || 'inna odpowiedź') + '</strong>. Poprawna opcja jest zaznaczona na zielono.</div>';
      if (!isFinal) {
        fb += '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="nextstage">Dalej do kroku ' + (S.stageIdx + 2) + ' →</button></div>';
      } else {
        var secs = (Date.now() - S.t0) / 1000;
        var finalOk = !!chosen.correct;
        S.results.push({
          kind: S.cur.kind, ok: finalOk, secs: secs, hint: S.mode === 'hint' && S.revealed,
          mode: S.mode, stageOk: S.stageOk.slice(), err: chosen.correct ? null : chosen.err
        });
        S.done++;
        var fr = S.cur.frames[3];
        fb += '<div class="dr-solution"><div class="muted" style="font-size:0.82rem; margin-bottom:4px;">Rozwiązanie krok po kroku:</div>' +
          '<div class="dr-row">' + itemsHtml(S.cur.frames[1].items, 46, true) + '</div>' +
          '<div class="dr-row">' + itemsHtml(S.cur.frames[2].items, 46, true) + '</div>' +
          '<div class="atlas-caption" style="margin-top:6px;">' + esc(S.cur.frames[2].cap) + '</div></div>' +
          '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="next">' + (S.done >= curItem().n && S.qi >= S.queue.length - 1 ? 'Zakończ i zobacz podsumowanie →' : 'Dalej (Enter) →') + '</button>' +
          '<span class="muted" style="font-size:0.82rem;">Czas: ' + secs.toFixed(0) + ' s</span></div>';
      }
      $('dr-fb').innerHTML = fb;
    }

    function nextStage() {
      S.stageIdx++;
      S.answered = false;
      S.tStage = Date.now();
      renderProblem();
    }

    // ----- podsumowanie -----
    function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
    function buildReport() {
      var byKind = {}, errs = {}, total = 0, okAll = 0, secsAll = 0, hints = 0;
      S.results.forEach(function (r) {
        var k = byKind[r.kind] || (byKind[r.kind] = { n: 0, ok: 0, secs: 0, s1: 0, s1n: 0 });
        k.n++; k.secs += r.secs; if (r.ok) k.ok++;
        if (r.stageOk.length > 1) { k.s1n++; if (r.stageOk.slice(0, -1).every(Boolean)) k.s1++; }
        total++; secsAll += r.secs; if (r.ok) okAll++; if (r.hint) hints++;
        if (r.err) errs[r.err] = (errs[r.err] || 0) + 1;
      });
      var d = new Date();
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var dateStr = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var timeStr = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      var avg = total ? (secsAll / total) : 0;
      var errList = Object.keys(errs).sort(function (a, b) { return errs[b] - errs[a]; });
      var weakest = Object.keys(byKind).filter(function (k) { return pct(byKind[k].ok, byKind[k].n) < 70; }).map(function (k) { return MOD_BY_ID[k].title + ' (' + pct(byKind[k].ok, byKind[k].n) + '%)'; });
      var md = '# Raport Sesji — Warsztat Naprawczy (' + S.label + ') (' + dateStr + ', ' + timeStr + ')\n\n' +
        '- **Wynik:** ' + okAll + '/' + total + ' (' + pct(okAll, total) + '%)\n' +
        '- **Średni czas na zadanie:** ' + avg.toFixed(1) + 's\n' +
        '- **Użyte podpowiedzi 💡:** ' + hints + '\n' +
        '- **Najczęstsze błędy:** ' + (errList.length ? errList.slice(0, 3).map(function (e) { return e + ' (' + errs[e] + '×)'; }).join('; ') : 'brak') + '\n\n' +
        '## Rozbicie wg modułu\n\n| Moduł | Wynik | Skuteczność | Śr. czas | Kroki pośrednie OK |\n| :--- | :---: | :---: | :---: | :---: |\n';
      Object.keys(byKind).forEach(function (k) {
        var x = byKind[k];
        md += '| ' + MOD_BY_ID[k].title + ' | ' + x.ok + '/' + x.n + ' | ' + pct(x.ok, x.n) + '% | ' + (x.secs / x.n).toFixed(1) + 's | ' + (x.s1n ? x.s1 + '/' + x.s1n : '—') + ' |\n';
      });
      md += '\n## Wiersz do tabeli wyników (Markdown)\n\n| ' + dateStr + ' | Warsztat Naprawczy — ' + S.label + ' | ' + okAll + '/' + total + ' (' + pct(okAll, total) + '%) | ' + avg.toFixed(1) + 's | ' +
        (weakest.length ? weakest.join(', ') : 'Brak') + ' | Do uzupełnienia |\n';
      return { md: md, byKind: byKind, errs: errs, errList: errList, total: total, okAll: okAll, avg: avg, hints: hints, dateStr: dateStr, timeStr: timeStr };
    }

    function showSummary() {
      stopTimer();
      show('dr-run', false); show('dr-summary', true);
      var rep = buildReport();
      S.report = rep;
      try {
        var log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
        log.push({ at: rep.dateStr + ' ' + rep.timeStr, label: S.label, ok: rep.okAll, n: rep.total, avg: Math.round(rep.avg * 10) / 10 });
        localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-60)));
      } catch (e) {}
      var rows = Object.keys(rep.byKind).map(function (k) {
        var x = rep.byKind[k];
        return '<tr><td>' + MOD_BY_ID[k].icon + ' ' + esc(MOD_BY_ID[k].title) + '</td><td>' + x.ok + '/' + x.n + '</td><td>' + pct(x.ok, x.n) + '%</td><td>' + (x.secs / x.n).toFixed(1) + ' s</td><td>' + (x.s1n ? x.s1 + '/' + x.s1n : '—') + '</td></tr>';
      }).join('');
      var errsHtml = rep.errList.length ? '<ul class="dr-ul">' + rep.errList.slice(0, 5).map(function (e) { return '<li>' + esc(e) + ' — ' + rep.errs[e] + '×</li>'; }).join('') + '</ul>' : '<p class="muted">Brak błędów 🎉</p>';
      $('dr-summary').innerHTML = '<div class="card">' +
        '<h2 style="margin:0 0 6px;">Podsumowanie — ' + esc(S.label) + '</h2>' +
        '<p style="font-size:1.1rem;"><strong>' + rep.okAll + '/' + rep.total + '</strong> (' + pct(rep.okAll, rep.total) + '%) • śr. ' + rep.avg.toFixed(1) + ' s • podpowiedzi: ' + rep.hints + '</p>' +
        '<table class="dr-table"><thead><tr><th>Moduł</th><th>Wynik</th><th>%</th><th>Śr. czas</th><th>Kroki pośr. OK</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<h3>Najczęstsze pułapki</h3>' + errsHtml +
        '<p class="muted" style="font-size:0.85rem;">„Kroki pośr. OK” = ile razy poprawnie zrobiłeś obrót / lustro / regułę ZANIM złożyłeś wynik. Jeśli tu jest dużo, a wynik końcowy niski — problem leży w łączeniu; jeśli tu mało — w samej transformacji.</p>' +
        '<div class="dr-btnrow"><button class="btn btn-primary" type="button" data-act="download">⬇ Pobierz raport .md</button>' +
        '<button class="btn" type="button" data-act="copy">📋 Kopiuj raport</button>' +
        '<button class="btn" type="button" data-act="home">← Wróć do warsztatu</button></div></div>';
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
      stopTimer(); show('dr-run', false); show('dr-summary', false); show('dr-home', true);
    }

    // ----- zdarzenia -----
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest('button');
      if (!t) return;
      if (t.hasAttribute('data-day')) {
        var d = DAYS[Number(t.getAttribute('data-day')) - 1];
        var q = d.queue.map(function (x) { return { k: x.k, n: x.n, m: x.m }; });
        startQueue(d.title, q, d.lock, d.no);
      } else if (t.hasAttribute('data-prac')) {
        var m = t.getAttribute('data-m');
        startQueue(MOD_BY_ID[t.getAttribute('data-prac')].title, [{ k: t.getAttribute('data-prac'), n: 5, m: m }], m === 'guided' ? 0 : 30, 0);
      } else if (t.hasAttribute('data-newex')) {
        setLesson('les-' + t.getAttribute('data-newex'), MOD_BY_ID[t.getAttribute('data-newex')]);
      } else if (t.hasAttribute('data-lstep')) {
        var id = t.getAttribute('data-lel');
        lessons[id].step = Number(t.getAttribute('data-lstep'));
        lessons[id].paused = true;
        renderLesson(id);
      } else if (t.hasAttribute('data-opt')) {
        answer(Number(t.getAttribute('data-opt')));
      } else if (t.hasAttribute('data-act')) {
        var a = t.getAttribute('data-act');
        if (a === 'begin') { delete lessons.intro; nextProblem(); }
        else if (a === 'next') nextProblem();
        else if (a === 'nextstage') nextStage();
        else if (a === 'hint') { S.revealed = true; var keepAns = S.answered; renderProblem(); S.answered = keepAns; }
        else if (a === 'quit') { if (S.results.length) showSummary(); else goHome(); }
        else if (a === 'download') download();
        else if (a === 'copy') copyReport(t);
        else if (a === 'home') goHome();
      } else if (t.id === 'btn-theme') {
        var next = document.body.classList.contains('theme-light') ? 'dark' : 'light';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!S || $('dr-run').hidden) return;
      if (ev.key >= '1' && ev.key <= '6') {
        var b = document.querySelector('.dr-opt[data-opt="' + (Number(ev.key) - 1) + '"]');
        if (b && !b.disabled) answer(Number(ev.key) - 1);
      } else if (ev.key === 'Enter') {
        var nb = document.querySelector('[data-act="next"], [data-act="nextstage"], [data-act="begin"]');
        if (nb) nb.click();
      }
    });

    try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark'); } catch (e) { applyTheme('dark'); }
    renderPlan();
    renderModules();
    setInterval(lessonTick, 2400);
    lessonIdx++;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MODULES: MODULES, DAYS: DAYS, drawFig: drawFig, GT: GT, rotW: rotW, applyOp: applyOp };
  } else {
    globalScope.Drill = { MODULES: MODULES, DAYS: DAYS };
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
      else initUI();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
