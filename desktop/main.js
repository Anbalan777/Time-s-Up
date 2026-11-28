const { app, BrowserWindow, Tray, Menu, screen } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const BASE = "http://127.0.0.1:8082";
const JAR = path.join(__dirname, "..", "backend", "target", "locktimer.jar");
const PREF = path.join(app.getPath("userData"), "widget.json");
let main, widget, tray, backend, status = { active: false };
let prefs = { bounds: null, locked: false };
try { prefs = Object.assign(prefs, JSON.parse(fs.readFileSync(PREF, "utf8"))); } catch {}
const savePrefs = () => { try { fs.writeFileSync(PREF, JSON.stringify(prefs)); } catch {} };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api() { const r = await fetch(BASE + "/api/timer"); return r.json(); }
async function up() { try { await api(); return true; } catch { return false; } }

async function ensureBackend() {
  if (await up()) return;
  backend = spawn("java", ["-jar", JAR], { cwd: path.join(__dirname, "..", "backend"), windowsHide: true });
  for (let i = 0; i < 60 && !(await up()); i++) await sleep(500);
}

const fmt = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000)), p = (n) => String(n).padStart(2, "0");
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
};

// ---- corner widget: draggable, resizable (4:1 shape), flip-clock face ----
const RATIO = 4, M = 12;
const visible = (b) => screen.getAllDisplays().some((d) => {
  const a = d.workArea;
  return b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y + b.height > a.y;
});
function cornerBounds(c, w, h) {
  const a = screen.getPrimaryDisplay().workArea;
  return {
    x: c.includes("left") ? a.x + M : a.x + a.width - w - M,
    y: c.includes("top") ? a.y + M : a.y + a.height - h - M,
    width: w, height: h
  };
}
function snap(c) { const b = widget.getBounds(); widget.setBounds(cornerBounds(c, b.width, b.height)); }
function setSize(w) {
  const b = widget.getBounds(), h = Math.round(w / RATIO), a = screen.getDisplayMatching(b).workArea;
  widget.setBounds({
    x: Math.min(b.x, a.x + a.width - w), y: Math.min(b.y, a.y + a.height - h), width: w, height: h
  });
}

// ---- keep the widget stuck on top, always (over other windows, fullscreen apps, "Show desktop") ----
function stick() {
  if (!widget || widget.isDestroyed()) return;
  widget.setAlwaysOnTop(true, "screen-saver", 1);
  widget.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (!widget.isVisible()) widget.showInactive();
  widget.moveTop();
}
function keepSticky() {
  ["blur", "hide", "minimize", "restore", "show", "unmaximize", "leave-full-screen"].forEach((ev) => widget.on(ev, () => {
    if (ev === "minimize") widget.restore();
    setTimeout(stick, 0);
  }));
  widget.on("closed", () => {});
  setInterval(stick, 1500);                       // safety net: re-assert every 1.5 s
  const rescue = () => {                           // keep it on a visible screen if monitors change
    const b = widget.getBounds();
    if (!visible(b)) widget.setBounds(cornerBounds("bottom-right", b.width, b.height));
    stick();
  };
  screen.on("display-added", rescue);
  screen.on("display-removed", rescue);
  screen.on("display-metrics-changed", rescue);
}

function createWindows() {
  main = new BrowserWindow({ width: 560, height: 520, title: "Locked timer", autoHideMenuBar: true });
  main.loadURL(BASE + "/index.html");
  main.on("close", (e) => { if (!app.isQuitting || status.active) { e.preventDefault(); main.hide(); } });
  main.on("page-title-updated", (e) => e.preventDefault());

  const start = prefs.bounds && visible(prefs.bounds) ? prefs.bounds : cornerBounds("bottom-right", 280, 70);
  widget = new BrowserWindow({
    ...start, frame: false, resizable: true, skipTaskbar: true, alwaysOnTop: true,
    minimizable: false, maximizable: false, fullscreenable: false, focusable: false,
    backgroundColor: "#15181c", hasShadow: true, show: false, minWidth: 140, minHeight: 35
  });
  widget.setAspectRatio(RATIO);
  stick();
  widget.setIgnoreMouseEvents(!!prefs.locked);
  widget.loadURL(BASE + "/widget.html");
  widget.once("ready-to-show", () => widget.showInactive());

  let t;
  const remember = () => { clearTimeout(t); t = setTimeout(() => { prefs.bounds = widget.getBounds(); savePrefs(); }, 400); };
  keepSticky();
  widget.on("move", remember);
  widget.on("resize", remember);

  tray = new Tray(path.join(__dirname, "icon.png"));
  const corners = [["Top left", "top-left"], ["Top right", "top-right"], ["Bottom left", "bottom-left"], ["Bottom right", "bottom-right"]];
  const sizes = [["Small", 200], ["Medium", 280], ["Large", 420], ["Extra large", 600]];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open timer", click: () => main.show() },
    { label: "Move widget to", submenu: corners.map(([l, c]) => ({ label: l, click: () => snap(c) })) },
    { label: "Widget size", submenu: sizes.map(([l, w]) => ({ label: l, click: () => setSize(w) })) },
    { label: "Lock widget (click-through)", type: "checkbox", checked: !!prefs.locked,
      click: (i) => { prefs.locked = i.checked; widget.setIgnoreMouseEvents(i.checked); savePrefs(); } },
    { type: "separator" },
    { label: "Quit (only when no timer is running)", click: () => { if (!status.active) { app.isQuitting = true; app.quit(); } } }
  ]));
  tray.on("click", () => main.show());
}

async function poll() {
  try {
    const s = await api();
    status = s;
    const text = s.active ? fmt(s.remainingMs) : s.finished ? "Time’s up" : "No timer";
    if (main) {
      main.setTitle(`${text} · Locked timer`);
      main.setProgressBar(s.active ? 1 - s.remainingMs / s.total : -1);
    }
    if (tray) tray.setToolTip(`Locked timer: ${text}`);
    if (s.finished && main && !main.isVisible()) { main.show(); main.flashFrame(true); }
  } catch {}
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => { if (main) main.show(); });

app.whenReady().then(async () => {
  app.setLoginItemSettings({ openAtLogin: true, path: process.execPath, args: [__dirname] });
  await ensureBackend();
  createWindows();
  setInterval(poll, 1000); poll();
});

app.on("before-quit", () => { if (backend) backend.kill(); });