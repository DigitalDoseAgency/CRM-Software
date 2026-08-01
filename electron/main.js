const { app, BrowserWindow } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

let mainWindow = null;
let pyProc = null;

app.setPath("userData", path.join(app.getPath("appData"), "DigitalDoseElectron"));

function getFlaskExecutablePath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "flask_backend", "flask_backend.exe");
  }
  return "python";
}

function loadPackagedEnv() {
  const configPath = path.join(process.resourcesPath, "config", "production.env.json");
  if (fs.existsSync(configPath)) {
    try {
      const rawData = fs.readFileSync(configPath, "utf8");
      return JSON.parse(rawData);
    } catch (err) {
      console.error(`[main.js] Error reading production env config at ${configPath}:`, err);
    }
  } else {
    console.warn(`[main.js] Production env config not found at: ${configPath}`);
  }
  return {};
}

function startFlaskBackend() {
  const executable = getFlaskExecutablePath();
  const isPackaged = app.isPackaged;

  if (isPackaged) {
    console.log(`Starting packaged Flask executable from: ${executable}`);
    const packagedEnv = loadPackagedEnv();
    pyProc = spawn(executable, [], {
      cwd: path.dirname(executable),
      env: { ...process.env, ...packagedEnv, PORT: "5000", FLASK_ENV: "production" }
    });
  } else {
    console.log("Starting Flask backend in development mode...");
    const scriptPath = path.join(__dirname, "..", "backend", "app.py");
    pyProc = spawn("python", [scriptPath], {
      cwd: path.join(__dirname, "..", "backend"),
      env: { ...process.env, PORT: "5000", FLASK_ENV: "development" }
    });
  }

  pyProc.stdout.on("data", (data) => {
    console.log(`[Flask stdout]: ${data}`);
  });

  pyProc.stderr.on("data", (data) => {
    console.error(`[Flask stderr]: ${data}`);
  });

  pyProc.on("close", (code) => {
    console.log(`Flask backend process exited with code ${code}`);
  });
}

function stopFlaskBackend() {
  if (pyProc) {
    console.log("Terminating Flask backend process...");
    pyProc.kill("SIGINT");
    pyProc = null;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  const buildPath = path.join(__dirname, "..", "frontend", "build", "index.html");
  const distPath = path.join(__dirname, "..", "frontend", "dist", "index.html");

  if (fs.existsSync(buildPath)) {
    mainWindow.loadFile(buildPath);
  } else if (fs.existsSync(distPath)) {
    mainWindow.loadFile(distPath);
  } else {
    mainWindow.loadURL("http://localhost:3000");
  }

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

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Electron failed to load URL', { errorCode, errorDescription, validatedURL });
  });
  mainWindow.webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log('Electron console:', { level, message, line, sourceId });
  });
}

app.whenReady().then(() => {
  startFlaskBackend();
  createWindow();
});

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

app.on("will-quit", () => {
  stopFlaskBackend();
});