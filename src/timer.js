// timer.js — 核心定时器状态机

const TimerState = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused',
  FINISHED: 'finished'
};

const TimerMode = {
  WORK: 'work',
  SHORT_BREAK: 'shortBreak',
  LONG_BREAK: 'longBreak'
};

class PomodoroTimer extends EventTarget {
  constructor(settings) {
    super();
    this._applySettings(settings);
    this._state = TimerState.IDLE;
    this._mode = TimerMode.WORK;
    this._remainingSeconds = this._settings.workDuration * 60;
    this._totalSeconds = this._remainingSeconds;
    this._completedSessions = 0;
    this._sessionsSinceLastLongBreak = 0;
    this._intervalId = null;
    this._startedAt = null;
  }

  _applySettings(settings) {
    this._settings = {
      workDuration: settings.workDuration || 25,
      shortBreakDuration: settings.shortBreakDuration || 5,
      longBreakDuration: settings.longBreakDuration || 15,
      longBreakInterval: settings.longBreakInterval || 4,
      autoStartBreaks: settings.autoStartBreaks || false,
      autoStartWork: settings.autoStartWork || false
    };
  }

  updateSettings(settings) {
    this._applySettings(settings);
    // 仅在空闲状态下更新当前时段的时长
    if (this._state === TimerState.IDLE) {
      this._remainingSeconds = this._getDurationForMode(this._mode);
      this._totalSeconds = this._remainingSeconds;
      this._emit('tick');
    }
  }

  _getDurationForMode(mode) {
    switch (mode) {
      case TimerMode.WORK: return this._settings.workDuration * 60;
      case TimerMode.SHORT_BREAK: return this._settings.shortBreakDuration * 60;
      case TimerMode.LONG_BREAK: return this._settings.longBreakDuration * 60;
      default: return 25 * 60;
    }
  }

  get state() { return this._state; }
  get mode() { return this._mode; }
  get remainingSeconds() { return this._remainingSeconds; }
  get totalSeconds() { return this._totalSeconds; }
  get completedSessions() { return this._completedSessions; }
  get sessionsSinceLastLongBreak() { return this._sessionsSinceLastLongBreak; }
  get settings() { return { ...this._settings }; }

  start() {
    if (this._state === TimerState.RUNNING) return;

    if (this._state === TimerState.FINISHED) {
      // 结束后点开始 -> 进入下一阶段
      this._advanceToNext();
    }

    this._state = TimerState.RUNNING;
    this._startedAt = Date.now();
    this._intervalId = setInterval(() => this._tick(), 1000);
    this._emit('stateChange', { state: this._state, mode: this._mode });
    this._emit('tick');
  }

  pause() {
    if (this._state !== TimerState.RUNNING) return;
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._state = TimerState.PAUSED;
    this._emit('stateChange', { state: this._state, mode: this._mode });
  }

  reset() {
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._state = TimerState.IDLE;
    this._remainingSeconds = this._getDurationForMode(this._mode);
    this._totalSeconds = this._remainingSeconds;
    this._emit('stateChange', { state: this._state, mode: this._mode });
    this._emit('tick');
  }

  skip() {
    // 跳过当前休息，直接进入工作
    if (this._mode === TimerMode.WORK) return;
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._mode = TimerMode.WORK;
    this._state = TimerState.IDLE;
    this._remainingSeconds = this._getDurationForMode(TimerMode.WORK);
    this._totalSeconds = this._remainingSeconds;
    this._emit('stateChange', { state: this._state, mode: this._mode });
    this._emit('tick');
  }

  _tick() {
    if (this._state !== TimerState.RUNNING) return;

    this._remainingSeconds--;

    if (this._remainingSeconds <= 0) {
      this._remainingSeconds = 0;
      this._state = TimerState.FINISHED;
      clearInterval(this._intervalId);
      this._intervalId = null;

      // 记录完成
      if (this._mode === TimerMode.WORK) {
        this._completedSessions++;
        this._sessionsSinceLastLongBreak++;
      }

      this._emit('tick');
      this._emit('finish', { mode: this._mode });
      this._emit('stateChange', { state: this._state, mode: this._mode });
      return;
    }

    this._emit('tick');
  }

  _advanceToNext() {
    if (this._mode === TimerMode.WORK) {
      // 工作结束 -> 决定休息类型
      if (this._sessionsSinceLastLongBreak >= this._settings.longBreakInterval) {
        this._sessionsSinceLastLongBreak = 0;
        this._mode = TimerMode.LONG_BREAK;
      } else {
        this._mode = TimerMode.SHORT_BREAK;
      }
    } else {
      // 任何休息结束 -> 回到工作
      this._mode = TimerMode.WORK;
    }

    this._state = TimerState.IDLE;
    this._remainingSeconds = this._getDurationForMode(this._mode);
    this._totalSeconds = this._remainingSeconds;
  }

  /**
   * 外部调用：手动切换到下一阶段（不自动开始）
   */
  nextSession() {
    if (this._state !== TimerState.FINISHED) return;
    this._advanceToNext();
    this._emit('stateChange', { state: this._state, mode: this._mode });
    this._emit('tick');
  }

  _emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
