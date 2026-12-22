const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lyricFlowDesktop', {
  send: (channel, payload) => {
    if (channel === 'lyricflow:state' || channel === 'lyricflow:command') ipcRenderer.send(channel, payload);
  },
  onState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('lyricflow:state', listener);
    return () => ipcRenderer.removeListener('lyricflow:state', listener);
  },
  onCommand: (callback) => {
    const listener = (_event, command) => callback(command);
    ipcRenderer.on('lyricflow:command', listener);
    return () => ipcRenderer.removeListener('lyricflow:command', listener);
  },
  getAppVersion: () => ipcRenderer.invoke('lyricflow:app-version'),
  checkForUpdates: () => ipcRenderer.invoke('lyricflow:check-for-updates'),
  installUpdate: () => ipcRenderer.invoke('lyricflow:install-update'),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on('lyricflow:update-status', listener);
    return () => ipcRenderer.removeListener('lyricflow:update-status', listener);
  },
  onDisplayMode: (callback) => {
    const listener = (_event, mode) => callback(mode);
    ipcRenderer.on('lyricflow:display-mode', listener);
    return () => ipcRenderer.removeListener('lyricflow:display-mode', listener);
  }
});
