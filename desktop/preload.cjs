const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('harnessDesktop', {
  exportProject: (files) => ipcRenderer.invoke('export-project', files)
});
