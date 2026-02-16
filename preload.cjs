const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    sendOrder: (order) => ipcRenderer.send('send-order', order)
});