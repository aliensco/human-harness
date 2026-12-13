const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('harnessDesktop', {
  chat: (config, messages, project) => ipcRenderer.invoke('chat', config, messages, project),
  exportProject: (files) => ipcRenderer.invoke('export-project', files)
});
