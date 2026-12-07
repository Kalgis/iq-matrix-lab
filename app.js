(function () {
  'use strict';

  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  var STORAGE_KEY = 'mensa_prep_trainer_history_v1';
  var THEME_KEY = 'mensa_prep_trainer_theme_v1';
  var AUTO_EXPORT_KEY = 'mensa_prep_trainer_auto_export_v1';

  var state = {
    mode: 'home', // 'practice' | 'sprint' | 'exam' | 'cfit_battery'
    presetName: '',
    practiceOptCount: 6,
    questions: [],
    currentIndex: 0,
    answers: [],
    flags: [],
    timesMs: [],
    hintsUsed: [],
    totalDurationSec: 0,
    remainingSec: 0,
    elapsedSec: 0,
    questionEnteredAt: 0,
    timerId: null,
    finished: false,
    lastReport: null,
    // CFIT multi-subtest state
    cfitBlocks: [],
    cfitBlockIdx: 0,
    cfitArchive: [] // stores completed subtest records
  };

  function el(id) {
    return document.getElementById(id);
  }

  function formatClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function isCfitCategory(catId) {
    return catId && catId.indexOf('cfit_') === 0;
  }

  function isExtremeCategory(catId) {
    return catId && catId.indexOf('extreme_') === 0;
  }

  function initCategoriesSelect() {
    var sel = el('practice-cat');

    var grpMatrix = document.createElement('optgroup');
    grpMatrix.label = 'Matryce 3×3 (8 rodzin reguł)';
    var cats = window.MatrixEngine.CATEGORIES;
    for (var i = 0; i < cats.length; i++) {
      var opt = document.createElement('option');
      opt.value = cats[i].id;
      opt.textContent = cats[i].label;
      grpMatrix.appendChild(opt);
    }
    sel.appendChild(grpMatrix);

    var grpCfit = document.createElement('optgroup');
    grpCfit.label = 'Formaty Cattell CFIT (Podtesty 1–4)';
    var cfitCats = window.CfitEngine.CATEGORIES;
    for (var j = 0; j < cfitCats.length; j++) {
      var copt = document.createElement('option');
      copt.value = cfitCats[j].id;
      copt.textContent = cfitCats[j].label;
      grpCfit.appendChild(copt);
    }
    sel.appendChild(grpCfit);

    var grpExt = document.createElement('optgroup');
    grpExt.label = 'EXTREME HARD — Top 25% (Q28–Q36)';
    var extCats = window.ExtremeEngine.CATEGORIES;
    for (var k = 0; k < extCats.length; k++) {
      var eopt = document.createElement('option');
      eopt.value = extCats[k].id;
      eopt.textContent = extCats[k].label;
      grpExt.appendChild(eopt);
    }
    sel.appendChild(grpExt);
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.classList.add('theme-light');
      el('btn-theme').textContent = 'Motyw: Jasny';
    } else {
      document.body.classList.remove('theme-light');
      el('btn-theme').textContent = 'Motyw: Ciemny';
    }
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistoryEntry(entry) {
    try {
      var list = loadHistory();
      list.unshift(entry);
      if (list.length > 30) list = list.slice(0, 30);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function renderHistory() {
    var container = el('history-container');
    var list = loadHistory();
    if (!list.length) {
      container.innerHTML = 'Brak zapisanych sesji.';
      return;
    }
    var html = '<table class="history-table"><thead><tr>' +
      '<th>Data</th><th>Tryb</th><th>Wynik</th><th>Śr. czas</th><th>Najsłabsza kategoria</th>' +
      '</tr></thead><tbody>';
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      html += '<tr>' +
        '<td>' + h.dateLabel + '</td>' +
        '<td>' + h.modeLabel + '</td>' +
        '<td><strong>' + h.correct + '/' + h.total + '</strong> (' + h.pct + '%)</td>' +
        '<td>' + h.avgSec + 's</td>' +
        '<td>' + (h.weakestLabel || '—') + '</td>' +
        '</tr>';
    }
    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function showView(name) {
    el('view-home').classList.toggle('hidden', name !== 'home');
    el('view-subtest-intro').classList.toggle('hidden', name !== 'subtest-intro');
    el('view-session').classList.toggle('hidden', name !== 'session');
    el('view-summary').classList.toggle('hidden', name !== 'summary');
    el('btn-home').classList.toggle('hidden', name === 'home');
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function recordCurrentQuestionTime() {
    if (!state.questions.length || state.finished) return;
    var now = Date.now();
    if (state.questionEnteredAt > 0) {
      state.timesMs[state.currentIndex] += Math.max(0, now - state.questionEnteredAt);
    }
    state.questionEnteredAt = now;
  }

  function generatePracticeItem(diff, cat, optCount) {
    if (isExtremeCategory(cat)) {
      return window.ExtremeEngine.generateExtremeQuestion(cat, optCount);
    }
    if (isCfitCategory(cat)) {
      var cDiff = diff === '4' ? 3 : diff;
      return window.CfitEngine.generatePracticeCfit(cat, cDiff);
    }
    if (diff === '4') {
      if (cat === 'all') {
        return window.ExtremeEngine.generateExtremeQuestion(null, optCount);
      }
      return window.MatrixEngine.generatePracticeQuestion(3, cat, optCount);
    }
    return window.MatrixEngine.generatePracticeQuestion(diff, cat, optCount);
  }

  function setupBlockState(questions, durationSec) {
    var n = questions.length;
    state.questions = questions;
    state.currentIndex = 0;
    state.answers = new Array(n).fill(null);
    state.flags = new Array(n).fill(false);
    state.timesMs = new Array(n).fill(0);
    state.hintsUsed = new Array(n).fill(false);
    state.totalDurationSec = durationSec;
    state.remainingSec = durationSec;
    state.questionEnteredAt = Date.now();
  }

  function showCfitSubtestIntro() {
    stopTimer();
    var block = state.cfitBlocks[state.cfitBlockIdx];
    el('subtest-intro-badge').textContent = 'Podtest ' + (state.cfitBlockIdx + 1) + ' z ' + state.cfitBlocks.length;
    el('subtest-intro-title').textContent = block.title;
    el('subtest-intro-meta').innerHTML =
      '<span class="pill">' + block.questions.length + ' zadań</span>' +
      '<span class="pill">Limit: ' + formatClock(block.durationSec) + '</span>' +
      '<span class="pill">' + block.optionCount + ' opcji (A–' + LETTERS[block.optionCount - 1] + ')</span>';
    el('subtest-intro-desc').textContent = block.instructions;
    showView('subtest-intro');
  }

  function beginCurrentCfitSubtest() {
    var block = state.cfitBlocks[state.cfitBlockIdx];
    setupBlockState(block.questions, block.durationSec);
    el('last2min-banner').classList.add('hidden');
    el('nav-card').classList.remove('hidden');
    el('btn-flag').classList.remove('hidden');
    el('btn-prev').classList.remove('hidden');
    el('btn-hint').classList.add('hidden');
    el('btn-finish-session').textContent = 'Zakończ całą baterię';
    showView('session');
    renderCurrentQuestion();
    startTimer();
  }

  function buildSprintQuestions(tier, optCount) {
    if (tier === 'speed_mix') {
      return [
        window.CfitEngine.generateSeries(3),
        window.CfitEngine.generateSeries(3),
        window.CfitEngine.generateSeries(3),
        window.CfitEngine.generateSeries(3),
        window.CfitEngine.generateClassification(3),
        window.CfitEngine.generateClassification(3),
        window.CfitEngine.generateClassification(3),
        window.CfitEngine.generateClassification(3),
        window.CfitEngine.generateCfitMatrix(3),
        window.CfitEngine.generateCfitMatrix(3),
        window.CfitEngine.generateCfitMatrix(3),
        window.CfitEngine.generateCfitMatrix(3),
        window.CfitEngine.generateConditions(3),
        window.CfitEngine.generateConditions(3),
        window.CfitEngine.generateConditions(3),
        window.CfitEngine.generateConditions(3)
      ];
    }
    if (tier === 'mensa') {
      var list = [];
      var mCats = ['rotation_progression', 'latin_square_distribution', 'boolean_overlay', 'dual_axis_combination', 'clock_hands_dual', 'composite_mensa', 'grid_movement', 'count_arithmetic'];
      for (var i = 0; i < 2; i++) {
        list.push(window.MatrixEngine.generateQuestion(mCats[i % mCats.length], 2, optCount));
      }
      for (var j = 0; j < 6; j++) {
        list.push(window.MatrixEngine.generateQuestion(mCats[(j + 2) % mCats.length], 3, optCount));
      }
      var extPool = ['extreme_rot_xor', 'extreme_mirror_xor', 'extreme_dual_rot_merge', 'extreme_3state_overlay', 'extreme_2d_xor_dual', 'extreme_conditional', 'extreme_4channel_q36'];
      var extOffset = Math.floor(Math.random() * extPool.length);
      for (var k = 0; k < 4; k++) {
        list.push(window.ExtremeEngine.generateExtremeQuestion(extPool[(extOffset + k * 2) % extPool.length], optCount));
      }
      return list;
    }
    return window.MatrixEngine.generateSprintSet(optCount);
  }

  function startSession(mode, preset) {
    stopTimer();
    state.finished = false;
    state.elapsedSec = 0;
    state.cfitBlocks = [];
    state.cfitBlockIdx = 0;
    state.cfitArchive = [];

    if (mode === 'exam' && preset === 'cfit') {
      state.mode = 'cfit_battery';
      state.presetName = 'cfit';
      state.cfitBlocks = window.CfitEngine.generateCfitBattery();
      showCfitSubtestIntro();
      return;
    }

    state.mode = mode;
    state.presetName = preset || '';
    state.practiceOptCount = Number(el('practice-opts').value) || 6;

    if (mode === 'practice') {
      var diff = el('practice-diff').value;
      var cat = el('practice-cat').value;
      setupBlockState([generatePracticeItem(diff, cat, state.practiceOptCount)], 0);
    } else if (mode === 'sprint') {
      var sprintTier = el('sprint-tier').value;
      var sprintOpts = Number(el('sprint-opts').value) || 8;
      var sprintDur = sprintTier === 'speed_mix' ? (6 * 60) : (8 * 60);
      state.presetName = sprintTier;
      setupBlockState(buildSprintQuestions(sprintTier, sprintOpts), sprintDur);
    } else if (preset === 'rot_merge') {
      setupBlockState(window.ExtremeEngine.generateRotMergeDrillSet(8), 12 * 60);
    } else if (preset === 'extreme') {
      setupBlockState(window.ExtremeEngine.generateExtremeChallengeSet(8), 15 * 60);
    } else {
      var examOpts = preset === 'norway' ? 6 : 8;
      var examDur = (preset === 'norway' ? 25 : 40) * 60;
      var set = window.MatrixEngine.generateExamSet(preset, examOpts);
      var extPool = window.ExtremeEngine.CATEGORIES.map(function (c) { return c.id; });
      for (var ti = 0; ti < 3; ti++) {
        var chosenExt = extPool[(ti * 3 + Math.floor(Math.random() * extPool.length)) % extPool.length];
        set[set.length - 3 + ti] = window.ExtremeEngine.generateExtremeQuestion(chosenExt, examOpts);
      }
      setupBlockState(set, examDur);
    }

    el('last2min-banner').classList.add('hidden');
    el('nav-card').classList.toggle('hidden', mode === 'practice');
    el('btn-flag').classList.toggle('hidden', mode === 'practice');
    el('btn-prev').classList.toggle('hidden', mode === 'practice');
    el('btn-hint').classList.toggle('hidden', mode !== 'practice');
    el('btn-finish-session').textContent = 'Zakończ sesję';

    showView('session');
    renderCurrentQuestion();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    updateTimerDisplay();
    state.timerId = setInterval(function () {
      if (state.finished) return;
      state.elapsedSec += 1;
      if (state.mode !== 'practice') {
        state.remainingSec -= 1;
        var warnThreshold = state.mode === 'cfit_battery' ? 30 : 120;
        if (state.remainingSec <= warnThreshold && state.remainingSec > 0) {
          el('last2min-banner').classList.remove('hidden');
        }
        if (state.remainingSec <= 0) {
          state.remainingSec = 0;
          updateTimerDisplay();
          if (state.mode === 'cfit_battery') {
            completeCurrentCfitBlock(false);
          } else {
            finishSession();
          }
          return;
        }
      }
      updateTimerDisplay();
    }, 1000);
  }

  function updateTimerDisplay() {
    var itemElapsed = Math.floor((state.timesMs[state.currentIndex] + (Date.now() - state.questionEnteredAt)) / 1000);
    el('meta-item-timer').textContent = 'Czas zadania: ' + itemElapsed + 's';

    var mainEl = el('meta-main-timer');
    mainEl.classList.remove('timer-warn', 'timer-crit');
    if (state.mode === 'practice') {
      mainEl.textContent = 'Sesja: ' + formatClock(state.elapsedSec);
    } else {
      mainEl.textContent = 'Pozostało: ' + formatClock(state.remainingSec);
      var critT = state.mode === 'cfit_battery' ? 15 : 60;
      var warnT = state.mode === 'cfit_battery' ? 35 : 120;
      if (state.remainingSec <= critT) mainEl.classList.add('timer-crit');
      else if (state.remainingSec <= warnT) mainEl.classList.add('timer-warn');
    }
  }

  function renderStimulus(q) {
    var wg = el('workspace-grid');
    var stimCard = el('stimulus-card');
    var container = el('stimulus-container');
    var titleEl = el('stimulus-title');
    var subEl = el('stimulus-subtitle');

    wg.classList.remove('single-pane', 'series-layout');
    stimCard.classList.remove('hidden');

    if (q.format === 'series') {
      wg.classList.add('series-layout');
      titleEl.textContent = 'Ciąg logiczny (Serie)';
      subEl.textContent = 'Wskaż 4. brakujący element ciągu';
      var sHtml = '<div class="series-strip">';
      for (var i = 0; i < q.frames.length; i++) {
        sHtml += '<div class="matrix-cell">' + q.frames[i] + '</div>';
      }
      sHtml += '<div class="matrix-cell missing">?</div></div>';
      container.innerHTML = sHtml;
    } else if (q.format === 'classification') {
      wg.classList.add('single-pane');
      titleEl.textContent = 'Klasyfikacja (Odd-One-Out)';
      subEl.textContent = '4 rysunki łączy wspólna reguła, 1 nie pasuje';
      container.innerHTML = '<div class="classification-banner">' + q.prompt + '</div>';
    } else if (q.format === 'conditions') {
      titleEl.textContent = 'Wzór topologiczny';
      subEl.textContent = 'Znajdź układ pozwalający postawić kropkę tak samo';
      container.innerHTML = '<div class="conditions-ref-box"><div class="matrix-cell">' + q.referenceSvg + '</div></div>';
    } else if (q.format === 'matrix2x2') {
      titleEl.textContent = 'Matryca 2×2';
      subEl.textContent = 'Uzupełnij pole „?”';
      var m2 = '<div class="matrix-box grid-2x2">';
      for (var k = 0; k < 3; k++) m2 += '<div class="matrix-cell">' + q.cells[k] + '</div>';
      m2 += '<div class="matrix-cell missing">?</div></div>';
      container.innerHTML = m2;
    } else {
      titleEl.textContent = 'Matryca 3×3';
      subEl.textContent = 'Uzupełnij pole „?”';
      var m3 = '<div class="matrix-box">';
      for (var j = 0; j < 8; j++) m3 += '<div class="matrix-cell">' + q.cells[j] + '</div>';
      m3 += '<div class="matrix-cell missing">?</div></div>';
      container.innerHTML = m3;
    }
  }

  function renderCurrentQuestion() {
    var q = state.questions[state.currentIndex];
    var idx = state.currentIndex;
    var optCount = q.options.length;

    var sprintLabel = state.presetName === 'speed_mix'
      ? 'Sprint Turbo CFIT (16/06)'
      : state.presetName === 'mensa'
      ? 'Sprint Mensa Hard (12/08)'
      : 'Sprint Klasyczny (12/08)';

    var modeLabel = state.mode === 'practice'
      ? 'Tryb Nauki'
      : state.mode === 'sprint'
      ? sprintLabel
      : state.mode === 'cfit_battery'
      ? state.cfitBlocks[state.cfitBlockIdx].title
      : state.presetName === 'rot_merge'
      ? 'Obroty + Łączenie / XOR (10/12)'
      : state.presetName === 'extreme'
      ? 'Wyzwanie TOP 25% — EXTREME HARD (12/15)'
      : (state.presetName === 'norway' ? 'Mensa Nordic Style (35/25)' : 'Symulacja Raven (36/40)');

    el('meta-mode').textContent = modeLabel;
    el('meta-progress').textContent = state.mode === 'practice'
      ? 'Zadanie #' + (idx + 1)
      : 'Zadanie ' + (idx + 1) + ' / ' + state.questions.length;
    el('meta-diff').textContent = q.difficulty === 4 ? 'Poziom 4 (EXTREME)' : ('Poziom ' + q.difficulty);

    var catEl = el('meta-cat');
    if (state.mode === 'practice') {
      catEl.textContent = q.categoryLabel;
      catEl.classList.remove('hidden');
    } else {
      catEl.classList.add('hidden');
    }

    renderStimulus(q);

    el('options-title').textContent = 'Wybierz opcję (A–' + LETTERS[optCount - 1] + ')';
    var optGrid = el('options-grid');
    optGrid.className = 'options-grid' + (optCount === 6 ? ' cols-3' : (optCount === 5 ? ' cols-5' : ''));
    optGrid.innerHTML = '';

    var chosen = state.answers[idx];
    var showFeedback = state.mode === 'practice' && chosen !== null;

    for (var o = 0; o < optCount; o++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      if (chosen === o) btn.classList.add('selected');
      if (showFeedback) {
        if (o === q.correctIndex) btn.classList.add('correct');
        else if (chosen === o && chosen !== q.correctIndex) btn.classList.add('wrong');
        btn.disabled = true;
      }
      btn.innerHTML = '<span class="option-letter">' + LETTERS[o] + '</span>' + q.options[o];
      (function (optIndex) {
        btn.addEventListener('click', function () {
          selectOption(optIndex);
        });
      })(o);
      optGrid.appendChild(btn);
    }

    var hintEl = el('hint-box');
    if (state.hintsUsed[idx]) {
      hintEl.textContent = 'Podpowiedź: ' + q.hint;
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
    }

    var fbEl = el('feedback-box');
    if (showFeedback) {
      var isOk = chosen === q.correctIndex;
      var extraSvg = q.solvedOptionSvg
        ? '<div class="review-mini-row"><div class="mini-tile" title="Punkt spełniający warunek">' + q.solvedOptionSvg + '</div><span class="muted" style="font-size:0.84rem;">Zielona kropka wskazuje obszar spełniający warunek wzoru.</span></div>'
        : '';
      fbEl.className = 'feedback-box ' + (isOk ? 'ok' : 'bad');
      fbEl.innerHTML = '<strong>' + (isOk ? 'Dobrze!' : 'Błąd — poprawna odpowiedź to ' + LETTERS[q.correctIndex] + '.') +
        '</strong><br />' + q.explanation + extraSvg;
    } else {
      fbEl.className = 'feedback-box hidden';
      fbEl.innerHTML = '';
    }

    if (state.mode !== 'practice') {
      el('btn-flag').textContent = state.flags[idx] ? 'Oznaczono (F)' : 'Flaga (F)';
    }

    el('btn-prev').disabled = idx === 0;
    if (state.mode === 'practice') {
      el('btn-next').textContent = 'Kolejne zadanie →';
    } else if (idx === state.questions.length - 1) {
      if (state.mode === 'cfit_battery' && state.cfitBlockIdx < state.cfitBlocks.length - 1) {
        el('btn-next').textContent = 'Zamknij część i przejdź dalej →';
      } else {
        el('btn-next').textContent = 'Zakończ i sprawdź';
      }
    } else {
      el('btn-next').textContent = 'Następne →';
    }

    renderNavigator();
  }

  function renderNavigator() {
    if (state.mode === 'practice') return;
    var strip = el('nav-strip');
    strip.innerHTML = '';
    for (var i = 0; i < state.questions.length; i++) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'nav-dot';
      if (state.answers[i] !== null) d.classList.add('answered');
      if (state.flags[i]) d.classList.add('flagged');
      if (i === state.currentIndex) d.classList.add('current');
      d.textContent = String(i + 1);
      (function (targetIdx) {
        d.addEventListener('click', function () {
          goToQuestion(targetIdx);
        });
      })(i);
      strip.appendChild(d);
    }
  }

  function selectOption(optIndex) {
    if (state.finished) return;
    var q = state.questions[state.currentIndex];
    if (optIndex < 0 || optIndex >= q.options.length) return;
    if (state.mode === 'practice' && state.answers[state.currentIndex] !== null) {
      return;
    }
    recordCurrentQuestionTime();
    state.answers[state.currentIndex] = optIndex;
    renderCurrentQuestion();
  }

  function goToQuestion(targetIdx) {
    if (targetIdx < 0 || targetIdx >= state.questions.length) return;
    recordCurrentQuestionTime();
    state.currentIndex = targetIdx;
    renderCurrentQuestion();
  }

  function archiveCurrentBlock() {
    var count = state.questions.length;
    if (state.mode === 'practice' && count > 1 && state.answers[count - 1] === null) {
      count -= 1;
    }
    for (var i = 0; i < count; i++) {
      state.cfitArchive.push({
        question: state.questions[i],
        answer: state.answers[i],
        timeMs: state.timesMs[i]
      });
    }
  }

  function completeCurrentCfitBlock(forceAbort) {
    recordCurrentQuestionTime();
    stopTimer();
    archiveCurrentBlock();

    if (!forceAbort && state.cfitBlockIdx < state.cfitBlocks.length - 1) {
      state.cfitBlockIdx += 1;
      showCfitSubtestIntro();
      return;
    }
    finishSession(true);
  }

  function nextAction() {
    if (state.mode === 'practice') {
      recordCurrentQuestionTime();
      var diff = el('practice-diff').value;
      var cat = el('practice-cat').value;
      state.practiceOptCount = Number(el('practice-opts').value) || 6;
      state.questions.push(generatePracticeItem(diff, cat, state.practiceOptCount));
      state.answers.push(null);
      state.flags.push(false);
      state.timesMs.push(0);
      state.hintsUsed.push(false);
      state.currentIndex = state.questions.length - 1;
      renderCurrentQuestion();
      return;
    }

    if (state.currentIndex < state.questions.length - 1) {
      goToQuestion(state.currentIndex + 1);
    } else if (state.mode === 'cfit_battery') {
      completeCurrentCfitBlock(false);
    } else {
      finishSession(false);
    }
  }

  function finishSession(fromCfitArchive) {
    if (state.finished) return;
    if (!fromCfitArchive) {
      recordCurrentQuestionTime();
      archiveCurrentBlock();
    }
    state.finished = true;
    stopTimer();

    var entries = state.cfitArchive;
    var count = entries.length;
    var correctCount = 0;
    var totalTimeMs = 0;
    var catStats = {};

    for (var i = 0; i < count; i++) {
      var q = entries[i].question;
      var ans = entries[i].answer;
      var isRight = ans === q.correctIndex;
      if (isRight) correctCount += 1;
      var tMs = entries[i].timeMs;
      totalTimeMs += tMs;

      if (!catStats[q.category]) {
        catStats[q.category] = {
          id: q.category,
          label: q.categoryLabel,
          total: 0,
          correct: 0,
          timeMs: 0
        };
      }
      catStats[q.category].total += 1;
      if (isRight) catStats[q.category].correct += 1;
      catStats[q.category].timeMs += tMs;
    }

    var pct = count ? Math.round((correctCount / count) * 100) : 0;
    var avgSec = count ? (totalTimeMs / 1000 / count).toFixed(1) : '0.0';

    var catList = Object.keys(catStats).map(function (k) {
      var c = catStats[k];
      c.pct = Math.round((c.correct / c.total) * 100);
      c.avgSec = (c.timeMs / 1000 / c.total).toFixed(1);
      return c;
    });
    catList.sort(function (a, b) {
      if (a.pct !== b.pct) return a.pct - b.pct;
      return Number(b.avgSec) - Number(a.avgSec);
    });

    var weakest = catList.filter(function (c) { return c.pct < 100; }).slice(0, 2);
    var weakestLabel = weakest.map(function (w) { return w.label + ' (' + w.pct + '%)'; }).join(', ') || 'Brak (100%)';

    var sprintLabel = state.presetName === 'speed_mix'
      ? 'Sprint Turbo CFIT (16/06)'
      : state.presetName === 'mensa'
      ? 'Sprint Mensa Hard (12/08)'
      : 'Sprint Klasyczny (12/08)';

    var modeLabel = state.mode === 'practice'
      ? 'Tryb Nauki'
      : state.mode === 'sprint'
      ? sprintLabel
      : state.mode === 'cfit_battery'
      ? 'Bateria Cattell CFIT (4 podtesty)'
      : state.presetName === 'rot_merge'
      ? 'Trening Celowany: Obroty + Łączenie / XOR (10/12)'
      : state.presetName === 'extreme'
      ? 'Wyzwanie TOP 25% — EXTREME HARD (12/15)'
      : (state.presetName === 'norway' ? 'Mensa Nordic Style (35/25)' : 'Raven Classic (36/40)');

    var report = {
      dateIso: new Date().toISOString(),
      dateLabel: new Date().toLocaleString('pl-PL'),
      mode: state.mode,
      modeLabel: modeLabel,
      correct: correctCount,
      total: count,
      pct: pct,
      avgSec: avgSec,
      totalElapsedSec: state.elapsedSec,
      weakestLabel: weakestLabel,
      categories: catList,
      items: []
    };

    for (var j = 0; j < count; j++) {
      var qj = entries[j].question;
      var ansj = entries[j].answer;
      report.items.push({
        index: j + 1,
        format: qj.format,
        category: qj.categoryLabel,
        difficulty: qj.difficulty,
        selected: ansj,
        correctIndex: qj.correctIndex,
        isCorrect: ansj === qj.correctIndex,
        timeSec: (entries[j].timeMs / 1000).toFixed(1),
        explanation: qj.explanation,
        referenceSvg: qj.referenceSvg || null,
        solvedOptionSvg: qj.solvedOptionSvg || null,
        options: qj.options
      });
    }

    state.lastReport = report;
    if (count > 0) {
      saveHistoryEntry({
        dateLabel: report.dateLabel,
        modeLabel: report.modeLabel,
        correct: report.correct,
        total: report.total,
        pct: report.pct,
        avgSec: report.avgSec,
        weakestLabel: report.weakestLabel
      });
    }

    renderSummary(report);
    showView('summary');
    if (count > 0 && isAutoExportEnabled()) {
      exportMarkdown(true);
    }
  }

  function isAutoExportEnabled() {
    var cb = el('opt-auto-export');
    return cb ? cb.checked : (window.location.protocol === 'file:');
  }

  function renderSummary(report) {
    el('export-status').textContent = '';
    el('kpi-grid').innerHTML =
      '<div class="kpi"><div class="kpi-label">Wynik</div><div class="kpi-val">' + report.correct + ' / ' + report.total + '</div></div>' +
      '<div class="kpi"><div class="kpi-label">Skuteczność</div><div class="kpi-val">' + report.pct + '%</div></div>' +
      '<div class="kpi"><div class="kpi-label">Śr. czas / zadanie</div><div class="kpi-val">' + report.avgSec + 's</div></div>' +
      '<div class="kpi"><div class="kpi-label">Łączny czas</div><div class="kpi-val">' + formatClock(report.totalElapsedSec) + '</div></div>';

    var barsHtml = '';
    for (var i = 0; i < report.categories.length; i++) {
      var c = report.categories[i];
      var cls = c.pct < 60 ? 'weak' : (c.pct >= 85 ? 'strong' : '');
      barsHtml += '<div class="bar-row">' +
        '<div><strong>' + c.label + '</strong></div>' +
        '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + c.pct + '%"></div></div>' +
        '<div>' + c.correct + '/' + c.total + ' (' + c.pct + '%) • ' + c.avgSec + 's</div>' +
        '</div>';
    }
    el('category-breakdown').innerHTML = barsHtml || '<p class="muted">Brak danych.</p>';
    renderReviewList(report);
  }

  function renderReviewList(report) {
    var errorsOnly = el('filter-errors-only').checked;
    var html = '';
    for (var i = 0; i < report.items.length; i++) {
      var it = report.items[i];
      if (errorsOnly && it.isCorrect) continue;
      var statusBadge = it.isCorrect
        ? '<span style="color:var(--ok);font-weight:700;">✓ Poprawnie</span>'
        : '<span style="color:var(--bad);font-weight:700;">✗ Błąd / brak</span>';
      var chosenStr = it.selected !== null ? LETTERS[it.selected] : 'brak';
      var bestTileSvg = it.solvedOptionSvg || it.options[it.correctIndex];
      html += '<div class="review-item">' +
        '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">' +
        '<div><strong>Zadanie #' + it.index + '</strong> • ' + it.category + ' (Poziom ' + it.difficulty + ')</div>' +
        '<div>' + statusBadge + ' • Wybrano: <strong>' + chosenStr + '</strong> • Poprawna: <strong>' + LETTERS[it.correctIndex] + '</strong> • ' + it.timeSec + 's</div>' +
        '</div>' +
        '<p style="margin:8px 0 0; font-size:0.9rem;">' + it.explanation + '</p>' +
        '<div class="review-mini-row">' +
        (it.referenceSvg ? '<div class="mini-tile" title="Wzór">' + it.referenceSvg + '</div>' : '') +
        '<div class="mini-tile" title="Poprawna odpowiedź" style="border-color:var(--ok);">' + bestTileSvg + '</div>' +
        (it.selected !== null && !it.isCorrect ? '<div class="mini-tile" title="Twój wybór" style="border-color:var(--bad);">' + it.options[it.selected] + '</div>' : '') +
        '</div>' +
        '</div>';
    }
    el('review-list').innerHTML = html || '<p class="muted" style="margin-top:10px;">Brak błędnych zadań w tej sesji!</p>';
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function makeReportTimestamp(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }

  function exportMarkdown(isAuto) {
    var r = state.lastReport;
    if (!r) return;
    var now = new Date();
    var fileTs = makeReportTimestamp(now);
    var filename = 'mensa-raport-' + fileTs + '.md';
    var md = '| ' + r.dateIso.slice(0, 10) + ' | ' + r.modeLabel + ' | ' + r.correct + '/' + r.total + ' (' + r.pct + '%) | ' + r.avgSec + 's | ' + r.weakestLabel + ' | Do uzupełnienia |\n';

    var catRows = '';
    for (var i = 0; i < r.categories.length; i++) {
      var c = r.categories[i];
      catRows += '| ' + c.label + ' | ' + c.correct + '/' + c.total + ' | ' + c.pct + '% | ' + c.avgSec + 's |\n';
    }

    var full = '# Raport Sesji — ' + r.modeLabel + ' (' + r.dateLabel + ')\n\n' +
      '- **Wynik:** ' + r.correct + '/' + r.total + ' (' + r.pct + '%)\n' +
      '- **Średni czas na zadanie:** ' + r.avgSec + 's\n' +
      '- **Łączny czas sesji:** ' + formatClock(r.totalElapsedSec) + '\n' +
      '- **Najsłabsze kategorie:** ' + r.weakestLabel + '\n\n' +
      '## Rozbicie wg kategorii / podtestu\n\n' +
      '| Kategoria | Wynik | Skuteczność | Śr. czas |\n' +
      '| :--- | :---: | :---: | :---: |\n' +
      catRows + '\n' +
      '## Wiersz do tabeli wyników (Markdown)\n\n' + md;

    downloadFile(filename, full, 'text/markdown;charset=utf-8');

    if (isAuto) {
      el('export-status').textContent = 'Raport Markdown pobrany automatycznie (' + filename + ').';
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(function () {
        el('export-status').textContent = 'Skopiowano wiersz tabeli Markdown do schowka i pobrano ' + filename + '.';
      }).catch(function () {
        el('export-status').textContent = 'Pobrano plik ' + filename + '.';
      });
    } else {
      el('export-status').textContent = 'Pobrano plik ' + filename + '.';
    }
  }

  function exportJson() {
    var r = state.lastReport;
    if (!r) return;
    var clean = Object.assign({}, r, {
      items: r.items.map(function (it) {
        return {
          index: it.index,
          category: it.category,
          difficulty: it.difficulty,
          selected: it.selected,
          correctIndex: it.correctIndex,
          isCorrect: it.isCorrect,
          timeSec: it.timeSec
        };
      })
    });
    downloadFile('mensa-raport-' + r.dateIso.slice(0, 10) + '.json', JSON.stringify(clean, null, 2), 'application/json;charset=utf-8');
    el('export-status').textContent = 'Pobrano raport JSON.';
  }

  function syncHomeVisibility() {
    var cat = el('practice-cat').value;
    if (isExtremeCategory(cat)) {
      el('practice-diff').value = '4';
    }
    el('practice-opts-row').classList.toggle('hidden', isCfitCategory(cat));

    var sTier = el('sprint-tier').value;
    var sInfo = el('sprint-info');
    var sBtn = el('start-sprint');
    el('sprint-opts-row').classList.toggle('hidden', sTier === 'speed_mix');
    if (sTier === 'mensa') {
      sInfo.textContent = 'Zero łatwych L1: 2× L2 + 6× L3 + 4× EXTREME L4 (w tym Obroty+XOR).';
      sBtn.textContent = 'Start Sprint (08:00)';
    } else if (sTier === 'speed_mix') {
      sInfo.textContent = 'Ostre tempo 22.5 s/zad.: po 4 trudne zadania (Poziom 3) z każdego z 4 podtestów CFIT.';
      sBtn.textContent = 'Start Turbo CFIT (06:00)';
    } else {
      sInfo.textContent = 'Rozgrzewkowa progresja 3× L1 + 5× L2 + 4× L3 w limicie 8 minut.';
      sBtn.textContent = 'Start Sprint (08:00)';
    }

    var preset = el('exam-preset').value;
    var infoEl = el('exam-preset-info');
    if (preset === 'cfit') {
      infoEl.textContent = 'Część 1: Serie (13/3m) → Część 2: Klasyfikacja (14/4m) → Część 3: Matryce (13/3m) → Część 4: Topologia (10/2:30m).';
    } else if (preset === 'rot_merge') {
      infoEl.textContent = '10 zadań celowanych wyłącznie na najtrudniejsze kombinacje: Obrót+XOR, Odbicie+XOR, Podwójny obrót+łączenie, 3-stanowe (Mod3/SET) oraz 2D XOR.';
    } else if (preset === 'extreme') {
      infoEl.textContent = '12 zadań na poziomie Q28–Q36 (wszystkie 9 kategorii Extreme) w 15 minut, 8 opcji A–H.';
    } else if (preset === 'raven') {
      infoEl.textContent = 'Klasyczne 36 matryc 3×3 (z finałem Extreme Q34–Q36) z 8 opcjami odpowiedzi (A–H) i zegarem 40 minut.';
    } else {
      infoEl.textContent = '35 matryc 3×3 (z finałem Extreme) w ostrym tempie 25 minut z 6 opcjami odpowiedzi (A–F).';
    }
  }

  function bindEvents() {
    el('btn-theme').addEventListener('click', function () {
      var isLight = document.body.classList.contains('theme-light');
      var next = isLight ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });

    el('practice-cat').addEventListener('change', syncHomeVisibility);
    el('sprint-tier').addEventListener('change', syncHomeVisibility);
    el('exam-preset').addEventListener('change', syncHomeVisibility);

    el('start-practice').addEventListener('click', function () { startSession('practice'); });
    el('start-sprint').addEventListener('click', function () { startSession('sprint'); });
    el('start-exam').addEventListener('click', function () { startSession('exam', el('exam-preset').value); });

    el('btn-start-subtest').addEventListener('click', beginCurrentCfitSubtest);
    el('btn-abort-battery').addEventListener('click', function () { completeCurrentCfitBlock(true); });

    el('btn-home').addEventListener('click', function () {
      stopTimer();
      renderHistory();
      showView('home');
    });
    el('btn-summary-home').addEventListener('click', function () {
      renderHistory();
      showView('home');
    });

    el('btn-clear-history').addEventListener('click', function () {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      renderHistory();
    });

    el('btn-prev').addEventListener('click', function () { goToQuestion(state.currentIndex - 1); });
    el('btn-next').addEventListener('click', nextAction);

    el('btn-hint').addEventListener('click', function () {
      state.hintsUsed[state.currentIndex] = true;
      renderCurrentQuestion();
    });

    el('btn-flag').addEventListener('click', function () {
      if (state.mode === 'practice') return;
      state.flags[state.currentIndex] = !state.flags[state.currentIndex];
      renderCurrentQuestion();
    });

    el('btn-finish-session').addEventListener('click', function () {
      if (state.mode === 'cfit_battery') {
        completeCurrentCfitBlock(true);
      } else {
        finishSession(false);
      }
    });

    el('filter-errors-only').addEventListener('change', function () {
      if (state.lastReport) renderReviewList(state.lastReport);
    });
    el('btn-export-md').addEventListener('click', function () { exportMarkdown(false); });
    el('btn-export-json').addEventListener('click', exportJson);

    el('opt-auto-export').addEventListener('change', function () {
      try { localStorage.setItem(AUTO_EXPORT_KEY, el('opt-auto-export').checked ? '1' : '0'); } catch (e) {}
    });

    document.addEventListener('keydown', function (ev) {
      if (el('view-session').classList.contains('hidden') || state.finished) return;
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT')) return;
      var q = state.questions[state.currentIndex];
      var maxOpts = q ? q.options.length : 8;
      var k = ev.key.toUpperCase();
      var letterIdx = LETTERS.indexOf(k);
      if (letterIdx !== -1 && letterIdx < maxOpts) {
        selectOption(letterIdx);
        return;
      }
      if (k >= '1' && k <= String(maxOpts)) {
        selectOption(Number(k) - 1);
        return;
      }
      if (k === 'F' && state.mode !== 'practice') {
        state.flags[state.currentIndex] = !state.flags[state.currentIndex];
        renderCurrentQuestion();
      } else if (k === 'H' && state.mode === 'practice') {
        state.hintsUsed[state.currentIndex] = true;
        renderCurrentQuestion();
      } else if (ev.key === 'ArrowLeft' && state.mode !== 'practice') {
        goToQuestion(state.currentIndex - 1);
      } else if (ev.key === 'ArrowRight' || ev.key === 'Enter') {
        nextAction();
      }
    });
  }

  function init() {
    initCategoriesSelect();
    var defaultAuto = window.location.protocol === 'file:';
    try {
      applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
      var savedAuto = localStorage.getItem(AUTO_EXPORT_KEY);
      el('opt-auto-export').checked = savedAuto !== null ? (savedAuto !== '0') : defaultAuto;
    } catch (e) {
      applyTheme('dark');
      el('opt-auto-export').checked = defaultAuto;
    }
    bindEvents();
    syncHomeVisibility();
    renderHistory();
    showView('home');

    try {
      var params = new URLSearchParams(window.location.search);
      var reqPractice = params.get('practice');
      if (reqPractice) {
        var catSelect = el('practice-cat');
        var found = false;
        for (var i = 0; i < catSelect.options.length; i++) {
          if (catSelect.options[i].value === reqPractice) {
            found = true;
            break;
          }
        }
        if (found) {
          catSelect.value = reqPractice;
          el('practice-diff').value = isExtremeCategory(reqPractice) ? '4' : '3';
          el('practice-opts').value = '8';
          syncHomeVisibility();
          startSession('practice');
        }
      }
    } catch (e) {}
  }

  init();
})();
