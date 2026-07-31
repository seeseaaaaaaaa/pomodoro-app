// history.js — 会话历史管理

const HISTORY_KEY = 'pomodoro-history';

class HistoryManager {
  constructor() {
    this._entries = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  _save() {
    // 只保留最近 90 天的记录
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    this._entries = this._entries.filter(e => new Date(e.date).getTime() >= cutoff);
    // 最多保留 100 条
    if (this._entries.length > 100) {
      this._entries = this._entries.slice(-100);
    }
    localStorage.setItem(HISTORY_KEY, JSON.stringify(this._entries));
  }

  /**
   * 记录一次工作会话完成
   */
  logWorkSession(durationMinutes) {
    const today = this._todayStr();
    const existing = this._entries.find(e => e.date === today);

    if (existing) {
      existing.completedWorkSessions++;
      existing.totalFocusMinutes += durationMinutes;
    } else {
      this._entries.push({
        date: today,
        completedWorkSessions: 1,
        totalFocusMinutes: durationMinutes
      });
    }
    this._save();
  }

  /**
   * 获取今日完成的会话数
   */
  getTodaySessions() {
    const today = this._todayStr();
    const entry = this._entries.find(e => e.date === today);
    return entry ? entry.completedWorkSessions : 0;
  }

  /**
   * 获取今日累计专注分钟数
   */
  getTodayMinutes() {
    const today = this._todayStr();
    const entry = this._entries.find(e => e.date === today);
    return entry ? entry.totalFocusMinutes : 0;
  }

  /**
   * 计算连续天数
   */
  getStreak() {
    if (this._entries.length === 0) return 0;

    // 按日期降序排列
    const sorted = [...this._entries].sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 检查今天是否有记录
    const todayStr = this._todayStr();
    if (sorted[0].date !== todayStr) {
      // 检查昨天
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      if (sorted[0].date !== yesterdayStr) {
        return 0;
      }
    }

    for (let i = 0; i < sorted.length; i++) {
      const entryDate = new Date(sorted[i].date);
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);

      if (entryDate.toISOString().split('T')[0] === expected.toISOString().split('T')[0]) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  /**
   * 获取最近 N 天的记录
   */
  getRecent(days = 7) {
    const result = [];
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const entry = this._entries.find(e => e.date === dateStr);
      result.push({
        date: dateStr,
        label: i === 0 ? '今天' : i === 1 ? '昨天' : this._formatDate(d),
        sessions: entry ? entry.completedWorkSessions : 0,
        minutes: entry ? entry.totalFocusMinutes : 0
      });
    }
    return result;
  }

  _todayStr() {
    return new Date().toISOString().split('T')[0];
  }

  _formatDate(d) {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
}
