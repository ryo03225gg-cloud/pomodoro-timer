/* ===== 定数 ===== */
const DURATIONS = {
  work:       25 * 60,
  breakShort:  5 * 60,
  breakLong:  15 * 60,
};
const SESSIONS_PER_CYCLE = 4;
const CIRCUMFERENCE = 2 * Math.PI * 96; // ≈ 603.19

/* ===== State ===== */
const state = {
  mode:           'work',
  timeLeft:       DURATIONS.work,
  totalTime:      DURATIONS.work,
  sessionCount:   0,   // 完了セット数（0〜4）
  isRunning:      false,
  intervalId:     null,
};

/* ===== Storage ===== */
function loadStorage() {
  try {
    const saved = localStorage.getItem('pomodoro-state');
    if (saved) {
      const parsed = JSON.parse(saved);
      state.sessionCount = parsed.sessionCount ?? 0;
    }
  } catch (_) {
    state.sessionCount = 0;
  }
}

function saveStorage() {
  localStorage.setItem('pomodoro-state', JSON.stringify({
    sessionCount: state.sessionCount,
  }));
}

/* ===== DOM 参照 ===== */
const elMode        = document.getElementById('modeLabel');
const elTime        = document.getElementById('timeDisplay');
const elSession     = document.getElementById('sessionLabel');
const elRing        = document.getElementById('progressRing');
const elStartPause  = document.getElementById('startPauseBtn');
const elReset       = document.getElementById('resetBtn');

/* ===== UI 更新 ===== */
function formatTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateUI() {
  /* 残り時間 */
  elTime.textContent = formatTime(state.timeLeft);

  /* プログレスリング */
  const ratio  = state.timeLeft / state.totalTime;
  const offset = CIRCUMFERENCE * (1 - ratio);
  elRing.style.strokeDashoffset = offset;

  /* モードラベル & 背景色 */
  if (state.mode === 'work') {
    elMode.textContent   = '作業中';
    document.body.className = 'mode-work';
  } else {
    elMode.textContent   = '休憩中';
    document.body.className = 'mode-break';
  }

  /* セット数ラベル */
  if (state.mode === 'work') {
    const current = state.sessionCount + 1;
    if (state.sessionCount >= SESSIONS_PER_CYCLE) {
      elSession.textContent = `${SESSIONS_PER_CYCLE} セット完了！よく頑張りました`;
    } else {
      elSession.textContent = `${current} / ${SESSIONS_PER_CYCLE} セット目`;
    }
  } else {
    const isLong = state.mode === 'breakLong';
    elSession.textContent = isLong
      ? `${SESSIONS_PER_CYCLE} セット終了 — 長めの休憩`
      : `${state.sessionCount} / ${SESSIONS_PER_CYCLE} セット完了`;
  }

  /* ボタンテキスト */
  elStartPause.textContent = state.isRunning ? '一時停止' : '開始';
}

/* ===== モード切替 ===== */
function switchMode() {
  if (state.mode === 'work') {
    state.sessionCount++;
    saveStorage();

    if (state.sessionCount % SESSIONS_PER_CYCLE === 0) {
      state.mode      = 'breakLong';
      state.totalTime = DURATIONS.breakLong;
    } else {
      state.mode      = 'breakShort';
      state.totalTime = DURATIONS.breakShort;
    }
  } else {
    /* 長い休憩が終わったらサイクルをリセット */
    if (state.mode === 'breakLong') {
      state.sessionCount = 0;
      saveStorage();
    }
    state.mode      = 'work';
    state.totalTime = DURATIONS.work;
  }

  state.timeLeft = state.totalTime;
}

/* ===== Timer ===== */
function tick() {
  if (state.timeLeft > 0) {
    state.timeLeft--;
  } else {
    switchMode();
  }
  updateUI();
}

function startTimer() {
  if (state.isRunning) return;
  state.isRunning  = true;
  state.intervalId = setInterval(tick, 1000);
  updateUI();
}

function pauseTimer() {
  if (!state.isRunning) return;
  state.isRunning = false;
  clearInterval(state.intervalId);
  state.intervalId = null;
  updateUI();
}

function resetTimer() {
  pauseTimer();
  state.mode         = 'work';
  state.totalTime    = DURATIONS.work;
  state.timeLeft     = DURATIONS.work;
  state.sessionCount = 0;
  saveStorage();
  updateUI();
}

/* ===== イベント ===== */
elStartPause.addEventListener('click', () => {
  state.isRunning ? pauseTimer() : startTimer();
});

elReset.addEventListener('click', resetTimer);

/* ===== 初期化 ===== */
loadStorage();
updateUI();
