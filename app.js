(() => {
  "use strict";

  const STORAGE_MISTAKES = "moitquiz_mistakes_v1";
  const STORAGE_SESSION = "moitquiz_session_v1";
  const STORAGE_THEME = "moitquiz_theme_v1";
  const STORAGE_SEEN = "moitquiz_seen_v1";
  const STORAGE_PREFS = "moitquiz_prefs_v1";

  const el = {
    homeBtn: document.getElementById("homeBtn"),
    searchNavBtn: document.getElementById("searchNavBtn"),
    mistakesNavBtn: document.getElementById("mistakesNavBtn"),
    mistakesCountBadge: document.getElementById("mistakesCountBadge"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeIcon: document.getElementById("themeIcon"),

    loadingView: document.getElementById("loadingView"),
    errorView: document.getElementById("errorView"),
    errorMessage: document.getElementById("errorMessage"),
    retryLoadBtn: document.getElementById("retryLoadBtn"),

    startView: document.getElementById("startView"),
    totalQuestionsInfo: document.getElementById("totalQuestionsInfo"),
    statTotal: document.getElementById("statTotal"),
    statMistakes: document.getElementById("statMistakes"),
    statSession: document.getElementById("statSession"),
    countSelector: document.getElementById("countSelector"),
    shuffleOptionsToggle: document.getElementById("shuffleOptionsToggle"),
    noRepeatToggle: document.getElementById("noRepeatToggle"),
    cycleStatusRow: document.getElementById("cycleStatusRow"),
    cycleStatusText: document.getElementById("cycleStatusText"),
    resetCycleBtn: document.getElementById("resetCycleBtn"),
    cycleProgressBar: document.getElementById("cycleProgressBar"),
    startBtn: document.getElementById("startBtn"),
    startSearchFromHomeBtn: document.getElementById("startSearchFromHomeBtn"),
    resumeBtn: document.getElementById("resumeBtn"),
    startMistakesFromHomeBtn: document.getElementById("startMistakesFromHomeBtn"),

    quizView: document.getElementById("quizView"),
    modeTag: document.getElementById("modeTag"),
    progressText: document.getElementById("progressText"),
    liveCorrect: document.getElementById("liveCorrect"),
    liveWrong: document.getElementById("liveWrong"),
    progressBar: document.getElementById("progressBar"),
    questionIdLabel: document.getElementById("questionIdLabel"),
    questionText: document.getElementById("questionText"),
    questionDiagram: document.getElementById("questionDiagram"),
    optionsList: document.getElementById("optionsList"),
    feedbackBar: document.getElementById("feedbackBar"),
    feedbackIcon: document.getElementById("feedbackIcon"),
    feedbackText: document.getElementById("feedbackText"),
    finishEarlyBtn: document.getElementById("finishEarlyBtn"),
    nextBtn: document.getElementById("nextBtn"),

    resultsView: document.getElementById("resultsView"),
    resultsEyebrow: document.getElementById("resultsEyebrow"),
    resultsTitle: document.getElementById("resultsTitle"),
    resultsSubtitle: document.getElementById("resultsSubtitle"),
    resCorrect: document.getElementById("resCorrect"),
    resWrong: document.getElementById("resWrong"),
    resPercent: document.getElementById("resPercent"),
    reviewMistakesAfterBtn: document.getElementById("reviewMistakesAfterBtn"),
    restartBtn: document.getElementById("restartBtn"),
    backHomeFromResultsBtn: document.getElementById("backHomeFromResultsBtn"),
    sessionMistakesBlock: document.getElementById("sessionMistakesBlock"),
    sessionMistakesList: document.getElementById("sessionMistakesList"),

    mistakesView: document.getElementById("mistakesView"),
    mistakesSubtitle: document.getElementById("mistakesSubtitle"),
    practiceMistakesBtn: document.getElementById("practiceMistakesBtn"),
    clearMistakesBtn: document.getElementById("clearMistakesBtn"),
    clearConfirmBar: document.getElementById("clearConfirmBar"),
    confirmClearYes: document.getElementById("confirmClearYes"),
    confirmClearNo: document.getElementById("confirmClearNo"),
    mistakesEmpty: document.getElementById("mistakesEmpty"),
    goStartFromEmptyBtn: document.getElementById("goStartFromEmptyBtn"),
    mistakesList: document.getElementById("mistakesList"),
    backHomeFromMistakesBtn: document.getElementById("backHomeFromMistakesBtn"),
    mistakesFooterInfo: document.getElementById("mistakesFooterInfo"),

    searchView: document.getElementById("searchView"),
    backHomeFromSearchBtn: document.getElementById("backHomeFromSearchBtn"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    searchCountText: document.getElementById("searchCountText"),
    searchShowAllOptsToggle: document.getElementById("searchShowAllOptsToggle"),
    searchEmpty: document.getElementById("searchEmpty"),
    searchResults: document.getElementById("searchResults"),
    searchMoreWrap: document.getElementById("searchMoreWrap"),
    searchMoreBtn: document.getElementById("searchMoreBtn"),
  };

  let allQuestions = [];
  let questionsById = new Map();
  let searchIndex = [];
  let searchMatches = [];
  let searchLimit = 40;
  let searchShowAllOpts = false;
  let selectedCount = 0; // 0 = all
  let mistakesMap = new Map(); // id -> { id, lastWrongText, wrongCount, updatedAt }
  let seenIds = new Set(); // answered question IDs in the current no-repeat cycle
  let activeSession = null;
  let currentView = "loading";

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    }
    updateThemeIcon();
  }

  function isDarkActive() {
    const explicit = document.documentElement.getAttribute("data-theme");
    if (explicit) return explicit === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function updateThemeIcon() {
    el.themeIcon.textContent = isDarkActive() ? "☀️" : "🌙";
  }

  function toggleTheme() {
    const next = isDarkActive() ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_THEME, next);
    } catch {
      // ignore
    }
    updateThemeIcon();
  }

  function loadMistakes() {
    const raw = safeReadJSON(STORAGE_MISTAKES, []);
    mistakesMap = new Map();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (item && questionsById.has(item.id)) {
          mistakesMap.set(item.id, item);
        }
      }
    }
    updateMistakeBadges();
  }

  function saveMistakes() {
    safeWriteJSON(STORAGE_MISTAKES, Array.from(mistakesMap.values()));
    updateMistakeBadges();
  }

  function updateMistakeBadges() {
    const count = mistakesMap.size;
    el.mistakesCountBadge.textContent = String(count);
    el.statMistakes.textContent = String(count);
    el.startMistakesFromHomeBtn.classList.toggle("hidden", count === 0);
    el.startMistakesFromHomeBtn.textContent = `Работа над ошибками (${count})`;
  }

  function loadSeen() {
    const raw = safeReadJSON(STORAGE_SEEN, []);
    seenIds = new Set();
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (questionsById.has(id)) {
          seenIds.add(id);
        }
      }
    }
  }

  function saveSeen() {
    safeWriteJSON(STORAGE_SEEN, Array.from(seenIds));
  }

  function loadPrefs() {
    const prefs = safeReadJSON(STORAGE_PREFS, null);
    if (!prefs || typeof prefs !== "object") return;
    if (typeof prefs.shuffleOptions === "boolean") {
      el.shuffleOptionsToggle.checked = prefs.shuffleOptions;
    }
    if (typeof prefs.noRepeat === "boolean") {
      el.noRepeatToggle.checked = prefs.noRepeat;
    }
    if (typeof prefs.selectedCount === "number" && [0, 25, 50, 100].includes(prefs.selectedCount)) {
      selectedCount = prefs.selectedCount;
      el.countSelector.querySelectorAll(".seg-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.count) === selectedCount);
      });
    }
  }

  function savePrefs() {
    safeWriteJSON(STORAGE_PREFS, {
      shuffleOptions: el.shuffleOptionsToggle.checked,
      noRepeat: el.noRepeatToggle.checked,
      selectedCount,
    });
  }

  function updateCycleUI() {
    const total = allQuestions.length;
    const seen = seenIds.size;
    const remaining = Math.max(0, total - seen);
    const pct = total > 0 ? Math.round((seen / total) * 100) : 0;
    const enabled = el.noRepeatToggle.checked;

    el.cycleStatusRow.classList.toggle("disabled", !enabled);
    el.cycleProgressBar.style.width = `${pct}%`;
    el.resetCycleBtn.classList.toggle("hidden", seen === 0);

    if (seen >= total && total > 0) {
      el.cycleStatusText.textContent = `Цикл завершён: ${seen} из ${total}. Следующий запуск начнёт новый круг.`;
    } else {
      el.cycleStatusText.textContent = `Пройдено без повторов: ${seen} из ${total} (осталось ${remaining})`;
    }
  }

  function loadSession() {
    const s = safeReadJSON(STORAGE_SESSION, null);
    if (
      s &&
      Array.isArray(s.items) &&
      s.items.length > 0 &&
      typeof s.index === "number" &&
      s.index >= 0 &&
      s.index < s.items.length
    ) {
      activeSession = s;
    } else {
      activeSession = null;
    }
  }

  function saveSession() {
    if (activeSession) {
      safeWriteJSON(STORAGE_SESSION, activeSession);
    } else {
      try {
        localStorage.removeItem(STORAGE_SESSION);
      } catch {
        // ignore
      }
    }
  }

  function showView(name) {
    currentView = name;
    el.loadingView.classList.toggle("hidden", name !== "loading");
    el.errorView.classList.toggle("hidden", name !== "error");
    el.startView.classList.toggle("hidden", name !== "start");
    el.quizView.classList.toggle("hidden", name !== "quiz");
    el.resultsView.classList.toggle("hidden", name !== "results");
    el.mistakesView.classList.toggle("hidden", name !== "mistakes");
    el.searchView.classList.toggle("hidden", name !== "search");
    el.clearConfirmBar.classList.add("hidden");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderStartView() {
    el.statTotal.textContent = String(allQuestions.length);
    el.totalQuestionsInfo.textContent = `В базе ${allQuestions.length} вопросов. При нажатии «Начать» порядок перемешивается.`;
    updateMistakeBadges();
    updateCycleUI();

    if (activeSession) {
      const done = activeSession.correct + activeSession.wrong;
      el.statSession.textContent = `${done}/${activeSession.items.length}`;
      el.resumeBtn.classList.remove("hidden");
      el.resumeBtn.textContent = `Продолжить (${done} из ${activeSession.items.length})`;
    } else {
      el.statSession.textContent = "Нет";
      el.resumeBtn.classList.add("hidden");
    }

    showView("start");
  }

  function buildSessionItems(questionList, shuffleOptions) {
    return shuffle(questionList).map((q) => {
      const indices = q.options.map((_, idx) => idx);
      return {
        id: q.id,
        optionOrder: shuffleOptions ? shuffle(indices) : indices,
      };
    });
  }

  function startQuiz(mode) {
    const shuffleOptions = el.shuffleOptionsToggle.checked;
    let pool = [];
    if (mode === "mistakes") {
      pool = Array.from(mistakesMap.keys())
        .map((id) => questionsById.get(id))
        .filter(Boolean);
      if (pool.length === 0) {
        renderMistakesView();
        return;
      }
    } else {
      const noRepeat = el.noRepeatToggle.checked;
      let candidates = allQuestions;
      if (noRepeat) {
        let unseen = allQuestions.filter((q) => !seenIds.has(q.id));
        if (unseen.length === 0) {
          seenIds.clear();
          saveSeen();
          unseen = allQuestions;
        }
        candidates = unseen;
      }
      pool = shuffle(candidates);
      if (selectedCount > 0 && selectedCount < pool.length) {
        pool = pool.slice(0, selectedCount);
      }
    }

    activeSession = {
      mode,
      items: buildSessionItems(pool, shuffleOptions),
      index: 0,
      answered: false,
      selectedOptionIdx: null,
      correct: 0,
      wrong: 0,
      sessionMistakes: [], // { id, wrongText }
    };
    saveSession();
    renderCurrentQuestion();
  }

  const VENN_SVGS = {
    union: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <circle cx="95" cy="60" r="46" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <circle cx="165" cy="60" r="46" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <circle cx="95" cy="60" r="46" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="68" y="65" font-size="18" font-weight="600" fill="#0f172a">A</text>
      <text x="180" y="65" font-size="18" font-weight="600" fill="#0f172a">B</text>
    </svg>`,
    intersection: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <defs>
        <clipPath id="clipA_int"><circle cx="95" cy="60" r="46"/></clipPath>
      </defs>
      <circle cx="95" cy="60" r="46" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <circle cx="165" cy="60" r="46" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <circle cx="165" cy="60" r="46" fill="#cbd5e1" clip-path="url(#clipA_int)"/>
      <circle cx="95" cy="60" r="46" fill="none" stroke="#0f172a" stroke-width="2"/>
      <circle cx="165" cy="60" r="46" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="68" y="65" font-size="18" font-weight="600" fill="#0f172a">A</text>
      <text x="180" y="65" font-size="18" font-weight="600" fill="#0f172a">B</text>
    </svg>`,
    diff_ab: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <defs>
        <mask id="maskDiffAB">
          <rect width="260" height="120" fill="white"/>
          <circle cx="165" cy="60" r="46" fill="black"/>
        </mask>
      </defs>
      <circle cx="95" cy="60" r="46" fill="#cbd5e1" mask="url(#maskDiffAB)"/>
      <circle cx="95" cy="60" r="46" fill="none" stroke="#0f172a" stroke-width="2"/>
      <circle cx="165" cy="60" r="46" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="68" y="65" font-size="18" font-weight="600" fill="#0f172a">A</text>
      <text x="180" y="65" font-size="18" font-weight="600" fill="#0f172a">B</text>
    </svg>`,
    complement_a: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <rect x="20" y="10" width="220" height="100" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <circle cx="130" cy="60" r="38" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <text x="124" y="66" font-size="18" font-weight="600" fill="#0f172a">A</text>
    </svg>`,
    diff_ab_box: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <defs>
        <pattern id="hatchAB" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0f172a" stroke-width="2"/>
        </pattern>
        <mask id="maskDiffBox">
          <rect width="260" height="120" fill="white"/>
          <circle cx="160" cy="60" r="40" fill="black"/>
        </mask>
      </defs>
      <rect x="18" y="10" width="224" height="100" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <circle cx="100" cy="60" r="40" fill="url(#hatchAB)" mask="url(#maskDiffBox)"/>
      <circle cx="100" cy="60" r="40" fill="none" stroke="#0f172a" stroke-width="2"/>
      <circle cx="160" cy="60" r="40" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="74" y="66" font-size="18" font-weight="600" fill="#0f172a">A</text>
      <text x="174" y="66" font-size="18" font-weight="600" fill="#0f172a">B</text>
    </svg>`,
    intersection_box: `<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Диаграмма Венна">
      <defs>
        <clipPath id="clipBoxInt"><circle cx="100" cy="60" r="40"/></clipPath>
      </defs>
      <rect x="18" y="10" width="224" height="100" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <circle cx="160" cy="60" r="40" fill="#cbd5e1" clip-path="url(#clipBoxInt)"/>
      <circle cx="100" cy="60" r="40" fill="none" stroke="#0f172a" stroke-width="2"/>
      <circle cx="160" cy="60" r="40" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="74" y="66" font-size="18" font-weight="600" fill="#0f172a">A</text>
      <text x="174" y="66" font-size="18" font-weight="600" fill="#0f172a">B</text>
    </svg>`,
  };

  function renderCurrentQuestion() {
    if (!activeSession || activeSession.index >= activeSession.items.length) {
      finishQuiz();
      return;
    }

    const entry = activeSession.items[activeSession.index];
    const q = questionsById.get(entry.id);
    if (!q) {
      activeSession.index++;
      renderCurrentQuestion();
      return;
    }

    const total = activeSession.items.length;
    const num = activeSession.index + 1;
    const answeredCount = activeSession.correct + activeSession.wrong;

    el.modeTag.textContent =
      activeSession.mode === "mistakes" ? "Работа над ошибками" : "Основной тест";
    el.modeTag.classList.toggle("mistakes-mode", activeSession.mode === "mistakes");
    el.progressText.textContent = `Вопрос ${num} из ${total}`;
    el.liveCorrect.textContent = String(activeSession.correct);
    el.liveWrong.textContent = String(activeSession.wrong);
    el.progressBar.style.width = `${Math.round((answeredCount / total) * 100)}%`;

    el.questionIdLabel.textContent = `Вопрос #${q.id}`;
    el.questionText.textContent = q.question;

    if (q.diagram && VENN_SVGS[q.diagram]) {
      el.questionDiagram.innerHTML = VENN_SVGS[q.diagram];
      el.questionDiagram.classList.remove("hidden");
    } else {
      el.questionDiagram.innerHTML = "";
      el.questionDiagram.classList.add("hidden");
    }

    el.optionsList.innerHTML = "";
    const wasAnswered = activeSession.answered;
    const chosenOrigIdx = activeSession.selectedOptionIdx;

    entry.optionOrder.forEach((origIdx, displayIdx) => {
      const opt = q.options[origIdx];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.origIdx = String(origIdx);

      const key = document.createElement("span");
      key.className = "option-key";
      key.textContent = String(displayIdx + 1);

      const txt = document.createElement("span");
      txt.className = "option-text";
      txt.textContent = opt.text;

      const state = document.createElement("span");
      state.className = "option-state";

      if (wasAnswered) {
        btn.disabled = true;
        if (opt.isCorrect) {
          btn.classList.add("correct");
          state.textContent = "✓";
        } else if (origIdx === chosenOrigIdx) {
          btn.classList.add("wrong");
          state.textContent = "✕";
        } else {
          btn.classList.add("dimmed");
        }
      } else {
        btn.addEventListener("click", () => selectOption(origIdx));
      }

      btn.appendChild(key);
      btn.appendChild(txt);
      btn.appendChild(state);
      el.optionsList.appendChild(btn);
    });

    if (wasAnswered) {
      const chosenOpt = q.options[chosenOrigIdx];
      const isRight = Boolean(chosenOpt && chosenOpt.isCorrect);
      showFeedback(isRight, activeSession.mode === "mistakes");
      el.nextBtn.disabled = false;
      el.nextBtn.textContent = num === total ? "Показать результат" : "Далее →";
    } else {
      el.feedbackBar.className = "feedback-bar hidden";
      el.nextBtn.disabled = true;
      el.nextBtn.textContent = num === total ? "Показать результат" : "Далее →";
    }

    showView("quiz");
  }

  function showFeedback(isCorrect, isMistakesMode) {
    el.feedbackBar.classList.remove("hidden", "correct", "wrong");
    if (isCorrect) {
      el.feedbackBar.classList.add("correct");
      el.feedbackIcon.textContent = "✓";
      el.feedbackText.textContent = isMistakesMode
        ? "Верно! Вопрос убран из списка «Работа над ошибками»."
        : "Верно!";
    } else {
      el.feedbackBar.classList.add("wrong");
      el.feedbackIcon.textContent = "✕";
      el.feedbackText.textContent =
        "Неверно. Правильный ответ подсвечен зелёным, вопрос добавлен в «Работу над ошибками».";
    }
  }

  function selectOption(origIdx) {
    if (!activeSession || activeSession.answered) return;

    const entry = activeSession.items[activeSession.index];
    const q = questionsById.get(entry.id);
    if (!q || !q.options[origIdx]) return;

    const chosen = q.options[origIdx];
    activeSession.answered = true;
    activeSession.selectedOptionIdx = origIdx;

    if (activeSession.mode === "all" && el.noRepeatToggle.checked) {
      seenIds.add(q.id);
      saveSeen();
    }

    if (chosen.isCorrect) {
      activeSession.correct++;
      if (activeSession.mode === "mistakes" && mistakesMap.has(q.id)) {
        mistakesMap.delete(q.id);
        saveMistakes();
      }
    } else {
      activeSession.wrong++;
      const prev = mistakesMap.get(q.id);
      mistakesMap.set(q.id, {
        id: q.id,
        lastWrongText: chosen.text,
        wrongCount: prev ? prev.wrongCount + 1 : 1,
        updatedAt: Date.now(),
      });
      saveMistakes();
      activeSession.sessionMistakes.push({ id: q.id, wrongText: chosen.text });
    }

    saveSession();

    const buttons = el.optionsList.querySelectorAll(".option-btn");
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.origIdx);
      const opt = q.options[idx];
      const state = btn.querySelector(".option-state");
      btn.disabled = true;
      if (opt.isCorrect) {
        btn.classList.add("correct");
        state.textContent = "✓";
      } else if (idx === origIdx) {
        btn.classList.add("wrong");
        state.textContent = "✕";
      } else {
        btn.classList.add("dimmed");
      }
    });

    const total = activeSession.items.length;
    const answeredCount = activeSession.correct + activeSession.wrong;
    el.liveCorrect.textContent = String(activeSession.correct);
    el.liveWrong.textContent = String(activeSession.wrong);
    el.progressBar.style.width = `${Math.round((answeredCount / total) * 100)}%`;

    showFeedback(chosen.isCorrect, activeSession.mode === "mistakes");
    el.nextBtn.disabled = false;
    el.nextBtn.textContent =
      activeSession.index + 1 === total ? "Показать результат" : "Далее →";
  }

  function nextQuestion() {
    if (!activeSession || !activeSession.answered) return;
    activeSession.index++;
    activeSession.answered = false;
    activeSession.selectedOptionIdx = null;
    if (activeSession.index >= activeSession.items.length) {
      finishQuiz();
    } else {
      saveSession();
      renderCurrentQuestion();
    }
  }

  function createMistakeCard(q, wrongText, removable, onRemove) {
    const card = document.createElement("div");
    card.className = "mistake-card";

    const top = document.createElement("div");
    top.className = "mistake-top";

    const title = document.createElement("div");
    title.className = "mistake-q";
    title.textContent = `#${q.id}. ${q.question}`;
    top.appendChild(title);

    if (removable) {
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "remove-btn";
      rmBtn.textContent = "Убрать";
      rmBtn.title = "Убрать из списка ошибок";
      rmBtn.addEventListener("click", onRemove);
      top.appendChild(rmBtn);
    }

    const answers = document.createElement("div");
    answers.className = "mistake-answers";

    if (wrongText) {
      const wrongLine = document.createElement("div");
      wrongLine.className = "ans-line wrong";
      wrongLine.textContent = `✕ Ваш ответ: ${wrongText}`;
      answers.appendChild(wrongLine);
    }

    const correctOpt = q.options.find((o) => o.isCorrect);
    if (correctOpt) {
      const rightLine = document.createElement("div");
      rightLine.className = "ans-line correct";
      rightLine.textContent = `✓ Правильный ответ: ${correctOpt.text}`;
      answers.appendChild(rightLine);
    }

    card.appendChild(top);
    card.appendChild(answers);
    return card;
  }

  function finishQuiz() {
    if (!activeSession) {
      renderStartView();
      return;
    }

    const correct = activeSession.correct;
    const wrong = activeSession.wrong;
    const answered = correct + wrong;
    const pct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const mode = activeSession.mode;
    const sessionMistakes = activeSession.sessionMistakes.slice();

    activeSession = null;
    saveSession();

    el.resultsEyebrow.textContent =
      mode === "mistakes" ? "Работа над ошибками завершена" : "Попытка завершена";
    el.resultsTitle.textContent =
      pct >= 90 ? "Отличный результат!" : pct >= 70 ? "Хороший результат" : "Есть над чем поработать";
    const cycleComplete =
      mode === "all" &&
      el.noRepeatToggle.checked &&
      allQuestions.length > 0 &&
      seenIds.size >= allQuestions.length;

    el.resultsSubtitle.textContent =
      answered > 0
        ? cycleComplete
          ? `Вы ответили на ${answered} вопросов и полностью завершили круг из ${allQuestions.length} вопросов без повторов! Следующая попытка начнёт новый цикл.`
          : el.noRepeatToggle.checked && mode === "all"
            ? `Вы ответили на ${answered} вопросов. В цикле без повторов пройдено ${seenIds.size} из ${allQuestions.length} (осталось ${Math.max(0, allQuestions.length - seenIds.size)}).`
            : `Вы ответили на ${answered} вопросов. Неверные ответы автоматически сохранены в «Работу над ошибками».`
        : "Вы завершили попытку без ответов.";

    el.resCorrect.textContent = String(correct);
    el.resWrong.textContent = String(wrong);
    el.resPercent.textContent = `${pct}%`;

    const mistakesTotal = mistakesMap.size;
    el.reviewMistakesAfterBtn.classList.toggle("hidden", mistakesTotal === 0);
    el.reviewMistakesAfterBtn.textContent = `Пройти работу над ошибками (${mistakesTotal})`;

    el.sessionMistakesList.innerHTML = "";
    if (sessionMistakes.length > 0) {
      el.sessionMistakesBlock.classList.remove("hidden");
      sessionMistakes.forEach((m) => {
        const q = questionsById.get(m.id);
        if (q) {
          el.sessionMistakesList.appendChild(
            createMistakeCard(q, m.wrongText, false)
          );
        }
      });
    } else {
      el.sessionMistakesBlock.classList.add("hidden");
    }

    showView("results");
  }

  function renderMistakesView() {
    const items = Array.from(mistakesMap.values()).sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );

    el.mistakesList.innerHTML = "";
    const hasItems = items.length > 0;
    el.mistakesEmpty.classList.toggle("hidden", hasItems);
    el.practiceMistakesBtn.classList.toggle("hidden", !hasItems);
    el.clearMistakesBtn.classList.toggle("hidden", !hasItems);
    el.mistakesFooterInfo.textContent = hasItems
      ? `Всего в списке: ${items.length}. Верный ответ в режиме работы над ошибками автоматически удаляет вопрос отсюда.`
      : "";

    el.mistakesSubtitle.textContent = hasItems
      ? "Повторите неверные вопросы — при правильном ответе они убираются из списка."
      : "Сюда автоматически попадают все вопросы, на которые вы ответили неверно.";

    items.forEach((m) => {
      const q = questionsById.get(m.id);
      if (!q) return;
      const card = createMistakeCard(q, m.lastWrongText, true, () => {
        mistakesMap.delete(m.id);
        saveMistakes();
        renderMistakesView();
      });
      el.mistakesList.appendChild(card);
    });

    showView("mistakes");
  }

  // ---- SEARCH ----
  const HOMOGLYPHS = {
    а: "a", в: "b", с: "c", е: "e", н: "h", к: "k", м: "m", о: "o", р: "p", т: "t", х: "x", у: "y", ё: "е",
  };

  function normalizeText(str) {
    let out = "";
    const low = String(str || "").toLowerCase();
    for (let i = 0; i < low.length; i++) {
      const ch = low[i];
      out += HOMOGLYPHS[ch] || ch;
    }
    return out.replace(/\s+/g, " ").trim();
  }

  function compactText(normStr) {
    return normStr.replace(/[\s∘•·]+/g, "");
  }

  function buildSearchIndex() {
    searchIndex = allQuestions.map((q) => {
      const normQ = normalizeText(q.question);
      const normOpts = q.options.map((o) => normalizeText(o.text)).join(" \n ");
      const normAll = `${normQ} \n ${normOpts}`;
      return {
        q,
        idStr: String(q.id),
        normQ,
        normOpts,
        normAll,
        compactQ: compactText(normQ),
        compactAll: compactText(normAll),
      };
    });
  }

  function appendHighlighted(container, text, tokens) {
    if (!tokens || tokens.length === 0) {
      container.textContent = text;
      return;
    }
    const low = String(text || "");
    const normChars = [];
    for (let i = 0; i < low.length; i++) {
      const c = low[i].toLowerCase();
      normChars.push(HOMOGLYPHS[c] || c);
    }
    const normStr = normChars.join("");
    const ranges = [];
    for (const tok of tokens) {
      if (!tok || tok.length < 1) continue;
      let start = 0;
      while (start < normStr.length) {
        const pos = normStr.indexOf(tok, start);
        if (pos === -1) break;
        ranges.push([pos, pos + tok.length]);
        start = pos + tok.length;
      }
    }
    if (ranges.length === 0) {
      container.textContent = text;
      return;
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [ranges[0]];
    for (let i = 1; i < ranges.length; i++) {
      const prev = merged[merged.length - 1];
      if (ranges[i][0] <= prev[1]) {
        prev[1] = Math.max(prev[1], ranges[i][1]);
      } else {
        merged.push(ranges[i]);
      }
    }
    let cursor = 0;
    for (const [s, e] of merged) {
      if (s > cursor) {
        container.appendChild(document.createTextNode(text.slice(cursor, s)));
      }
      const mark = document.createElement("mark");
      mark.textContent = text.slice(s, e);
      container.appendChild(mark);
      cursor = e;
    }
    if (cursor < text.length) {
      container.appendChild(document.createTextNode(text.slice(cursor)));
    }
  }

  function runSearch(resetLimit = true) {
    const rawQuery = el.searchInput.value;
    el.searchClearBtn.classList.toggle("hidden", rawQuery.length === 0);
    if (resetLimit) searchLimit = 40;

    const trimmed = rawQuery.trim();
    const idMatch = trimmed.match(/^#(\d+)$/);
    const normQuery = normalizeText(trimmed);
    const tokens = idMatch
      ? []
      : normQuery
          .split(" ")
          .map((t) => t.trim())
          .filter(Boolean);

    if (!trimmed) {
      searchMatches = searchIndex.map((item) => ({ item, score: 0 }));
    } else if (idMatch) {
      const targetId = idMatch[1];
      searchMatches = searchIndex
        .filter((item) => item.idStr === targetId)
        .map((item) => ({ item, score: 100 }));
    } else {
      const hits = [];
      for (const item of searchIndex) {
        const allMatch = tokens.every((t) => {
          if (item.normAll.includes(t)) return true;
          const ct = compactText(t);
          return ct.length >= 2 && item.compactAll.includes(ct);
        });
        if (!allMatch) continue;
        let score = 0;
        if (item.idStr === trimmed) score += 100;
        if (item.normQ.includes(normQuery)) score += 20;
        else if (item.compactQ.includes(compactText(normQuery))) score += 12;
        const inQ = tokens.filter((t) => item.normQ.includes(t) || (compactText(t).length >= 2 && item.compactQ.includes(compactText(t)))).length;
        score += inQ * 5;
        if (item.normQ.startsWith(tokens[0])) score += 8;
        hits.push({ item, score });
      }
      hits.sort((a, b) => b.score - a.score || a.item.q.id - b.item.q.id);
      searchMatches = hits;
    }

    renderSearchResults(tokens);
  }

  function renderSearchResults(tokens) {
    el.searchResults.innerHTML = "";
    const total = searchMatches.length;
    el.searchEmpty.classList.toggle("hidden", total > 0);
    const shown = searchMatches.slice(0, searchLimit);

    el.searchCountText.textContent =
      total === 0
        ? "Совпадений нет"
        : el.searchInput.value.trim()
          ? `Найдено: ${total}${shown.length < total ? ` (показано ${shown.length})` : ""}`
          : `Всего вопросов: ${total} (показано ${shown.length})`;

    el.searchMoreWrap.classList.toggle("hidden", shown.length >= total);
    if (shown.length < total) {
      const left = total - shown.length;
      el.searchMoreBtn.textContent = `Показать ещё (${Math.min(40, left)} из ${left})`;
    }

    const frag = document.createDocumentFragment();
    for (const { item } of shown) {
      const q = item.q;
      const card = document.createElement("div");
      card.className = "search-card";

      const head = document.createElement("div");
      head.className = "search-card-head";

      const qTitle = document.createElement("div");
      qTitle.className = "search-q";
      appendHighlighted(qTitle, q.question, tokens);

      const qid = document.createElement("span");
      qid.className = "search-qid";
      qid.textContent = `#${q.id}`;

      head.appendChild(qTitle);
      head.appendChild(qid);
      card.appendChild(head);

      if (q.diagram && VENN_SVGS[q.diagram]) {
        const dBox = document.createElement("div");
        dBox.className = "diagram-box search-diagram";
        dBox.innerHTML = VENN_SVGS[q.diagram];
        card.appendChild(dBox);
      }

      const correctOpt = q.options.find((o) => o.isCorrect);
      const ansBox = document.createElement("div");
      ansBox.className = "search-correct-box";
      ansBox.appendChild(document.createTextNode("✓ "));
      appendHighlighted(ansBox, correctOpt ? correctOpt.text : "—", tokens);
      card.appendChild(ansBox);

      const allOptsDiv = document.createElement("div");
      allOptsDiv.className = searchShowAllOpts ? "search-all-opts" : "search-all-opts hidden";
      q.options.forEach((opt) => {
        const optEl = document.createElement("div");
        optEl.className = opt.isCorrect ? "search-opt-item correct" : "search-opt-item";
        optEl.appendChild(document.createTextNode(opt.isCorrect ? "✓ " : "• "));
        appendHighlighted(optEl, opt.text, tokens);
        allOptsDiv.appendChild(optEl);
      });
      card.appendChild(allOptsDiv);

      if (!searchShowAllOpts) {
        const footer = document.createElement("div");
        footer.className = "search-card-footer";
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "text-btn";
        toggleBtn.textContent = "Все варианты";
        toggleBtn.addEventListener("click", () => {
          const isHidden = allOptsDiv.classList.toggle("hidden");
          toggleBtn.textContent = isHidden ? "Все варианты" : "Скрыть варианты";
        });
        footer.appendChild(toggleBtn);
        card.appendChild(footer);
      }

      frag.appendChild(card);
    }

    el.searchResults.appendChild(frag);
  }

  function openSearchView() {
    showView("search");
    runSearch(true);
    setTimeout(() => el.searchInput.focus(), 0);
  }

  async function loadQuestions() {
    showView("loading");
    try {
      const res = await fetch("./tests.json", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Файл tests.json пуст или имеет неверный формат.");
      }
      allQuestions = data;
      questionsById = new Map(data.map((q) => [q.id, q]));
      buildSearchIndex();
      loadPrefs();
      loadMistakes();
      loadSeen();
      loadSession();
      renderStartView();
    } catch (err) {
      el.errorMessage.textContent =
        err instanceof Error ? err.message : "Проверьте наличие файла tests.json.";
      showView("error");
    }
  }

  // Event listeners
  el.homeBtn.addEventListener("click", () => renderStartView());
  el.searchNavBtn.addEventListener("click", () => openSearchView());
  el.mistakesNavBtn.addEventListener("click", () => renderMistakesView());
  el.themeToggleBtn.addEventListener("click", () => toggleTheme());
  el.retryLoadBtn.addEventListener("click", () => loadQuestions());

  el.startSearchFromHomeBtn.addEventListener("click", () => openSearchView());
  el.backHomeFromSearchBtn.addEventListener("click", () => renderStartView());
  el.searchInput.addEventListener("input", () => runSearch(true));
  el.searchClearBtn.addEventListener("click", () => {
    el.searchInput.value = "";
    runSearch(true);
    el.searchInput.focus();
  });
  el.searchShowAllOptsToggle.addEventListener("change", () => {
    searchShowAllOpts = el.searchShowAllOptsToggle.checked;
    runSearch(false);
  });
  el.searchMoreBtn.addEventListener("click", () => {
    searchLimit += 40;
    runSearch(false);
  });

  el.countSelector.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    selectedCount = Number(btn.dataset.count) || 0;
    el.countSelector.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    savePrefs();
  });

  el.shuffleOptionsToggle.addEventListener("change", () => savePrefs());
  el.noRepeatToggle.addEventListener("change", () => {
    savePrefs();
    updateCycleUI();
  });
  el.resetCycleBtn.addEventListener("click", () => {
    seenIds.clear();
    saveSeen();
    updateCycleUI();
  });

  el.startBtn.addEventListener("click", () => startQuiz("all"));
  el.resumeBtn.addEventListener("click", () => {
    if (activeSession) renderCurrentQuestion();
  });
  el.startMistakesFromHomeBtn.addEventListener("click", () => renderMistakesView());

  el.nextBtn.addEventListener("click", () => nextQuestion());
  el.finishEarlyBtn.addEventListener("click", () => finishQuiz());

  el.reviewMistakesAfterBtn.addEventListener("click", () => startQuiz("mistakes"));
  el.restartBtn.addEventListener("click", () => startQuiz("all"));
  el.backHomeFromResultsBtn.addEventListener("click", () => renderStartView());

  el.practiceMistakesBtn.addEventListener("click", () => startQuiz("mistakes"));
  el.clearMistakesBtn.addEventListener("click", () => {
    el.clearConfirmBar.classList.remove("hidden");
  });
  el.confirmClearNo.addEventListener("click", () => {
    el.clearConfirmBar.classList.add("hidden");
  });
  el.confirmClearYes.addEventListener("click", () => {
    mistakesMap.clear();
    saveMistakes();
    el.clearConfirmBar.classList.add("hidden");
    renderMistakesView();
  });
  el.goStartFromEmptyBtn.addEventListener("click", () => renderStartView());
  el.backHomeFromMistakesBtn.addEventListener("click", () => renderStartView());

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const isTyping =
      e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA");

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearchView();
      return;
    }

    if (e.key === "/" && !isTyping && currentView !== "search" && allQuestions.length > 0) {
      e.preventDefault();
      openSearchView();
      return;
    }

    if (e.key === "Escape" && currentView === "search") {
      if (el.searchInput.value) {
        el.searchInput.value = "";
        runSearch(true);
      } else {
        renderStartView();
      }
      return;
    }

    if (currentView !== "quiz" || !activeSession) return;
    if (isTyping) {
      return;
    }

    if (!activeSession.answered && e.key >= "1" && e.key <= "5") {
      const idx = Number(e.key) - 1;
      const btn = el.optionsList.querySelectorAll(".option-btn")[idx];
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
      return;
    }

    if (activeSession.answered && (e.key === "Enter" || e.key === "ArrowRight")) {
      e.preventDefault();
      nextQuestion();
    }
  });

  initTheme();
  loadQuestions();
})();
