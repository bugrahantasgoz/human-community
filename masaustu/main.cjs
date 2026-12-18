// Persona paneli masaüstü uygulaması (Electron).
// Sayfayı yerel bir sunucu açmadan, uygulamanın kendi dosyalarından "panel://" adresiyle yükler.
const { app, BrowserWindow, protocol, net, shell, Menu, nativeTheme } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KOK = path.resolve(__dirname, '..');
const SEMA = 'panel';

// fetch('data/personas.json') ve ES modülleri file:// altında çalışmadığı için özel bir adres şeması kullanılır.
protocol.registerSchemesAsPrivileged([
  { scheme: SEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

function dosyaSun() {
  protocol.handle(SEMA, (istek) => {
    const yol = decodeURIComponent(new URL(istek.url).pathname);
    const dosya = path.normalize(path.join(KOK, yol === '/' ? 'index.html' : yol));
    if (dosya !== KOK && !dosya.startsWith(KOK + path.sep)) return new Response('Yasak', { status: 403 });
    return net.fetch(pathToFileURL(dosya).toString());
  });
}

function pencereAc() {
  const pencere = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 720,
    minHeight: 540,
    title: 'Persona paneli',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#070f26' : '#f4f6fb',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  // Dış bağlantılar uygulama içinde değil, varsayılan tarayıcıda açılır.
  pencere.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  pencere.webContents.on('will-navigate', (olay, url) => {
    if (!url.startsWith(SEMA + '://')) {
      olay.preventDefault();
      if (/^https?:/.test(url)) shell.openExternal(url);
    }
  });
  pencere.loadURL(`${SEMA}://uygulama/index.html#kisiler`);
}

// Tek kopya: uygulama ikinci kez açılırsa var olan pencere öne gelir.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [p] = BrowserWindow.getAllWindows();
    if (p) { if (p.isMinimized()) p.restore(); p.focus(); }
  });
  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
    dosyaSun();
    pencereAc();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) pencereAc(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
