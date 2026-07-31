// renderer.js — 渲染进程入口，粘合所有模块

// ===== 初始化 =====
const settings = loadSettings();
const timer = new PomodoroTimer(settings);
const history = new HistoryManager();
const ring = new RingRenderer(
  document.getElementById('ring-fill'),
  document.getElementById('timer-text'),
  document.getElementById('mode-label'),
  document.querySelector('.ring-container')
);

// 设置通知开关
setNotificationsEnabled(settings.notificationsEnabled);

// 请求通知权限
if (settings.notificationsEnabled) {
  requestPermission();
}

// ===== DOM 引用 =====
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const btnSkip = document.getElementById('btn-skip');
const statSessions = document.getElementById('stat-sessions');
const statToday = document.getElementById('stat-today');
const statStreak = document.getElementById('stat-streak');
const historyList = document.getElementById('history-list');

// ===== 音频 =====
let audioCtx = null;

function playChime() {
  if (!settings.soundEnabled) return;

  try {
    // 使用 Web Audio API 生成提示音
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    const now = audioCtx.currentTime;
    // 三个音符：C5, E5, G5 (大三和弦)
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startTime = now + i * 0.15;
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);
      osc.start(startTime);
      osc.stop(startTime + 0.4);
    });
  } catch (e) {
    // 降级到 audio 标签
    const audio = document.getElementById('chime');
    if (audio) {
      audio.play().catch(() => {});
    }
  }
}

// ===== 统计更新 =====
function updateStats() {
  statSessions.textContent = history.getTodaySessions();
  statToday.textContent = history.getTodayMinutes() + ' 分钟';
  statStreak.textContent = history.getStreak();
}

// ===== UI 更新 =====
function updateUI() {
  ring.update(timer.remainingSeconds, timer.totalSeconds, timer.mode, timer.state);

  // 按钮状态
  switch (timer.state) {
    case 'idle':
      btnStart.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M5 3l14 7-14 7V3z"/></svg>开始`;
      btnStart.disabled = false;
      btnPause.disabled = true;
      btnSkip.style.display = 'none';
      break;
    case 'running':
      btnStart.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M5 3l14 7-14 7V3z"/></svg>开始`;
      btnStart.disabled = true;
      btnPause.disabled = false;
      btnSkip.style.display = timer.mode !== 'work' ? 'block' : 'none';
      break;
    case 'paused':
      btnStart.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M5 3l14 7-14 7V3z"/></svg>继续`;
      btnStart.disabled = false;
      btnPause.disabled = true;
      btnSkip.style.display = timer.mode !== 'work' ? 'block' : 'none';
      break;
    case 'finished':
      btnStart.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M5 3l14 7-14 7V3z"/></svg>下一阶段`;
      btnStart.disabled = false;
      btnPause.disabled = true;
      btnSkip.style.display = timer.mode !== 'work' ? 'block' : 'none';
      break;
  }
}

// ===== 历史列表更新 =====
function updateHistoryList() {
  const recent = history.getRecent(14);
  if (recent.every(r => r.sessions === 0)) {
    historyList.innerHTML = '<p class="empty-hint">还没有完成的番茄记录，开始第一个吧！</p>';
    return;
  }

  historyList.innerHTML = recent
    .filter(r => r.sessions > 0)
    .map(r => `
      <div class="history-item">
        <span class="history-date">${r.label}</span>
        <span class="history-detail">${r.sessions} 个番茄</span>
        <span class="history-focus">${r.minutes} 分钟</span>
      </div>
    `).join('');
}

// ===== 定时器事件监听 =====
timer.addEventListener('tick', () => {
  updateUI();
});

timer.addEventListener('finish', (e) => {
  updateUI();
  updateStats();

  const mode = e.detail.mode;

  if (mode === 'work') {
    const workMinutes = settings.workDuration;
    history.logWorkSession(workMinutes);
    sendNotification('🍅 番茄完成！', `恭喜完成 ${workMinutes} 分钟的专注！休息一下吧。`);
  } else {
    const label = mode === 'shortBreak' ? '短休息' : '长休息';
    sendNotification('⏰ 休息结束', `${label}时间结束，准备好继续工作了吗？`);
  }

  playChime();
  updateStats();

  // 自动开始下一阶段
  if (mode === 'work' && settings.autoStartBreaks) {
    setTimeout(() => {
      timer.nextSession();
      timer.start();
    }, 1500);
  } else if (mode !== 'work' && settings.autoStartWork) {
    setTimeout(() => {
      timer.nextSession();
      timer.start();
    }, 1500);
  }
});

timer.addEventListener('stateChange', () => {
  updateUI();
});

// ===== 按钮事件 =====
btnStart.addEventListener('click', () => {
  if (timer.state === 'finished') {
    // 完成后点开始 -> 切换到下一阶段
    timer.nextSession();
  }
  timer.start();
});

btnPause.addEventListener('click', () => {
  timer.pause();
});

btnReset.addEventListener('click', () => {
  timer.reset();
  updateUI();
});

btnSkip.addEventListener('click', () => {
  timer.skip();
  updateUI();
});

// ===== Tab 切换 =====
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    // 切换按钮状态
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // 切换内容
    const tabName = btn.dataset.tab;
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('tab-' + tabName).classList.add('active');

    // 切换到历史时刷新
    if (tabName === 'history') {
      updateHistoryList();
      updateStats();
    }
  });
});

// ===== 设置页面事件 =====
const settingIds = ['set-work', 'set-short-break', 'set-long-break', 'set-interval',
                    'set-auto-break', 'set-auto-work', 'set-notification', 'set-sound'];

const settingMap = {
  'set-work': 'workDuration',
  'set-short-break': 'shortBreakDuration',
  'set-long-break': 'longBreakDuration',
  'set-interval': 'longBreakInterval',
  'set-auto-break': 'autoStartBreaks',
  'set-auto-work': 'autoStartWork',
  'set-notification': 'notificationsEnabled',
  'set-sound': 'soundEnabled'
};

// 加载当前设置到表单
function loadSettingsToForm() {
  const s = loadSettings();
  document.getElementById('set-work').value = s.workDuration;
  document.getElementById('set-short-break').value = s.shortBreakDuration;
  document.getElementById('set-long-break').value = s.longBreakDuration;
  document.getElementById('set-interval').value = s.longBreakInterval;
  document.getElementById('set-auto-break').checked = s.autoStartBreaks;
  document.getElementById('set-auto-work').checked = s.autoStartWork;
  document.getElementById('set-notification').checked = s.notificationsEnabled;
  document.getElementById('set-sound').checked = s.soundEnabled;
}

// 监听设置变化
settingIds.forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;

  el.addEventListener('change', () => {
    const key = settingMap[id];
    const value = el.type === 'checkbox' ? el.checked : parseInt(el.value, 10);

    // 保存到 localStorage
    const updated = saveSettings({ [key]: value });

    // 更新运行中的设置
    Object.assign(settings, updated);

    // 通知定时器
    timer.updateSettings(updated);

    // 特殊处理：通知设置
    if (key === 'notificationsEnabled') {
      setNotificationsEnabled(value);
      if (value) requestPermission();
    }
    if (key === 'soundEnabled') {
      settings.soundEnabled = value;
    }
  });
});

// 恢复默认设置
document.getElementById('btn-reset-settings').addEventListener('click', () => {
  const defaults = resetSettings();
  Object.assign(settings, defaults);
  timer.updateSettings(defaults);
  setNotificationsEnabled(defaults.notificationsEnabled);
  loadSettingsToForm();
});

// 初始化设置表单
loadSettingsToForm();

// ===== 初始渲染 =====
updateUI();
updateStats();

// ===== 窗口恢复时刷新 UI =====
if (window.electronAPI && window.electronAPI.onResume) {
  window.electronAPI.onResume(() => {
    updateUI();
    updateStats();
  });
}
