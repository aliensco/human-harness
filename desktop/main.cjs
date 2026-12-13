const { app, BrowserWindow, protocol, net, shell, ipcMain, dialog } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs/promises');
const { sendChat } = require('./chat.cjs');

protocol.registerSchemesAsPrivileged([
  { scheme: 'harness', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

const assets = new Map([
  ['workspace/', 'workspace/index.html'],
  ...['workspace.css', 'workspace.mjs', 'chat.mjs', 'project-changes.mjs', 'planner.mjs', 'geometry.mjs', 'devices.json', 'human-harness-logo.png']
    .map(name => ['assets/' + name, 'assets/' + name])
]);
const entry = 'harness://workbench/workspace/';
const exportFiles = new Set(['START.md', 'firmware/firmware.ino', 'assembly.json', 'harness-project.json',
  'operator-serial.txt', 'print.stl', 'cnc.svg', 'manufacturing.json']);

function checkSender(event) {
  const frame = event.senderFrame;
  if (frame !== event.sender.mainFrame || frame.url.split('#')[0] !== entry) {
    throw new Error('Unexpected sender');
  }
}

async function exportProject(event, files) {
  checkSender(event);
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new Error('Invalid project');
  const entries = Object.entries(files);
  if (!Object.hasOwn(files, 'START.md') || !Object.hasOwn(files, 'manufacturing.json') ||
      entries.some(([name, data]) => !exportFiles.has(name) || typeof data !== 'string' || data.length > 200000)) {
    throw new Error('Invalid project files');
  }
  const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: '选择开工包的保存位置', properties: ['openDirectory', 'createDirectory']
  });
  if (choice.canceled || !choice.filePaths[0]) return null;
  const folder = await fs.mkdtemp(path.join(choice.filePaths[0], 'Human-Harness-'));
  try {
    for (const [name, data] of entries) {
      const output = path.join(folder, name);
      await fs.mkdir(path.dirname(output), { recursive: true });
      await fs.writeFile(output, data, { encoding: 'utf8', flag: 'wx' });
    }
  } catch (error) {
    await fs.rm(folder, { recursive: true, force: true });
    throw error;
  }
  return folder;
}
const links = {
  '/zh/': 'https://aliensco.github.io/human-harness/zh/',
  '/': 'https://aliensco.github.io/human-harness/zh/'
};

function createWindow() {
  const window = new BrowserWindow({
    width: 1440, height: 960, minWidth: 760, minHeight: 580,
    title: 'Human Harness', backgroundColor: '#f4f3ee', autoHideMenuBar: true,
    icon: path.join(__dirname, '../docs/assets/human-harness-logo.png'),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, "preload.cjs") }
  });
  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, target) => {
    event.preventDefault();
    const url = new URL(target);
    if (url.protocol === 'harness:' && url.host === 'workbench' && links[url.pathname]) {
      void shell.openExternal(links[url.pathname]);
    } else if (target === 'https://github.com/aliensco/human-harness') {
      void shell.openExternal(target);
    }
  });
  window.loadURL(entry).catch(console.error);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(() => {
    ipcMain.handle('export-project', exportProject);
    ipcMain.handle('chat', (event, config, messages, project) => {
      checkSender(event);
      return sendChat(config, messages, project);
    });
    protocol.handle('harness', ({ url, method }) => {
      const request = new URL(url);
      const resource = request.pathname.slice(1);
      if (request.host !== 'workbench' || method !== 'GET' ||
          !assets.has(resource)) {
        return new Response('Not found', { status: 404 });
      }
      const relative = assets.get(resource);
      return net.fetch(pathToFileURL(path.join(__dirname, '../docs', relative)).href);
    });
    createWindow();
  }).catch(error => { console.error(error); app.quit(); });
  app.on('window-all-closed', () => app.quit());
}
