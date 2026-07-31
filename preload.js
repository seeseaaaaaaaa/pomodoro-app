const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  notify: (title, body) => ipcRenderer.invoke('notify', title, body),
  onResume: (callback) => {
    ipcRenderer.on('window-shown', () => callback());
    // 暴露移除监听的方法
    return () => ipcRenderer.removeAllListeners('window-shown');
  }
});
