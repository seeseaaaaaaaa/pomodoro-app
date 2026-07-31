// ring.js — SVG 圆形进度环渲染

const CIRCUMFERENCE = 2 * Math.PI * 90; // r=90 -> 565.48

class RingRenderer {
  constructor(svgCircle, timerTextEl, modeLabelEl, ringContainer) {
    this._circle = svgCircle;
    this._timerText = timerTextEl;
    this._modeLabel = modeLabelEl;
    this._container = ringContainer;
  }

  update(remainingSeconds, totalSeconds, mode, state) {
    // 更新进度环
    const fraction = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
    const offset = CIRCUMFERENCE * (1 - fraction);
    this._circle.style.strokeDashoffset = offset;

    // 更新文字
    this._timerText.textContent = this._formatTime(remainingSeconds);

    // 更新模式样式
    this._circle.classList.remove('mode-shortBreak', 'mode-longBreak');
    if (mode === 'shortBreak') {
      this._circle.classList.add('mode-shortBreak');
    } else if (mode === 'longBreak') {
      this._circle.classList.add('mode-longBreak');
    }

    // 更新模式标签
    this._modeLabel.textContent = this._modeLabelText(mode, state);

    // 完成动画
    if (state === 'finished') {
      this._container.classList.add('finished');
    } else {
      this._container.classList.remove('finished');
    }
  }

  _formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _modeLabelText(mode, state) {
    if (state === 'finished') {
      switch (mode) {
        case 'work': return '🎉 工作完成！';
        case 'shortBreak': return '☕ 休息结束';
        case 'longBreak': return '🌟 长休息结束';
      }
    }
    if (state === 'paused') return '⏸ 已暂停';
    switch (mode) {
      case 'work': return '🍅 专注中';
      case 'shortBreak': return '☕ 短休息';
      case 'longBreak': return '🌟 长休息';
      default: return '准备开始';
    }
  }
}
