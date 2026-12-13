const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('harnessDesktop', {
  chat: (config, messages) => ipcRenderer.invoke('chat', config, messages),
  exportProject: (files) => ipcRenderer.invoke('export-project', files)
});
