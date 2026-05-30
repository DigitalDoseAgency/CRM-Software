const { app, BrowserWindow } = require("electron");
const path = require("path");

let mainWindow = null;

app.setPath("userData", path.join(app.getPath("appData"), "DigitalDoseElectron"));

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // Load the frontend dev server
  const url = "http://localhost:3000";
  mainWindow.loadURL(url);

  // Open DevTools for debugging
  mainWindow.webContents.openDevTools();

  // Force the window to the foreground so it is visible immediately.
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.focus();
    mainWindow.setAlwaysOnTop(true);
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setAlwaysOnTop(false);
      }
    }, 1500);
  });

  // Log load failures and console messages to help diagnose blank windows
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Electron failed to load URL', { errorCode, errorDescription, validatedURL });
  });
  mainWindow.webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log('Electron console:', { level, message, line, sourceId });
  });
}

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});