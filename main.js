import { app, BrowserWindow, ipcMain } from 'electron/main';
import { spawn } from 'child_process';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let javaProcess;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    }
  });

  // Ensure we are loading the correct built file
  win.loadFile(path.join(__dirname, 'dist', 'index.html')).catch(console.error);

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

      javaProcess.stdout.on('data', (data) => {
        // data is a Buffer. Check if it's exactly 8 bytes (the price long)
        if (data.length === 8) {
          try {
            // Read the 8-byte big-endian long from the Java stream
            const price = data.readBigInt64BE(0);
            win.webContents.send('market-update', Number(price));
            return; // Exit early since we handled the binary price
          } catch (e) {
            console.error("Error parsing binary price:", e);
          }
        }

        // Fallback for other logs (like connection messages)
        const output = data.toString();
        console.log(`Java: ${output}`);
      });

      javaProcess.stderr.on('data', (data) => console.error(`Java Error: ${data}`));
};

// IPC listener to send commands to Java's stdin
ipcMain.on('send-order', (event, data) => {
  if (javaProcess && javaProcess.stdin) {
    if (data instanceof Uint8Array || Buffer.isBuffer(data)) {
      // If it's a batch buffer, write it directly
      javaProcess.stdin.write(Buffer.from(data));
    } else {
      // If it's a single order object
      const { qty, price, isBuy } = data;
      const buf = Buffer.allocUnsafe(17);
      buf.writeBigInt64BE(BigInt(qty), 0);
      buf.writeBigInt64BE(BigInt(price), 8);
      buf.writeInt8(isBuy ? 1 : 0, 16);
      javaProcess.stdin.write(buf);
    }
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