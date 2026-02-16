import { app, BrowserWindow, ipcMain } from 'electron/main';
import { spawn } from 'child_process';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let javaProcess;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      // Points to a preload script we'll create to bridge React and Electron
      preload: path.join(__dirname, 'preload.cjs'),
    }
  })

  win.loadFile('dist/index.html')

  // Resolve the path to the Java project target/classes
  const javaProjectPath = path.join(
    os.homedir(), 
    'IdeaProjects', 
    'StockExchangeSuite', 
    'StockExchangeClient', 
    'target', 
    'classes'
  );

  console.log(`Starting Java Client from: ${javaProjectPath}`);

  const javaExe = '/opt/homebrew/Cellar/openjdk/25.0.1/libexec/openjdk.jdk/Contents/Home/bin/java';

  console.log(`Starting Java Client using: ${javaExe}`);
  console.log(`Classpath: ${javaProjectPath}`);

  // Spawn Java Client
  javaProcess = spawn(javaExe, ['-cp', javaProjectPath, 'org.exchange.Main']);

  javaProcess.stdout.on('data', (data) => console.log(`Java: ${data}`));
  javaProcess.stderr.on('data', (data) => console.error(`Java Error: ${data}`));
};

// IPC listener to send commands to Java's stdin
ipcMain.on('send-order', (event, order) => {
  if (javaProcess && javaProcess.stdin) {
    const { id, qty, price, isBuy } = order;
    const command = `SEND_ORDER,${id},${qty},${price},${isBuy}\n`;
    javaProcess.stdin.write(command);
    console.log(`Sent to Java: ${command.trim()}`);
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (javaProcess) javaProcess.kill();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});