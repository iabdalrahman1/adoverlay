const { app, BrowserWindow, Menu, Tray, dialog, nativeImage, shell } = require('electron');
const { spawn } = require('child_process');
const http = require('http');
const net = require('net');
const path = require('path');

let mainWindow = null;
let tray = null;
let serverProcess = null;
let activePort = 3000;
let isQuitting = false;

// Ensure audio and music auto-play smoothly inside the desktop window
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

function checkPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, '127.0.0.1');
  });
}

async function findAvailablePort(startPort = 3000) {
  for (let p = startPort; p < startPort + 25; p += 1) {
    if (await checkPortFree(p)) return p;
  }
  return startPort;
}

function waitForHealth(port, timeoutMs = 20000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/health',
          timeout: 1500,
        },
        (res) => {
          res.resume();
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 400) {
            resolve();
            return;
          }
          retry();
        }
      );
      req.on('error', retry);
      req.on('timeout', () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('Local TikOverlay server did not respond in time.'));
        return;
      }
      setTimeout(attempt, 350);
    };

    attempt();
  });
}

function startEmbeddedServer(port) {
  const appPath = app.getAppPath();
  const serverEntry = path.join(appPath, 'dist-server', 'server.mjs');
  const distDir = path.join(appPath, 'dist');

  let stderrBuf = '';
  const child = spawn(process.execPath, [serverEntry], {
    cwd: appPath,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      TIKOVERLAY_HOST: '0.0.0.0',
      TIKOVERLAY_DIST_DIR: distDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stdout?.on('data', (chunk) => {
    process.stdout.write(`[TikOverlay Server] ${chunk}`);
  });
  child.stderr?.on('data', (chunk) => {
    const text = String(chunk);
    stderrBuf = (stderrBuf + text).slice(-2000);
    process.stderr.write(`[TikOverlay Server Error] ${text}`);
  });
  child.once('exit', (code) => {
    if (!isQuitting && code !== 0 && code !== null) {
      dialog.showErrorBox(
        'TikOverlay Server Stopped',
        `The embedded local server exited unexpectedly (code ${code}).\n\n${stderrBuf}`
      );
    }
  });

  serverProcess = child;
  return child;
}

function stopEmbeddedServer() {
  if (!serverProcess) return;
  const proc = serverProcess;
  serverProcess = null;
  try {
    proc.kill();
  } catch {
    // ignore cleanup error
  }
}

function isAllowedAuthPopup(targetUrl) {
  try {
    const u = new URL(targetUrl);
    const host = u.hostname.toLowerCase();
    return (
      host === 'accounts.google.com' ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.googleapis.com') ||
      host === '127.0.0.1' ||
      host === 'localhost'
    );
  } catch {
    return targetUrl === 'about:blank';
  }
}

function getIconPath() {
  return path.join(__dirname, 'icon.png');
}

function createTray(url) {
  try {
    const icon = nativeImage.createFromPath(getIconPath());
    if (icon.isEmpty()) return;
    tray = new Tray(icon.resize({ width: 16, height: 16 }));
    tray.setToolTip(`TikOverlay (${url})`);
    const menu = Menu.buildFromTemplate([
      {
        label: 'Open TikOverlay',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      {
        label: `Open in Browser (${url})`,
        click: () => shell.openExternal(url),
      },
      { type: 'separator' },
      {
        label: 'Quit TikOverlay',
        click: () => {
          isQuitting = true;
          stopEmbeddedServer();
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(menu);
    tray.on('double-click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch {
    // Tray creation is optional
  }
}

function createMainWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'TikOverlay — Live Stream Studio',
    backgroundColor: '#08090D',
    icon: getIconPath(),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (isAllowedAuthPopup(targetUrl)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          backgroundColor: '#0D0F16',
        },
      };
    }
    shell.openExternal(targetUrl);
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(`${url}/dashboard`);
}

app.whenReady().then(async () => {
  try {
    activePort = await findAvailablePort(3000);
    const localUrl = `http://localhost:${activePort}`;
    startEmbeddedServer(activePort);
    await waitForHealth(activePort, 25000);
    createMainWindow(localUrl);
    createTray(localUrl);
  } catch (err) {
    dialog.showErrorBox(
      'TikOverlay Startup Failed',
      err instanceof Error ? err.message : String(err)
    );
    stopEmbeddedServer();
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  stopEmbeddedServer();
});

app.on('window-all-closed', () => {
  isQuitting = true;
  stopEmbeddedServer();
  app.quit();
});
