const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    sendOrder: (order) => ipcRenderer.send('send-order', order),
    // Add this missing listener!
    onMarketUpdate: (callback) => {
        // Remove existing listeners to prevent memory leaks if the component re-mounts
        ipcRenderer.removeAllListeners('market-update');
        ipcRenderer.on('market-update', (_event, value) => callback(value));
    }
});