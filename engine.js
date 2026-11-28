(function (globalScope) {
  'use strict';

  var svgUidCounter = 0;

  var CATEGORIES = [
    { id: 'rotation_progression', label: 'Rotacja i Odbicie' },
    { id: 'latin_square_distribution', label: 'Kwadrat Łaciński (Sudoku)' },
    { id: 'count_arithmetic', label: 'Arytmetyka i Liczność' },
    { id: 'grid_movement', label: 'Ruch na Siatce 3×3' },
    { id: 'boolean_overlay', label: 'Nakładanie Logiczne (XOR/OR/AND)' },
    { id: 'dual_axis_combination', label: 'Oś Podwójna i Przekątne' },
    { id: 'clock_hands_dual', label: 'Podwójny Zegar / Wskazówki' },
    { id: 'composite_mensa', label: 'Złożone Matryce (Composite Mensa)' }
  ];

  var CATEGORY_MAP = {};
  for (var ci = 0; ci < CATEGORIES.length; ci++) {
    CATEGORY_MAP[CATEGORIES[ci].id] = CATEGORIES[ci].label;
  }

  function nextUid(prefix) {
    svgUidCounter += 1;
    return prefix + '_' + svgUidCounter;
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

  function wrapSvg(innerContent, defsContent) {
    var defs = defsContent ? '<defs>' + defsContent + '</defs>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="matrix-svg">' +
      defs +
      innerContent +
      '</svg>';
  }

  var SHAPE_NAMES_PL = {
    circle: 'koło',
    square: 'kwadrat',
    triangle: 'trójkąt',
    diamond: 'romb',
    hexagon: 'sześciokąt'
  };

  var FILL_NAMES_PL = {
    outline: 'pusty obrys',
    hatched: 'kreskowanie',
    solid: 'pełne wypełnienie'
  };

  var INNER_NAMES_PL = {
    none: 'brak znaku',
    dot: 'kropka w środku',
    cross: 'krzyżyk w środku',
    ring: 'mały pierścień w środku',
    bar: 'pozioma kreska'
  };

  function getFillAttrs(fillType, defsCollector, strokeColor, fillColor) {
    var sColor = strokeColor || '#0f172a';
    var fColor = fillColor || '#0f172a';
    if (fillType === 'solid') {
      return 'fill="' + fColor + '" stroke="' + sColor + '" stroke-width="2.8"';
    }
    if (fillType === 'hatched') {
      var pid = nextUid('hatch');
      defsCollector.push(
        '<pattern id="' + pid + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<line x1="0" y1="0" x2="0" y2="7" stroke="' + sColor + '" stroke-width="2.2" />' +
        '</pattern>'
      );
      return 'fill="url(#' + pid + ')" stroke="' + sColor + '" stroke-width="2.8"';
    }
    return 'fill="#ffffff" stroke="' + sColor + '" stroke-width="2.8"';
  }

  function renderMainShape(shape, fillType, defsCollector, sizeScale) {
    var sc = sizeScale || 1;
    var r = 28 * sc;
    var attrs = getFillAttrs(fillType, defsCollector);
    if (shape === 'circle') {
      return '<circle cx="50" cy="50" r="' + r.toFixed(1) + '" ' + attrs + ' />';
    }
    if (shape === 'square') {
      var side = 52 * sc;
      var x = 50 - side / 2;
      return '<rect x="' + x.toFixed(1) + '" y="' + x.toFixed(1) + '" width="' + side.toFixed(1) + '" height="' + side.toFixed(1) + '" rx="3" ' + attrs + ' />';
    }
    if (shape === 'triangle') {
      var topY = 50 - 30 * sc;
      var botY = 50 + 25 * sc;
      var dx = 31 * sc;
      return '<polygon points="50,' + topY.toFixed(1) + ' ' + (50 + dx).toFixed(1) + ',' + botY.toFixed(1) + ' ' + (50 - dx).toFixed(1) + ',' + botY.toFixed(1) + '" stroke-linejoin="round" ' + attrs + ' />';
    }
    if (shape === 'diamond') {
      var d = 32 * sc;
      return '<polygon points="50,' + (50 - d).toFixed(1) + ' ' + (50 + d).toFixed(1) + ',50 50,' + (50 + d).toFixed(1) + ' ' + (50 - d).toFixed(1) + ',50" stroke-linejoin="round" ' + attrs + ' />';
    }
    if (shape === 'hexagon') {
      var pts = [];
      for (var i = 0; i < 6; i++) {
        var ang = (Math.PI / 3) * i - Math.PI / 2;
        var px = 50 + 30 * sc * Math.cos(ang);
        var py = 50 + 30 * sc * Math.sin(ang);
        pts.push(px.toFixed(1) + ',' + py.toFixed(1));
      }
      return '<polygon points="' + pts.join(' ') + '" stroke-linejoin="round" ' + attrs + ' />';
    }
    return '';
  }

  function renderInnerMark(mark, fillType) {
    var color = fillType === 'solid' ? '#ffffff' : '#0f172a';
    if (mark === 'none') return '';
    if (mark === 'dot') {
      return '<circle cx="50" cy="52" r="5.5" fill="' + color + '" />';
    }
    if (mark === 'ring') {
      var bg = fillType === 'solid' ? '#0f172a' : '#ffffff';
      return '<circle cx="50" cy="52" r="7" fill="' + bg + '" stroke="' + color + '" stroke-width="2.6" />';
    }
    if (mark === 'cross') {
      return '<line x1="44" y1="46" x2="56" y2="58" stroke="' + color + '" stroke-width="2.8" stroke-linecap="round" />' +
        '<line x1="56" y1="46" x2="44" y2="58" stroke="' + color + '" stroke-width="2.8" stroke-linecap="round" />';
    }
    if (mark === 'bar') {
      return '<line x1="42" y1="52" x2="58" y2="52" stroke="' + color + '" stroke-width="3" stroke-linecap="round" />';
    }
    return '';
  }

  /**
   * Builds N unique options (default 8, supports 6 or 8) with guaranteed distinct SVG & state keys.
   */
  function assembleOptions(correctState, candidateStates, fallbackMutator, keyFn, renderFn, optionCount) {
    var targetTotal = optionCount || 8;
    var needDistractors = targetTotal - 1;
    var correctKey = keyFn(correctState);
    var correctSvg = renderFn(correctState);
    var seenKeys = {};
    var seenSvgs = {};
    seenKeys[correctKey] = true;
    seenSvgs[correctSvg] = true;

    var distractors = [];
    for (var i = 0; i < candidateStates.length && distractors.length < needDistractors; i++) {
      var st = candidateStates[i];
      var k = keyFn(st);
      if (seenKeys[k]) continue;
      var svg = renderFn(st);
      if (seenSvgs[svg]) continue;
      seenKeys[k] = true;
      seenSvgs[svg] = true;
      distractors.push({ state: st, svg: svg, isCorrect: false });
    }

    var attempts = 0;
    while (distractors.length < needDistractors && attempts < 250) {
      attempts += 1;
      var fst = fallbackMutator(attempts, correctState);
      var fk = keyFn(fst);
      if (seenKeys[fk]) continue;
      var fsvg = renderFn(fst);
      if (seenSvgs[fsvg]) continue;
      seenKeys[fk] = true;
      seenSvgs[fsvg] = true;
      distractors.push({ state: fst, svg: fsvg, isCorrect: false });
    }

    if (distractors.length < needDistractors) {
      return null;
    }

    var pool = [{ state: correctState, svg: correctSvg, isCorrect: true }].concat(distractors);
    pool = shuffle(pool);
    var correctIndex = -1;
    var options = [];
    for (var p = 0; p < pool.length; p++) {
      options.push(pool[p].svg);
      if (pool[p].isCorrect) {
        correctIndex = p;
      }
    }
    return {
      options: options,
      correctIndex: correctIndex,
      answerSvg: correctSvg
    };
  }

  // =========================================================================
  // 1. ROTATION PROGRESSION
  // =========================================================================
  function genRotationProgression(difficulty, optionCount) {
    var motifs = ['arrow', 'lshape', 'sector', 'tbar'];
    var motif = pick(motifs);
    var steps = difficulty === 1 ? [45, 90, -90] : [45, 90, 135, -45, -90, -135];
    var rowStep = pick(steps);
    var colStep = difficulty === 1 ? pick([0, 45, 90]) : pick([45, 90, -45, -90, 135]);
    if (rowStep === 0 && colStep === 0) rowStep = 90;

    var baseAngle = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    var fills = shuffle(['outline', 'hatched', 'solid']);
    var dotsCycle = shuffle([0, 1, 2]);
    var useFillCycle = difficulty >= 2;
    var useDotCount = difficulty === 3;

    function cellState(r, c) {
      return {
        motif: motif,
        angle: mod(baseAngle + c * rowStep + r * colStep, 360),
        fill: useFillCycle ? fills[mod(r + c, 3)] : 'solid',
        cornerDot: useDotCount ? dotsCycle[mod(c - r, 3)] : 0
      };
    }

    function keyFn(st) {
      return st.motif + '|' + st.angle + '|' + st.fill + '|' + st.cornerDot;
    }

    function renderFn(st) {
      var defs = [];
      var fillAttrs = getFillAttrs(st.fill, defs);
      var shapeEl = '';
      if (st.motif === 'arrow') {
        shapeEl = '<polygon points="50,18 65,42 56,42 56,78 44,78 44,42 35,42" stroke-linejoin="round" ' + fillAttrs + ' />';
      } else if (st.motif === 'lshape') {
        shapeEl = '<path d="M 35 22 L 50 22 L 50 62 L 74 62 L 74 77 L 35 77 Z" stroke-linejoin="round" ' + fillAttrs + ' />';
      } else if (st.motif === 'sector') {
        shapeEl = '<path d="M 50 50 L 50 20 A 30 30 0 0 1 80 50 Z" stroke-linejoin="round" ' + fillAttrs + ' />' +
          '<circle cx="50" cy="50" r="30" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="3 3" />';
      } else {
        shapeEl = '<path d="M 28 24 L 72 24 L 72 38 L 57 38 L 57 76 L 43 76 L 43 38 L 28 38 Z" stroke-linejoin="round" ' + fillAttrs + ' />' +
          '<circle cx="50" cy="31" r="3.2" fill="' + (st.fill === 'solid' ? '#ffffff' : '#0f172a') + '" />';
      }
      var rotated = '<g transform="rotate(' + st.angle + ' 50 50)">' + shapeEl + '</g>';
      var dotsEl = '';
      if (st.cornerDot > 0) {
        for (var d = 0; d < st.cornerDot; d++) {
          dotsEl += '<circle cx="' + (14 + d * 11) + '" cy="14" r="3.6" fill="#0f172a" />';
        }
      }
      return wrapSvg(rotated + dotsEl, defs.join(''));
    }

    var correct = cellState(2, 2);
    var candidates = [];
    var wrongAngles = [45, 90, 135, 180, -45, -90];
    for (var i = 0; i < wrongAngles.length; i++) {
      candidates.push({
        motif: motif,
        angle: mod(correct.angle + wrongAngles[i], 360),
        fill: correct.fill,
        cornerDot: correct.cornerDot
      });
    }
    if (useFillCycle) {
      for (var fi = 0; fi < fills.length; fi++) {
        candidates.push({ motif: motif, angle: correct.angle, fill: fills[fi], cornerDot: correct.cornerDot });
        candidates.push({ motif: motif, angle: mod(correct.angle + 90, 360), fill: fills[fi], cornerDot: correct.cornerDot });
      }
    }
    if (useDotCount) {
      for (var di = 0; di <= 2; di++) {
        candidates.push({ motif: motif, angle: correct.angle, fill: correct.fill, cornerDot: di });
      }
    }

    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt, cSt) {
        return {
          motif: motif,
          angle: mod(cSt.angle + attempt * 45, 360),
          fill: useFillCycle ? fills[attempt % 3] : (attempt % 2 === 0 ? 'outline' : 'solid'),
          cornerDot: useDotCount ? (attempt % 3) : (attempt > 12 ? (attempt % 3) : 0)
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

    var rowDir = rowStep >= 0 ? ('+' + rowStep + '° w prawo') : (rowStep + '° w lewo');
    var colDir = colStep === 0 ? 'brak obrotu w dół' : (colStep > 0 ? '+' + colStep + '° w dół' : colStep + '° w dół');
    var hint = 'Rozdziel kierunek obrotu figury (w poziomie i w pionie) od ewentualnego wypełnienia lub kropek w rogu.';
    var explanation = 'Krok 1 (Rotacja): w każdym wierszu figura obraca się o ' + rowDir + ', a w kolumnie: ' + colDir + ', co daje kąt końcowy ' + correct.angle + '°.' +
      (useFillCycle ? ' Krok 2 (Wypełnienie): wzory wypełnienia (pusty / kreskowany / pełny) przesuwają się cyklicznie po przekątnej, dając: ' + FILL_NAMES_PL[correct.fill] + '.' : '') +
      (useDotCount ? ' Krok 3 (Kropki w lewym górnym rogu): liczba kropek układa się w kwadrat łaciński (0, 1, 2) -> wynik: ' + correct.cornerDot + '.' : '');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'rotation_progression',
      categoryLabel: CATEGORY_MAP.rotation_progression,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 2. LATIN SQUARE DISTRIBUTION (SUDOKU)
  // =========================================================================
  function genLatinSquare(difficulty, optionCount) {
    var shapesPool = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']).slice(0, 3);
    var fillsPool = shuffle(['outline', 'hatched', 'solid']);
    var marksPool = shuffle(['dot', 'cross', 'ring', 'bar']).slice(0, 3);

    function latinGrid(items, shiftDir) {
      var grid = [];
      for (var r = 0; r < 3; r++) {
        grid[r] = [];
        for (var c = 0; c < 3; c++) {
          grid[r][c] = items[mod(c + r * shiftDir, 3)];
        }
      }
      return grid;
    }

    var shapeGrid = latinGrid(shapesPool, pick([1, 2]));
    var fillGrid = latinGrid(fillsPool, difficulty === 1 ? 1 : 2);
    var markGrid = latinGrid(marksPool, pick([1, 2]));

    var useFill = difficulty >= 2;
    var useMark = difficulty === 3;
    var fixedFill = pick(['outline', 'hatched']);

    function cellState(r, c) {
      return {
        shape: shapeGrid[r][c],
        fill: useFill ? fillGrid[r][c] : fixedFill,
        mark: useMark ? markGrid[r][c] : 'none'
      };
    }

    function keyFn(st) {
      return st.shape + '|' + st.fill + '|' + st.mark;
    }

    function renderFn(st) {
      var defs = [];
      var main = renderMainShape(st.shape, st.fill, defs, 1.0);
      var inner = renderInnerMark(st.mark, st.fill);
      return wrapSvg(main + inner, defs.join(''));
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var si = 0; si < shapesPool.length; si++) {
      for (var fi = 0; fi < fillsPool.length; fi++) {
        if (useMark) {
          for (var mi = 0; mi < marksPool.length; mi++) {
            candidates.push({ shape: shapesPool[si], fill: fillsPool[fi], mark: marksPool[mi] });
          }
        } else {
          candidates.push({ shape: shapesPool[si], fill: fillsPool[fi], mark: 'none' });
        }
      }
    }

    var allShapes = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
    var allMarks = ['none', 'dot', 'cross', 'ring', 'bar'];
    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          shape: allShapes[attempt % allShapes.length],
          fill: fillsPool[Math.floor(attempt / 5) % 3],
          mark: useMark ? allMarks[attempt % allMarks.length] : (attempt > 15 ? allMarks[attempt % allMarks.length] : 'none')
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

    var hint = 'Sprawdź zasadę Sudoku (kwadrat łaciński): każdy wariant danej cechy musi wystąpić dokładnie raz w każdym wierszu i kolumnie.';
    var explanation = 'Krok 1 (Kształt): w 3. wierszu i 3. kolumnie brakuje kształtu: ' + SHAPE_NAMES_PL[correct.shape] + '.' +
      (useFill ? ' Krok 2 (Wypełnienie): w 3. wierszu brakuje wariantu: ' + FILL_NAMES_PL[correct.fill] + '.' : '') +
      (useMark ? ' Krok 3 (Znak wewnętrzny): w 3. wierszu i 3. kolumnie brakuje znaku: ' + INNER_NAMES_PL[correct.mark] + '.' : '');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'latin_square_distribution',
      categoryLabel: CATEGORY_MAP.latin_square_distribution,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 3. COUNT & ARITHMETIC
  // =========================================================================
  function genCountArithmetic(difficulty, optionCount) {
    var mode = difficulty === 1 ? pick(['prog_add', 'col_sum']) :
      difficulty === 2 ? pick(['col_sum', 'col_diff', 'const_sum']) :
      'dual_type';

    var gridA = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var gridB = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var ruleDesc = '';

    if (mode === 'prog_add') {
      var start = randInt(1, 3);
      var rStep = randInt(1, 2);
      var cStep = randInt(0, 2);
      if (rStep === 0 && cStep === 0) rStep = 1;
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          gridA[r][c] = start + c * rStep + r * cStep;
        }
      }
      ruleDesc = 'Liczba kropek rośnie w każdym wierszu o +' + rStep + (cStep > 0 ? ' oraz w dół kolumny o +' + cStep : '') + '.';
    } else if (mode === 'col_sum') {
      for (var r2 = 0; r2 < 3; r2++) {
        gridA[r2][0] = randInt(1, 4);
        gridA[r2][1] = randInt(1, 5);
        gridA[r2][2] = gridA[r2][0] + gridA[r2][1];
      }
      ruleDesc = 'W każdym wierszu 3. kolumna to suma dwóch pierwszych: Kolumna 1 + Kolumna 2 = Kolumna 3.';
    } else if (mode === 'col_diff') {
      for (var r3 = 0; r3 < 3; r3++) {
        gridA[r3][1] = randInt(1, 4);
        gridA[r3][2] = randInt(1, 4);
        gridA[r3][0] = gridA[r3][1] + gridA[r3][2];
      }
      ruleDesc = 'W każdym wierszu obowiązuje odejmowanie: Kolumna 1 − Kolumna 2 = Kolumna 3.';
    } else if (mode === 'const_sum') {
      var targetSum = randInt(9, 12);
      for (var r4 = 0; r4 < 3; r4++) {
        var c0 = randInt(1, 5);
        var c1 = randInt(1, targetSum - c0 - 1);
        gridA[r4][0] = c0;
        gridA[r4][1] = c1;
        gridA[r4][2] = targetSum - c0 - c1;
      }
      ruleDesc = 'Suma kropek w każdym wierszu jest stała i wynosi ' + targetSum + '.';
    } else {
      // dual_type: filled circles obey C1 + C2 = C3, hollow squares obey C1 - C2 = C3
      for (var r5 = 0; r5 < 3; r5++) {
        gridA[r5][0] = randInt(1, 3);
        gridA[r5][1] = randInt(1, 3);
        gridA[r5][2] = gridA[r5][0] + gridA[r5][1];

        gridB[r5][1] = randInt(1, 3);
        gridB[r5][2] = randInt(1, 3);
        gridB[r5][0] = gridB[r5][1] + gridB[r5][2];
      }
      ruleDesc = 'Podwójna arytmetyka: dla pełnych kółek Kolumna 1 + Kolumna 2 = Kolumna 3 (' + gridA[2][0] + ' + ' + gridA[2][1] + ' = ' + gridA[2][2] + '), a dla pustych kwadratów Kolumna 1 − Kolumna 2 = Kolumna 3 (' + gridB[2][0] + ' − ' + gridB[2][1] + ' = ' + gridB[2][2] + ').';
    }

    function cellState(r, c) {
      return { a: gridA[r][c], b: gridB[r][c], dual: mode === 'dual_type' };
    }

    function keyFn(st) {
      return st.a + '|' + st.b;
    }

    function drawPointsRow(count, yStart, kind) {
      var out = '';
      var perRow = 3;
      for (var i = 0; i < count; i++) {
        var row = Math.floor(i / perRow);
        var col = i % perRow;
        var itemsInThisRow = Math.min(perRow, count - row * perRow);
        var rowWidth = (itemsInThisRow - 1) * 22;
        var x = 50 - rowWidth / 2 + col * 22;
        var y = yStart + row * 19;
        if (kind === 'circle') {
          out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6.2" fill="#0f172a" />';
        } else {
          out += '<rect x="' + (x - 5.5).toFixed(1) + '" y="' + (y - 5.5).toFixed(1) + '" width="11" height="11" fill="#ffffff" stroke="#0f172a" stroke-width="2.4" />';
        }
      }
      return out;
    }

    function renderFn(st) {
      if (!st.dual) {
        var totalRows = Math.ceil(Math.max(1, st.a) / 3);
        var totalH = (totalRows - 1) * 19;
        var yStart = 50 - totalH / 2;
        return wrapSvg(drawPointsRow(st.a, yStart, 'circle'));
      }
      var topPart = drawPointsRow(st.a, 22, 'circle');
      var divider = '<line x1="16" y1="53" x2="84" y2="53" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="3 3" />';
      var botPart = drawPointsRow(st.b, 68, 'square');
      return wrapSvg(topPart + divider + botPart);
    }

    var correct = cellState(2, 2);
    var candidates = [];
    if (!correct.dual) {
      for (var d = -4; d <= 5; d++) {
        var val = correct.a + d;
        if (val >= 1 && val <= 11 && val !== correct.a) {
          candidates.push({ a: val, b: 0, dual: false });
        }
      }
    } else {
      for (var da = -2; da <= 2; da++) {
        for (var db = -2; db <= 2; db++) {
          var na = correct.a + da;
          var nb = correct.b + db;
          if (na >= 1 && na <= 6 && nb >= 0 && nb <= 6 && (na !== correct.a || nb !== correct.b)) {
            candidates.push({ a: na, b: nb, dual: true });
          }
        }
      }
    }

    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        if (!correct.dual) {
          return { a: (attempt % 12) + 1, b: 0, dual: false };
        }
        return { a: (attempt % 6) + 1, b: Math.floor(attempt / 6) % 7, dual: true };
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

    var hint = mode === 'dual_type'
      ? 'Policz osobno pełne koła na górze i puste kwadraty na dole — każdy typ ma własne działanie w wierszu.'
      : 'Policz elementy w każdej kafelce wiersza 1 i 2 i sprawdź zależność między kolumną 1, 2 i 3.';

    var explanation = ruleDesc + (mode !== 'dual_type'
      ? ' W ostatnim wierszu otrzymujemy dokładnie ' + correct.a + ' elementów.'
      : '');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'count_arithmetic',
      categoryLabel: CATEGORY_MAP.count_arithmetic,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 4. GRID MOVEMENT (3x3 MINI-GRID)
  // =========================================================================
  function genGridMovement(difficulty, optionCount) {
    var perimeter = [0, 1, 2, 5, 8, 7, 6, 3]; // clockwise around center (4)

    function stepVectorPos(pos, dr, dc) {
      var r = Math.floor(pos / 3);
      var c = pos % 3;
      return mod(r + dr, 3) * 3 + mod(c + dc, 3);
    }

    var p1Start = randInt(0, 7);
    var p1RowStep = pick([1, 2, -1]);
    var p1ColStep = difficulty === 1 ? pick([0, 1]) : pick([1, 2, -1]);
    if (p1RowStep === 0 && p1ColStep === 0) p1RowStep = 1;

    var useSecond = difficulty >= 2;
    var p2StartR = randInt(0, 2);
    var p2StartC = randInt(0, 2);
    var p2RowDr = pick([0, 1]);
    var p2RowDc = pick([1, 2]);
    var p2ColDr = pick([1, 2]);
    var p2ColDc = pick([0, 1]);

    function cellState(r, c) {
      var pos1 = perimeter[mod(p1Start + c * p1RowStep + r * p1ColStep, 8)];
      var pos2 = -1;
      if (useSecond) {
        var r2 = mod(p2StartR + c * p2RowDr + r * p2ColDr, 3);
        var c2 = mod(p2StartC + c * p2RowDc + r * p2ColDc, 3);
        pos2 = r2 * 3 + c2;
      }
      return { p1: pos1, p2: pos2 };
    }

    function keyFn(st) {
      return st.p1 + '|' + st.p2;
    }

    function cellCenter(idx) {
      var rr = Math.floor(idx / 3);
      var cc = idx % 3;
      return { x: 23 + cc * 27, y: 23 + rr * 27 };
    }

    function renderFn(st) {
      var gridLines =
        '<rect x="9.5" y="9.5" width="81" height="81" fill="#ffffff" stroke="#94a3b8" stroke-width="1.8" />' +
        '<line x1="36.5" y1="9.5" x2="36.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="63.5" y1="9.5" x2="63.5" y2="90.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="9.5" y1="36.5" x2="90.5" y2="36.5" stroke="#cbd5e1" stroke-width="1.4" />' +
        '<line x1="9.5" y1="63.5" x2="90.5" y2="63.5" stroke="#cbd5e1" stroke-width="1.4" />';

      var markers = '';
      if (st.p1 >= 0) {
        var c1 = cellCenter(st.p1);
        markers += '<circle cx="' + c1.x + '" cy="' + c1.y + '" r="7.5" fill="#0f172a" />';
      }
      if (st.p2 >= 0) {
        var c2 = cellCenter(st.p2);
        if (st.p2 === st.p1) {
          markers += '<circle cx="' + c2.x + '" cy="' + c2.y + '" r="11.5" fill="none" stroke="#0f172a" stroke-width="2.2" />';
        } else {
          markers += '<rect x="' + (c2.x - 7) + '" y="' + (c2.y - 7) + '" width="14" height="14" rx="2" fill="none" stroke="#0f172a" stroke-width="2.6" />';
        }
      }
      return wrapSvg(gridLines + markers);
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var i = 0; i < 9; i++) {
      if (i !== correct.p1) {
        candidates.push({ p1: i, p2: correct.p2 });
      }
      if (useSecond && i !== correct.p2) {
        candidates.push({ p1: correct.p1, p2: i });
      }
    }

    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          p1: attempt % 9,
          p2: useSecond ? (Math.floor(attempt / 9) % 9) : (attempt > 10 ? ((attempt * 3) % 9) : -1)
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

    var hint = useSecond
      ? 'Śledź oba znaczniki osobno: pełna czarna kropka idzie po obwodzie siatki, a pusty kwadrat (lub pierścień przy nałożeniu) przesuwa się wektorowo z zawijaniem.'
      : 'Śledź ruch czarnej kropki po 8 polach obwodu siatki 3×3 (zgodnie lub przeciwnie do ruchu wskazówek zegara).';
    var explanation = 'Pełna kropka przesuwa się po obwodzie o ' + p1RowStep + ' pól w prawo i o ' + p1ColStep + ' pól w dół (pole nr ' + (correct.p1 + 1) + ').' +
      (useSecond ? ' Pusty kwadrat ma osobne przesunięcie wektorowe (Δw=' + p2RowDr + ', Δk=' + p2RowDc + ' w wierszu; Δw=' + p2ColDr + ', Δk=' + p2ColDc + ' w kolumnie), trafiając na pole nr ' + (correct.p2 + 1) + '.' : '');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'grid_movement',
      categoryLabel: CATEGORY_MAP.grid_movement,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 5. BOOLEAN OVERLAY (XOR / OR / AND)
  // =========================================================================
  function genBooleanOverlay(difficulty, optionCount) {
    // 12 segments on a 3x3 lattice: 6 horizontal + 6 vertical (or 8 outer + 4 inner)
    // Using 9 segments: 4 outer border segments, 2 diagonals, 2 midlines, 1 center diamond = 9 distinct segments
    var SEGMENTS = [
      { type: 'line', x1: 20, y1: 20, x2: 80, y2: 20 }, // 0 top
      { type: 'line', x1: 80, y1: 20, x2: 80, y2: 80 }, // 1 right
      { type: 'line', x1: 20, y1: 80, x2: 80, y2: 80 }, // 2 bottom
      { type: 'line', x1: 20, y1: 20, x2: 20, y2: 80 }, // 3 left
      { type: 'line', x1: 20, y1: 20, x2: 80, y2: 80 }, // 4 diag TL-BR
      { type: 'line', x1: 80, y1: 20, x2: 20, y2: 80 }, // 5 diag TR-BL
      { type: 'line', x1: 50, y1: 20, x2: 50, y2: 80 }, // 6 mid vertical
      { type: 'line', x1: 20, y1: 50, x2: 80, y2: 50 }, // 7 mid horizontal
      { type: 'circle', cx: 50, cy: 50, r: 14 }         // 8 center ring
    ];

    var op = difficulty === 1 ? pick(['OR', 'XOR']) :
      difficulty === 2 ? pick(['XOR', 'AND', 'OR']) :
      'XOR';

    function applyOp(m1, m2, operation) {
      if (operation === 'XOR') return m1 ^ m2;
      if (operation === 'OR') return m1 | m2;
      return m1 & m2;
    }

    function bitCount(m) {
      var cnt = 0;
      for (var i = 0; i < 9; i++) {
        if ((m >> i) & 1) cnt += 1;
      }
      return cnt;
    }

    var rows = [];
    for (var r = 0; r < 3; r++) {
      var foundRow = null;
      for (var tries = 0; tries < 100; tries++) {
        var m1 = randInt(1, 511);
        var m2 = randInt(1, 511);
        var m3 = applyOp(m1, m2, op);
        var c1 = bitCount(m1);
        var c2 = bitCount(m2);
        var c3 = bitCount(m3);
        if (c1 >= 3 && c1 <= 6 && c2 >= 3 && c2 <= 6 && c3 >= 2 && c3 <= 7 && m3 !== m1 && m3 !== m2 && m1 !== m2) {
          foundRow = [m1, m2, m3];
          break;
        }
      }
      if (!foundRow) return null;
      rows.push(foundRow);
    }

    // Ensure final cell isn't identical to OR/AND if op is XOR, or vice versa, so distractors are distinct
    var lastM1 = rows[2][0];
    var lastM2 = rows[2][1];
    var correctMask = rows[2][2];

    function keyFn(st) {
      return String(st.mask);
    }

    function renderFn(st) {
      var guides =
        '<circle cx="20" cy="20" r="2.2" fill="#94a3b8" />' +
        '<circle cx="50" cy="20" r="2.2" fill="#94a3b8" />' +
        '<circle cx="80" cy="20" r="2.2" fill="#94a3b8" />' +
        '<circle cx="20" cy="50" r="2.2" fill="#94a3b8" />' +
        '<circle cx="50" cy="50" r="2.2" fill="#94a3b8" />' +
        '<circle cx="80" cy="50" r="2.2" fill="#94a3b8" />' +
        '<circle cx="20" cy="80" r="2.2" fill="#94a3b8" />' +
        '<circle cx="50" cy="80" r="2.2" fill="#94a3b8" />' +
        '<circle cx="80" cy="80" r="2.2" fill="#94a3b8" />';
      var active = '';
      for (var i = 0; i < 9; i++) {
        if ((st.mask >> i) & 1) {
          var s = SEGMENTS[i];
          if (s.type === 'line') {
            active += '<line x1="' + s.x1 + '" y1="' + s.y1 + '" x2="' + s.x2 + '" y2="' + s.y2 + '" stroke="#0f172a" stroke-width="4" stroke-linecap="round" />';
          } else {
            active += '<circle cx="' + s.cx + '" cy="' + s.cy + '" r="' + s.r + '" fill="none" stroke="#0f172a" stroke-width="3.8" />';
          }
        }
      }
      return wrapSvg(guides + active);
    }

    var correct = { mask: correctMask };
    var candidates = [
      { mask: applyOp(lastM1, lastM2, 'OR') },
      { mask: applyOp(lastM1, lastM2, 'AND') },
      { mask: applyOp(lastM1, lastM2, 'XOR') },
      { mask: lastM1 },
      { mask: lastM2 }
    ];
    for (var b = 0; b < 9; b++) {
      candidates.push({ mask: correctMask ^ (1 << b) });
    }

    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return { mask: (correctMask ^ ((attempt * 13 + 3) % 511)) || 1 };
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
        cells.push(renderFn({ mask: rows[rr][cc] }));
      }
    }

    var opDesc = op === 'XOR'
      ? 'XOR (różnica symetryczna): odcinek zostaje w 3. kolumnie tylko wtedy, gdy był w dokładnie jednej z dwóch pierwszych komórek; wspólne odcinki znikają!'
      : op === 'OR'
      ? 'OR (suma warstw): wszystkie odcinki z Kolumny 1 i Kolumny 2 łączą się w Kolumnie 3.'
      : 'AND (część wspólna): w Kolumnie 3 zostają wyłącznie te odcinki, które występowały jednocześnie w Kolumnie 1 i Kolumnie 2.';

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'boolean_overlay',
      categoryLabel: CATEGORY_MAP.boolean_overlay,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: 'Wybierz jeden odcinek z wiersza 1 (np. górną krawędź lub przekątną) i sprawdź, czy połączenie Kolumny 1 i 2 działa jak XOR, OR czy AND.',
      explanation: 'Reguła warstwowa ' + opDesc
    };
  }

  // =========================================================================
  // 6. DUAL AXIS & DIAGONAL INVARIANCE
  // =========================================================================
  function genDualAxis(difficulty, optionCount) {
    var outers = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']).slice(0, 3);
    var inners = shuffle(['dot', 'cross', 'ring', 'bar']).slice(0, 3);
    var fills = shuffle(['outline', 'hatched', 'solid']);
    var isDiagonal = difficulty >= 2 && pick([true, false]);
    var diagSign = pick([1, -1]);

    function cellState(r, c) {
      if (!isDiagonal) {
        return {
          outer: outers[r],
          inner: inners[c],
          fill: difficulty === 3 ? fills[mod(r + c, 3)] : 'outline'
        };
      }
      return {
        outer: outers[mod(r + diagSign * c, 3)],
        inner: inners[mod(r - diagSign * c, 3)],
        fill: difficulty === 3 ? fills[r] : 'outline'
      };
    }

    function keyFn(st) {
      return st.outer + '|' + st.inner + '|' + st.fill;
    }

    function renderFn(st) {
      var defs = [];
      var main = renderMainShape(st.outer, st.fill, defs, 1.0);
      var inner = renderInnerMark(st.inner, st.fill);
      return wrapSvg(main + inner, defs.join(''));
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var oi = 0; oi < outers.length; oi++) {
      for (var ii = 0; ii < inners.length; ii++) {
        if (difficulty === 3) {
          for (var fi = 0; fi < fills.length; fi++) {
            candidates.push({ outer: outers[oi], inner: inners[ii], fill: fills[fi] });
          }
        } else {
          candidates.push({ outer: outers[oi], inner: inners[ii], fill: 'outline' });
        }
      }
    }

    var allShapes = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
    var allMarks = ['dot', 'cross', 'ring', 'bar', 'none'];
    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          outer: allShapes[attempt % allShapes.length],
          inner: allMarks[Math.floor(attempt / 5) % allMarks.length],
          fill: fills[attempt % fills.length]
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

    var hint = isDiagonal
      ? 'Sprawdź przekątne! Jedna cecha utrzymuje się wzdłuż głównej przekątnej (0,0)-(1,1)-(2,2), a druga wzdłuż przeciwnej.'
      : 'Sprawdź osobno: co jest stałe w całym wierszu (kształt zewnętrzny), a co w całej kolumnie (znak w środku).';

    var explanation = isDiagonal
      ? 'Reguła diagonalna: kształt zewnętrzny (' + SHAPE_NAMES_PL[correct.outer] + ') powtarza się po przekątnych, a znak wewnętrzny (' + INNER_NAMES_PL[correct.inner] + ') po przekątnych przeciwnych.' +
        (difficulty === 3 ? ' Dodatkowo wiersz narzuca wypełnienie: ' + FILL_NAMES_PL[correct.fill] + '.' : '')
      : 'Układ współrzędnych Wiersz × Kolumna: 3. wiersz narzuca kształt zewnętrzny (' + SHAPE_NAMES_PL[correct.outer] + '), a 3. kolumna znak wewnętrzny (' + INNER_NAMES_PL[correct.inner] + ').' +
        (difficulty === 3 ? ' Wypełnienie układa się po przekątnej, dając: ' + FILL_NAMES_PL[correct.fill] + '.' : '');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'dual_axis_combination',
      categoryLabel: CATEGORY_MAP.dual_axis_combination,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 7. DUAL CLOCK HANDS (8-TICK DIAL)
  // =========================================================================
  function genDualClock(difficulty, optionCount) {
    var h1Start = randInt(0, 7);
    var h1RowStep = pick([1, 2, 3, -1, -2]);
    var h1ColStep = difficulty === 1 ? pick([0, 1, 2]) : pick([1, 2, 3, -1]);

    var h2Start = randInt(0, 7);
    var h2RowStep = pick([1, 2, -1, -2, -3]);
    var h2ColStep = difficulty === 1 ? pick([0, 1, -1]) : pick([1, 2, -1, -2]);
    if (h1RowStep === h2RowStep && h1ColStep === h2ColStep) {
      h2RowStep = mod(h2RowStep + 3, 7) - 3 || 2;
    }

    function cellState(r, c) {
      return {
        h1: mod(h1Start + c * h1RowStep + r * h1ColStep, 8),
        h2: mod(h2Start + c * h2RowStep + r * h2ColStep, 8)
      };
    }

    function keyFn(st) {
      return st.h1 + '|' + st.h2;
    }

    function renderFn(st) {
      var ticks = '<circle cx="50" cy="50" r="35" fill="#ffffff" stroke="#0f172a" stroke-width="2.4" />';
      for (var t = 0; t < 8; t++) {
        var ang = (t * 45 - 90) * Math.PI / 180;
        var x1 = 50 + 31 * Math.cos(ang);
        var y1 = 50 + 31 * Math.sin(ang);
        var x2 = 50 + 35 * Math.cos(ang);
        var y2 = 50 + 35 * Math.sin(ang);
        ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#64748b" stroke-width="1.8" />';
      }
      var a1 = (st.h1 * 45 - 90) * Math.PI / 180;
      var a2 = (st.h2 * 45 - 90) * Math.PI / 180;
      var hand1 = '<line x1="50" y1="50" x2="' + (50 + 28 * Math.cos(a1)).toFixed(1) + '" y2="' + (50 + 28 * Math.sin(a1)).toFixed(1) + '" stroke="#0f172a" stroke-width="3.8" stroke-linecap="round" />';
      var hand2 = '<line x1="50" y1="50" x2="' + (50 + 17 * Math.cos(a2)).toFixed(1) + '" y2="' + (50 + 17 * Math.sin(a2)).toFixed(1) + '" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" />' +
        '<circle cx="' + (50 + 17 * Math.cos(a2)).toFixed(1) + '" cy="' + (50 + 17 * Math.sin(a2)).toFixed(1) + '" r="4.0" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />';
      var centerPin = '<circle cx="50" cy="50" r="3.5" fill="#0f172a" />';
      return wrapSvg(ticks + hand1 + hand2 + centerPin);
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var d1 = -2; d1 <= 2; d1++) {
      for (var d2 = -2; d2 <= 2; d2++) {
        if (d1 === 0 && d2 === 0) continue;
        candidates.push({ h1: mod(correct.h1 + d1, 8), h2: mod(correct.h2 + d2, 8) });
      }
    }

    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return { h1: attempt % 8, h2: Math.floor(attempt / 8) % 8 };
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

    var hint = 'Nigdy nie analizuj obu wskazówek naraz: najpierw wyznacz kąt długiej grubej wskazówki (odrzuci większość opcji), potem krótkiej z pustym kółkiem.';
    var explanation = 'Długa wskazówka: krok w wierszu ' + (h1RowStep * 45) + '°, krok w kolumnie ' + (h1ColStep * 45) + '° → pozycja ' + (correct.h1 * 45) + '° (nr ' + correct.h1 + '). ' +
      'Krótka wskazówka (z pustym kółkiem): krok w wierszu ' + (h2RowStep * 45) + '°, krok w kolumnie ' + (h2ColStep * 45) + '° → pozycja ' + (correct.h2 * 45) + '° (nr ' + correct.h2 + ').';

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'clock_hands_dual',
      categoryLabel: CATEGORY_MAP.clock_hands_dual,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  // =========================================================================
  // 8. COMPOSITE MENSA (3 ORTHOGONAL RULES SIMULTANEOUSLY)
  // =========================================================================
  function genCompositeMensa(difficulty, optionCount) {
    // 1) Outer shape Latin square
    // 2) Pointer rotation (+90 / -45 etc.)
    // 3) Top-left / bottom-right dot count arithmetic (C1 + C2 = C3) or fill cycle
    var shapes = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']).slice(0, 3);
    var fills = shuffle(['outline', 'hatched', 'solid']);
    var baseAngle = pick([0, 45, 90, 135, 180, 225, 270, 315]);
    var rowRot = pick([45, 90, -90, 135]);
    var colRot = pick([45, 90, -45]);

    var dotGrid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var r = 0; r < 3; r++) {
      dotGrid[r][0] = randInt(1, 2);
      dotGrid[r][1] = randInt(1, 2);
      dotGrid[r][2] = dotGrid[r][0] + dotGrid[r][1];
    }

    var useArithmetic = difficulty >= 2;
    var shapeShift = pick([1, 2]);

    function cellState(r, c) {
      return {
        shape: shapes[mod(c + r * shapeShift, 3)],
        fill: fills[mod(r + c * 2, 3)],
        angle: mod(baseAngle + c * rowRot + r * colRot, 360),
        dots: useArithmetic ? dotGrid[r][c] : 0
      };
    }

    function keyFn(st) {
      return st.shape + '|' + st.fill + '|' + st.angle + '|' + st.dots;
    }

    function renderFn(st) {
      var defs = [];
      var main = renderMainShape(st.shape, st.fill, defs, 0.85);
      var ptrColor = st.fill === 'solid' ? '#ffffff' : '#0f172a';
      var halo = st.fill === 'hatched'
        ? '<line x1="50" y1="50" x2="50" y2="26" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" />'
        : '';
      var pointer = '<g transform="rotate(' + st.angle + ' 50 50)">' +
        halo +
        '<line x1="50" y1="50" x2="50" y2="26" stroke="' + ptrColor + '" stroke-width="3.6" stroke-linecap="round" />' +
        '<circle cx="50" cy="50" r="3.6" fill="' + ptrColor + '" />' +
        '</g>';
      var dotsEl = '';
      if (st.dots > 0) {
        for (var i = 0; i < st.dots; i++) {
          dotsEl += '<circle cx="' + (15 + i * 11) + '" cy="13" r="3.4" fill="#0f172a" />';
        }
      }
      return wrapSvg(main + pointer + dotsEl, defs.join(''));
    }

    var correct = cellState(2, 2);
    var candidates = [];
    for (var si = 0; si < 3; si++) {
      for (var fi = 0; fi < 3; fi++) {
        candidates.push({ shape: shapes[si], fill: fills[fi], angle: correct.angle, dots: correct.dots });
        candidates.push({ shape: correct.shape, fill: fills[fi], angle: mod(correct.angle + 90, 360), dots: correct.dots });
        if (useArithmetic) {
          candidates.push({ shape: correct.shape, fill: correct.fill, angle: correct.angle, dots: Math.max(1, correct.dots - 1) });
          candidates.push({ shape: correct.shape, fill: correct.fill, angle: mod(correct.angle + 180, 360), dots: correct.dots + 1 });
        }
      }
    }

    var allShapes = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
    var assembled = assembleOptions(
      correct,
      candidates,
      function (attempt) {
        return {
          shape: allShapes[attempt % allShapes.length],
          fill: fills[Math.floor(attempt / 5) % 3],
          angle: mod(correct.angle + attempt * 45, 360),
          dots: useArithmetic ? ((attempt % 4) + 1) : (attempt > 20 ? (attempt % 4) : 0)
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

    var hint = 'Zastosuj Protokół 4 Kroków: 1) ustal kształt (Sudoku), 2) ustal kąt wewnętrznej wskazówki, 3) sprawdź wypełnienie i kropki u góry.';
    var explanation = 'Zadanie wieloregułowe: (1) Kształt z kwadratu łacińskiego to ' + SHAPE_NAMES_PL[correct.shape] +
      '; (2) Wypełnienie z cyklu to ' + FILL_NAMES_PL[correct.fill] +
      '; (3) Wewnętrzna wskazówka obraca się o ' + rowRot + '° w wierszu i ' + colRot + '° w kolumnie -> ' + correct.angle + '°' +
      (useArithmetic ? '; (4) Kropki u góry sumują się (Kol1 + Kol2 = Kol3) -> ' + correct.dots + ' kropki.' : '.');

    return {
      id: nextUid('q'),
      format: 'matrix3x3',
      gridSize: 3,
      category: 'composite_mensa',
      categoryLabel: CATEGORY_MAP.composite_mensa,
      difficulty: difficulty,
      cells: cells,
      missingIndex: 8,
      options: assembled.options,
      correctIndex: assembled.correctIndex,
      answerSvg: assembled.answerSvg,
      hint: hint,
      explanation: explanation
    };
  }

  var GENERATORS = {
    rotation_progression: genRotationProgression,
    latin_square_distribution: genLatinSquare,
    count_arithmetic: genCountArithmetic,
    grid_movement: genGridMovement,
    boolean_overlay: genBooleanOverlay,
    dual_axis_combination: genDualAxis,
    clock_hands_dual: genDualClock,
    composite_mensa: genCompositeMensa
  };

  function generateQuestion(categoryId, difficulty, optionCount) {
    var optCount = optionCount === 6 ? 6 : 8;
    var cat = categoryId && GENERATORS[categoryId] ? categoryId : pick(CATEGORIES).id;
    var diff = difficulty || randInt(1, 3);
    if (cat === 'composite_mensa' && diff < 2) {
      diff = 2;
    }
    var fn = GENERATORS[cat];
    for (var attempt = 0; attempt < 25; attempt++) {
      var q = fn(diff, optCount);
      if (q && q.cells.length === 8 && q.options.length === optCount && q.correctIndex >= 0 && q.correctIndex < optCount) {
        return q;
      }
    }
    throw new Error('Failed to generate valid puzzle for category=' + cat + ' difficulty=' + diff + ' optionCount=' + optCount);
  }

  function generatePracticeQuestion(difficulty, categoryId, optionCount) {
    var diff = (!difficulty || difficulty === 'mix') ? randInt(1, 3) : Number(difficulty);
    var cat = (!categoryId || categoryId === 'all') ? pick(CATEGORIES).id : categoryId;
    return generateQuestion(cat, diff, optionCount);
  }

  function buildSetFromSchedule(schedule, optionCount) {
    var questions = [];
    var catIndex = randInt(0, CATEGORIES.length - 1);
    var catOrder = shuffle(CATEGORIES.map(function (c) { return c.id; }));
    for (var i = 0; i < schedule.length; i++) {
      var diff = schedule[i];
      var cat = catOrder[(catIndex + i) % catOrder.length];
      if (diff === 1 && cat === 'composite_mensa') {
        cat = 'rotation_progression';
      }
      questions.push(generateQuestion(cat, diff, optionCount));
    }
    return questions;
  }

  function generateSprintSet(optionCount) {
    var schedule = [1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3];
    return buildSetFromSchedule(schedule, optionCount);
  }

  function generateExamSet(preset, optionCount) {
    var schedule = [];
    var l1, l2, l3;
    if (preset === 'norway') {
      l1 = 10; l2 = 13; l3 = 12; // 35 questions
    } else {
      l1 = 10; l2 = 14; l3 = 12; // 36 questions (Raven)
    }
    for (var a = 0; a < l1; a++) schedule.push(1);
    for (var b = 0; b < l2; b++) schedule.push(2);
    for (var c = 0; c < l3; c++) schedule.push(3);
    return buildSetFromSchedule(schedule, optionCount);
  }

  var MatrixEngine = {
    CATEGORIES: CATEGORIES,
    CATEGORY_MAP: CATEGORY_MAP,
    assembleOptions: assembleOptions,
    getFillAttrs: getFillAttrs,
    renderMainShape: renderMainShape,
    renderInnerMark: renderInnerMark,
    wrapSvg: wrapSvg,
    generateQuestion: generateQuestion,
    generatePracticeQuestion: generatePracticeQuestion,
    generateSprintSet: generateSprintSet,
    generateExamSet: generateExamSet
  };

  globalScope.MatrixEngine = MatrixEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MatrixEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
