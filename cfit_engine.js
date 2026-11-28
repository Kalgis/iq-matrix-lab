(function (globalScope) {
  'use strict';

  var MatrixEng = typeof module !== 'undefined' && module.exports
    ? require('./engine.js')
    : globalScope.MatrixEngine;

  var cfitUidCounter = 0;

  var CFIT_CATEGORIES = [
    { id: 'cfit_series', label: 'CFIT 1: Serie / Ciągi (6 opcji)' },
    { id: 'cfit_classification', label: 'CFIT 2: Klasyfikacja — Co nie pasuje? (5 opcji)' },
    { id: 'cfit_matrices', label: 'CFIT 3: Matryce 2×2 i 3×3 (6 opcji)' },
    { id: 'cfit_conditions', label: 'CFIT 4: Warunki Topologiczne (5 opcji)' }
  ];

  var CFIT_CATEGORY_MAP = {};
  for (var ci = 0; ci < CFIT_CATEGORIES.length; ci++) {
    CFIT_CATEGORY_MAP[CFIT_CATEGORIES[ci].id] = CFIT_CATEGORIES[ci].label;
  }

  function nextUid(prefix) {
    cfitUidCounter += 1;
    return prefix + '_' + cfitUidCounter;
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
  // SUBTEST 1: CFIT SERIES (3 FRAMES -> ? , 6 OPTIONS A-F)
  // =========================================================================
  function generateSeries(difficulty) {
    var family = difficulty === 1
      ? pick(['rot_seq', 'count_rot_seq'])
      : pick(['rot_seq', 'grid_seq', 'count_rot_seq', 'dual_dial_seq']);

    if (family === 'rot_seq') {
      var motif = pick(['arrow', 'lshape', 'sector', 'tbar']);
      var baseAngle = pick([0, 45, 90, 135, 180, 225, 270, 315]);
      var step = pick([45, 90, -45, -90, 135]);
      var accel = difficulty === 3 && pick([true, false]);
      var accelSign = pick([1, -1]);
      var fills = shuffle(['outline', 'hatched', 'solid']);
      var useFill = difficulty >= 2;
      var dotShift = difficulty === 3;

      function frameState(i) {
        var ang = accel
          ? mod(baseAngle + accelSign * 45 * (i * (i + 1) / 2), 360)
          : mod(baseAngle + i * step, 360);
        return {
          motif: motif,
          angle: ang,
          fill: useFill ? fills[i % 3] : 'solid',
          dotPos: dotShift ? (i % 4) : -1
        };
      }

      function keyFn(st) {
        return st.motif + '|' + st.angle + '|' + st.fill + '|' + st.dotPos;
      }

      function renderFn(st) {
        var defs = [];
        var fillAttrs = MatrixEng.getFillAttrs(st.fill, defs);
        var shapeEl = '';
        if (st.motif === 'arrow') {
          shapeEl = '<polygon points="50,18 65,42 56,42 56,78 44,78 44,42 35,42" stroke-linejoin="round" ' + fillAttrs + ' />';
        } else if (st.motif === 'lshape') {
          shapeEl = '<path d="M 35 22 L 50 22 L 50 62 L 74 62 L 74 77 L 35 77 Z" stroke-linejoin="round" ' + fillAttrs + ' />';
        } else if (st.motif === 'sector') {
          shapeEl = '<path d="M 50 50 L 50 20 A 30 30 0 0 1 80 50 Z" stroke-linejoin="round" ' + fillAttrs + ' />' +
            '<circle cx="50" cy="50" r="30" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="3 3" />';
        } else {
          shapeEl = '<path d="M 28 24 L 72 24 L 72 38 L 57 38 L 57 76 L 43 76 L 43 38 L 28 38 Z" stroke-linejoin="round" ' + fillAttrs + ' />';
        }
        var rot = '<g transform="rotate(' + st.angle + ' 50 50)">' + shapeEl + '</g>';
        var dotEl = '';
        if (st.dotPos >= 0) {
          var corners = [[15, 15], [85, 15], [85, 85], [15, 85]];
          var pt = corners[st.dotPos];
          dotEl = '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="4.8" fill="#0f172a" />';
        }
        return wrapSvg(rot + dotEl, defs.join(''));
      }

      var correct = frameState(3);
      var candidates = [];
      var wrongOffsets = [45, 90, 135, 180, -45, -90];
      for (var wi = 0; wi < wrongOffsets.length; wi++) {
        candidates.push({
          motif: motif,
          angle: mod(correct.angle + wrongOffsets[wi], 360),
          fill: correct.fill,
          dotPos: correct.dotPos
        });
      }
      if (useFill) {
        for (var fi = 0; fi < fills.length; fi++) {
          candidates.push({ motif: motif, angle: correct.angle, fill: fills[fi], dotPos: correct.dotPos });
          candidates.push({ motif: motif, angle: mod(correct.angle + 90, 360), fill: fills[fi], dotPos: correct.dotPos });
        }
      }
      if (dotShift) {
        for (var dp = 0; dp < 4; dp++) {
          candidates.push({ motif: motif, angle: correct.angle, fill: correct.fill, dotPos: dp });
        }
      }

      var assembled = MatrixEng.assembleOptions(
        correct,
        candidates,
        function (attempt) {
          return {
            motif: motif,
            angle: mod(correct.angle + attempt * 45, 360),
            fill: useFill ? fills[attempt % 3] : (attempt % 2 === 0 ? 'outline' : 'solid'),
            dotPos: dotShift ? (attempt % 4) : (attempt > 10 ? (attempt % 4) : -1)
          };
        },
        keyFn,
        renderFn,
        6
      );
      if (!assembled) return null;

      var expl = accel
        ? 'Kąt obrotu przyspiesza w każdym kroku (' + (accelSign * 45) + '°, ' + (accelSign * 90) + '°, ' + (accelSign * 135) + '°) → kąt końcowy ' + correct.angle + '°.'
        : 'Figura obraca się w każdym kroku o stałe ' + step + '° → kąt końcowy ' + correct.angle + '°.';
      if (useFill) expl += ' Wypełnienie powtarza się cyklicznie co 3 kroki.';
      if (dotShift) expl += ' Kropka w rogu przeskakuje kolejno po narożnikach zgodnie z ruchem wskazówek zegara.';

      return {
        id: nextUid('cfit1'),
        format: 'series',
        category: 'cfit_series',
        categoryLabel: CFIT_CATEGORY_MAP.cfit_series,
        difficulty: difficulty,
        frames: [renderFn(frameState(0)), renderFn(frameState(1)), renderFn(frameState(2))],
        options: assembled.options,
        correctIndex: assembled.correctIndex,
        answerSvg: assembled.answerSvg,
        hint: 'Sprawdź osobno zmianę kąta między krokiem 1→2 i 2→3 (czy jest stała czy rośnie) oraz ewentualny cykl wypełnienia lub narożnej kropki.',
        explanation: expl
      };
    }

    if (family === 'grid_seq') {
      var perim = [0, 1, 2, 5, 8, 7, 6, 3];
      var s1 = randInt(0, 7);
      var step1 = pick([1, 2, -1, -2]);
      var use2 = difficulty >= 2;
      var s2r = randInt(0, 2);
      var s2c = randInt(0, 2);
      var dr = pick([0, 1, 2]);
      var dc = pick([1, 2]);
      if (dr === 0 && dc === 0) dc = 1;

      function fStateGrid(i) {
        return {
          p1: perim[mod(s1 + i * step1, 8)],
          p2: use2 ? (mod(s2r + i * dr, 3) * 3 + mod(s2c + i * dc, 3)) : -1
        };
      }

      function keyGrid(st) {
        return st.p1 + '|' + st.p2;
      }

      function centerOf(idx) {
        return { x: 23 + (idx % 3) * 27, y: 23 + Math.floor(idx / 3) * 27 };
      }

      function renderGrid(st) {
        var base =
          '<rect x="9.5" y="9.5" width="81" height="81" fill="#ffffff" stroke="#94a3b8" stroke-width="1.8" />' +
          '<line x1="36.5" y1="9.5" x2="36.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
          '<line x1="63.5" y1="9.5" x2="63.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
          '<line x1="9.5" y1="36.5" x2="90.5" y2="36.5" stroke="#cbd5e1" stroke-width="1.4" />' +
          '<line x1="9.5" y1="63.5" x2="90.5" y2="63.5" stroke="#cbd5e1" stroke-width="1.4" />';
        var c1 = centerOf(st.p1);
        base += '<circle cx="' + c1.x + '" cy="' + c1.y + '" r="7.5" fill="#0f172a" />';
        if (st.p2 >= 0) {
          var c2 = centerOf(st.p2);
          if (st.p2 === st.p1) {
            base += '<circle cx="' + c2.x + '" cy="' + c2.y + '" r="11.5" fill="none" stroke="#0f172a" stroke-width="2.2" />';
          } else {
            base += '<rect x="' + (c2.x - 7) + '" y="' + (c2.y - 7) + '" width="14" height="14" rx="2" fill="none" stroke="#0f172a" stroke-width="2.6" />';
          }
        }
        return wrapSvg(base);
      }

      var cGrid = fStateGrid(3);
      var candGrid = [];
      for (var p = 0; p < 9; p++) {
        if (p !== cGrid.p1) candGrid.push({ p1: p, p2: cGrid.p2 });
        if (use2 && p !== cGrid.p2) candGrid.push({ p1: cGrid.p1, p2: p });
      }
      var asmGrid = MatrixEng.assembleOptions(
        cGrid,
        candGrid,
        function (attempt) {
          return { p1: attempt % 9, p2: use2 ? (Math.floor(attempt / 9) % 9) : -1 };
        },
        keyGrid,
        renderGrid,
        6
      );
      if (!asmGrid) return null;

      return {
        id: nextUid('cfit1'),
        format: 'series',
        category: 'cfit_series',
        categoryLabel: CFIT_CATEGORY_MAP.cfit_series,
        difficulty: difficulty,
        frames: [renderGrid(fStateGrid(0)), renderGrid(fStateGrid(1)), renderGrid(fStateGrid(2))],
        options: asmGrid.options,
        correctIndex: asmGrid.correctIndex,
        answerSvg: asmGrid.answerSvg,
        hint: 'Śledź wektor przesunięcia każdego obiektu z osobna na siatce 3×3.',
        explanation: 'Pełna kropka idzie po obwodzie o ' + step1 + ' pól w każdym kroku (pole nr ' + (cGrid.p1 + 1) + ').' +
          (use2 ? ' Pusty kwadrat porusza się wektorowo (Δw=' + dr + ', Δk=' + dc + ') z zawijaniem krawędzi → pole nr ' + (cGrid.p2 + 1) + '.' : '')
      };
    }

    if (family === 'count_rot_seq') {
      var startBars = randInt(1, 2);
      var barStep = pick([1, 2]);
      var ptrStart = randInt(0, 7) * 45;
      var ptrStep = pick([45, 90, -45, -90]);

      function fCount(i) {
        return {
          bars: startBars + i * barStep,
          angle: mod(ptrStart + i * ptrStep, 360)
        };
      }

      function keyCount(st) {
        return st.bars + '|' + st.angle;
      }

      function renderCount(st) {
        var barsEl = '';
        var totalW = (st.bars - 1) * 9;
        var sx = 50 - totalW / 2;
        for (var b = 0; b < st.bars; b++) {
          barsEl += '<rect x="' + (sx + b * 9 - 2.5).toFixed(1) + '" y="68" width="5" height="20" rx="1.5" fill="#0f172a" />';
        }
        var dial = '<circle cx="50" cy="36" r="22" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />' +
          '<g transform="rotate(' + st.angle + ' 50 36)">' +
          '<line x1="50" y1="36" x2="50" y2="17" stroke="#0f172a" stroke-width="3.4" stroke-linecap="round" />' +
          '<circle cx="50" cy="36" r="3.2" fill="#0f172a" />' +
          '</g>';
        return wrapSvg(dial + barsEl);
      }

      var cCnt = fCount(3);
      var candCnt = [];
      for (var db = -2; db <= 2; db++) {
        for (var da = -90; da <= 180; da += 45) {
          if (db === 0 && da === 0) continue;
          if (cCnt.bars + db >= 1 && cCnt.bars + db <= 9) {
            candCnt.push({ bars: cCnt.bars + db, angle: mod(cCnt.angle + da, 360) });
          }
        }
      }
      var asmCnt = MatrixEng.assembleOptions(
        cCnt,
        candCnt,
        function (attempt) {
          return { bars: (attempt % 8) + 1, angle: mod(attempt * 45, 360) };
        },
        keyCount,
        renderCount,
        6
      );
      if (!asmCnt) return null;

      return {
        id: nextUid('cfit1'),
        format: 'series',
        category: 'cfit_series',
        categoryLabel: CFIT_CATEGORY_MAP.cfit_series,
        difficulty: difficulty,
        frames: [renderCount(fCount(0)), renderCount(fCount(1)), renderCount(fCount(2))],
        options: asmCnt.options,
        correctIndex: asmCnt.correctIndex,
        answerSvg: asmCnt.answerSvg,
        hint: 'Policz słupki u dołu i niezależnie wyznacz krok obrotu wskazówki.',
        explanation: 'Liczba słupków rośnie o +' + barStep + ' w każdym kroku (' + cCnt.bars + ' słupków w 4. polu), a wskazówka obraca się o ' + ptrStep + '° do ' + cCnt.angle + '°.'
      };
    }

    // dual_dial_seq
    var h1s = randInt(0, 7);
    var h1d = pick([1, 2, 3, -1]);
    var h2s = randInt(0, 7);
    var h2d = pick([-1, -2, 2, 3]);
    if (h1d === h2d) h2d = mod(h2d + 3, 7) - 3 || -2;

    function fDial(i) {
      return { h1: mod(h1s + i * h1d, 8), h2: mod(h2s + i * h2d, 8) };
    }
    function keyDial(st) { return st.h1 + '|' + st.h2; }
    function renderDial(st) {
      var out = '<circle cx="50" cy="50" r="35" fill="#ffffff" stroke="#0f172a" stroke-width="2.4" />';
      for (var t = 0; t < 8; t++) {
        var ang = (t * 45 - 90) * Math.PI / 180;
        out += '<line x1="' + (50 + 31 * Math.cos(ang)).toFixed(1) + '" y1="' + (50 + 31 * Math.sin(ang)).toFixed(1) + '" x2="' + (50 + 35 * Math.cos(ang)).toFixed(1) + '" y2="' + (50 + 35 * Math.sin(ang)).toFixed(1) + '" stroke="#64748b" stroke-width="1.8" />';
      }
      var a1 = (st.h1 * 45 - 90) * Math.PI / 180;
      var a2 = (st.h2 * 45 - 90) * Math.PI / 180;
      out += '<line x1="50" y1="50" x2="' + (50 + 28 * Math.cos(a1)).toFixed(1) + '" y2="' + (50 + 28 * Math.sin(a1)).toFixed(1) + '" stroke="#0f172a" stroke-width="3.8" stroke-linecap="round" />';
      out += '<line x1="50" y1="50" x2="' + (50 + 17 * Math.cos(a2)).toFixed(1) + '" y2="' + (50 + 17 * Math.sin(a2)).toFixed(1) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />';
      out += '<circle cx="' + (50 + 17 * Math.cos(a2)).toFixed(1) + '" cy="' + (50 + 17 * Math.sin(a2)).toFixed(1) + '" r="4.0" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />';
      out += '<circle cx="50" cy="50" r="3.5" fill="#0f172a" />';
      return wrapSvg(out);
    }

    var cDial = fDial(3);
    var candDial = [];
    for (var d1 = -2; d1 <= 2; d1++) {
      for (var d2 = -2; d2 <= 2; d2++) {
        if (d1 === 0 && d2 === 0) continue;
        candDial.push({ h1: mod(cDial.h1 + d1, 8), h2: mod(cDial.h2 + d2, 8) });
      }
    }
    var asmDial = MatrixEng.assembleOptions(
      cDial,
      candDial,
      function (attempt) { return { h1: attempt % 8, h2: Math.floor(attempt / 8) % 8 }; },
      keyDial,
      renderDial,
      6
    );
    if (!asmDial) return null;

    return {
      id: nextUid('cfit1'),
      format: 'series',
      category: 'cfit_series',
      categoryLabel: CFIT_CATEGORY_MAP.cfit_series,
      difficulty: difficulty,
      frames: [renderDial(fDial(0)), renderDial(fDial(1)), renderDial(fDial(2))],
      options: asmDial.options,
      correctIndex: asmDial.correctIndex,
      answerSvg: asmDial.answerSvg,
      hint: 'Wyznacz najpierw przeskok długiej grubej wskazówki, a potem krótkiej z pustym kółkiem.',
      explanation: 'Długa wskazówka przesuwa się o ' + (h1d * 45) + '° na krok (pozycja ' + (cDial.h1 * 45) + '°), a krótka z pustym kółkiem o ' + (h2d * 45) + '° na krok (pozycja ' + (cDial.h2 * 45) + '°).'
    };
  }

  // =========================================================================
  // SUBTEST 2: CFIT CLASSIFICATION (5 OPTIONS A-E, MONOCHROME ODD-ONE-OUT)
  // =========================================================================
  function generateClassification(difficulty) {
    var l1Families = ['line_dot_split', 'nested_match_mono', 'open_vs_closed', 'tangent_vs_separate'];
    var l23Families = [
      'chiral_mirror', 'crossing_count', 'line_dot_split', 'open_vs_closed',
      'symmetry_axis', 'dual_hooks_chirality', 'tangent_vs_separate', 'nested_match_mono'
    ];
    var family = difficulty === 1 ? pick(l1Families) : pick(l23Families);

    var angles = shuffle([0, 72, 144, 216, 288]);
    var jitter = randInt(5, 32);
    var oddSlot = randInt(0, 4);
    var options = [];
    var hint = '';
    var explanation = '';
    var oddLetter = ['A', 'B', 'C', 'D', 'E'][oddSlot];

    if (family === 'chiral_mirror') {
      var motifChoice = pick(['f_flag', 'hook_l', 'z_notch']);
      for (var i = 0; i < 5; i++) {
        var isOdd = (i === oddSlot);
        var ang = mod(angles[i] + jitter, 360);
        var body = '';
        if (motifChoice === 'f_flag') {
          body = '<path d="M 34 22 L 66 22 L 66 34 L 46 34 L 46 46 L 60 46 L 60 57 L 46 57 L 46 78 L 34 78 Z" fill="#0f172a" />' +
            '<circle cx="64" cy="70" r="4.5" fill="#0f172a" />';
        } else if (motifChoice === 'hook_l') {
          body = '<path d="M 32 24 L 46 24 L 46 64 L 72 64 L 72 76 L 32 76 Z" fill="#0f172a" />' +
            '<polygon points="46,24 63,33 46,42" fill="#0f172a" />';
        } else {
          body = '<path d="M 28 28 L 54 28 L 54 62 L 74 62" fill="none" stroke="#0f172a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />' +
            '<circle cx="68" cy="34" r="4.5" fill="#0f172a" />';
        }
        var mirror = isOdd ? ' translate(100 0) scale(-1 1)' : '';
        options.push(wrapSvg('<g transform="rotate(' + ang + ' 50 50)' + mirror + '">' + body + '</g>'));
      }
      hint = 'Wyobraź sobie obracanie figur na płaszczyźnie (2D) — jedna z nich została odbita lustrzanie.';
      explanation = '4 figury można nałożyć na siebie samym obrotem, natomiast opcja ' + oddLetter + ' jest odbiciem lustrzanym (chiralność).';
    } else if (family === 'crossing_count') {
      var baseCross = pick([2, 3]);
      for (var ic = 0; ic < 5; ic++) {
        var isOddC = (ic === oddSlot);
        var angC = mod(angles[ic] + jitter, 360);
        var linesSvg = '<circle cx="50" cy="50" r="34" fill="none" stroke="#cbd5e1" stroke-width="1.3" stroke-dasharray="3 3" />';
        var targetC = isOddC ? (baseCross === 2 ? 3 : 2) : baseCross;
        var shift = (ic - 2) * 2.5;
        if (targetC === 2) {
          // 1 horizontal chord + 2 parallel chords -> exactly 2 crossings
          linesSvg += '<line x1="18" y1="' + (50 + shift) + '" x2="82" y2="' + (50 + shift) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
            '<line x1="36" y1="20" x2="36" y2="80" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
            '<line x1="64" y1="20" x2="64" y2="80" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />';
        } else {
          // 3 mutually intersecting chords forming interior triangle -> exactly 3 crossings
          linesSvg += '<line x1="20" y1="' + (62 + shift * 0.5) + '" x2="80" y2="' + (62 + shift * 0.5) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
            '<line x1="25" y1="74" x2="64" y2="20" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
            '<line x1="75" y1="74" x2="36" y2="20" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />';
        }
        options.push(wrapSvg('<g transform="rotate(' + angC + ' 50 50)">' + linesSvg + '</g>'));
      }
      hint = 'Policz punkty przecięcia prostych odcinków na każdym rysunku.';
      explanation = 'Na 4 rysunkach odcinki przecinają się dokładnie w ' + baseCross + ' punktach, a wyłącznie na rysunku ' + oddLetter + ' liczba przecięć wynosi ' + (baseCross === 2 ? 3 : 2) + '.';
    } else if (family === 'line_dot_split') {
      for (var il = 0; il < 5; il++) {
        var isOddL = (il === oddSlot);
        var angL = mod(angles[il] + jitter, 360);
        var xOff = (il % 3 - 1) * 5;
        var divider = '<line x1="16" y1="50" x2="84" y2="50" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />';
        var dots = isOddL
          ? ('<circle cx="' + (32 + xOff) + '" cy="32" r="4.8" fill="#0f172a" />' +
             '<circle cx="' + (50 + xOff) + '" cy="26" r="4.8" fill="#0f172a" />' +
             '<circle cx="' + (66 + xOff) + '" cy="36" r="4.8" fill="#0f172a" />')
          : ('<circle cx="' + (34 + xOff) + '" cy="31" r="4.8" fill="#0f172a" />' +
             '<circle cx="' + (64 + xOff) + '" cy="33" r="4.8" fill="#0f172a" />' +
             '<circle cx="' + (49 + xOff) + '" cy="69" r="4.8" fill="#0f172a" />');
        options.push(wrapSvg('<g transform="rotate(' + angL + ' 50 50)">' + divider + dots + '</g>'));
      }
      hint = 'Sprawdź, jak prosta linia dzieli zbiór 3 kropek na dwie strony.';
      explanation = 'Na 4 rysunkach linia rozdziela kropki w proporcji 2:1, natomiast w opcji ' + oddLetter + ' wszystkie 3 kropki leżą po jednej stronie prostej.';
    } else if (family === 'open_vs_closed') {
      var openKinds = shuffle(['circle', 'square', 'triangle', 'diamond', 'pentagon']);
      for (var io = 0; io < 5; io++) {
        var isOddO = (io === oddSlot);
        var angO = mod(angles[io] + jitter, 360);
        var kind = openKinds[io];
        var svgO = '';
        if (kind === 'circle') {
          svgO = isOddO
            ? '<path d="M 74 34 A 28 28 0 1 0 74 66" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round" />'
            : '<circle cx="50" cy="50" r="28" fill="none" stroke="#0f172a" stroke-width="3" />';
        } else if (kind === 'square') {
          svgO = isOddO
            ? '<path d="M 25 25 L 75 25 L 75 41 M 75 59 L 75 75 L 25 75 Z" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />'
            : '<rect x="25" y="25" width="50" height="50" fill="none" stroke="#0f172a" stroke-width="3" />';
        } else if (kind === 'triangle') {
          svgO = isOddO
            ? '<path d="M 50 20 L 79 72 L 59 72 M 41 72 L 21 72 L 50 20" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />'
            : '<polygon points="50,20 79,72 21,72" fill="none" stroke="#0f172a" stroke-width="3" stroke-linejoin="round" />';
        } else if (kind === 'diamond') {
          svgO = isOddO
            ? '<path d="M 50 19 L 81 50 L 62 69 M 38 69 L 19 50 L 50 19" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />'
            : '<polygon points="50,19 81,50 50,81 19,50" fill="none" stroke="#0f172a" stroke-width="3" stroke-linejoin="round" />';
        } else {
          svgO = isOddO
            ? '<path d="M 50 20 L 78 40 L 68 74 L 57 74 M 43 74 L 32 74 L 22 40 L 50 20" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />'
            : '<polygon points="50,20 78,40 68,74 32,74 22,40" fill="none" stroke="#0f172a" stroke-width="3" stroke-linejoin="round" />';
        }
        options.push(wrapSvg('<g transform="rotate(' + angO + ' 50 50)">' + svgO + '</g>'));
      }
      hint = 'Przyjrzyj się ciągłości obrysu każdej figury (cecha topologiczna: figura domknięta vs otwarta).';
      explanation = '4 figury mają w pełni domknięty obrys, a wyłącznie figura ' + oddLetter + ' posiada przerwę w konturze.';
    } else if (family === 'symmetry_axis') {
      var symBodies = shuffle([
        '<path d="M 26 70 L 50 24 L 74 70 L 62 70 L 50 46 L 38 70 Z" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linejoin="round" />',
        '<path d="M 30 24 L 70 24 L 50 50 L 70 76 L 30 76 L 50 50 Z" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linejoin="round" />',
        '<path d="M 50 22 L 50 76 M 28 38 L 50 22 L 72 38 M 34 62 L 66 62" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />',
        '<path d="M 30 30 L 50 22 L 70 30 L 70 70 L 30 70 Z M 50 22 L 50 70" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linejoin="round" />',
        '<path d="M 24 50 L 50 24 L 76 50 L 50 76 Z M 38 50 L 62 50" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linejoin="round" />'
      ]);
      for (var isy = 0; isy < 5; isy++) {
        var isOddSy = (isy === oddSlot);
        var angSy = mod(angles[isy] + jitter, 360);
        var bodySy = symBodies[isy];
        if (isOddSy) {
          // Break bilateral symmetry cleanly with an asymmetric side spur
          bodySy += '<line x1="50" y1="50" x2="82" y2="34" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round" />' +
            '<circle cx="82" cy="34" r="3.5" fill="#0f172a" />';
        }
        options.push(wrapSvg('<g transform="rotate(' + angSy + ' 50 50)">' + bodySy + '</g>'));
      }
      hint = 'Sprawdź, czy każda figura posiada oś symetrii lustrzanej (niezależnie od obrotu).';
      explanation = '4 figury są osiowosymetryczne, natomiast figura ' + oddLetter + ' posiada asymetryczne odgałęzienie łamiące symetrię.';
    } else if (family === 'dual_hooks_chirality') {
      var sameSideMajority = pick([true, false]);
      for (var ih = 0; ih < 5; ih++) {
        var isOddH = (ih === oddSlot);
        var angH = mod(angles[ih] + jitter, 360);
        var isSameSide = isOddH ? !sameSideMajority : sameSideMajority;
        var armLen = 17 + (ih % 3) * 3;
        var topDir = 50 + armLen;
        var botDir = isSameSide ? (50 + armLen) : (50 - armLen);
        var hookSvg = '<line x1="50" y1="22" x2="50" y2="78" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" />' +
          '<line x1="50" y1="22" x2="' + topDir + '" y2="22" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" />' +
          '<line x1="50" y1="78" x2="' + botDir + '" y2="78" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" />';
        options.push(wrapSvg('<g transform="rotate(' + angH + ' 50 50)">' + hookSvg + '</g>'));
      }
      hint = 'Sprawdź zwrot obu końcówek względem głównej osi (w tę samą stronę jak litera C, czy w przeciwne jak Z).';
      explanation = sameSideMajority
        ? 'Na 4 rysunkach oba ramiona skierowane są w tę samą stronę (układ C), a na rysunku ' + oddLetter + ' w przeciwne strony (układ Z).'
        : 'Na 4 rysunkach ramiona skierowane są w przeciwne strony (układ Z), a na rysunku ' + oddLetter + ' w tę samą stronę (układ C).';
    } else if (family === 'tangent_vs_separate') {
      var secondShapes = shuffle(['square', 'triangle', 'diamond', 'hexagon', 'circle']);
      var majorityOverlap = pick([true, false]);
      for (var it = 0; it < 5; it++) {
        var isOddT = (it === oddSlot);
        var angT = mod(angles[it] + jitter, 360);
        var doesOverlap = isOddT ? !majorityOverlap : majorityOverlap;
        var cSvg = '<circle cx="' + (doesOverlap ? 41 : 28) + '" cy="50" r="19" fill="none" stroke="#0f172a" stroke-width="2.6" />';
        var shT = secondShapes[it];
        var x2 = doesOverlap ? 59 : 72;
        var sh2Svg = '';
        if (shT === 'square') {
          sh2Svg = '<rect x="' + (x2 - 16) + '" y="34" width="32" height="32" fill="none" stroke="#0f172a" stroke-width="2.6" />';
        } else if (shT === 'triangle') {
          sh2Svg = '<polygon points="' + x2 + ',30 ' + (x2 + 17) + ',67 ' + (x2 - 17) + ',67" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round" />';
        } else if (shT === 'diamond') {
          sh2Svg = '<polygon points="' + x2 + ',29 ' + (x2 + 18) + ',50 ' + x2 + ',71 ' + (x2 - 18) + ',50" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round" />';
        } else if (shT === 'hexagon') {
          var ptsH = [];
          for (var hk = 0; hk < 6; hk++) {
            var ha = (Math.PI / 3) * hk;
            ptsH.push((x2 + 18 * Math.cos(ha)).toFixed(1) + ',' + (50 + 18 * Math.sin(ha)).toFixed(1));
          }
          sh2Svg = '<polygon points="' + ptsH.join(' ') + '" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round" />';
        } else {
          sh2Svg = '<circle cx="' + x2 + '" cy="50" r="16" fill="none" stroke="#0f172a" stroke-width="2.6" />';
        }
        options.push(wrapSvg('<g transform="rotate(' + angT + ' 50 50)">' + cSvg + sh2Svg + '</g>'));
      }
      hint = 'Ignoruj kształt drugiej figury — sprawdź, czy obie figury przecinają się, czy są rozłączne.';
      explanation = majorityOverlap
        ? 'Na 4 rysunkach dwie figury przecinają się ze sobą, a wyłącznie na rysunku ' + oddLetter + ' są całkowicie rozłączne.'
        : 'Na 4 rysunkach dwie figury są rozłączne, a wyłącznie na rysunku ' + oddLetter + ' przecinają się ze sobą.';
    } else {
      // nested_match_mono
      var shapeList = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']);
      var oddInner = shapeList[(oddSlot + 1) % 5];
      var fills5 = shuffle(['outline', 'hatched', 'outline', 'hatched', 'outline']);
      for (var im = 0; im < 5; im++) {
        var isOddM = (im === oddSlot);
        var outerSh = shapeList[im];
        var innerSh = isOddM ? oddInner : outerSh;
        var defs3 = [];
        var outerSvg = MatrixEng.renderMainShape(outerSh, 'outline', defs3, 1.05);
        var innerSvg = MatrixEng.renderMainShape(innerSh, fills5[im], defs3, 0.45);
        var ang3 = mod(angles[im] + jitter, 360);
        options.push(wrapSvg('<g transform="rotate(' + ang3 + ' 50 50)">' + outerSvg + innerSvg + '</g>', defs3.join('')));
      }
      hint = 'Porównaj kształt zewnętrzny z kształtem umieszczonym w jego wnętrzu (wypełnienie i obrót są zmyłką).';
      explanation = 'W 4 opcjach figura wewnętrzna ma ten sam kształt co figura zewnętrzna. Tylko w opcji ' + oddLetter + ' w środku znajduje się inny kształt.';
    }

    return {
      id: nextUid('cfit2'),
      format: 'classification',
      category: 'cfit_classification',
      categoryLabel: CFIT_CATEGORY_MAP.cfit_classification,
      difficulty: difficulty,
      prompt: 'Wskaż 1 figurę, która NIE pasuje do pozostałych 4.',
      options: options,
      correctIndex: oddSlot,
      answerSvg: options[oddSlot],
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // SUBTEST 3: CFIT MATRICES (2x2 FOR L1, 3x3 FOR L2-L3, 6 OPTIONS A-F)
  // =========================================================================
  function generate2x2Matrix() {
    var shapes = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']).slice(0, 2);
    var fills = shuffle(['outline', 'hatched', 'solid']).slice(0, 2);
    var baseRot = pick([0, 90, 180, 270]);
    var ruleKind = pick(['row_shape_col_fill', 'rot_and_fill']);

    function cellState(r, c) {
      if (ruleKind === 'row_shape_col_fill') {
        return {
          shape: shapes[r],
          fill: fills[c],
          angle: 0
        };
      }
      return {
        shape: 'arrow',
        fill: fills[(r + c) % 2],
        angle: mod(baseRot + c * 90 + r * 90, 360)
      };
    }

    function keyFn(st) {
      return st.shape + '|' + st.fill + '|' + st.angle;
    }

    function renderFn(st) {
      var defs = [];
      if (st.shape === 'arrow') {
        var fa = MatrixEng.getFillAttrs(st.fill, defs);
        return wrapSvg('<g transform="rotate(' + st.angle + ' 50 50)"><polygon points="50,18 65,42 56,42 56,78 44,78 44,42 35,42" stroke-linejoin="round" ' + fa + ' /></g>', defs.join(''));
      }
      return wrapSvg(MatrixEng.renderMainShape(st.shape, st.fill, defs, 1.0), defs.join(''));
    }

    var correct = cellState(1, 1);
    var allShapes = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
    var allFills = ['outline', 'hatched', 'solid'];
    var candidates = [];
    if (ruleKind === 'row_shape_col_fill') {
      for (var s = 0; s < allShapes.length; s++) {
        for (var f = 0; f < allFills.length; f++) {
          candidates.push({ shape: allShapes[s], fill: allFills[f], angle: 0 });
        }
      }
    } else {
      for (var a = 0; a < 360; a += 45) {
        for (var f2 = 0; f2 < allFills.length; f2++) {
          candidates.push({ shape: 'arrow', fill: allFills[f2], angle: a });
        }
      }
    }

    var assembled = MatrixEng.assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return ruleKind === 'row_shape_col_fill'
          ? { shape: allShapes[attempt % 5], fill: allFills[Math.floor(attempt / 5) % 3], angle: 0 }
          : { shape: 'arrow', fill: allFills[attempt % 3], angle: mod(attempt * 45, 360) };
      },
      keyFn,
      renderFn,
      6
    );
    if (!assembled) return null;

    return {
      id: nextUid('cfit3'),
      format: 'matrix2x2',
      gridSize: 2,
      category: 'cfit_matrices',
      categoryLabel: CFIT_CATEGORY_MAP.cfit_matrices,
      difficulty: 1,
      cells: [renderFn(cellState(0, 0)), renderFn(cellState(0, 1)), renderFn(cellState(1, 0))],
      missingIndex: 3,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'W matrycy 2×2 sprawdź zmianę z lewej na prawą i z góry na dół.',
      explanation: ruleKind === 'row_shape_col_fill'
        ? 'Wiersz określa kształt, a kolumna wypełnienie (lub odwrotnie) — uzupełnienie łączy cechy dolnego wiersza i prawej kolumny.'
        : 'Strzałka obraca się o +90° w prawo i +90° w dół (kąt ' + correct.angle + '°), naprzemiennie zmieniając wypełnienie.'
    };
  }

  function generateCfitMatrix(difficulty) {
    if (difficulty === 1) {
      for (var tries = 0; tries < 20; tries++) {
        var m2 = generate2x2Matrix();
        if (m2) return m2;
      }
    }
    var q = MatrixEng.generateQuestion(null, difficulty, 6);
    q.category = 'cfit_matrices';
    q.categoryLabel = CFIT_CATEGORY_MAP.cfit_matrices;
    return q;
  }

  // =========================================================================
  // SUBTEST 4: CFIT TOPOLOGICAL CONDITIONS (5 OPTIONS A-E, MONOCHROME HARD)
  // =========================================================================
  function distPointToSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function pointInConvexPolySigned(px, py, pts) {
    var hasPos = false;
    var hasNeg = false;
    var minEdgeDist = 9999;
    var n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % n];
      var cross = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
      if (cross > 0) hasPos = true;
      else if (cross < 0) hasNeg = true;
      var d = distPointToSeg(px, py, a[0], a[1], b[0], b[1]);
      if (d < minEdgeDist) minEdgeDist = d;
    }
    var inside = !(hasPos && hasNeg);
    return inside ? minEdgeDist : -minEdgeDist;
  }

  function signedDistShape(px, py, sh) {
    if (sh.type === 'circle') {
      return sh.r - Math.hypot(px - sh.cx, py - sh.cy);
    }
    if (sh.type === 'rect') {
      var dxLeft = px - sh.x;
      var dxRight = (sh.x + sh.w) - px;
      var dyTop = py - sh.y;
      var dyBot = (sh.y + sh.h) - py;
      if (dxLeft >= 0 && dxRight >= 0 && dyTop >= 0 && dyBot >= 0) {
        return Math.min(dxLeft, dxRight, dyTop, dyBot);
      }
      var outX = dxLeft < 0 ? -dxLeft : (dxRight < 0 ? -dxRight : 0);
      var outY = dyTop < 0 ? -dyTop : (dyBot < 0 ? -dyBot : 0);
      return -Math.hypot(outX, outY);
    }
    return pointInConvexPolySigned(px, py, sh.pts);
  }

  function scanRegion(shapes, targetKey, margin, step) {
    var count = 0;
    var bestPt = null;
    var bestClearance = -1;
    for (var x = 8; x <= 92; x += step) {
      for (var y = 8; y <= 92; y += step) {
        var matched = true;
        var minClear = 999;
        for (var i = 0; i < shapes.length; i++) {
          var sd = signedDistShape(x, y, shapes[i]);
          var wantInside = targetKey[i] === '1';
          if (wantInside) {
            if (sd <= margin) { matched = false; break; }
            if (sd < minClear) minClear = sd;
          } else {
            if (-sd <= margin) { matched = false; break; }
            if (-sd < minClear) minClear = -sd;
          }
        }
        if (matched) {
          count += 1;
          if (minClear > bestClearance) {
            bestClearance = minClear;
            bestPt = { x: x, y: y, clearance: minClear };
          }
        }
      }
    }
    return { count: count, bestPt: bestPt };
  }

  function countPairwiseOverlaps(shapes) {
    var n = shapes.length;
    var seen = {};
    var overlapCount = 0;
    for (var x = 10; x <= 90; x += 3) {
      for (var y = 10; y <= 90; y += 3) {
        var insideIdx = [];
        for (var i = 0; i < n; i++) {
          if (signedDistShape(x, y, shapes[i]) > 1.0) {
            insideIdx.push(i);
          }
        }
        for (var a = 0; a < insideIdx.length; a++) {
          for (var b = a + 1; b < insideIdx.length; b++) {
            var key = insideIdx[a] + '_' + insideIdx[b];
            if (!seen[key]) {
              seen[key] = true;
              overlapCount += 1;
            }
          }
        }
      }
    }
    return overlapCount;
  }

  function makeRandomShape(type, cx, cy, sizeScale) {
    var sc = sizeScale || 1;
    if (type === 'circle') {
      return { type: 'circle', cx: Math.round(cx), cy: Math.round(cy), r: Math.round(21 * sc) };
    }
    if (type === 'rect') {
      var w = Math.round(37 * sc + randInt(-3, 5));
      var h = Math.round(33 * sc + randInt(-3, 5));
      return {
        type: 'rect',
        x: Math.max(7, Math.min(93 - w, Math.round(cx - w / 2))),
        y: Math.max(7, Math.min(93 - h, Math.round(cy - h / 2))),
        w: w,
        h: h
      };
    }
    if (type === 'diamond') {
      var rx = Math.round(23 * sc);
      var ry = Math.round(26 * sc);
      var cx0 = Math.max(rx + 6, Math.min(94 - rx, Math.round(cx)));
      var cy0 = Math.max(ry + 6, Math.min(94 - ry, Math.round(cy)));
      return {
        type: 'diamond',
        pts: [
          [cx0, cy0 - ry],
          [cx0 + rx, cy0],
          [cx0, cy0 + ry],
          [cx0 - rx, cy0]
        ]
      };
    }
    var r = Math.round(27 * sc);
    var rot = randInt(0, 3) * (Math.PI / 2) + (Math.random() * 0.35 - 0.17);
    var pts = [];
    for (var k = 0; k < 3; k++) {
      var a = rot + k * (2 * Math.PI / 3);
      pts.push([
        Math.max(7, Math.min(93, Math.round(cx + r * Math.cos(a)))),
        Math.max(7, Math.min(93, Math.round(cy + r * Math.sin(a))))
      ]);
    }
    return { type: 'tri', pts: pts };
  }

  function renderConditionShapes(shapes, dotPt, dotColor) {
    var out = '';
    for (var i = 0; i < shapes.length; i++) {
      var sh = shapes[i];
      if (sh.type === 'circle') {
        out += '<circle cx="' + sh.cx + '" cy="' + sh.cy + '" r="' + sh.r + '" fill="none" stroke="#0f172a" stroke-width="2.1" />';
      } else if (sh.type === 'rect') {
        out += '<rect x="' + sh.x + '" y="' + sh.y + '" width="' + sh.w + '" height="' + sh.h + '" fill="none" stroke="#0f172a" stroke-width="2.1" />';
      } else {
        var ptsStr = sh.pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
        out += '<polygon points="' + ptsStr + '" fill="none" stroke="#0f172a" stroke-width="2.1" stroke-linejoin="round" />';
      }
    }
    if (dotPt) {
      out += '<circle cx="' + dotPt.x.toFixed(1) + '" cy="' + dotPt.y.toFixed(1) + '" r="4.4" fill="' + (dotColor || '#0f172a') + '" stroke="#ffffff" stroke-width="1.3" />';
    }
    return wrapSvg(out);
  }

  function shapeLabelPl(type) {
    if (type === 'circle') return 'koła';
    if (type === 'rect') return 'prostokąta';
    if (type === 'diamond') return 'rombu';
    return 'trójkąta';
  }

  function generateConditions(difficulty) {
    var shapeCount = difficulty === 3 ? 4 : 3;
    var types = difficulty === 3
      ? shuffle(['circle', 'rect', 'tri', 'diamond'])
      : shuffle(['circle', 'rect', 'tri', 'diamond']).slice(0, 3);

    var minCorrectPts = difficulty === 3 ? 10 : 14;
    var minCorrectMargin = difficulty === 3 ? 3.1 : 3.5;

    for (var outerAttempt = 0; outerAttempt < 60; outerAttempt++) {
      // 1. Build tightly overlapping monochrome reference configuration
      var refShapes = [];
      var refCenters = shapeCount === 3
        ? [[40, 42], [58, 42], [49, 59]]
        : [[40, 40], [58, 41], [41, 59], [57, 58]];
      for (var i = 0; i < shapeCount; i++) {
        refShapes.push(makeRandomShape(types[i], refCenters[i][0] + randInt(-3, 3), refCenters[i][1] + randInt(-3, 3), 1.08));
      }

      // Enumerate all non-trivial signatures with enough clearance
      var validTargets = [];
      var maxMask = 1 << shapeCount;
      for (var mask = 1; mask < maxMask; mask++) {
        var tk = '';
        var ones = 0;
        for (var bit = 0; bit < shapeCount; bit++) {
          var on = (mask >> bit) & 1;
          tk += on ? '1' : '0';
          if (on) ones += 1;
        }
        if (difficulty >= 2 && ones < 2) continue;
        if (difficulty === 3 && ones === shapeCount) continue; // ensure at least one OUTSIDE constraint at L3
        var res = scanRegion(refShapes, tk, 4.0, 2);
        if (res.count >= 10 && res.bestPt) {
          validTargets.push({ key: tk, bestPt: res.bestPt });
        }
      }
      if (!validTargets.length) continue;

      var chosen = pick(validTargets);
      var targetKey = chosen.key;
      var refDot = chosen.bestPt;

      // 2. Build 1 valid monochrome option with distinct layout
      var correctShapes = null;
      var correctBestPt = null;
      for (var ca = 0; ca < 80; ca++) {
        var cShapes = [];
        var cCenters = shuffle([[37, 40], [60, 42], [44, 61], [59, 60]]);
        for (var ci = 0; ci < shapeCount; ci++) {
          var sc = 0.90 + Math.random() * 0.28;
          cShapes.push(makeRandomShape(types[ci], cCenters[ci][0] + randInt(-6, 6), cCenters[ci][1] + randInt(-6, 6), sc));
        }
        if (countPairwiseOverlaps(cShapes) < 2) continue;
        var cScan = scanRegion(cShapes, targetKey, minCorrectMargin, 2);
        if (cScan.count >= minCorrectPts && cScan.bestPt) {
          correctShapes = cShapes;
          correctBestPt = cScan.bestPt;
          break;
        }
      }
      if (!correctShapes) continue;

      // 3. Build 4 overlapping near-miss distractors (countPairwiseOverlaps >= 2 AND 0 matching points)
      var reqOnes = [];
      var reqZeros = [];
      for (var bi = 0; bi < shapeCount; bi++) {
        if (targetKey[bi] === '1') reqOnes.push(bi);
        else reqZeros.push(bi);
      }

      var distractors = [];
      var seenDistractorKeys = {};
      for (var da = 0; da < 360 && distractors.length < 4; da++) {
        var dShapes = new Array(shapeCount);
        var strategy = da % 3;

        if (strategy === 0 && reqOnes.length >= 2) {
          // Separate two required-1 shapes while overlapping them with other shapes
          var splitA = reqOnes[0];
          var splitB = reqOnes[1];
          dShapes[splitA] = makeRandomShape(types[splitA], 31 + randInt(-3, 3), 48 + randInt(-6, 6), 0.78);
          dShapes[splitB] = makeRandomShape(types[splitB], 69 + randInt(-3, 3), 50 + randInt(-6, 6), 0.78);
          for (var x0 = 0; x0 < shapeCount; x0++) {
            if (!dShapes[x0]) {
              dShapes[x0] = makeRandomShape(types[x0], 50 + randInt(-8, 8), 48 + randInt(-10, 10), 1.05);
            }
          }
        } else if (strategy === 1 && reqZeros.length >= 1) {
          // Shielded: cover intersection of reqOnes completely with a large reqZero shape
          var shieldIdx = reqZeros[da % reqZeros.length];
          dShapes[shieldIdx] = makeRandomShape(types[shieldIdx], 50 + randInt(-3, 3), 50 + randInt(-3, 3), 1.32);
          for (var x1 = 0; x1 < shapeCount; x1++) {
            if (x1 === shieldIdx) continue;
            var isOne = targetKey[x1] === '1';
            dShapes[x1] = makeRandomShape(
              types[x1],
              50 + randInt(-6, 6),
              50 + randInt(-6, 6),
              isOne ? 0.72 + Math.random() * 0.14 : 0.95
            );
          }
        } else {
          // Clustered overlap trying random dense configurations
          var dCenters = shuffle([[36, 42], [62, 42], [44, 62], [60, 60]]);
          for (var x2 = 0; x2 < shapeCount; x2++) {
            var dsc = targetKey[x2] === '0' ? (1.05 + Math.random() * 0.25) : (0.72 + Math.random() * 0.25);
            dShapes[x2] = makeRandomShape(types[x2], dCenters[x2][0] + randInt(-7, 7), dCenters[x2][1] + randInt(-7, 7), dsc);
          }
        }

        if (countPairwiseOverlaps(dShapes) < 2) continue;
        var dScan = scanRegion(dShapes, targetKey, 0, 1.5);
        if (dScan.count === 0) {
          var dSvg = renderConditionShapes(dShapes, null);
          if (!seenDistractorKeys[dSvg]) {
            seenDistractorKeys[dSvg] = true;
            distractors.push(dShapes);
          }
        }
      }
      if (distractors.length < 4) continue;

      // Assemble & shuffle 5 options
      var pool = [{ shapes: correctShapes, isCorrect: true }];
      for (var k = 0; k < 4; k++) {
        pool.push({ shapes: distractors[k], isCorrect: false });
      }
      pool = shuffle(pool);
      var correctIndex = -1;
      var optionSvgs = [];
      var optionConfigs = [];
      for (var p = 0; p < 5; p++) {
        optionSvgs.push(renderConditionShapes(pool[p].shapes, null));
        optionConfigs.push(pool[p].shapes);
        if (pool[p].isCorrect) correctIndex = p;
      }

      var condParts = [];
      for (var ti = 0; ti < shapeCount; ti++) {
        condParts.push((targetKey[ti] === '1' ? 'WEWNĄTRZ ' : 'NA ZEWNĄTRZ ') + shapeLabelPl(types[ti]));
      }
      var condText = condParts.join(' oraz ');

      return {
        id: nextUid('cfit4'),
        format: 'conditions',
        category: 'cfit_conditions',
        categoryLabel: CFIT_CATEGORY_MAP.cfit_conditions,
        difficulty: difficulty,
        referenceSvg: renderConditionShapes(refShapes, refDot, '#0f172a'),
        solvedOptionSvg: renderConditionShapes(correctShapes, correctBestPt, '#16a34a'),
        options: optionSvgs,
        correctIndex: correctIndex,
        answerSvg: optionSvgs[correctIndex],
        debugConfig: {
          targetKey: targetKey,
          refShapes: refShapes,
          optionConfigs: optionConfigs
        },
        hint: 'Przetłumacz położenie czarnej kropki na warunek logiczny („wewnątrz których figur, na zewnątrz których”), a następnie odrzucaj układy, w których ten obszar nie istnieje.',
        explanation: 'Na wzorze kropka leży jednocześnie: ' + condText + '. Wyłącznie opcja ' + ['A', 'B', 'C', 'D', 'E'][correctIndex] + ' posiada taki wspólny obszar (zaznaczony zieloną kropką na podglądzie).'
      };
    }

    throw new Error('Failed to generate CFIT Conditions puzzle for difficulty=' + difficulty);
  }

  function verifyConditionsPuzzle(puzzle) {
    if (!puzzle || !puzzle.debugConfig) return false;
    var cfg = puzzle.debugConfig;
    for (var i = 0; i < cfg.optionConfigs.length; i++) {
      var shapes = cfg.optionConfigs[i];
      if (countPairwiseOverlaps(shapes) < 2) return false;
      if (i === puzzle.correctIndex) {
        var okScan = scanRegion(shapes, cfg.targetKey, 3.0, 2);
        if (okScan.count < 8) return false;
      } else {
        var badScan = scanRegion(shapes, cfg.targetKey, 0, 1.5);
        if (badScan.count !== 0) return false;
      }
    }
    return true;
  }

  // =========================================================================
  // FULL 4-SUBTEST CATTELL CFIT BATTERY (50 QUESTIONS / 12:30 MIN)
  // =========================================================================
  function generatePracticeCfit(categoryId, difficulty) {
    var diff = (!difficulty || difficulty === 'mix') ? randInt(1, 3) : Number(difficulty);
    if (categoryId === 'cfit_series') return generateSeries(diff);
    if (categoryId === 'cfit_classification') return generateClassification(diff);
    if (categoryId === 'cfit_matrices') return generateCfitMatrix(diff);
    if (categoryId === 'cfit_conditions') return generateConditions(diff);
    throw new Error('Unknown CFIT category: ' + categoryId);
  }

  function makeSchedule(l1, l2, l3, genFn) {
    var out = [];
    for (var a = 0; a < l1; a++) out.push(genFn(1));
    for (var b = 0; b < l2; b++) out.push(genFn(2));
    for (var c = 0; c < l3; c++) out.push(genFn(3));
    return out;
  }

  function generateCfitBattery() {
    return [
      {
        subtestIndex: 0,
        id: 'cfit_series',
        title: 'Część 1: Serie / Ciągi',
        durationSec: 180,
        optionCount: 6,
        instructions: 'W każdym zadaniu zobaczysz 3 kolejne rysunki. Wybierz z opcji A–F rysunek, który logicznie uzupełnia ciąg na 4. miejscu. Limit czasu: 3:00 min (13 zadań). Brak punktów ujemnych — po zakończeniu nie można wrócić do tej części.',
        questions: makeSchedule(4, 5, 4, generateSeries)
      },
      {
        subtestIndex: 1,
        id: 'cfit_classification',
        title: 'Część 2: Klasyfikacja (Co nie pasuje?)',
        durationSec: 240,
        optionCount: 5,
        instructions: 'W każdym zadaniu masz 5 rysunków (A–E). Cztery z nich łączy wspólna reguła, a jeden do niej nie pasuje. Wskaż ten jeden niepasujący element. Limit czasu: 4:00 min (14 zadań). Brak punktów ujemnych.',
        questions: makeSchedule(4, 5, 5, generateClassification)
      },
      {
        subtestIndex: 2,
        id: 'cfit_matrices',
        title: 'Część 3: Matryce (2×2 i 3×3)',
        durationSec: 180,
        optionCount: 6,
        instructions: 'Uzupełnij brakujące pole „?” w siatce 2×2 lub 3×3, wybierając jedną z 6 opcji (A–F). Limit czasu: 3:00 min (13 zadań). Pamiętaj o szybkim triage i uzupełnieniu pustych pól w ostatnich sekundach.',
        questions: makeSchedule(5, 4, 4, generateCfitMatrix)
      },
      {
        subtestIndex: 3,
        id: 'cfit_conditions',
        title: 'Część 4: Warunki Topologiczne',
        durationSec: 150,
        optionCount: 5,
        instructions: 'Po lewej stronie znajduje się wzór z czerwoną kropką. Wybierz spośród opcji A–E ten układ figur, w którym można postawić kropkę spełniającą dokładnie ten sam warunek (wewnątrz/na zewnątrz tych samych figur). Limit czasu: 2:30 min (10 zadań).',
        questions: makeSchedule(3, 4, 3, generateConditions)
      }
    ];
  }

  var CfitEngine = {
    CATEGORIES: CFIT_CATEGORIES,
    CATEGORY_MAP: CFIT_CATEGORY_MAP,
    generateSeries: generateSeries,
    generateClassification: generateClassification,
    generateCfitMatrix: generateCfitMatrix,
    generateConditions: generateConditions,
    generatePracticeCfit: generatePracticeCfit,
    generateCfitBattery: generateCfitBattery,
    verifyConditionsPuzzle: verifyConditionsPuzzle
  };

  globalScope.CfitEngine = CfitEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CfitEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
