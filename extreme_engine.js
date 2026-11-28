(function (globalScope) {
  'use strict';

  var MatrixEng = typeof module !== 'undefined' && module.exports
    ? require('./engine.js')
    : globalScope.MatrixEngine;

  var extUidCounter = 0;

  var EXTREME_CATEGORIES = [
    { id: 'extreme_rot_xor', label: 'EXTREME: Rotacja 90° + XOR' },
    { id: 'extreme_mirror_xor', label: 'EXTREME: Odbicie Lustrzane + XOR/AND' },
    { id: 'extreme_dual_rot_merge', label: 'EXTREME: Podwójny Obrót + Łączenie' },
    { id: 'extreme_3state_overlay', label: 'EXTREME: 3-Stanowe Łączenie (Mod 3 / SET)' },
    { id: 'extreme_2d_xor_dual', label: 'EXTREME: Podwójny XOR 2D + Obrót Ramki' },
    { id: 'extreme_signed_cancel', label: 'EXTREME: Anihilacja ●/○ + Zegar' },
    { id: 'extreme_triple_grid', label: 'EXTREME: Toroidalny Ruch 3 Obiektów' },
    { id: 'extreme_conditional', label: 'EXTREME: Reguła Warunkowa (Ramka → Obrót)' },
    { id: 'extreme_4channel_q36', label: 'EXTREME: 4-Kanałowa Matryca Q36' }
  ];

  var EXTREME_CATEGORY_MAP = {};
  for (var ci = 0; ci < EXTREME_CATEGORIES.length; ci++) {
    EXTREME_CATEGORY_MAP[EXTREME_CATEGORIES[ci].id] = EXTREME_CATEGORIES[ci].label;
  }

  function nextUid(prefix) {
    extUidCounter += 1;
    return prefix + '_' + extUidCounter;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function wrapSvg(inner, defsContent) {
    return MatrixEng.wrapSvg(inner, defsContent);
  }

  // =========================================================================
  // 1. EXTREME: ROTATE 90° + XOR (Col3 = rotate90(Col1, dir) XOR Col2)
  // =========================================================================
  function genExtremeRotXor(optionCount) {
    var dir = pick([90, -90]);

    // 12 rotation-closed bits:
    // 0..3: outer square edges T, R, B, L
    // 4..7: inner half-midlines T, R, B, L
    // 8..11: corner dots TL, TR, BR, BL
    var ELEMENTS = [
      { kind: 'line', x1: 18, y1: 18, x2: 82, y2: 18 },
      { kind: 'line', x1: 82, y1: 18, x2: 82, y2: 82 },
      { kind: 'line', x1: 82, y1: 82, x2: 18, y2: 82 },
      { kind: 'line', x1: 18, y1: 82, x2: 18, y2: 18 },
      { kind: 'line', x1: 50, y1: 18, x2: 50, y2: 50 },
      { kind: 'line', x1: 50, y1: 50, x2: 82, y2: 50 },
      { kind: 'line', x1: 50, y1: 50, x2: 50, y2: 82 },
      { kind: 'line', x1: 18, y1: 50, x2: 50, y2: 50 },
      { kind: 'dot', cx: 28, cy: 28 },
      { kind: 'dot', cx: 72, cy: 28 },
      { kind: 'dot', cx: 72, cy: 72 },
      { kind: 'dot', cx: 28, cy: 72 }
    ];

    function rotMask90(mask, deg) {
      var step = deg === 90 ? 1 : 3;
      var out = 0;
      for (var g = 0; g < 3; g++) {
        var base = g * 4;
        for (var k = 0; k < 4; k++) {
          if ((mask >> (base + k)) & 1) {
            out |= (1 << (base + ((k + step) % 4)));
          }
        }
      }
      return out;
    }

    function bitCount(m) {
      var c = 0;
      for (var i = 0; i < 12; i++) if ((m >> i) & 1) c += 1;
      return c;
    }

    var rows = [];
    for (var r = 0; r < 3; r++) {
      var row = null;
      for (var t = 0; t < 160; t++) {
        var m1 = randInt(1, 4095);
        var m2 = randInt(1, 4095);
        var rm1 = rotMask90(m1, dir);
        var m3 = rm1 ^ m2;
        if (bitCount(m1) >= 4 && bitCount(m1) <= 7 &&
            bitCount(m2) >= 4 && bitCount(m2) <= 7 &&
            bitCount(m3) >= 3 && bitCount(m3) <= 8 &&
            m3 !== (m1 ^ m2) &&
            m3 !== (rotMask90(m1, -dir) ^ m2) &&
            m3 !== (rm1 | m2) &&
            m3 !== m1 && m3 !== m2) {
          row = [m1, m2, m3];
          break;
        }
      }
      if (!row) return null;
      rows.push(row);
    }

    var lm1 = rows[2][0];
    var lm2 = rows[2][1];
    var correctMask = rows[2][2];

    function keyFn(st) { return String(st.mask); }
    function renderFn(st) {
      var guides =
        '<circle cx="18" cy="18" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="50" cy="18" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="82" cy="18" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="18" cy="50" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="50" cy="50" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="82" cy="50" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="18" cy="82" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="50" cy="82" r="1.8" fill="#cbd5e1" />' +
        '<circle cx="82" cy="82" r="1.8" fill="#cbd5e1" />';
      var active = '';
      for (var i = 0; i < 12; i++) {
        if ((st.mask >> i) & 1) {
          var el = ELEMENTS[i];
          if (el.kind === 'line') {
            active += '<line x1="' + el.x1 + '" y1="' + el.y1 + '" x2="' + el.x2 + '" y2="' + el.y2 + '" stroke="#0f172a" stroke-width="3.6" stroke-linecap="round" />';
          } else {
            active += '<circle cx="' + el.cx + '" cy="' + el.cy + '" r="4.2" fill="#0f172a" />';
          }
        }
      }
      return wrapSvg(guides + active);
    }

    var rmLast = rotMask90(lm1, dir);
    var candidates = [
      { mask: lm1 ^ lm2 },
      { mask: rotMask90(lm1, -dir) ^ lm2 },
      { mask: rmLast | lm2 },
      { mask: (rmLast & lm2) || (correctMask ^ 1) },
      { mask: lm1 | lm2 }
    ];
    for (var b = 0; b < 12; b++) {
      candidates.push({ mask: correctMask ^ (1 << b) });
    }

    var assembled = MatrixEng.assembleOptions(
      { mask: correctMask },
      candidates,
      function (attempt) { return { mask: (correctMask ^ ((attempt * 19 + 5) % 4095)) || 3 }; },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn({ mask: rows[rr][cc] }));
      }
    }

    var dirLabel = dir === 90 ? '+90° (zgodnie ze wskazówkami zegara)' : '-90° (przeciwnie do wskazówek zegara)';
    return {
      id: nextUid('ext1'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_rot_xor',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_rot_xor,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Zwykły XOR bez obrotu tutaj nie zadziała! Obróć najpierw w głowie Kolumnę 1 o 90°, a dopiero potem nałóż XOR na Kolumnę 2.',
      explanation: 'Dwuetapowa reguła Q34+: najpierw obróć Kolumnę 1 o ' + dirLabel + ', a następnie zastosuj operację XOR z Kolumną 2 (wspólne elementy znikają).'
    };
  }

  // =========================================================================
  // 2. EXTREME: SIGNED ANNIHILATION (●=+1, ○=-1, Col1 + Col2 = Col3) + DIAL
  // =========================================================================
  function genExtremeSignedCancel(optionCount) {
    var gridV = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var hasMix = 0;
    for (var tries = 0; tries < 60; tries++) {
      hasMix = 0;
      var ok = true;
      for (var r = 0; r < 3; r++) {
        var v1 = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        var v2 = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        var v3 = v1 + v2;
        if (v3 === 0 || Math.abs(v3) > 6) {
          ok = false;
          break;
        }
        if (v1 * v2 < 0) hasMix += 1;
        gridV[r][0] = v1;
        gridV[r][1] = v2;
        gridV[r][2] = v3;
      }
      if (ok && hasMix >= 2) break;
    }
    if (hasMix < 2) return null;

    var notchStart = randInt(0, 7);
    var notchRowStep = pick([1, 2, 3, -1, -2]);
    var notchColStep = pick([1, 2, -1, -2]);

    function cellState(r, c) {
      return {
        val: gridV[r][c],
        notch: mod(notchStart + c * notchRowStep + r * notchColStep, 8)
      };
    }

    function keyFn(st) { return st.val + '|' + st.notch; }

    function renderFn(st) {
      var ang = (st.notch * 45 - 90) * Math.PI / 180;
      var nx1 = 50 + 33 * Math.cos(ang);
      var ny1 = 50 + 33 * Math.sin(ang);
      var nx2 = 50 + 43 * Math.cos(ang);
      var ny2 = 50 + 43 * Math.sin(ang);
      var frame = '<circle cx="50" cy="50" r="33" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />' +
        '<line x1="' + nx1.toFixed(1) + '" y1="' + ny1.toFixed(1) + '" x2="' + nx2.toFixed(1) + '" y2="' + ny2.toFixed(1) + '" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round" />' +
        '<circle cx="' + nx2.toFixed(1) + '" cy="' + ny2.toFixed(1) + '" r="3.4" fill="#0f172a" />';

      var absV = Math.abs(st.val);
      var isPos = st.val > 0;
      var pips = '';
      var perRow = 3;
      var totalRows = Math.ceil(absV / perRow);
      var yStart = 50 - ((totalRows - 1) * 14) / 2;
      for (var i = 0; i < absV; i++) {
        var row = Math.floor(i / perRow);
        var col = i % perRow;
        var inRow = Math.min(perRow, absV - row * perRow);
        var x = 50 - ((inRow - 1) * 14) / 2 + col * 14;
        var y = yStart + row * 14;
        if (isPos) {
          pips += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.6" fill="#0f172a" />';
        } else {
          pips += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.4" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />';
        }
      }
      return wrapSvg(frame + pips);
    }

    var correct = cellState(2, 2);
    var naiveSum = Math.abs(gridV[2][0]) + Math.abs(gridV[2][1]);
    var candidates = [
      { val: -correct.val, notch: correct.notch },
      { val: Math.min(6, naiveSum), notch: correct.notch },
      { val: -Math.min(6, naiveSum), notch: correct.notch },
      { val: correct.val > 0 ? Math.max(1, correct.val - 1) : Math.min(-1, correct.val + 1), notch: correct.notch },
      { val: correct.val, notch: mod(correct.notch + 1, 8) },
      { val: correct.val, notch: mod(correct.notch - 1, 8) },
      { val: -correct.val, notch: mod(correct.notch + 2, 8) }
    ];

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        var vals = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        return { val: vals[attempt % vals.length], notch: Math.floor(attempt / 12) % 8 };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var r0 = 0; r0 < 3; r0++) {
      for (var c0 = 0; c0 < 3; c0++) {
        if (r0 === 2 && c0 === 2) continue;
        cells.push(renderFn(cellState(r0, c0)));
      }
    }

    var pol = correct.val > 0 ? (correct.val + ' czarnych (●)') : (Math.abs(correct.val) + ' białych (○)');
    return {
      id: nextUid('ext2'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_signed_cancel',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_signed_cancel,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Czarne kropki (●) mają wartość +1, a puste kółka (○) wartość -1 i znoszą się wzajemnie (● + ○ = 0). Oddzielnie śledź zewnętrzny znacznik na obwodzie!',
      explanation: 'Anihilacja czarno-biała: w 3. wierszu (' + gridV[2][0] + ') + (' + gridV[2][1] + ') = ' + gridV[2][2] + ' → ' + pol + '. Zewnętrzny znacznik obraca się o ' + (notchRowStep * 45) + '° w wierszu i ' + (notchColStep * 45) + '° w kolumnie (pozycja ' + (correct.notch * 45) + '°).'
    };
  }

  // =========================================================================
  // 3. EXTREME: TRIPLE OBJECT TOROIDAL GRID MOVEMENT (● + □ + ✕)
  // =========================================================================
  function genExtremeTripleGrid(optionCount) {
    var perim = [0, 1, 2, 5, 8, 7, 6, 3];
    var p1s = randInt(0, 7), p1r = pick([1, 2, -1]), p1c = pick([1, 2, -1]);
    var p2sr = randInt(0, 2), p2sc = randInt(0, 2), dr2r = pick([0, 1]), dc2r = pick([1, 2]), dr2c = pick([1, 2]), dc2c = pick([0, 1]);
    var p3s = randInt(0, 8), p3r = pick([1, 2, 4, -1]), p3c = pick([1, 2, 3, -2]);

    function cellState(r, c) {
      return {
        p1: perim[mod(p1s + c * p1r + r * p1c, 8)],
        p2: mod(p2sr + c * dr2r + r * dr2c, 3) * 3 + mod(p2sc + c * dc2r + r * dc2c, 3),
        p3: mod(p3s + c * p3r + r * p3c, 9)
      };
    }

    function keyFn(st) { return st.p1 + '|' + st.p2 + '|' + st.p3; }
    function center(idx) { return { x: 23 + (idx % 3) * 27, y: 23 + Math.floor(idx / 3) * 27 }; }

    function renderFn(st) {
      var g =
        '<rect x="9.5" y="9.5" width="81" height="81" fill="#ffffff" stroke="#94a3b8" stroke-width="1.8" />' +
        '<line x1="36.5" y1="9.5" x2="36.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="63.5" y1="9.5" x2="63.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="9.5" y1="36.5" x2="90.5" y2="36.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="9.5" y1="63.5" x2="90.5" y2="63.5" stroke="#cbd5e1" stroke-width="1.4" />';

      var c2 = center(st.p2);
      var c1 = center(st.p1);
      var c3 = center(st.p3);

      // Draw hollow square first (outer 18x18), then dot (r=5.5), then cross (large or white if on dot)
      g += '<rect x="' + (c2.x - 9) + '" y="' + (c2.y - 9) + '" width="18" height="18" fill="none" stroke="#0f172a" stroke-width="2.2" />';
      g += '<circle cx="' + c1.x + '" cy="' + c1.y + '" r="5.8" fill="#0f172a" />';
      if (st.p3 === st.p1) {
        g += '<line x1="' + (c3.x - 10) + '" y1="' + (c3.y - 10) + '" x2="' + (c3.x + 10) + '" y2="' + (c3.y + 10) + '" stroke="#0f172a" stroke-width="2.2" />' +
          '<line x1="' + (c3.x + 10) + '" y1="' + (c3.y - 10) + '" x2="' + (c3.x - 10) + '" y2="' + (c3.y + 10) + '" stroke="#0f172a" stroke-width="2.2" />' +
          '<line x1="' + (c3.x - 3.5) + '" y1="' + (c3.y - 3.5) + '" x2="' + (c3.x + 3.5) + '" y2="' + (c3.y + 3.5) + '" stroke="#ffffff" stroke-width="1.8" />' +
          '<line x1="' + (c3.x + 3.5) + '" y1="' + (c3.y - 3.5) + '" x2="' + (c3.x - 3.5) + '" y2="' + (c3.y + 3.5) + '" stroke="#ffffff" stroke-width="1.8" />';
      } else {
        g += '<line x1="' + (c3.x - 7) + '" y1="' + (c3.y - 7) + '" x2="' + (c3.x + 7) + '" y2="' + (c3.y + 7) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
          '<line x1="' + (c3.x + 7) + '" y1="' + (c3.y - 7) + '" x2="' + (c3.x - 7) + '" y2="' + (c3.y + 7) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />';
      }
      return wrapSvg(g);
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var d = 1; d <= 3; d++) {
      candidates.push({ p1: mod(correct.p1 + d, 9), p2: correct.p2, p3: correct.p3 });
      candidates.push({ p1: correct.p1, p2: mod(correct.p2 + d, 9), p3: correct.p3 });
      candidates.push({ p1: correct.p1, p2: correct.p2, p3: mod(correct.p3 + d, 9) });
    }

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          p1: attempt % 9,
          p2: Math.floor(attempt / 9) % 9,
          p3: (attempt * 5) % 9
        };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        if (r === 2 && c === 2) continue;
        cells.push(renderFn(cellState(r, c)));
      }
    }

    return {
      id: nextUid('ext3'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_triple_grid',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_triple_grid,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Zastosuj eliminację po jednym obiekcie: najpierw wyznacz pole kropki (●), odrzuć 4–5 opcji, potem kwadratu (□), na końcu krzyżyka (✕).',
      explanation: 'Trzy niezależne obiekty na siatce 3×3: ● trafia na pole nr ' + (correct.p1 + 1) + ' (ruch po obwodzie), □ na pole nr ' + (correct.p2 + 1) + ' (wektor toroidalny), a ✕ na pole nr ' + (correct.p3 + 1) + ' (kolejność czytania mod 9).'
    };
  }

  // =========================================================================
  // 4. EXTREME: CONDITIONAL BORDER RULE (IF DOUBLE -> +90°, IF DASHED -> -45°)
  // =========================================================================
  function genExtremeConditional(optionCount) {
    var rotDouble = pick([90, -90]);
    var rotDashed = pick([-45, 45, 180]);
    if (rotDashed === rotDouble) rotDashed = -45;

    var borderGrid = [
      shuffle([0, 0, 1]),
      shuffle([0, 1, 1]),
      shuffle([0, 1, 0])
    ];
    // Guarantee cell(2,1) is clearly verifiable against rows 1 & 2
    var bColStep = pick([0, 1, 2]);
    var baseAng = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    var colAngStep = pick([45, 90, -45]);

    var angGrid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var pipGrid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var r = 0; r < 3; r++) {
      angGrid[r][0] = mod(baseAng + r * colAngStep, 360);
      for (var c = 1; c < 3; c++) {
        var step = borderGrid[r][c - 1] === 0 ? rotDouble : rotDashed;
        angGrid[r][c] = mod(angGrid[r][c - 1] + step, 360);
      }
      pipGrid[r][0] = randInt(1, 3);
      pipGrid[r][1] = randInt(1, 3);
      pipGrid[r][2] = pipGrid[r][0] + pipGrid[r][1];
    }
    // Keep borderGrid(2,2) deterministic from Latin/column pattern so options don't guess border blindly:
    // Actually make borderGrid a Latin square (0/1 pattern in col) OR row-constant?
    // Wait: if borderGrid has 2 styles (binary), C3 border isn't uniquely forced by C1,C2 unless border itself follows a clean rule (e.g. XOR or alternating)!
    // Let's make border follow clean parity: borderGrid[r][c] = (r + c + bColStep) % 2!
    for (var r2 = 0; r2 < 3; r2++) {
      for (var c2 = 0; c2 < 3; c2++) {
        borderGrid[r2][c2] = (r2 + c2 + bColStep) % 2;
      }
      angGrid[r2][0] = mod(baseAng + r2 * colAngStep, 360);
      for (var cc = 1; cc < 3; cc++) {
        var stp = borderGrid[r2][cc - 1] === 0 ? rotDouble : rotDashed;
        angGrid[r2][cc] = mod(angGrid[r2][cc - 1] + stp, 360);
      }
    }

    function cellState(r, c) {
      return { border: borderGrid[r][c], angle: angGrid[r][c], pips: pipGrid[r][c] };
    }
    function keyFn(st) { return st.border + '|' + st.angle + '|' + st.pips; }

    function renderFn(st) {
      var frame = st.border === 0
        ? '<rect x="8" y="8" width="84" height="84" rx="5" fill="#ffffff" stroke="#0f172a" stroke-width="2.4" />' +
          '<rect x="13" y="13" width="74" height="74" rx="3" fill="none" stroke="#0f172a" stroke-width="1.6" />'
        : '<rect x="10" y="10" width="80" height="80" rx="5" fill="#ffffff" stroke="#0f172a" stroke-width="2.6" stroke-dasharray="6 4" />';

      var arrow = '<g transform="rotate(' + st.angle + ' 50 46)">' +
        '<polygon points="50,22 61,39 54,39 54,66 46,66 46,39 39,39" fill="#0f172a" />' +
        '</g>';

      var pipsEl = '';
      var sx = 50 - ((st.pips - 1) * 9) / 2;
      for (var i = 0; i < st.pips; i++) {
        pipsEl += '<circle cx="' + (sx + i * 9).toFixed(1) + '" cy="78" r="2.8" fill="#0f172a" />';
      }
      return wrapSvg(frame + arrow + pipsEl);
    }

    var correct = cellState(2, 2);
    var prevStepUsed = borderGrid[2][1] === 0 ? rotDouble : rotDashed;
    var wrongRuleStep = borderGrid[2][1] === 0 ? rotDashed : rotDouble;
    var candidates = [
      { border: correct.border, angle: mod(angGrid[2][1] + wrongRuleStep, 360), pips: correct.pips },
      { border: 1 - correct.border, angle: correct.angle, pips: correct.pips },
      { border: correct.border, angle: mod(correct.angle + 90, 360), pips: correct.pips },
      { border: correct.border, angle: mod(correct.angle - 45, 360), pips: correct.pips },
      { border: correct.border, angle: correct.angle, pips: Math.max(1, correct.pips - 1) },
      { border: correct.border, angle: mod(angGrid[2][1] - prevStepUsed, 360), pips: correct.pips },
      { border: 1 - correct.border, angle: mod(angGrid[2][1] + wrongRuleStep, 360), pips: correct.pips }
    ];

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          border: attempt % 2,
          angle: mod(correct.angle + attempt * 45, 360),
          pips: (attempt % 6) + 1
        };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var r3 = 0; r3 < 3; r3++) {
      for (var c3 = 0; c3 < 3; c3++) {
        if (r3 === 2 && c3 === 2) continue;
        cells.push(renderFn(cellState(r3, c3)));
      }
    }

    return {
      id: nextUid('ext4'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_conditional',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_conditional,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Krok obrotu strzałki NIE jest stały — zależy od typu ramki poprzedniej komórki! Sprawdź też naprzemienność ramek oraz sumę kropek u dołu.',
      explanation: 'Reguła warunkowa: (1) Ramka zmienia się naprzemiennie (szachownica) → w ostatnim polu: ' + (correct.border === 0 ? 'podwójna ciągła' : 'przerywana') + '. ' +
        '(2) Podwójna ramka w poprzedniej komórce obraca strzałkę o ' + rotDouble + '°, a przerywana o ' + rotDashed + '° → wynik: ' + correct.angle + '°. ' +
        '(3) Kropki u dołu: Kol1 + Kol2 = Kol3 (' + correct.pips + ').'
    };
  }

  // =========================================================================
  // 5. EXTREME: 4-CHANNEL ORTHOGONAL Q36 MATRIX
  // =========================================================================
  function genExtreme4ChannelQ36(optionCount) {
    var shapes = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']).slice(0, 3);
    var fills = shuffle(['outline', 'hatched', 'solid']);
    var baseRot = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    var rRot = pick([45, 90, -90, 135]);
    var cRot = pick([45, 90, -45]);
    var shShift = pick([1, 2]);

    // 4th channel: 4 outer edge ticks (T=1, R=2, B=4, L=8) obeying Row XOR
    var tickGrid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var r = 0; r < 3; r++) {
      for (var t = 0; t < 40; t++) {
        var t1 = randInt(1, 14);
        var t2 = randInt(1, 14);
        var t3 = t1 ^ t2;
        if (t3 !== 0 && t3 !== t1 && t3 !== t2) {
          tickGrid[r][0] = t1;
          tickGrid[r][1] = t2;
          tickGrid[r][2] = t3;
          break;
        }
      }
      if (tickGrid[r][2] === 0) return null;
    }

    function cellState(r, c) {
      return {
        shape: shapes[mod(c + r * shShift, 3)],
        fill: fills[mod(r + c * 2, 3)],
        angle: mod(baseRot + c * rRot + r * cRot, 360),
        ticks: tickGrid[r][c]
      };
    }

    function keyFn(st) {
      return st.shape + '|' + st.fill + '|' + st.angle + '|' + st.ticks;
    }

    function renderFn(st) {
      var defs = [];
      var main = MatrixEng.renderMainShape(st.shape, st.fill, defs, 0.78);
      var ptrColor = st.fill === 'solid' ? '#ffffff' : '#0f172a';
      var halo = st.fill === 'hatched'
        ? '<line x1="50" y1="50" x2="50" y2="28" stroke="#ffffff" stroke-width="6.2" stroke-linecap="round" />'
        : '';
      var pointer = '<g transform="rotate(' + st.angle + ' 50 50)">' +
        halo +
        '<line x1="50" y1="50" x2="50" y2="28" stroke="' + ptrColor + '" stroke-width="3.5" stroke-linecap="round" />' +
        '<circle cx="50" cy="50" r="3.4" fill="' + ptrColor + '" />' +
        '</g>';

      var ticksEl = '';
      if (st.ticks & 1) ticksEl += '<line x1="50" y1="5" x2="50" y2="14" stroke="#0f172a" stroke-width="3.4" stroke-linecap="round" />';
      if (st.ticks & 2) ticksEl += '<line x1="86" y1="50" x2="95" y2="50" stroke="#0f172a" stroke-width="3.4" stroke-linecap="round" />';
      if (st.ticks & 4) ticksEl += '<line x1="50" y1="86" x2="50" y2="95" stroke="#0f172a" stroke-width="3.4" stroke-linecap="round" />';
      if (st.ticks & 8) ticksEl += '<line x1="5" y1="50" x2="14" y2="50" stroke="#0f172a" stroke-width="3.4" stroke-linecap="round" />';

      return wrapSvg(main + pointer + ticksEl, defs.join(''));
    }

    var correct = cellState(2, 2);
    // Construct distractors satisfying 3 out of 4 channels!
    var candidates = [
      { shape: shapes[(shapes.indexOf(correct.shape) + 1) % 3], fill: correct.fill, angle: correct.angle, ticks: correct.ticks },
      { shape: correct.shape, fill: fills[(fills.indexOf(correct.fill) + 1) % 3], angle: correct.angle, ticks: correct.ticks },
      { shape: correct.shape, fill: fills[(fills.indexOf(correct.fill) + 2) % 3], angle: correct.angle, ticks: correct.ticks },
      { shape: correct.shape, fill: correct.fill, angle: mod(correct.angle + 90, 360), ticks: correct.ticks },
      { shape: correct.shape, fill: correct.fill, angle: mod(correct.angle - 45, 360), ticks: correct.ticks },
      { shape: correct.shape, fill: correct.fill, angle: correct.angle, ticks: (tickGrid[2][0] | tickGrid[2][1]) },
      { shape: correct.shape, fill: correct.fill, angle: correct.angle, ticks: correct.ticks ^ 1 },
      { shape: correct.shape, fill: correct.fill, angle: correct.angle, ticks: correct.ticks ^ 2 },
      { shape: correct.shape, fill: correct.fill, angle: correct.angle, ticks: correct.ticks ^ 4 }
    ];

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          shape: shapes[attempt % 3],
          fill: fills[Math.floor(attempt / 3) % 3],
          angle: mod(correct.angle + attempt * 45, 360),
          ticks: (attempt % 15) + 1
        };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn(cellState(rr, cc)));
      }
    }

    return {
      id: nextUid('ext5'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_4channel_q36',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_4channel_q36,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: '4 niezależne kanały jak w zadaniu Q36: (1) kształt = Sudoku, (2) wypełnienie = cykl, (3) wskazówka = obrót, (4) kreski na krawędziach = XOR w wierszu.',
      explanation: 'Matryca 4-kanałowa: (1) kształt z kwadratu łacińskiego, (2) wypełnienie cykliczne, (3) wskazówka obraca się o ' + rRot + '° w wierszu i ' + cRot + '° w kolumnie (' + correct.angle + '°), (4) 4 zewnętrzne kreski (G/P/D/L) spełniają XOR w wierszu.'
    };
  }

  // =========================================================================
  // 6. EXTREME: MIRROR REFLECTION + XOR/AND ON 3x3 TILES
  // =========================================================================
  function genExtremeMirrorXor(optionCount) {
    var axis = pick(['H', 'V']);
    var op = pick(['XOR', 'XOR', 'AND']);

    function reflectMask(mask, ax) {
      var out = 0;
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var idx = r * 3 + c;
          if ((mask >> idx) & 1) {
            var nr = ax === 'V' ? (2 - r) : r;
            var nc = ax === 'H' ? (2 - c) : c;
            out |= (1 << (nr * 3 + nc));
          }
        }
      }
      return out;
    }

    function applyOp(a, b, oper) {
      return oper === 'XOR' ? (a ^ b) : (a & b);
    }

    function bitCount9(m) {
      var c = 0;
      for (var i = 0; i < 9; i++) if ((m >> i) & 1) c += 1;
      return c;
    }

    var rows = [];
    var otherAxis = axis === 'H' ? 'V' : 'H';
    for (var r = 0; r < 3; r++) {
      var found = null;
      for (var t = 0; t < 160; t++) {
        var m1 = randInt(1, 511);
        var m2 = randInt(1, 511);
        var rm1 = reflectMask(m1, axis);
        var m3 = applyOp(rm1, m2, op);
        if (bitCount9(m1) >= 3 && bitCount9(m1) <= 6 &&
            bitCount9(m2) >= 3 && bitCount9(m2) <= 6 &&
            bitCount9(m3) >= 2 && bitCount9(m3) <= 7 &&
            m3 !== applyOp(m1, m2, op) &&
            m3 !== (rm1 | m2) &&
            m3 !== applyOp(reflectMask(m1, otherAxis), m2, op) &&
            m3 !== m1 && m3 !== m2) {
          found = [m1, m2, m3];
          break;
        }
      }
      if (!found) return null;
      rows.push(found);
    }

    var lm1 = rows[2][0];
    var lm2 = rows[2][1];
    var correctMask = rows[2][2];

    function keyFn(st) { return String(st.mask); }
    function renderFn(st) {
      var out = '<rect x="11" y="11" width="78" height="78" fill="#ffffff" stroke="#0f172a" stroke-width="2" />';
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var idx = r * 3 + c;
          var x = 14 + c * 25;
          var y = 14 + r * 25;
          var on = (st.mask >> idx) & 1;
          out += '<rect x="' + x + '" y="' + y + '" width="22" height="22" fill="' + (on ? '#0f172a' : '#f8fafc') + '" stroke="#94a3b8" stroke-width="1.2" />';
        }
      }
      return wrapSvg(out);
    }

    var rmLast = reflectMask(lm1, axis);
    var candidates = [
      { mask: applyOp(lm1, lm2, op) },
      { mask: applyOp(reflectMask(lm1, otherAxis), lm2, op) },
      { mask: rmLast | lm2 },
      { mask: lm1 ^ lm2 },
      { mask: rmLast ^ lm2 }
    ];
    for (var b = 0; b < 9; b++) {
      candidates.push({ mask: correctMask ^ (1 << b) });
    }

    var assembled = MatrixEng.assembleOptions(
      { mask: correctMask },
      candidates,
      function (attempt) { return { mask: (correctMask ^ ((attempt * 17 + 3) % 511)) || 1 }; },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn({ mask: rows[rr][cc] }));
      }
    }

    var axLabel = axis === 'H' ? 'poziomo (lewo ↔ prawo)' : 'pionowo (góra ↔ dół)';
    var opLabel = op === 'XOR' ? 'XOR (wspólne czarne pola znikają)' : 'AND (zostają tylko wspólne czarne pola)';
    return {
      id: nextUid('ext6'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_mirror_xor',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_mirror_xor,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Zwykłe nakładanie wprost nie zadziała: odbij najpierw Kolumnę 1 lustrzanie (' + axLabel + '), a potem połącz z Kolumną 2.',
      explanation: 'Odbicie + Logika: Kolumna 1 zostaje odbita ' + axLabel + ', a następnie połączona z Kolumną 2 operacją ' + opLabel + '.'
    };
  }

  // =========================================================================
  // 7. EXTREME: DUAL OPPOSITE ROTATION + MERGE (rot(C1) OP rot(C2) = C3)
  // =========================================================================
  function genExtremeDualRotMerge(optionCount) {
    var step1 = pick([1, 2]);     // +45 or +90 CW
    var step2 = pick([-1, -2]);   // -45 or -90 CCW
    var op = pick(['XOR', 'OR']);

    function rot8(mask, steps) {
      var s = mod(steps, 8);
      var out = 0;
      for (var i = 0; i < 8; i++) {
        if ((mask >> i) & 1) out |= (1 << ((i + s) % 8));
      }
      return out;
    }

    function applyOp(a, b, oper) {
      return oper === 'XOR' ? (a ^ b) : (a | b);
    }

    function bitCount8(m) {
      var c = 0;
      for (var i = 0; i < 8; i++) if ((m >> i) & 1) c += 1;
      return c;
    }

    var rows = [];
    for (var r = 0; r < 3; r++) {
      var found = null;
      for (var t = 0; t < 160; t++) {
        var m1 = randInt(1, 255);
        var m2 = randInt(1, 255);
        var r1 = rot8(m1, step1);
        var r2 = rot8(m2, step2);
        var m3 = applyOp(r1, r2, op);
        if (bitCount8(m1) >= 3 && bitCount8(m1) <= 5 &&
            bitCount8(m2) >= 3 && bitCount8(m2) <= 5 &&
            bitCount8(m3) >= 2 && bitCount8(m3) <= 6 &&
            m3 !== (m1 ^ m2) &&
            m3 !== (m1 | m2) &&
            m3 !== applyOp(r1, m2, op) &&
            m3 !== applyOp(m1, r2, op) &&
            m3 !== (op === 'XOR' ? (r1 | r2) : (r1 ^ r2)) &&
            m3 !== m1 && m3 !== m2) {
          found = [m1, m2, m3];
          break;
        }
      }
      if (!found) return null;
      rows.push(found);
    }

    var lm1 = rows[2][0];
    var lm2 = rows[2][1];
    var correctMask = rows[2][2];

    function keyFn(st) { return String(st.mask); }
    function renderFn(st) {
      var out = '<circle cx="50" cy="50" r="34" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6" />';
      for (var t = 0; t < 8; t++) {
        var ta = (t * 45 - 90) * Math.PI / 180;
        out += '<line x1="' + (50 + 31 * Math.cos(ta)).toFixed(1) + '" y1="' + (50 + 31 * Math.sin(ta)).toFixed(1) + '" x2="' + (50 + 35 * Math.cos(ta)).toFixed(1) + '" y2="' + (50 + 35 * Math.sin(ta)).toFixed(1) + '" stroke="#94a3b8" stroke-width="1.6" />';
        if ((st.mask >> t) & 1) {
          out += '<line x1="50" y1="50" x2="' + (50 + 31 * Math.cos(ta)).toFixed(1) + '" y2="' + (50 + 31 * Math.sin(ta)).toFixed(1) + '" stroke="#0f172a" stroke-width="3.6" stroke-linecap="round" />';
        }
      }
      out += '<circle cx="50" cy="50" r="4.2" fill="#0f172a" />';
      return wrapSvg(out);
    }

    var lr1 = rot8(lm1, step1);
    var lr2 = rot8(lm2, step2);
    var candidates = [
      { mask: lm1 ^ lm2 },
      { mask: lm1 | lm2 },
      { mask: applyOp(lr1, lm2, op) },
      { mask: applyOp(lm1, lr2, op) },
      { mask: op === 'XOR' ? (lr1 | lr2) : (lr1 ^ lr2) },
      { mask: applyOp(rot8(lm1, -step1), rot8(lm2, -step2), op) }
    ];
    for (var b = 0; b < 8; b++) {
      candidates.push({ mask: correctMask ^ (1 << b) });
    }

    var assembled = MatrixEng.assembleOptions(
      { mask: correctMask },
      candidates,
      function (attempt) { return { mask: (correctMask ^ ((attempt * 11 + 3) % 255)) || 1 }; },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn({ mask: rows[rr][cc] }));
      }
    }

    var opPl = op === 'XOR' ? 'XOR (wspólne szprychy się znoszą)' : 'OR (wszystkie szprychy po obrocie sumują się)';
    return {
      id: nextUid('ext7'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_dual_rot_merge',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_dual_rot_merge,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Obie komórki wejściowe obracają się przed połączeniem! Śledź 1 wybraną szprychę: o ile obraca się Kolumna 1 (+w prawo), a o ile Kolumna 2 (-w lewo)?',
      explanation: 'Podwójny obrót + łączenie: Kolumna 1 obraca się o +' + (step1 * 45) + '°, Kolumna 2 o ' + (step2 * 45) + '°, a następnie łączą się przez ' + opPl + '.'
    };
  }

  // =========================================================================
  // 8. EXTREME: 3-STATE QUADRANT ALGEBRA (MOD 3 OR SET RULE)
  // =========================================================================
  function genExtreme3StateOverlay(optionCount) {
    var mode = pick(['mod3', 'set_rule']);
    var fills = ['outline', 'hatched', 'solid'];

    function combine3(a, b) {
      if (mode === 'mod3') return (a + b) % 3;
      return a === b ? a : (3 - a - b);
    }

    var rows = null;
    for (var tries = 0; tries < 60; tries++) {
      var candidateRows = [];
      var seenPairs = {};
      for (var r = 0; r < 3; r++) {
        var q1 = [randInt(0, 2), randInt(0, 2), randInt(0, 2), randInt(0, 2)];
        var q2 = [randInt(0, 2), randInt(0, 2), randInt(0, 2), randInt(0, 2)];
        var q3 = [0, 0, 0, 0];
        for (var k = 0; k < 4; k++) {
          q3[k] = combine3(q1[k], q2[k]);
          if (r < 2) seenPairs[q1[k] + '_' + q2[k]] = true;
        }
        candidateRows.push([q1, q2, q3]);
      }
      if (Object.keys(seenPairs).length >= 6) {
        rows = candidateRows;
        break;
      }
    }
    if (!rows) return null;

    var lq1 = rows[2][0];
    var lq2 = rows[2][1];
    var correctQ = rows[2][2];

    function keyFn(st) { return st.q.join(''); }
    function renderFn(st) {
      var defs = [];
      var coords = [[14, 14], [51, 14], [14, 51], [51, 51]];
      var rects = '';
      for (var i = 0; i < 4; i++) {
        var attrs = MatrixEng.getFillAttrs(fills[st.q[i]], defs);
        rects += '<rect x="' + coords[i][0] + '" y="' + coords[i][1] + '" width="35" height="35" ' + attrs + ' />';
      }
      var border = '<rect x="14" y="14" width="72" height="72" fill="none" stroke="#0f172a" stroke-width="2.4" />';
      return wrapSvg(rects + border, defs.join(''));
    }

    var altQ = [0, 0, 0, 0];
    for (var k = 0; k < 4; k++) {
      altQ[k] = mode === 'mod3'
        ? (lq1[k] === lq2[k] ? lq1[k] : (3 - lq1[k] - lq2[k]))
        : ((lq1[k] + lq2[k]) % 3);
    }

    var candidates = [{ q: altQ }];
    for (var qi = 0; qi < 4; qi++) {
      candidates.push({ q: correctQ.map(function (v, idx) { return idx === qi ? (v + 1) % 3 : v; }) });
      candidates.push({ q: correctQ.map(function (v, idx) { return idx === qi ? (v + 2) % 3 : v; }) });
    }

    var assembled = MatrixEng.assembleOptions(
      { q: correctQ },
      candidates,
      function (attempt) {
        return {
          q: [
            (correctQ[0] + attempt) % 3,
            (correctQ[1] + Math.floor(attempt / 3)) % 3,
            (correctQ[2] + Math.floor(attempt / 9)) % 3,
            (correctQ[3] + Math.floor(attempt / 27)) % 3
          ]
        };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn({ q: rows[rr][cc] }));
      }
    }

    var expl = mode === 'mod3'
      ? 'Algebra 3-stanowa (suma mod 3: pusty=0, kreskowany=1, pełny=2): w każdym kwadrancie (Kol1 + Kol2) mod 3 = Kol3 (np. pełny + kreskowany = pusty).'
      : 'Algebra SET: w każdym kwadrancie jeśli Kol1 i Kol2 mają ten sam stan → ten stan zostaje; jeśli różne → pojawia się 3. brakujący stan.';

    return {
      id: nextUid('ext8'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_3state_overlay',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_3state_overlay,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Porównuj każdy narożnik (ćwiartkę) niezależnie: co powstaje ze złożenia pustego, kreskowanego i pełnego pola w wierszach 1 i 2?',
      explanation: expl
    };
  }

  // =========================================================================
  // 9. EXTREME: 2D XOR (ROWS + COLS) + ROTATING CORNER BRACKET
  // =========================================================================
  function genExtreme2dXorDual(optionCount) {
    function bitCount9(m) {
      var c = 0;
      for (var i = 0; i < 9; i++) if ((m >> i) & 1) c += 1;
      return c;
    }

    var grid = null;
    for (var tries = 0; tries < 80; tries++) {
      var m00 = randInt(1, 511), m01 = randInt(1, 511), m10 = randInt(1, 511), m11 = randInt(1, 511);
      var m02 = m00 ^ m01;
      var m12 = m10 ^ m11;
      var m20 = m00 ^ m10;
      var m21 = m01 ^ m11;
      var m22 = m20 ^ m21; // == m02 ^ m12
      var all = [m00, m01, m02, m10, m11, m12, m20, m21, m22];
      var valid = true;
      for (var i = 0; i < 9; i++) {
        if (bitCount9(all[i]) < 2 || bitCount9(all[i]) > 7) { valid = false; break; }
      }
      if (valid && m22 !== (m20 | m21) && m22 !== (m02 | m12)) {
        grid = [[m00, m01, m02], [m10, m11, m12], [m20, m21, m22]];
        break;
      }
    }
    if (!grid) return null;

    var brStart = randInt(0, 3) * 90;
    var brR = pick([90, -90, 180]);
    var brC = pick([90, -90]);

    function cellState(r, c) {
      return {
        mask: grid[r][c],
        brAngle: mod(brStart + c * brR + r * brC, 360)
      };
    }
    function keyFn(st) { return st.mask + '|' + st.brAngle; }

    function renderFn(st) {
      var tiles = '<rect x="19" y="19" width="62" height="62" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5" />';
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var idx = r * 3 + c;
          var x = 22 + c * 19;
          var y = 22 + r * 19;
          var on = (st.mask >> idx) & 1;
          tiles += '<rect x="' + x + '" y="' + y + '" width="17" height="17" fill="' + (on ? '#0f172a' : '#f8fafc') + '" stroke="#cbd5e1" stroke-width="1" />';
        }
      }
      var bracket = '<g transform="rotate(' + st.brAngle + ' 50 50)">' +
        '<polyline points="10,28 10,10 28,10" fill="none" stroke="#0f172a" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />' +
        '</g>';
      return wrapSvg(tiles + bracket);
    }

    var correct = cellState(2, 2);
    var candidates = [
      { mask: correct.mask, brAngle: mod(correct.brAngle + 90, 360) },
      { mask: correct.mask, brAngle: mod(correct.brAngle + 180, 360) },
      { mask: correct.mask, brAngle: mod(correct.brAngle - 90, 360) },
      { mask: grid[2][0] | grid[2][1], brAngle: correct.brAngle },
      { mask: grid[0][2] | grid[1][2], brAngle: correct.brAngle }
    ];
    for (var b = 0; b < 9; b++) {
      candidates.push({ mask: correct.mask ^ (1 << b), brAngle: correct.brAngle });
    }

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return { mask: (correct.mask ^ ((attempt * 13 + 1) % 511)) || 1, brAngle: mod(attempt * 90, 360) };
      },
      keyFn,
      renderFn,
      optionCount
    );
    if (!assembled) return null;

    var cells = [];
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 3; cc++) {
        if (rr === 2 && cc === 2) continue;
        cells.push(renderFn(cellState(rr, cc)));
      }
    }

    return {
      id: nextUid('ext9'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'extreme_2d_xor_dual',
      categoryLabel: EXTREME_CATEGORY_MAP.extreme_2d_xor_dual,
      difficulty: 4,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Dwie niezależne warstwy: (1) zewnętrzny narożnik obraca się osobno w wierszach i kolumnach; (2) siatka w środku spełnia XOR zarówno poziomo, jak i pionowo!',
      explanation: 'Podwójny XOR 2D + narożnik: (1) gruby narożnik obraca się o ' + brR + '° w wierszu i ' + brC + '° w kolumnie (' + correct.brAngle + '°); (2) wewnętrzna siatka spełnia XOR w 3. wierszu i jednocześnie w 3. kolumnie.'
    };
  }

  var GENERATORS = {
    extreme_rot_xor: genExtremeRotXor,
    extreme_mirror_xor: genExtremeMirrorXor,
    extreme_dual_rot_merge: genExtremeDualRotMerge,
    extreme_3state_overlay: genExtreme3StateOverlay,
    extreme_2d_xor_dual: genExtreme2dXorDual,
    extreme_signed_cancel: genExtremeSignedCancel,
    extreme_triple_grid: genExtremeTripleGrid,
    extreme_conditional: genExtremeConditional,
    extreme_4channel_q36: genExtreme4ChannelQ36
  };

  function generateExtremeQuestion(categoryId, optionCount) {
    var oc = optionCount === 6 ? 6 : 8;
    var cat = categoryId && GENERATORS[categoryId] ? categoryId : pick(EXTREME_CATEGORIES).id;
    var fn = GENERATORS[cat];
    for (var attempt = 0; attempt < 30; attempt++) {
      var q = fn(oc);
      if (q && q.cells.length === 8 && q.options.length === oc && q.correctIndex >= 0 && q.correctIndex < oc) {
        return q;
      }
    }
    throw new Error('Failed to generate extreme puzzle for category=' + cat);
  }

  function generateExtremeChallengeSet(optionCount) {
    var oc = optionCount === 6 ? 6 : 8;
    var order = shuffle(EXTREME_CATEGORIES.map(function (c) { return c.id; }));
    var out = [];
    for (var i = 0; i < 12; i++) {
      out.push(generateExtremeQuestion(order[i % order.length], oc));
    }
    return out;
  }

  function generateRotMergeDrillSet(optionCount) {
    var oc = optionCount === 6 ? 6 : 8;
    var pool = [
      'extreme_rot_xor', 'extreme_rot_xor',
      'extreme_mirror_xor', 'extreme_mirror_xor',
      'extreme_dual_rot_merge', 'extreme_dual_rot_merge',
      'extreme_3state_overlay', 'extreme_3state_overlay',
      'extreme_2d_xor_dual', 'extreme_2d_xor_dual'
    ];
    var ordered = shuffle(pool);
    var out = [];
    for (var i = 0; i < ordered.length; i++) {
      out.push(generateExtremeQuestion(ordered[i], oc));
    }
    return out;
  }

  var ExtremeEngine = {
    CATEGORIES: EXTREME_CATEGORIES,
    CATEGORY_MAP: EXTREME_CATEGORY_MAP,
    generateExtremeQuestion: generateExtremeQuestion,
    generateExtremeChallengeSet: generateExtremeChallengeSet,
    generateRotMergeDrillSet: generateRotMergeDrillSet
  };

  globalScope.ExtremeEngine = ExtremeEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExtremeEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
