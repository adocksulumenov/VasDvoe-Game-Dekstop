const { app, BrowserWindow, ipcMain, Menu } = require('electron'); const path = require('path');
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
Menu.setApplicationMenu(null);
const SMOKE = process.argv.includes('--smoke');
app.whenReady().then(() => {
  const w = new BrowserWindow({ width: 1600, height: 900, fullscreen: !SMOKE, show: !SMOKE, backgroundColor: '#000000', title: 'ВАС ДВОЕ', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, backgroundThrottling: false } });
  ipcMain.on('fs', (e, on) => w.setFullScreen(on)); w.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('file:')) e.preventDefault(); }); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.loadFile(path.join(__dirname, '../app/index.html'));
  if (SMOKE) { const t = setInterval(async () => { const r = await w.webContents.executeJavaScript('window.G&&G.ready?JSON.stringify({laps:G.laps,menu:document.querySelector("#menu").classList.contains("on")}):""').catch(() => ''); if (r) { clearInterval(t); require('fs').writeFileSync(process.argv[process.argv.indexOf('--smoke') + 1], r); app.exit(0); } }, 500); }
});
app.on('window-all-closed', () => app.quit());
