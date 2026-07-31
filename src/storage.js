// storage.js — localStorage 读写封装
const STORAGE_KEY = 'pomodoro-settings';

const DEFAULTS = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartWork: false,
  notificationsEnabled: true,
  soundEnabled: true
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULTS, ...parsed };
    }
  } catch (e) {
    // 解析失败时使用默认设置
  }
  return { ...DEFAULTS };
}

function saveSettings(partial) {
  const current = loadSettings();
  const updated = { ...current, ...partial };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

function resetSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULTS));
  return { ...DEFAULTS };
}
