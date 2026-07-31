// notifications.js — 通知辅助模块

let notificationsEnabled = true;

function setNotificationsEnabled(enabled) {
  notificationsEnabled = enabled;
}

async function requestPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

async function sendNotification(title, body) {
  if (!notificationsEnabled) return;

  // 使用 Electron IPC 发送系统通知
  if (window.electronAPI && window.electronAPI.notify) {
    try {
      await window.electronAPI.notify(title, body);
    } catch (e) {
      // 忽略 IPC 错误
    }
  }

  // 同时使用 Web Notification API
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch (e) {
      // 忽略
    }
  }
}
