const { contextBridge, ipcRenderer } = require('electron'); contextBridge.exposeInMainWorld('native', { fullscreen: on => ipcRenderer.send('fs', on) });
