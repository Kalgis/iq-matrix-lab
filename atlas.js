(function (globalScope) {
  'use strict';

  var THEME_KEY = 'mensa_prep_trainer_theme_v1';
  var INK = '#0f172a';
  var MUTED = '#64748b';
  var BLUE = '#0284c7';
  var RED = '#dc2626';
  var GREEN = '#16a34a';
  var AMBER = '#d97706';

  function svgWrap(inner) {
    return '<svg viewBox="0 0 360 124" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }

  function box(x, y, w, h, label, stroke) {
    var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#f8fafc" stroke="' + (stroke || '#cbd5e1') + '" stroke-width="1.8"/>';
    if (label) {
      s += '<text x="' + (x + w / 2) + '" y="' + (y + 13) + '" font-size="9" font-weight="700" text-anchor="middle" fill="' + MUTED + '">' + label + '</text>';
    }
    return s;
  }

  function badgeText(x, y, txt, color) {
    return '<text x="' + x + '" y="' + y + '" font-size="10.5" font-weight="700" text-anchor="middle" fill="' + (color || INK) + '">' + txt + '</text>';
  }

  function opSymbol(x, y, txt, color) {
    return '<text x="' + x + '" y="' + y + '" font-size="15" font-weight="800" text-anchor="middle" fill="' + (color || BLUE) + '">' + txt + '</text>';
  }

  function poly(pts, fill, stroke, sw, dash) {
    return '<polygon points="' + pts + '" fill="' + (fill || 'none') + '" stroke="' + (stroke || INK) + '" stroke-width="' + (sw || 2.2) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linejoin="round"/>';
  }

  function miniGrid(x, y, size, cellsFn) {
    var cs = size / 3;
    var out = '<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>';
    for (var i = 1; i < 3; i++) {
      out += '<line x1="' + (x + i * cs) + '" y1="' + y + '" x2="' + (x + i * cs) + '" y2="' + (y + size) + '" stroke="#e2e8f0" stroke-width="1"/>';
      out += '<line x1="' + x + '" y1="' + (y + i * cs) + '" x2="' + (x + size) + '" y2="' + (y + i * cs) + '" stroke="#e2e8f0" stroke-width="1"/>';
    }
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        out += cellsFn(r, c, x + c * cs, y + r * cs, cs);
      }
    }
    return out;
  }

  function hatchDefs() {
    return '<defs><pattern id="atlasHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="5" stroke="' + INK + '" stroke-width="1.8"/></pattern></defs>';
  }

  function clockHand(cx, cy, deg, len, color, dash, sw) {
    var rad = (deg - 90) * Math.PI / 180;
    var x2 = (cx + len * Math.cos(rad)).toFixed(1);
    var y2 = (cy + len * Math.sin(rad)).toFixed(1);
    return '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (color || INK) + '" stroke-width="' + (sw || 2.6) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }

  function segBitGrid(x, y, size, activeList, hiMap) {
    return miniGrid(x, y, size, function (r, c, cx, cy, cs) {
      var idx = r * 3 + c;
      var color = (hiMap && hiMap[idx]) || INK;
      var on = activeList.indexOf(idx) !== -1;
      if (!on && !(hiMap && hiMap[idx])) return '';
      if (hiMap && hiMap[idx] === 'CANCEL') {
        return '<rect x="' + (cx + 2) + '" y="' + (cy + 2) + '" width="' + (cs - 4) + '" height="' + (cs - 4) + '" fill="#fee2e2" stroke="' + RED + '" stroke-width="1.4"/>' +
          '<line x1="' + (cx + 4) + '" y1="' + (cy + 4) + '" x2="' + (cx + cs - 4) + '" y2="' + (cy + cs - 4) + '" stroke="' + RED + '" stroke-width="1.8"/>' +
          '<line x1="' + (cx + cs - 4) + '" y1="' + (cy + 4) + '" x2="' + (cx + 4) + '" y2="' + (cy + cs - 4) + '" stroke="' + RED + '" stroke-width="1.8"/>';
      }
      return '<rect x="' + (cx + 2) + '" y="' + (cy + 2) + '" width="' + (cs - 4) + '" height="' + (cs - 4) + '" rx="2" fill="' + color + '"/>';
    });
  }

  var PATTERNS = [
    // ================= EXTREME Q28–Q39 (9) =================
    {
      id: 'extreme_rot_xor',
      group: 'extreme',
      badge: 'EXTREME Q30+',
      title: 'Obrót 90° + XOR',
      level: 'Poziom 4 EXTREME',
      signal: 'Zwykły XOR (A XOR B) nie pasuje, bo pola z A przeniosły się na sąsiedni róg.',
      trap: 'Próba obracania całego rysunku A w głowie — śledź wyłącznie 1 róg / 1 kwadracik!',
      steps: [
        'Krok 1: Mamy komórkę A (pola 0, 1, 4) oraz komórkę B (pola 1, 2, 7).',
        'Krok 2: Obróć sam róg A o +90° CW: lewy górny (0) skacze na prawy górny (2)!',
        'Krok 3: Nałóż obrócone A na B: wspólne pole (2) znosi się w XOR (czerwony ×)!',
        'Krok 4: Zostają tylko pola niepowtarzające się (1, 5, 7) — czysty wynik C.'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 84, 92, 'A') + box(122, 16, 84, 92, 'B') + box(252, 16, 94, 92, 'C = Rot(A)⊕B', step === 3 ? GREEN : '#cbd5e1');
        var aHi = step === 1 ? { 0: AMBER, 1: INK, 4: INK } : null;
        s += segBitGrid(29, 34, 54, [0, 1, 4], aHi);
        s += opSymbol(109, 66, step >= 1 ? '↻90°' : '?', step >= 1 ? BLUE : MUTED);
        s += segBitGrid(137, 34, 54, [1, 2, 7], step === 2 ? { 2: BLUE } : null);
        s += opSymbol(229, 66, '⊕', BLUE);
        if (step === 0) {
          s += badgeText(299, 68, '?', MUTED);
        } else if (step === 1) {
          s += segBitGrid(272, 34, 54, [2, 5, 4], { 2: BLUE });
          s += badgeText(299, 101, 'Obrócone A', BLUE);
        } else if (step === 2) {
          s += segBitGrid(272, 34, 54, [1, 5, 7], { 2: 'CANCEL', 1: INK, 5: BLUE, 7: INK });
          s += badgeText(299, 101, 'Pole (2) znika!', RED);
        } else {
          s += segBitGrid(272, 34, 54, [1, 5, 7], null);
          s += badgeText(299, 101, 'Wynik C', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_mirror_xor',
      group: 'extreme',
      badge: 'EXTREME Q30+',
      title: 'Odbicie Lustrzane + XOR / AND',
      level: 'Poziom 4 EXTREME',
      signal: 'Lewa i prawa strona figur zamieniają się miejscami jak w lustrze (oś pionowa lub pozioma).',
      trap: 'Pomylenie obrotu o 180° z odbiciem w osi pionowej (lewo↔prawo nie zmienia góra↔dół).',
      steps: [
        'Krok 1: Sprawdź 1 narożnik w A (lewy górny + dolny lewy) oraz maskę B.',
        'Krok 2: Odbij A w pionowym lustrze (L↔P): lewa strona przechodzi na prawą!',
        'Krok 3: Nałóż Flip(A) na B — w XOR wspólne klocki (prawy dolny) kasują się.',
        'Krok 4: Zostaje asymetryczny wynik C. W AND zostałby tylko ten skasowany klocek!'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 84, 92, 'A') + box(122, 16, 84, 92, 'B') + box(252, 16, 94, 92, 'C = Flip(A)⊕B', step === 3 ? GREEN : '#cbd5e1');
        s += segBitGrid(29, 34, 54, [0, 3, 6], step === 1 ? { 0: AMBER, 3: AMBER, 6: AMBER } : null);
        if (step >= 1) {
          s += '<line x1="109" y1="26" x2="109" y2="98" stroke="' + BLUE + '" stroke-width="2" stroke-dasharray="4 3"/>';
          s += badgeText(109, 110, 'L↔P', BLUE);
        } else {
          s += opSymbol(109, 66, '?', MUTED);
        }
        s += segBitGrid(137, 34, 54, [1, 8], null);
        s += opSymbol(229, 66, '⊕', BLUE);
        if (step === 0) {
          s += badgeText(299, 68, '?', MUTED);
        } else if (step === 1) {
          s += segBitGrid(272, 34, 54, [2, 5, 8], { 2: BLUE, 5: BLUE, 8: BLUE });
          s += badgeText(299, 101, 'Po odbiciu', BLUE);
        } else if (step === 2) {
          s += segBitGrid(272, 34, 54, [1, 2, 5], { 8: 'CANCEL', 1: INK, 2: BLUE, 5: BLUE });
          s += badgeText(299, 101, 'Wspólne (8) znika', RED);
        } else {
          s += segBitGrid(272, 34, 54, [1, 2, 5], null);
          s += badgeText(299, 101, 'Wynik C', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_dual_rot_merge',
      group: 'extreme',
      badge: 'EXTREME Q32+',
      title: 'Podwójny Obrót + Łączenie (Szprychy)',
      level: 'Poziom 4 EXTREME',
      signal: 'Koło ze szprychami co 45° — zarówno A, jak i B obracają się w różne strony przed połączeniem!',
      trap: 'Patrzenie na wszystkie 5 szprych naraz — sprawdzaj tylko kierunek 12:00 (0°) i 3:00 (90°)!',
      steps: [
        'Krok 1: W A świecą szprychy 0° i 135°. W B świecą szprychy 90° i 225°.',
        'Krok 2: A obraca się +90° CW (0°→90°, 135°→225°), a B obraca się −90° CCW (90°→0°, 225°→135°).',
        'Krok 3: Składamy na jednej piaście (OR albo XOR — tu suma wszystkich obecnych szprych).',
        'Krok 4: Zamiast zgadywać, sprawdź jedną szprychę 12:00 i odrzuć 5 z 8 opcji!'
      ],
      renderFrame: function (step) {
        function wheel(cx, cy, r, degs, hiDegs, col) {
          var w = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffffff" stroke="' + INK + '" stroke-width="1.6"/>';
          for (var i = 0; i < degs.length; i++) {
            var d = degs[i];
            var isHi = hiDegs && hiDegs.indexOf(d) !== -1;
            w += clockHand(cx, cy, d, r - 3, isHi ? col : INK, null, isHi ? 3.2 : 2.2);
          }
          w += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="' + INK + '"/>';
          return w;
        }
        var s = box(14, 16, 86, 92, 'A (+90° CW)') + box(122, 16, 86, 92, 'B (−90° CCW)') + box(250, 16, 96, 92, 'C = Suma', step === 3 ? GREEN : '#cbd5e1');
        var aDegs = step >= 1 ? [90, 225] : [0, 135];
        var bDegs = step >= 1 ? [0, 135] : [90, 225];
        s += wheel(57, 62, 26, aDegs, step === 1 ? [90, 225] : null, BLUE);
        s += opSymbol(111, 66, step >= 1 ? '↻/↺' : '+', BLUE);
        s += wheel(165, 62, 26, bDegs, step === 1 ? [0, 135] : null, AMBER);
        s += opSymbol(229, 66, '=', BLUE);
        if (step === 0) {
          s += badgeText(298, 68, '?', MUTED);
        } else if (step === 1) {
          s += badgeText(298, 56, 'A +90°', BLUE) + badgeText(298, 72, 'B −90°', AMBER);
        } else if (step === 2) {
          s += wheel(298, 62, 26, [0, 90, 135, 225], [0, 90], BLUE);
          s += badgeText(298, 102, 'Sprawdź 0° i 90°', BLUE);
        } else {
          s += wheel(298, 62, 26, [0, 90, 135, 225], null, INK);
          s += badgeText(298, 102, 'Wynik C', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_3state_overlay',
      group: 'extreme',
      badge: 'EXTREME Q33+',
      title: '3-Stanowe Łączenie (Mod 3 / SET)',
      level: 'Poziom 4 EXTREME',
      signal: '3 rodzaje pól: Pusty (0), Kreskowany (1), Czarny (2) — elementy nie tylko znikają, lecz zmieniają stan.',
      trap: 'Traktowanie kreskowania i czerni jak zwykłego XOR. Rozróżnij SET vs Mod 3 jedną parą!',
      steps: [
        'Krok 1: Zapisz w pamięci stany: Pusty = 0, Kreskowany = 1, Pełny = 2.',
        'Krok 2: Test reguły SET: dwa takie same → zostają; dwa różne → trzeci brakujący stan!',
        'Krok 3: Test Mod 3: 1 + 1 = 2 (kreski + kreski → pełny), 2 + 2 = 4 mod 3 = 1 (kreski)!',
        'Krok 4: Nałóż 1 narożnik według ustalonego prawa i od razu skreśl błędne litery.'
      ],
      renderFrame: function (step) {
        var s = hatchDefs();
        function stTile(x, y, st, lbl) {
          var f = st === 0 ? '#ffffff' : (st === 1 ? 'url(#atlasHatch)' : INK);
          var out = '<rect x="' + x + '" y="' + y + '" width="34" height="34" rx="4" fill="' + f + '" stroke="' + INK + '" stroke-width="2"/>';
          if (lbl) out += '<text x="' + (x + 17) + '" y="' + (y + 47) + '" font-size="9.5" font-weight="700" text-anchor="middle" fill="' + MUTED + '">' + lbl + '</text>';
          return out;
        }
        if (step === 0) {
          s += box(14, 14, 332, 96, 'Legenda 3 stanów w wierszu');
          s += stTile(52, 40, 0, 'Pusty = 0') + stTile(163, 40, 1, 'Kreski = 1') + stTile(274, 40, 2, 'Pełny = 2');
        } else if (step === 1) {
          s += box(14, 14, 332, 96, 'Wariant A — Reguła SET (identyczne zostają, różne dają trzeci stan)');
          s += stTile(28, 42, 2, '2') + opSymbol(76, 64, '+', BLUE) + stTile(92, 42, 2, '2') + opSymbol(138, 64, '=', BLUE) + stTile(154, 42, 2, '2 (zostaje!)');
          s += stTile(214, 42, 0, '0') + opSymbol(258, 64, '+', AMBER) + stTile(270, 42, 2, '2') + opSymbol(314, 64, '=', AMBER) + stTile(316, 42, 1, '1');
        } else if (step === 2) {
          s += box(14, 14, 332, 96, 'Wariant B — Suma Cykliczna (A + B) mod 3');
          s += stTile(28, 42, 1, '1') + opSymbol(76, 64, '+', BLUE) + stTile(92, 42, 1, '1') + opSymbol(138, 64, '=', BLUE) + stTile(154, 42, 2, '2');
          s += stTile(214, 42, 2, '2') + opSymbol(258, 64, '+', RED) + stTile(270, 42, 2, '2') + opSymbol(314, 64, '=', RED) + stTile(316, 42, 1, '4 mod 3 = 1');
        } else {
          s += box(14, 14, 332, 96, '1-sekundowy test rozróżniający parą (Pełny + Pełny)');
          s += stTile(46, 40, 2, 'Pełny') + opSymbol(98, 62, '+', BLUE) + stTile(116, 40, 2, 'Pełny') + opSymbol(174, 62, '→', INK);
          s += stTile(202, 40, 2, 'SET') + badgeText(264, 61, 'lub', MUTED) + stTile(286, 40, 1, 'Mod 3');
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_2d_xor_dual',
      group: 'extreme',
      badge: 'EXTREME Q34+',
      title: 'Podwójny XOR 2D + Obrót Ramki',
      level: 'Poziom 4 EXTREME',
      signal: 'XOR działa jednocześnie w WIERSZACH i KOLUMNACH, a ramka/wcięcie na zewnątrz obraca się niezależnie.',
      trap: 'Zapomnienie o sprawdzeniu wcięcia narożnika ramki między wierszem 1–3 i kolumną 1–3.',
      steps: [
        'Krok 1: Wnętrze: każdy wiersz spełnia Col1 ⊕ Col2 = Col3, a każda kolumna Row1 ⊕ Row2 = Row3!',
        'Krok 2: Sprawdź wcięcie zewnętrznej ramki (np. kręci się o +90° w wierszu i +90° w kolumnie).',
        'Krok 3: Wylicz wnętrze z Wiersza 3 I natychmiast potwierdź z Kolumny 3 (100% pewności).',
        'Krok 4: Złóż potwierdzone wnętrze + pozycję ramki = jedyna bezbłędna odpowiedź.'
      ],
      renderFrame: function (step) {
        var s = box(14, 10, 104, 104, '');
        var cells = [
          [0, 1], [1, 2], [0, 2],
          [1, 3], [0, 3], [0, 1],
          [1, 3], [1, 2], null
        ];
        var gx = 20, gy = 16, cs = 30;
        for (var r = 0; r < 3; r++) {
          for (var c = 0; c < 3; c++) {
            var x = gx + c * cs, y = gy + r * cs;
            var hi = (step === 0 && r === 2) || (step === 2 && c === 2);
            s += '<rect x="' + x + '" y="' + y + '" width="26" height="26" rx="3" fill="#ffffff" stroke="' + (hi ? BLUE : INK) + '" stroke-width="' + (hi ? 2.2 : 1.4) + '"/>';
            if (step >= 1) {
              var notchPos = (r + c) % 4;
              var nx = notchPos === 0 || notchPos === 3 ? x + 2 : x + 20;
              var ny = notchPos < 2 ? y + 2 : y + 20;
              s += '<circle cx="' + (nx + 2) + '" cy="' + (ny + 2) + '" r="2.6" fill="' + (step === 1 ? AMBER : INK) + '"/>';
            }
            var item = cells[r * 3 + c];
            if (item) {
              for (var k = 0; k < item.length; k++) {
                var p = item[k];
                var px = x + (p % 2) * 10 + 6;
                var py = y + Math.floor(p / 2) * 10 + 6;
                s += '<rect x="' + px + '" y="' + py + '" width="5" height="5" fill="' + INK + '"/>';
              }
            } else if (step === 3) {
              s += '<rect x="' + (x + 6) + '" y="' + (y + 16) + '" width="5" height="5" fill="' + GREEN + '"/>';
              s += '<rect x="' + (x + 16) + '" y="' + (y + 16) + '" width="5" height="5" fill="' + GREEN + '"/>';
            } else {
              s += '<text x="' + (x + 13) + '" y="' + (y + 17) + '" font-size="12" font-weight="800" text-anchor="middle" fill="' + BLUE + '">?</text>';
            }
          }
        }
        s += box(132, 16, 214, 92, 'Podwójna weryfikacja (2D)', step === 3 ? GREEN : '#cbd5e1');
        if (step === 0) {
          s += badgeText(239, 54, 'Wiersz 3: (R3,C1) ⊕ (R3,C2)', BLUE) + badgeText(239, 74, 'oraz Kolumna 3: R1 ⊕ R2', INK);
        } else if (step === 1) {
          s += badgeText(239, 54, 'Kropka ramki krąży co +90°', AMBER) + badgeText(239, 74, 'W prawo + w dół → róg (2,2)', INK);
        } else if (step === 2) {
          s += badgeText(239, 54, 'Wiersz 3 daje [2, 3]', BLUE) + badgeText(239, 74, 'Kolumna 3 potwierdza [2, 3]!', GREEN);
        } else {
          s += badgeText(239, 54, 'Wnętrze [2, 3] + Ramka 0°', GREEN) + badgeText(239, 74, 'Sprawdzone w 2 osiach!', INK);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_signed_cancel',
      group: 'extreme',
      badge: 'EXTREME Q34+',
      title: 'Anihilacja ● / ○ (+ / −) + Zegar',
      level: 'Poziom 4 EXTREME',
      signal: 'Czarne i białe kropki występują razem — zachowują się jak +1 i −1, a wskazówka idzie swoim torem.',
      trap: 'Zwykłe dodawanie wszystkich kropek bez kasowania par (1● + 1○ = 0).',
      steps: [
        'Krok 1: Policz znaki osobno: A = 3● (+3), B = 2○ (−2) oraz kąt wskazówki.',
        'Krok 2: Każda para (1 czarna ● + 1 biała ○) znosi się do zera!',
        'Krok 3: Zostaje saldo (+3 − 2 = +1●), a wskazówka przeskakuje +90° w wierszu.',
        'Krok 4: Zaznacz kafel mający dokładnie 1 czarną ● i wskazówkę na 180°.'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 86, 92, 'A (+3)') + box(122, 16, 86, 92, 'B (−2)') + box(250, 16, 96, 92, 'C = Saldo + ↻', step === 3 ? GREEN : '#cbd5e1');
        // A: 3 black dots + hand at 0
        s += '<circle cx="42" cy="44" r="5" fill="' + INK + '"/><circle cx="57" cy="44" r="5" fill="' + INK + '"/><circle cx="72" cy="44" r="5" fill="' + INK + '"/>';
        s += '<circle cx="57" cy="80" r="16" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>' + clockHand(57, 80, 0, 13, INK);
        // B: 2 white dots + hand at 90
        s += '<circle cx="155" cy="44" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="175" cy="44" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>';
        s += '<circle cx="165" cy="80" r="16" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>' + clockHand(165, 80, 90, 13, INK);
        s += opSymbol(111, 66, '+', BLUE) + opSymbol(229, 66, '=', BLUE);
        if (step === 0) {
          s += badgeText(298, 68, '?', MUTED);
        } else if (step === 1) {
          s += '<circle cx="278" cy="46" r="5" fill="' + INK + '"/><circle cx="292" cy="46" r="5" fill="#fff" stroke="' + RED + '" stroke-width="2"/>';
          s += '<line x1="272" y1="40" x2="298" y2="52" stroke="' + RED + '" stroke-width="2"/>';
          s += '<circle cx="318" cy="46" r="5" fill="' + INK + '"/>';
          s += badgeText(298, 86, '2 pary ●+○ = 0', RED);
        } else if (step === 2) {
          s += '<circle cx="298" cy="44" r="5" fill="' + INK + '"/>';
          s += '<circle cx="298" cy="80" r="16" fill="#fff" stroke="' + BLUE + '" stroke-width="1.8"/>' + clockHand(298, 80, 180, 13, BLUE);
          s += badgeText(298, 104, '+1● i +90°→180°', BLUE);
        } else {
          s += '<circle cx="298" cy="44" r="5" fill="' + INK + '"/>';
          s += '<circle cx="298" cy="80" r="16" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>' + clockHand(298, 80, 180, 13, INK);
          s += badgeText(298, 104, 'Wynik C', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_triple_grid',
      group: 'extreme',
      badge: 'EXTREME Q35+',
      title: 'Toroidalny Ruch 3 Obiektów',
      level: 'Poziom 4 EXTREME',
      signal: 'Siatka 3×3 z trzema różnymi znacznikami (●, ×, □), które wychodząc za brzeg zawijają się na drugą stronę.',
      trap: 'Zaznaczenie opcji po samym ● — dwa warianty różnią się tylko przesunięciem □ albo ×.',
      steps: [
        'Krok 1: Zignoruj chaos i wyznacz wektor wyłącznie dla ● (np. +1 w prawo z zawijaniem).',
        'Krok 2: Wyznacz wektor wyłącznie dla × (np. +1 w dół z zawijaniem krawędzi).',
        'Krok 3: Wyznacz trzeci znacznik □ (np. po przekątnej +1 w prawo, +1 w dół).',
        'Krok 4: Złóż końcowe współrzędne 3 obiektów i zweryfikuj pierwszeństwo nakładania.'
      ],
      renderFrame: function (step) {
        function drawMarkers(pos, hiIdx) {
          return function (r, c, cx, cy, cs) {
            var idx = r * 3 + c;
            var out = '';
            var mx = cx + cs / 2, my = cy + cs / 2;
            if (pos.dot === idx) out += '<circle cx="' + mx + '" cy="' + my + '" r="4.5" fill="' + (hiIdx === 0 ? BLUE : INK) + '"/>';
            if (pos.x === idx) {
              var xc = hiIdx === 1 ? AMBER : INK;
              out += '<line x1="' + (mx - 4) + '" y1="' + (my - 4) + '" x2="' + (mx + 4) + '" y2="' + (my + 4) + '" stroke="' + xc + '" stroke-width="2"/>' +
                     '<line x1="' + (mx + 4) + '" y1="' + (my - 4) + '" x2="' + (mx - 4) + '" y2="' + (my + 4) + '" stroke="' + xc + '" stroke-width="2"/>';
            }
            if (pos.sq === idx) out += '<rect x="' + (mx - 4.5) + '" y="' + (my - 4.5) + '" width="9" height="9" fill="none" stroke="' + (hiIdx === 2 ? RED : INK) + '" stroke-width="1.8"/>';
            return out;
          };
        }
        var s = box(14, 16, 84, 92, 'Krok 1') + box(122, 16, 84, 92, 'Krok 2') + box(252, 16, 94, 92, 'Krok 3 (?)', step === 3 ? GREEN : '#cbd5e1');
        var hi = step === 0 ? 0 : (step === 1 ? 1 : (step === 2 ? 2 : -1));
        s += miniGrid(29, 34, 54, drawMarkers({ dot: 1, x: 0, sq: 4 }, hi));
        s += miniGrid(137, 34, 54, drawMarkers({ dot: 2, x: 3, sq: 8 }, hi));
        s += opSymbol(109, 66, '→', BLUE) + opSymbol(229, 66, '→', BLUE);
        var p3 = {
          dot: step >= 0 ? 0 : -1,
          x: step >= 1 ? 6 : -1,
          sq: step >= 2 ? 0 : -1
        };
        if (step < 3) {
          s += miniGrid(272, 34, 54, drawMarkers(p3, hi));
          var lbl = step === 0 ? '●: +1P (zawija → 0)' : (step === 1 ? '×: +1D (zawija → 6)' : '□: +1P,+1D (zawija → 0)');
          s += badgeText(299, 102, lbl, step === 0 ? BLUE : (step === 1 ? AMBER : RED));
        } else {
          s += miniGrid(272, 34, 54, drawMarkers({ dot: 0, x: 6, sq: 0 }, -1));
          s += badgeText(299, 102, 'Komplet (●, ×, □)', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_conditional',
      group: 'extreme',
      badge: 'EXTREME Q35+',
      title: 'Reguła Warunkowa (Ramka → Obrót)',
      level: 'Poziom 4 EXTREME',
      signal: 'Ten sam kształt zachowuje się zupełnie inaczej w wierszu 1 i 2 — sprawdź typ ramki (ciągła vs przerywana)!',
      trap: 'Ignorowanie stylu obwódki albo znaku sterującego — działa jak instrukcja IF / ELSE.',
      steps: [
        'Krok 1: Gdy ramka jest CIĄGŁA → element wewnątrz obraca się o +90° w prawo.',
        'Krok 2: Gdy ramka jest PRZERYWANA → zamiast obrotu następuje odbicie lustrzane!',
        'Krok 3: Wiersz 3 ma ramkę przerywaną — więc blokujesz obrót i wykonujesz odbicie.',
        'Krok 4: Zawsze szukaj przełącznika IF/ELSE, gdy wiersze pozornie sobie przeczą.'
      ],
      renderFrame: function (step) {
        function arrowTile(x, y, deg, dashed, hi) {
          var out = '<rect x="' + x + '" y="' + y + '" width="44" height="44" rx="5" fill="#ffffff" stroke="' + (hi || INK) + '" stroke-width="2.2"' + (dashed ? ' stroke-dasharray="5 3"' : '') + '/>';
          out += '<g transform="translate(' + (x + 22) + ',' + (y + 22) + ') rotate(' + deg + ')">' +
            '<path d="M-8,8 L-8,-8 L8,-8" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<circle cx="6" cy="6" r="2.5" fill="' + INK + '"/></g>';
          return out;
        }
        var s = box(14, 14, 332, 96, step < 2 ? 'Wiersz 1 (Ciągła = +90° CW) vs Wiersz 2 (Przerywana = Odbicie)' : 'Zastosowanie warunku w Wierszu 3');
        if (step === 0) {
          s += arrowTile(36, 40, 0, false, BLUE) + opSymbol(94, 66, '→', BLUE) + arrowTile(108, 40, 90, false, BLUE);
          s += badgeText(246, 58, 'IF Ciągła:', BLUE) + badgeText(246, 74, 'Obrót +90° CW', INK);
        } else if (step === 1) {
          s += arrowTile(36, 40, 0, true, AMBER) + opSymbol(94, 66, '→', AMBER);
          s += '<rect x="108" y="40" width="44" height="44" rx="5" fill="#ffffff" stroke="' + AMBER + '" stroke-width="2.2" stroke-dasharray="5 3"/>' +
            '<path d="M138,70 L138,54 L122,54" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="124" cy="70" r="2.5" fill="' + INK + '"/>';
          s += badgeText(246, 58, 'ELSE Przerywana:', AMBER) + badgeText(246, 74, 'Odbicie L↔P', INK);
        } else if (step === 2) {
          s += arrowTile(36, 40, 90, true, RED) + opSymbol(94, 66, '→', RED);
          s += '<rect x="108" y="40" width="44" height="44" rx="5" fill="#ffffff" stroke="' + RED + '" stroke-width="2.2" stroke-dasharray="5 3"/>';
          s += badgeText(130, 66, '?', RED) + badgeText(246, 58, 'Ramka przerywana!', RED) + badgeText(246, 74, 'Użyj odbicia, NIE obrotu', INK);
        } else {
          s += arrowTile(36, 40, 90, true, INK) + opSymbol(94, 66, '→', GREEN);
          s += '<rect x="108" y="40" width="44" height="44" rx="5" fill="#ffffff" stroke="' + GREEN + '" stroke-width="2.2" stroke-dasharray="5 3"/>' +
            '<path d="M122,54 L138,54 L138,70" fill="none" stroke="' + GREEN + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="124" cy="70" r="2.5" fill="' + GREEN + '"/>';
          s += badgeText(246, 65, 'Poprawne odbicie L↔P', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'extreme_4channel_q36',
      group: 'extreme',
      badge: 'EXTREME Q36',
      title: '4-Kanałowa Matryca Q36',
      level: 'Poziom 4 EXTREME',
      signal: 'Finał arkusza Raven APM / Mensa — 4 niezależne warstwy w jednej komórce.',
      trap: 'Próba rozwiązania wszystkiego naraz. Zbuduj odpowiedź warstwa po warstwie (eliminując po 2–3 litery na warstwę).',
      steps: [
        'Kanał 1 — Kształt zewnętrzny (Sudoku): w wierszu brakuje Sześciokąta → skreślasz połowę opcji.',
        'Kanał 2 — Wypełnienie (cykl): Pusty → Kreskowany → zostaje Pełne wnętrze / grubość.',
        'Kanał 3 — Wskazówka (obrót): +90° na krok → wskazuje dokładnie 180° (dół).',
        'Kanał 4 — Kropki (arytmetyka A+B): 1 + 2 = 3 kropki → zostaje dokładnie 1 opcja z 8!'
      ],
      renderFrame: function (step) {
        var s = hatchDefs() + box(14, 16, 130, 92, 'Budowa wyniku ?') + box(158, 16, 188, 92, 'Eliminacja 8 opcji A–H', step === 3 ? GREEN : '#cbd5e1');
        var cx = 79, cy = 66;
        // Layer 1: Hexagon
        var hexFill = step === 1 ? 'url(#atlasHatch)' : (step >= 2 ? '#e2e8f0' : '#ffffff');
        s += poly((cx - 24) + ',' + cy + ' ' + (cx - 12) + ',' + (cy - 21) + ' ' + (cx + 12) + ',' + (cy - 21) + ' ' + (cx + 24) + ',' + cy + ' ' + (cx + 12) + ',' + (cy + 21) + ' ' + (cx - 12) + ',' + (cy + 21), hexFill, step === 0 ? BLUE : INK, 2.2);
        // Layer 3: Pointer 180
        if (step >= 2) {
          s += clockHand(cx, cy, 180, 18, step === 2 ? AMBER : INK, null, 3);
        }
        // Layer 4: 3 dots
        if (step >= 3) {
          s += '<circle cx="62" cy="40" r="3" fill="' + GREEN + '"/><circle cx="79" cy="40" r="3" fill="' + GREEN + '"/><circle cx="96" cy="40" r="3" fill="' + GREEN + '"/>';
        }
        var lines = [
          ['1. Kształt: Sześciokąt', '8 opcji → zostają 4', BLUE],
          ['2. Wnętrze: Kreskowane', '4 opcje → zostają 2', BLUE],
          ['3. Wskazówka: 180° (dół)', '2 opcje → zostaje 1–2', AMBER],
          ['4. Kropki: 1 + 2 = 3', 'Pewny strzał: 1 z 8!', GREEN]
        ];
        s += badgeText(252, 56, lines[step][0], lines[step][2]) + badgeText(252, 76, lines[step][1], INK);
        return svgWrap(s);
      }
    },

    // ================= MATRYCE 3×3 — 8 RODZIN RAVEN APM =================
    {
      id: 'rotation_progression',
      group: 'matrix',
      badge: 'Matryce 1/8',
      title: 'Rotacja i Odbicie',
      level: 'Poziom 1–3',
      signal: 'Asymetryczna litera L, wycinek koła lub chorągiewka zmienia orientację w wierszu i w kolumnie.',
      trap: 'Przyjęcie tego samego kąta w kolumnie co w wierszu (często wiersz ma +90° CW, a kolumna −45° lub odbicie).',
      steps: [
        'Krok 1: Start w (R3, C1) — chorągiewka skierowana w górę (0°).',
        'Krok 2: W (R3, C2) obrót o +90° CW → patrzy w prawo (90°).',
        'Krok 3: W (R3, C3) dokładamy kolejne +90° CW → patrzy w dół (180°)!',
        'Krok 4: Zawsze potwierdź regułę na Wierszu 1 i 2, a przy przyspieszeniu (+45°, +90°, +135°) licz przyrosty.'
      ],
      renderFrame: function (step) {
        function flag(cx, cy, deg, col) {
          return '<g transform="translate(' + cx + ',' + cy + ') rotate(' + deg + ')">' +
            '<line x1="0" y1="18" x2="0" y2="-18" stroke="' + col + '" stroke-width="2.8" stroke-linecap="round"/>' +
            '<polygon points="0,-18 15,-11 0,-4" fill="' + col + '"/></g>';
        }
        var s = box(14, 16, 84, 92, 'C1 (0°)') + box(122, 16, 84, 92, 'C2 (+90°)') + box(252, 16, 94, 92, 'C3 (+180°)', step >= 2 ? GREEN : '#cbd5e1');
        s += flag(56, 64, 0, step === 0 ? BLUE : INK);
        s += opSymbol(109, 66, '+90°', BLUE);
        s += flag(164, 64, 90, step === 1 ? BLUE : INK);
        s += opSymbol(229, 66, '+90°', BLUE);
        if (step < 2) {
          s += badgeText(299, 68, '?', MUTED);
        } else {
          s += flag(299, 64, 180, step === 2 ? BLUE : GREEN);
          s += badgeText(299, 102, '180° (dół)', step === 2 ? BLUE : GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'boolean_overlay',
      group: 'matrix',
      badge: 'Matryce 2/8',
      title: 'Nakładanie Logiczne (XOR / OR / AND)',
      level: 'Poziom 2–3',
      signal: 'Każda komórka to wiązka kresek/segmentów i trzecia komórka powstaje z dwóch poprzednich.',
      trap: 'W odpowiedziach A–H niemal zawsze stoi obok siebie pułapka OR i prawidłowy XOR — sprawdź 1 wspólny odcinek!',
      steps: [
        'Krok 1: Test 1 odcinka na Wierszu 1: wspólny odcinek (jest w A i B) znika czy zostaje?',
        'Krok 2: XOR — wspólne ZNIKAJĄ (1+1→0), unikalne zostają.',
        'Krok 3: OR — wszystko się SUMUJE (1+1→1, 1+0→1).',
        'Krok 4: AND — zostaje WYŁĄCZNIE część wspólna (1+1→1, 1+0→0).'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 84, 92, 'A (pion + poziom)') + box(122, 16, 84, 92, 'B (poziom + ukoś)') + box(252, 16, 94, 92, step === 1 ? 'XOR (wspólny znika)' : (step === 2 ? 'OR (suma)' : (step === 3 ? 'AND (wspólny)' : 'Test 1 odcinka')));
        function drawSegs(cx, cy, list, hi) {
          var out = '';
          if (list.indexOf('V') !== -1) out += '<line x1="' + cx + '" y1="' + (cy - 20) + '" x2="' + cx + '" y2="' + (cy + 20) + '" stroke="' + (hi === 'V' ? BLUE : INK) + '" stroke-width="3"/>';
          if (list.indexOf('H') !== -1) out += '<line x1="' + (cx - 20) + '" y1="' + cy + '" x2="' + (cx + 20) + '" y2="' + cy + '" stroke="' + (hi === 'H' ? RED : INK) + '" stroke-width="3"/>';
          if (list.indexOf('D') !== -1) out += '<line x1="' + (cx - 16) + '" y1="' + (cy + 16) + '" x2="' + (cx + 16) + '" y2="' + (cy - 16) + '" stroke="' + INK + '" stroke-width="3"/>';
          return out;
        }
        s += drawSegs(56, 66, ['V', 'H'], 'H');
        s += drawSegs(164, 66, ['H', 'D'], 'H');
        s += opSymbol(109, 66, step === 1 ? '⊕' : (step === 2 ? '∪' : (step === 3 ? '∩' : '?')), BLUE);
        s += opSymbol(229, 66, '=', BLUE);
        if (step === 0) {
          s += badgeText(299, 60, 'Czerwony odcinek H', RED) + badgeText(299, 76, 'jest w A i B!', INK);
        } else if (step === 1) {
          s += drawSegs(299, 66, ['V', 'D'], null);
          s += '<line x1="279" y1="66" x2="319" y2="66" stroke="' + RED + '" stroke-width="2" stroke-dasharray="3 3"/>';
          s += badgeText(299, 102, '1 + 1 → 0 (XOR)', RED);
        } else if (step === 2) {
          s += drawSegs(299, 66, ['V', 'H', 'D'], null);
          s += badgeText(299, 102, '1 + 1 → 1 (OR)', BLUE);
        } else {
          s += drawSegs(299, 66, ['H'], 'H');
          s += badgeText(299, 102, 'Tylko H (AND)', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'latin_square_distribution',
      group: 'matrix',
      badge: 'Matryce 3/8',
      title: 'Kwadrat Łaciński (Sudoku 3×3)',
      level: 'Poziom 1–3',
      signal: 'W każdym wierszu i kolumnie powtarza się ta sama trójka kształtów, wypełnień i małych znaków.',
      trap: '2 opcje A–H mają ten sam kształt i wypełnienie — różni je tylko drobny znak w środku!',
      steps: [
        'Krok 1: Wiersz 3 ma już Koło i Kwadrat → z cechy #1 brakuje Trójkąta.',
        'Krok 2: Wypełnienia w Wierszu 3: Pusty i Kreskowany → z cechy #2 musi być Pełny.',
        'Krok 3: Mały znak wewnątrz: Kropka i Brak → z cechy #3 brakuje białego Krzyżyka.',
        'Krok 4: Zestaw 3 cech (Trójkąt + Pełny + Krzyżyk) jednoznacznie wygrywa.'
      ],
      renderFrame: function (step) {
        var s = hatchDefs() + box(14, 16, 84, 92, 'W3, C1') + box(122, 16, 84, 92, 'W3, C2') + box(252, 16, 94, 92, 'W3, C3 (?)', step === 3 ? GREEN : '#cbd5e1');
        // C1: Empty circle + dot
        s += '<circle cx="56" cy="64" r="20" fill="#ffffff" stroke="' + INK + '" stroke-width="2"/><circle cx="56" cy="64" r="4" fill="' + INK + '"/>';
        // C2: Hatched square + empty inner
        s += '<rect x="144" y="44" width="40" height="40" fill="url(#atlasHatch)" stroke="' + INK + '" stroke-width="2"/>';
        s += opSymbol(109, 66, '•', MUTED) + opSymbol(229, 66, '→', BLUE);
        var triPts = '299,43 277,83 321,83';
        if (step === 0) {
          s += poly(triPts, '#ffffff', BLUE, 2.4);
          s += badgeText(299, 102, '1. Brak: Trójkąt', BLUE);
        } else if (step === 1) {
          s += poly(triPts, INK, INK, 2.2);
          s += badgeText(299, 102, '2. Brak: Pełny', AMBER);
        } else if (step === 2) {
          s += poly(triPts, INK, INK, 2.2);
          s += '<line x1="294" y1="65" x2="304" y2="75" stroke="#ffffff" stroke-width="2.2"/><line x1="304" y1="65" x2="294" y2="75" stroke="#ffffff" stroke-width="2.2"/>';
          s += badgeText(299, 102, '3. Brak: Znak ×', RED);
        } else {
          s += poly(triPts, INK, GREEN, 2.4);
          s += '<line x1="294" y1="65" x2="304" y2="75" stroke="#ffffff" stroke-width="2.2"/><line x1="304" y1="65" x2="294" y2="75" stroke="#ffffff" stroke-width="2.2"/>';
          s += badgeText(299, 102, 'Pełny Trójkąt ×', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'grid_movement',
      group: 'matrix',
      badge: 'Matryce 4/8',
      title: 'Ruch na Siatce 3×3 (Wrap-around)',
      level: 'Poziom 1–3',
      signal: 'Każda komórka to siatka 3×3 z 1–2 znacznikami przemieszczającymi się o stały wektor.',
      trap: 'Wyjście poza krawędź (zawijanie na drugi brzeg) lub zasłonięcie jednego znacznika przez drugi.',
      steps: [
        'Krok 1: Znacznik ● zaczyna w polu (0,1), a pierścień ○ w lewym górnym rogu (0,0).',
        'Krok 2: ● idzie o +1 w prawo (0,2), a ○ idzie o +1 w dół (1,0).',
        'Krok 3: ● wychodzi za prawą krawędź i zawija na lewą (0,0); ○ idzie dalej w dół (2,0).',
        'Krok 4: Zawsze śledź każdy znacznik osobnym ruchem bez zgadywania!'
      ],
      renderFrame: function (step) {
        function gDraw(dotIdx, ringIdx, hiDot, hiRing) {
          return function (r, c, cx, cy, cs) {
            var idx = r * 3 + c;
            var out = '';
            var mx = cx + cs / 2, my = cy + cs / 2;
            if (idx === dotIdx) out += '<circle cx="' + mx + '" cy="' + my + '" r="4.5" fill="' + (hiDot ? BLUE : INK) + '"/>';
            if (idx === ringIdx) out += '<circle cx="' + mx + '" cy="' + my + '" r="5" fill="none" stroke="' + (hiRing ? AMBER : INK) + '" stroke-width="2.2"/>';
            return out;
          };
        }
        var s = box(14, 16, 84, 92, 'C1') + box(122, 16, 84, 92, 'C2') + box(252, 16, 94, 92, 'C3 (?)', step === 3 ? GREEN : '#cbd5e1');
        s += miniGrid(29, 34, 54, gDraw(1, 0, step === 0, step === 1));
        s += miniGrid(137, 34, 54, gDraw(2, 3, step === 0, step === 1));
        s += opSymbol(109, 66, '→', BLUE) + opSymbol(229, 66, '→', BLUE);
        if (step === 0) {
          s += miniGrid(272, 34, 54, gDraw(0, -1, true, false));
          s += badgeText(299, 102, '●: (0,2)→zawija (0,0)', BLUE);
        } else if (step === 1) {
          s += miniGrid(272, 34, 54, gDraw(-1, 6, false, true));
          s += badgeText(299, 102, '○: (1,0)→(2,0)', AMBER);
        } else {
          s += miniGrid(272, 34, 54, gDraw(0, 6, false, false));
          s += badgeText(299, 102, '●=(0,0), ○=(2,0)', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'clock_hands_dual',
      group: 'matrix',
      badge: 'Matryce 5/8',
      title: 'Podwójny Zegar / Wskazówki',
      level: 'Poziom 1–3',
      signal: 'Dwie różne wskazówki na tarczy 8- lub 12-godzinnej (np. długa ciągła + krótka przerywana).',
      trap: 'Wrażenie, że wskazówki „kręcą się razem” — licz najpierw wyłącznie długą, potem wyłącznie krótką.',
      steps: [
        'Krok 1: Długa wskazówka (0° → +90° → +180°) przyspiesza lub kręci się o +90° CW.',
        'Krok 2: Krótka przerywana wskazówka obraca się w przeciwną stronę o −45° CCW.',
        'Krok 3: W polu C3 długa staje na 180° (dół), a krótka na 270° (lewo).',
        'Krok 4: Zaznacz tarczę spełniającą oba kąty niezależnie.'
      ],
      renderFrame: function (step) {
        function dial(cx, cy, lDeg, sDeg, hiL, hiS) {
          var out = '<circle cx="' + cx + '" cy="' + cy + '" r="25" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>';
          if (lDeg !== null) out += clockHand(cx, cy, lDeg, 21, hiL ? BLUE : INK, null, 2.8);
          if (sDeg !== null) out += clockHand(cx, cy, sDeg, 14, hiS ? AMBER : INK, '3 2', 2.4);
          out += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="' + INK + '"/>';
          return out;
        }
        var s = box(14, 16, 84, 92, 'C1') + box(122, 16, 84, 92, 'C2') + box(252, 16, 94, 92, 'C3 (?)', step === 3 ? GREEN : '#cbd5e1');
        s += dial(56, 62, 0, 0, step === 0, step === 1);
        s += dial(164, 62, 90, 315, step === 0, step === 1);
        s += opSymbol(109, 66, '→', BLUE) + opSymbol(229, 66, '→', BLUE);
        if (step === 0) {
          s += dial(299, 62, 180, null, true, false) + badgeText(299, 102, 'Długa: +90° → 180°', BLUE);
        } else if (step === 1) {
          s += dial(299, 62, null, 270, false, true) + badgeText(299, 102, 'Krótka: −45° → 270°', AMBER);
        } else {
          s += dial(299, 62, 180, 270, step === 2, step === 2) + badgeText(299, 102, 'Długa 180° + Krótka 270°', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'count_arithmetic',
      group: 'matrix',
      badge: 'Matryce 6/8',
      title: 'Arytmetyka i Liczność',
      level: 'Poziom 1–3',
      signal: 'Liczba kropek, kresek lub boków wielokąta zmienia się algebraicznie w wierszu/kolumnie.',
      trap: 'Błąd o 1 element przy szybkim liczeniu albo przeoczenie dwóch typów figur (białe osobno, czarne osobno).',
      steps: [
        'Krok 1: Wariant A (Dodawanie): liczba elementów w C1 + C2 daje C3 (2 + 3 = 5).',
        'Krok 2: Wariant B (Odejmowanie): C1 − C2 = C3 (np. 5 − 2 = 3 kropki).',
        'Krok 3: Wariant C (Stała suma / Progresja boków): boki wielokąta +1 → trójkąt, kwadrat, pięciokąt.',
        'Krok 4: Zawsze policz dokładnie dwa razy przed kliknięciem opcji (błąd off-by-one jest najczęstszy)!'
      ],
      renderFrame: function (step) {
        function dots(cx, cy, n, col) {
          var out = '';
          for (var i = 0; i < n; i++) {
            var ox = (i % 3 - 1) * 14;
            var oy = (Math.floor(i / 3) - 0.5) * 14;
            out += '<circle cx="' + (cx + ox) + '" cy="' + (cy + oy) + '" r="4.5" fill="' + (col || INK) + '"/>';
          }
          return out;
        }
        var s = box(14, 16, 84, 92, 'C1') + box(122, 16, 84, 92, 'C2') + box(252, 16, 94, 92, 'C3', step === 3 ? GREEN : '#cbd5e1');
        if (step === 0) {
          s += dots(56, 66, 2) + opSymbol(109, 66, '+', BLUE) + dots(164, 66, 3) + opSymbol(229, 66, '=', BLUE) + dots(299, 66, 5, BLUE);
          s += badgeText(299, 102, '2 + 3 = 5 kropek', BLUE);
        } else if (step === 1) {
          s += dots(56, 66, 5) + opSymbol(109, 66, '−', RED) + dots(164, 66, 2) + opSymbol(229, 66, '=', RED) + dots(299, 66, 3, RED);
          s += badgeText(299, 102, '5 − 2 = 3 kropki', RED);
        } else if (step === 2) {
          s += poly('56,42 36,80 76,80', 'none', INK, 2.2) + opSymbol(109, 66, '→', BLUE) +
            '<rect x="146" y="44" width="36" height="36" fill="none" stroke="' + INK + '" stroke-width="2.2"/>' + opSymbol(229, 66, '→', BLUE) +
            poly('299,40 319,55 311,80 287,80 279,55', 'none', AMBER, 2.4);
          s += badgeText(299, 102, 'Boki: 3 → 4 → 5', AMBER);
        } else {
          s += dots(56, 66, 4) + opSymbol(109, 66, '+', GREEN) + dots(164, 66, 1) + opSymbol(229, 66, '=', GREEN) + dots(299, 66, 5, GREEN);
          s += badgeText(299, 102, 'Policz 2× przed wyborem!', GREEN);
        }
        return svgWrap(s);
      }
    },
    {
      id: 'dual_axis_combination',
      group: 'matrix',
      badge: 'Matryce 7/8',
      title: 'Oś Podwójna i Przekątne',
      level: 'Poziom 2–3',
      signal: 'Wiersze wyglądają identycznie albo cechy powtarzają się po skosie (r + c) mod 3 lub (r − c) mod 3.',
      trap: 'Szukanie transformacji między C1 a C2, gdy właściwy klucz siedzi wzdłuż przekątnej!',
      steps: [
        'Krok 1: Oś pozioma (Wiersz 3) dyktuje kształt zewnętrzny — tu cały wiersz ma Kwadraty.',
        'Krok 2: Oś pionowa (Kolumna 3) dyktuje wzór wnętrza — cała kolumna jest Kreskowana.',
        'Krok 3: W wariancie ukośnym ta sama figura biegnie po przekątnej (0,0) → (1,1) → (2,2).',
        'Krok 4: Przecięcie Wiersza 3 i Kolumny 3 = Kreskowany Kwadrat!'
      ],
      renderFrame: function (step) {
        var s = hatchDefs() + box(14, 10, 104, 104, '');
        var gx = 20, gy = 16, cs = 30;
        for (var r = 0; r < 3; r++) {
          for (var c = 0; c < 3; c++) {
            var x = gx + c * cs, y = gy + r * cs;
            var isRow3 = step === 0 && r === 2;
            var isCol3 = step === 1 && c === 2;
            var isDiag = step === 2 && r === c;
            var stroke = isRow3 ? BLUE : (isCol3 ? AMBER : (isDiag ? RED : '#cbd5e1'));
            s += '<rect x="' + x + '" y="' + y + '" width="26" height="26" rx="3" fill="#fff" stroke="' + stroke + '" stroke-width="' + (isRow3 || isCol3 || isDiag ? 2 : 1) + '"/>';
            if (r === 2 && c === 2 && step < 3) {
              s += '<text x="' + (x + 13) + '" y="' + (y + 17) + '" font-size="12" font-weight="800" text-anchor="middle" fill="' + BLUE + '">?</text>';
            } else {
              var fill = (c === 2) ? 'url(#atlasHatch)' : (c === 1 ? '#e2e8f0' : '#ffffff');
              if (r === 0) s += '<circle cx="' + (x + 13) + '" cy="' + (y + 13) + '" r="8" fill="' + fill + '" stroke="' + INK + '" stroke-width="1.4"/>';
              else if (r === 1) s += poly((x + 13) + ',' + (y + 5) + ' ' + (x + 5) + ',' + (y + 21) + ' ' + (x + 21) + ',' + (y + 21), fill, INK, 1.4);
              else s += '<rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="16" height="16" fill="' + fill + '" stroke="' + (step === 3 && c === 2 ? GREEN : INK) + '" stroke-width="1.6"/>';
            }
          }
        }
        s += box(132, 16, 214, 92, 'Przecięcie Wiersza × Kolumny', step === 3 ? GREEN : '#cbd5e1');
        var msg = step === 0 ? ['Wiersz 3 → Kształt: Kwadrat', 'Wszystkie 3 pola wiersza', BLUE]
          : (step === 1 ? ['Kolumna 3 → Wzór: Kreski', 'Wszystkie 3 pola kolumny', AMBER]
          : (step === 2 ? ['Wariant ukośny: (r − c) mod 3', 'Sprawdź skos (0,0)→(1,1)→(2,2)', RED]
          : ['Wynik: Kreskowany Kwadrat', 'Połączenie obu osi!', GREEN]));
        s += badgeText(239, 56, msg[0], msg[2]) + badgeText(239, 76, msg[1], INK);
        return svgWrap(s);
      }
    },
    {
      id: 'composite_mensa',
      group: 'matrix',
      badge: 'Matryce 8/8',
      title: 'Złożone Matryce (Composite Mensa)',
      level: 'Poziom 3 (Mensa)',
      signal: 'Zadania z końcowej 1/3 testu łączące 3 niezależne cechy naraz (np. Sudoku + Obrót + Kropki).',
      trap: 'Utrata pewności siebie przy pierwszym rzucie oka — nigdy nie próbuj widzieć 3 reguł naraz!',
      steps: [
        'Krok 1 (Kanał A): Kształt z Sudoku → wykreśl błędne opcje (z 8 zostają 4).',
        'Krok 2 (Kanał B): Obrót wskaźnika +90° → z 4 opcji zostają już tylko 2!',
        'Krok 3 (Kanał C): Liczba kropek C1 + C2 = C3 → rozstrzyga ostatnią parę.',
        'Krok 4: Zamiast zgadywać w całości, wygrywasz metodą kolejnych filtrów.'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 332, 92, 'Lejek eliminacji 8 opcji A–H na 3 kanałach', step === 3 ? GREEN : '#cbd5e1');
        var letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        var alive = step === 0 ? [0, 2, 5, 6] : (step === 1 ? [2, 6] : [6]);
        for (var i = 0; i < 8; i++) {
          var bx = 30 + i * 38;
          var ok = alive.indexOf(i) !== -1;
          var isWin = step >= 2 && i === 6;
          s += '<rect x="' + bx + '" y="42" width="30" height="30" rx="5" fill="' + (isWin ? '#dcfce7' : (ok ? '#e0f2fe' : '#f1f5f9')) + '" stroke="' + (isWin ? GREEN : (ok ? BLUE : '#cbd5e1')) + '" stroke-width="1.8"/>';
          s += '<text x="' + (bx + 15) + '" y="62" font-size="13" font-weight="800" text-anchor="middle" fill="' + (isWin ? GREEN : (ok ? BLUE : '#94a3b8')) + '">' + letters[i] + '</text>';
          if (!ok) s += '<line x1="' + (bx + 4) + '" y1="46" x2="' + (bx + 26) + '" y2="68" stroke="' + RED + '" stroke-width="1.8"/>';
        }
        var sub = step === 0 ? 'Filtr 1 (Sudoku): zostają A, C, F, G'
          : (step === 1 ? 'Filtr 2 (Obrót +90°): zostają już tylko C i G'
          : (step === 2 ? 'Filtr 3 (Kropki C1+C2=C3): wygrywa G!' : '3 proste sprawdzenia zamiast chaosu!'));
        s += badgeText(180, 96, sub, step >= 2 ? GREEN : BLUE);
        return svgWrap(s);
      }
    },

    // ================= CATTELL CFIT — 4 PODTESTY =================
    {
      id: 'cfit_series',
      group: 'cfit',
      badge: 'CFIT Podtest 1',
      title: 'Serie / Ciągi (13 zad. / 3 min)',
      level: 'Format Sesyjny (~13.8 s/zad.)',
      signal: '3 kafelki w rzędzie od lewej do prawej — musisz przewidzieć 4. kafelek.',
      trap: 'Naprzemienny ruch lub odwrócenie znaku (np. krok +90°, ale kolor kropki co krok zmienia się na przeciwny).',
      steps: [
        'Krok 1: Okno 1 → 2 → 3 pokazuje obrót +45° oraz rosnącą wysokość słupka / liczbę kropek.',
        'Krok 2: Wyizoluj 1. cechę: kąt obrotu (+45°, +45°, +45° → daje +135°).',
        'Krok 3: Wyizoluj 2. cechę: wypełnienie/kropki naprzemiennie lub +1.',
        'Krok 4: Złóż 4. pole i wybierz szybko z A–F — nie trać tu ponad 15 s na jedno zadanie!'
      ],
      renderFrame: function (step) {
        var s = box(14, 16, 68, 92, '1') + box(94, 16, 68, 92, '2') + box(174, 16, 68, 92, '3') + box(258, 16, 88, 92, '4 (?)', step === 3 ? GREEN : '#cbd5e1');
        var cx = [48, 128, 208, 302];
        var degs = [0, 45, 90, 135];
        for (var i = 0; i < 3; i++) {
          s += '<circle cx="' + cx[i] + '" cy="58" r="18" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>';
          s += clockHand(cx[i], 58, degs[i], 14, step === 1 ? BLUE : INK, null, 2.6);
          for (var d = 0; d <= i; d++) s += '<circle cx="' + (cx[i] - 10 + d * 10) + '" cy="92" r="3" fill="' + (step === 2 ? AMBER : INK) + '"/>';
        }
        if (step === 0) {
          s += badgeText(302, 66, '?', MUTED);
        } else if (step === 1) {
          s += '<circle cx="302" cy="58" r="18" fill="#fff" stroke="' + BLUE + '" stroke-width="1.8"/>' + clockHand(302, 58, 135, 14, BLUE, null, 2.8);
          s += badgeText(302, 98, '+45° → 135°', BLUE);
        } else if (step === 2) {
          for (var d2 = 0; d2 < 4; d2++) s += '<circle cx="' + (284 + d2 * 12) + '" cy="92" r="3" fill="' + AMBER + '"/>';
          s += badgeText(302, 62, '1→2→3→4', AMBER);
        } else {
          s += '<circle cx="302" cy="58" r="18" fill="#fff" stroke="' + GREEN + '" stroke-width="1.8"/>' + clockHand(302, 58, 135, 14, GREEN, null, 2.8);
          for (var d3 = 0; d3 < 4; d3++) s += '<circle cx="' + (284 + d3 * 12) + '" cy="92" r="3" fill="' + INK + '"/>';
        }
        return svgWrap(s);
      }
    },
    {
      id: 'cfit_classification',
      group: 'cfit',
      badge: 'CFIT Podtest 2',
      title: 'Klasyfikacja — Co nie pasuje? (14 zad. / 4 min)',
      level: 'Format Sesyjny (5 opcji A–E)',
      signal: '5 czarno-białych figur — dokładnie 4 dzielą wspólny niezmiennik geometryczny, 1 go łamie.',
      trap: 'Wszystkie 5 figur bywają obrócone! Sprawdź odbicie lustrzane (chiralność), liczbę przecięć, albo równoległość.',
      steps: [
        'Krok 1: Masz 5 figur (A–E) w różnych obrotach — nie oceniaj „na oko”, bo obrót myli!',
        'Krok 2: Zastosuj test niezmiennika: idąc wzdłuż długiej kreski, kropka jest po LEWEJ czy PRAWEJ stronie?',
        'Krok 3: W A, B, C, E po obrocie kropka zawsze zostaje po PRAWEJ stronie; w D jest odbita na LEWO!',
        'Krok 4: Zaznacz D jako intruza — tak łamie się najtrudniejsze czarno-białe CFIT 2 w 5 sekund.'
      ],
      renderFrame: function (step) {
        var s = box(10, 14, 340, 96, 'Znajdź 1 intruza wśród 5 opcji (A–E)');
        var letters = ['A', 'B', 'C', 'D', 'E'];
        var degs = [0, 90, 180, 45, 270];
        for (var i = 0; i < 5; i++) {
          var cx = 44 + i * 68;
          var isOdd = i === 3;
          var col = (step >= 2 && isOdd) ? RED : (step === 1 ? BLUE : INK);
          var bg = (step === 3 && isOdd) ? '#fee2e2' : '#ffffff';
          s += '<rect x="' + (cx - 25) + '" y="36" width="50" height="54" rx="5" fill="' + bg + '" stroke="' + (step >= 2 && isOdd ? RED : '#cbd5e1') + '" stroke-width="1.6"/>';
          s += '<g transform="translate(' + cx + ',60) rotate(' + degs[i] + ')">' +
            '<line x1="-12" y1="10" x2="-12" y2="-10" stroke="' + col + '" stroke-width="2.6"/>' +
            '<line x1="-12" y1="-10" x2="10" y2="-10" stroke="' + col + '" stroke-width="2.6"/>' +
            '<circle cx="' + (isOdd ? -4 : 6) + '" cy="' + (isOdd ? 4 : 4) + '" r="3.5" fill="' + col + '"/>' +
            '</g>';
          if (isOdd) {
            // Put dot on opposite side of the L arm to demonstrate chiral mirror flip
            s = s.replace('<circle cx="-4" cy="4" r="3.5" fill="' + col + '"/>', '<circle cx="-18" cy="-2" r="3.5" fill="' + col + '"/>');
          }
          s += '<text x="' + cx + '" y="103" font-size="10" font-weight="800" text-anchor="middle" fill="' + (step >= 2 && isOdd ? RED : MUTED) + '">' + letters[i] + '</text>';
        }
        return svgWrap(s);
      }
    },
    {
      id: 'cfit_matrices',
      group: 'cfit',
      badge: 'CFIT Podtest 3',
      title: 'Matryce 2×2 i 3×3 (13 zad. / 3 min)',
      level: 'Format Sesyjny (~13.8 s/zad.)',
      signal: 'Szybka proporcja A : B :: C : ? (w siatce 2×2) lub pełna siatka 3×3 pod presją zegara.',
      trap: 'Zbyt szybkie klikanie w siatce 2×2 z pominięciem 2. cechy (np. zmiana z dużego na małe ORAZ zamiana pustego na pełne).',
      steps: [
        'Krok 1: W siatce 2×2 sprawdź przejście A → B: kształt maleje i zamienia pusty na pełny.',
        'Krok 2: Ten sam operator zastosuj natychmiast do C (duży pusty Trójkąt).',
        'Krok 3: Wynik musi być małym PEŁNYM Trójkątem (oba warunki naraz!).',
        'Krok 4: Na CFIT 3 dodaj +2–3 sekundy kontroli obu cech — podbija to wynik z ~54% na ~87%.'
      ],
      renderFrame: function (step) {
        var s = box(14, 14, 130, 96, 'Siatka 2×2') + box(158, 14, 188, 96, 'Operator A → B zastosuj do C', step === 3 ? GREEN : '#cbd5e1');
        // A: Big empty circle
        s += '<circle cx="48" cy="46" r="14" fill="#fff" stroke="' + INK + '" stroke-width="2"/>';
        // B: Small filled circle
        s += '<circle cx="110" cy="46" r="8" fill="' + INK + '"/>';
        // C: Big empty triangle
        s += poly('48,74 33,100 63,100', '#fff', INK, 2);
        // ?: Small filled triangle
        if (step >= 2) {
          s += poly('110,80 101,96 119,96', step === 3 ? GREEN : BLUE, step === 3 ? GREEN : BLUE, 2);
        } else {
          s += '<text x="110" y="94" font-size="14" font-weight="800" text-anchor="middle" fill="' + BLUE + '">?</text>';
        }
        var lines = [
          ['A → B: Duży pusty → Mały pełny', 'Sprawdź obie zmiany naraz!', BLUE],
          ['C = Duży pusty Trójkąt', 'Zastosuj te 2 operacje', AMBER],
          ['? = Mały + Pełny Trójkąt', 'Odrzuć duże albo puste opcje', BLUE],
          ['+3s weryfikacji = +30% trafień!', 'Bez zgadywania w pośpiechu', GREEN]
        ];
        s += badgeText(252, 56, lines[step][0], lines[step][2]) + badgeText(252, 76, lines[step][1], INK);
        return svgWrap(s);
      }
    },
    {
      id: 'cfit_conditions',
      group: 'cfit',
      badge: 'CFIT Podtest 4',
      title: 'Warunki Topologiczne (10 zad. / 2:30 min)',
      level: 'Format Sesyjny (5 opcji A–E)',
      signal: 'Figura wzorcowa z kropką: musisz wskazać rysunek, w którym DA SIĘ postawić kropkę dokładnie w tych samych wnętrzach.',
      trap: 'Sprawdzenie tylko „wewnątrz Koła i Trójkąta” z pominięciem „NA ZEWNĄTRZ Kwadratu” (gdzie na opcji-pułapce Kwadrat nakrywa cały ten obszar)!',
      steps: [
        'Krok 1: Wypisz w głowie dokładną listę dla kropki we WZORZE: ● w Kole ✓, ● w Trójkącie ✓, ● POZA Kwadratem ✗.',
        'Krok 2: W dystraktorze (Błędnym) Kwadrat przykrywa wspólny obszar Koła i Trójkąta → kropka nie ma gdzie usiąść!',
        'Krok 3: W prawidłowej opcji zostaje mała szczelina w Kole ∩ Trójkącie poza Kwadratem.',
        'Krok 4: Zawsze kończ sprawdzanie warunkiem negatywnym („poza czym musi być kropka?”).'
      ],
      renderFrame: function (step) {
        var s = box(14, 14, 98, 96, 'WZÓR') + box(124, 14, 104, 96, 'Pułapka (Błąd)', step === 1 ? RED : '#cbd5e1') + box(240, 14, 106, 96, 'Poprawna (OK)', step >= 2 ? GREEN : '#cbd5e1');
        // Reference: Circle left, Triangle overlapping bottom-right of circle, Square far right-top missing the dot
        s += '<circle cx="52" cy="56" r="19" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        s += poly('62,48 40,86 84,86', 'none', INK, 1.8);
        s += '<rect x="68" y="34" width="28" height="28" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        s += '<circle cx="56" cy="66" r="3.8" fill="' + (step === 0 ? BLUE : INK) + '"/>';

        // Trap: Square swallows intersection of Circle & Triangle
        s += '<circle cx="164" cy="56" r="19" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        s += poly('174,48 152,86 196,86', 'none', INK, 1.8);
        s += '<rect x="148" y="42" width="44" height="44" fill="none" stroke="' + (step === 1 ? RED : INK) + '" stroke-width="2"/>';
        if (step === 1) s += badgeText(176, 104, 'Kwadrat zakrył miejsce!', RED);

        // Correct: Small crescent inside Circle & Triangle, outside Square
        s += '<circle cx="280" cy="56" r="19" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        s += poly('290,48 268,86 312,86', 'none', INK, 1.8);
        s += '<rect x="290" y="34" width="32" height="32" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        if (step >= 2) {
          s += '<circle cx="282" cy="68" r="4" fill="' + GREEN + '"/>';
          if (step === 3) s += badgeText(293, 104, 'Jest szczelina OK!', GREEN);
        }
        return svgWrap(s);
      }
    }
  ];

  // Browser runtime controller
  if (typeof document !== 'undefined') {
    var currentFilter = 'all';
    var globalPaused = false;
    var speedMs = 1800;
    var timerId = null;
    var cardStates = PATTERNS.map(function () {
      return { step: 0, paused: false };
    });

    function el(id) {
      return document.getElementById(id);
    }

    function applyTheme(theme) {
      var btn = el('btn-theme');
      if (theme === 'light') {
        document.body.classList.add('theme-light');
        if (btn) btn.textContent = 'Motyw: Jasny';
      } else {
        document.body.classList.remove('theme-light');
        if (btn) btn.textContent = 'Motyw: Ciemny';
      }
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function renderCardInner(p, idx) {
      var st = cardStates[idx];
      var stage = document.getElementById('stage-' + p.id);
      var cap = document.getElementById('caption-' + p.id);
      var pillsWrap = document.getElementById('pills-' + p.id);
      if (stage) stage.innerHTML = p.renderFrame(st.step);
      if (cap) cap.textContent = p.steps[st.step];
      if (pillsWrap) {
        var btns = pillsWrap.querySelectorAll('.atlas-step-btn');
        for (var b = 0; b < btns.length; b++) {
          btns[b].classList.toggle('active', b === st.step);
        }
      }
      var pBtn = document.getElementById('pause-' + p.id);
      if (pBtn) pBtn.textContent = st.paused ? '▶ Wznów' : '⏸ Pauza';
    }

    function renderGrid() {
      var grid = el('atlas-grid');
      if (!grid) return;
      var html = '';
      for (var i = 0; i < PATTERNS.length; i++) {
        var p = PATTERNS[i];
        if (currentFilter !== 'all' && p.group !== currentFilter) continue;
        var st = cardStates[i];
        html += '<article class="card atlas-card" data-idx="' + i + '">' +
          '<div>' +
            '<div class="atlas-card-head">' +
              '<div>' +
                '<span class="pill">' + escapeHtml(p.badge) + ' • ' + escapeHtml(p.level) + '</span>' +
                '<h2 class="atlas-card-title">' + escapeHtml(p.title) + '</h2>' +
              '</div>' +
              '<button id="pause-' + p.id + '" class="btn" data-action="toggle-card" data-idx="' + i + '" type="button" style="padding:5px 10px; font-size:0.78rem;">' + (st.paused ? '▶ Wznów' : '⏸ Pauza') + '</button>' +
            '</div>' +
            '<div id="stage-' + p.id + '" class="atlas-stage" style="margin-top:10px;">' + p.renderFrame(st.step) + '</div>' +
            '<div class="atlas-step-bar" style="margin-top:8px;">' +
              '<div id="pills-' + p.id + '" class="atlas-step-pills">' +
                [0, 1, 2, 3].map(function (n) {
                  return '<button class="atlas-step-btn' + (n === st.step ? ' active' : '') + '" data-action="set-step" data-idx="' + i + '" data-step="' + n + '" type="button">Krok ' + (n + 1) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div id="caption-' + p.id + '" class="atlas-caption" style="margin-top:8px;">' + escapeHtml(p.steps[st.step]) + '</div>' +
          '</div>' +
          '<div>' +
            '<div class="atlas-meta-list">' +
              '<div><strong>Sygnał (5s):</strong> ' + escapeHtml(p.signal) + '</div>' +
              '<div><strong>Pułapka:</strong> ' + escapeHtml(p.trap) + '</div>' +
            '</div>' +
            '<div class="atlas-card-foot" style="margin-top:10px;">' +
              '<span class="muted" style="font-size:0.78rem;">Animacja 4-klatkowa (pętla)</span>' +
              '<a class="btn btn-primary" href="index.html?practice=' + encodeURIComponent(p.id) + '" style="padding:6px 12px; font-size:0.84rem; text-decoration:none;">Ćwicz tę regułę →</a>' +
            '</div>' +
          '</div>' +
        '</article>';
      }
      grid.innerHTML = html;
    }

    function tick() {
      if (globalPaused) return;
      for (var i = 0; i < PATTERNS.length; i++) {
        var p = PATTERNS[i];
        if (currentFilter !== 'all' && p.group !== currentFilter) continue;
        if (cardStates[i].paused) continue;
        cardStates[i].step = (cardStates[i].step + 1) % 4;
        renderCardInner(p, i);
      }
    }

    function restartLoop() {
      if (timerId) clearInterval(timerId);
      timerId = setInterval(tick, speedMs);
    }

    function bindAtlasEvents() {
      var themeBtn = el('btn-theme');
      if (themeBtn) {
        themeBtn.addEventListener('click', function () {
          var next = document.body.classList.contains('theme-light') ? 'dark' : 'light';
          applyTheme(next);
          try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
        });
      }

      var filters = el('atlas-filters');
      if (filters) {
        filters.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-filter]');
          if (!btn) return;
          currentFilter = btn.getAttribute('data-filter');
          var allBtns = filters.querySelectorAll('.atlas-filter-btn');
          for (var i = 0; i < allBtns.length; i++) {
            allBtns[i].classList.toggle('active', allBtns[i] === btn);
          }
          renderGrid();
        });
      }

      var toggleAll = el('btn-toggle-all');
      if (toggleAll) {
        toggleAll.addEventListener('click', function () {
          globalPaused = !globalPaused;
          toggleAll.textContent = globalPaused ? '▶ Wznów wszystkie' : '⏸ Pauza wszystkich';
        });
      }

      var speedSel = el('atlas-speed');
      if (speedSel) {
        speedSel.addEventListener('change', function () {
          speedMs = Number(speedSel.value) || 1800;
          restartLoop();
        });
      }

      var grid = el('atlas-grid');
      if (grid) {
        grid.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-action]');
          if (!btn) return;
          var idx = Number(btn.getAttribute('data-idx'));
          var action = btn.getAttribute('data-action');
          if (action === 'toggle-card') {
            cardStates[idx].paused = !cardStates[idx].paused;
            renderCardInner(PATTERNS[idx], idx);
          } else if (action === 'set-step') {
            cardStates[idx].step = Number(btn.getAttribute('data-step')) || 0;
            cardStates[idx].paused = true;
            renderCardInner(PATTERNS[idx], idx);
          }
        });
      }
    }

    try {
      applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
    } catch (e) {
      applyTheme('dark');
    }
    bindAtlasEvents();
    renderGrid();
    restartLoop();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PATTERNS: PATTERNS };
  } else {
    globalScope.PatternAtlas = { PATTERNS: PATTERNS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
