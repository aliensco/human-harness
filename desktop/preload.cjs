const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('harnessDesktop', {
  discover:()=>ipcRenderer.invoke('discover-harnesses'),
  connectCodex: () => ipcRenderer.invoke('connect-codex'),
  research: ids=>ipcRenderer.invoke('research',ids),
  chat: (config, messages, project) => ipcRenderer.invoke('chat', config, messages, project),
  exportProject: (files) => ipcRenderer.invoke('export-project', files)
});
