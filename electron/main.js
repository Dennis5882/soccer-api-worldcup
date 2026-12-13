const { app, BrowserWindow, dialog } = require('electron');
const createServer = require('../server');

// Fixed port first: localStorage (saved API key, language) is per-origin, so a stable port keeps it.
// If the port is taken, fall back to a free port chosen by the OS instead of hanging.
const PREFERRED_PORT = 4173;
let server;
let port;

function listen(p) {
  return new Promise((resolve, reject) => {
    const s = createServer().listen(p, '127.0.0.1');
    s.once('listening', () => resolve(s));
    s.once('error', reject);
  });
}

async function startServer() {
  try {
    server = await listen(PREFERRED_PORT);
  } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e;
    server = await listen(0);
  }
  port = server.address().port;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadURL(`http://127.0.0.1:${port}/advance.html`);
}

app.whenReady().then(async () => {
  try {
    await startServer();
  } catch (e) {
    dialog.showErrorBox('MIDAS Soccer API World Cup', `Failed to start the local server:\n${e.message}`);
    app.quit();
    return;
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (server) server.close();
  if (process.platform !== 'darwin') app.quit();
});
