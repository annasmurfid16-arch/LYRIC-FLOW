const { app, BrowserWindow, ipcMain, globalShortcut, Tray, Menu, screen, nativeImage } = require('electron');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');

let mainWindow;
let widgetWindow;
let tray;
let quitting = false;
let latestPlayerState = null;
let expanded = false;
let pinned = true;

const isDev = !app.isPackaged;
const iconPath = path.join(__dirname, 'icon.png');

function sendCommand(command) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('lyricflow:command', command);
  }
}

function resizeWidget(compact = false) {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  widgetWindow.setSize(compact ? 340 : 360, compact ? 96 : 148);
  placeWidget();
}

function placeWidget() {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  const { workArea } = screen.getPrimaryDisplay();
  const [width, height] = widgetWindow.getSize();
  widgetWindow.setPosition(workArea.x + workArea.width - width - 24, workArea.y + workArea.height - height - 28);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: '#09090d',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (isDev) mainWindow.loadURL('http://127.0.0.1:5173');
  else mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  mainWindow.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.show();
    widgetWindow.focus();
    return;
  }

  widgetWindow = new BrowserWindow({
    width: 360,
    height: 148,
    minWidth: 300,
    minHeight: 88,
    maxWidth: 560,
    maxHeight: 620,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: true,
    movable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  widgetWindow.setAlwaysOnTop(true, 'floating');
  widgetWindow.loadFile(path.join(__dirname, 'widget.html'));
  widgetWindow.once('ready-to-show', () => {
    placeWidget();
    widgetWindow.show();
    if (latestPlayerState) widgetWindow.webContents.send('lyricflow:state', latestPlayerState);
  });
  widgetWindow.on('closed', () => {
    widgetWindow = null;
    expanded = false;
  });
}

function resizeWidgetMode(expand = false) {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  expanded = expand;
  widgetWindow.setSize(expand ? 420 : 360, expand ? 500 : 148);
  widgetWindow.setMinimumSize(300, expand ? 300 : 88);
  placeWidget();
  widgetWindow.webContents.send('lyricflow:display-mode', expanded ? 'expanded' : 'widget');
}

function showWidget(expand = false) {
  createWidgetWindow();
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  resizeWidgetMode(expand);
  widgetWindow.show();
  widgetWindow.focus();
  if (latestPlayerState) widgetWindow.webContents.send('lyricflow:state', latestPlayerState);
}

function createTray() {
  const image = nativeImage.createEmpty();
  tray = new Tray(iconPath && require('node:fs').existsSync(iconPath) ? iconPath : image);
  tray.setToolTip('LYRIC-FLOW');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open LYRIC-FLOW', click: () => { mainWindow?.show(); mainWindow?.focus(); } },
    { label: 'Open Floating Window', click: () => showWidget(true) },
    { label: 'Open Desktop Widget', click: () => showWidget(false) },
    { type: 'separator' },
    { label: 'Play / Pause', click: () => sendCommand({ type: 'toggle-play' }) },
    { type: 'separator' },
    { label: 'Exit LYRIC-FLOW', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', () => mainWindow?.show());
}

app.whenReady().then(() => {
  createMainWindow();
  createWidgetWindow();
  createTray();

  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.checkForUpdatesAndNotify().catch((error) => console.error('LYRIC-FLOW update check failed:', error));
  }

  globalShortcut.register('CommandOrControl+Shift+F', () => showWidget(true));
  globalShortcut.register('CommandOrControl+Shift+W', () => showWidget(false));
  globalShortcut.register('CommandOrControl+Shift+M', () => {
    if (widgetWindow?.isVisible()) widgetWindow.hide();
    else showWidget(false);
  });

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) createMainWindow();
    else mainWindow.show();
    if (!widgetWindow || widgetWindow.isDestroyed()) createWidgetWindow();
  });
});

autoUpdater.on('checking-for-update', () => mainWindow?.webContents.send('lyricflow:update-status', { status: 'checking' }));
autoUpdater.on('update-available', (info) => mainWindow?.webContents.send('lyricflow:update-status', { status: 'available', version: info.version }));
autoUpdater.on('update-not-available', () => mainWindow?.webContents.send('lyricflow:update-status', { status: 'current' }));
autoUpdater.on('download-progress', (progress) => mainWindow?.webContents.send('lyricflow:update-status', { status: 'downloading', percent: Math.round(progress.percent) }));
autoUpdater.on('update-downloaded', (info) => mainWindow?.webContents.send('lyricflow:update-status', { status: 'downloaded', version: info.version }));
autoUpdater.on('error', (error) => mainWindow?.webContents.send('lyricflow:update-status', { status: 'error', message: error.message }));

ipcMain.handle('lyricflow:app-version', () => app.getVersion());
ipcMain.handle('lyricflow:check-for-updates', async () => {
  if (!app.isPackaged) return { status: 'dev-build' };
  try {
    await autoUpdater.checkForUpdates();
    return { status: 'checking' };
  } catch (error) {
    return { status: 'error', message: error.message };
  }
});
ipcMain.handle('lyricflow:install-update', () => {
  if (!app.isPackaged) return { status: 'dev-build' };
  autoUpdater.quitAndInstall();
  return { status: 'installing' };
});

ipcMain.on('lyricflow:state', (_event, state) => {
  latestPlayerState = state;
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.webContents.send('lyricflow:state', state);
});

ipcMain.on('lyricflow:command', (_event, command) => {
  if (command?.type === 'expand') showWidget(true);
  else if (command?.type === 'compact') showWidget(false);
  else if (command?.type === 'hover-expand') resizeWidgetMode(true);
  else if (command?.type === 'hover-compact') resizeWidgetMode(false);
  else if (command?.type === 'hide-widget') widgetWindow?.hide();
  else sendCommand(command);
});

app.on('before-quit', () => {
  quitting = true;
  globalShortcut.unregisterAll();
});
