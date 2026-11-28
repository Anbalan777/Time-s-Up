# Locked Timer

A countdown timer that **cannot be stopped** once it starts.

Use it to stay focused. Set a time, press start, and the timer keeps running until it ends. You cannot pause it, stop it, or reset it. It keeps counting even if you close the app or restart your computer.

> **Just want to use it?** You do not need to build or set up anything. Download **`LockedTimer-Setup-1.0.0.exe`**, double-click it, and the app is ready. See [How to install](#how-to-install).

> **Want to help?** You can contribute and make it better. See [Contributing](#contributing).

---

## What you get

- A **main window** where you set the timer.
- A small **widget** that stays on top of all other windows and shows the time left.
- A **tray icon** (near the clock) with a menu to control the widget.
- A **web page** version at `http://localhost:8082` (works while the app is running).

---

## Requirements

- Windows 10 or Windows 11 (64-bit)
- About 400 MB of free disk space
- Nothing else. Java is already included in the installer.

---

## How to install

The easiest way is the **exe application**. You do not need Java, Node.js or any developer tools.

1. Double-click **`LockedTimer-Setup-1.0.0.exe`**.
2. If Windows shows **"Windows protected your PC"**, click **More info**, then **Run anyway**. This message appears because the installer is not code-signed. It is safe if you built or received it from a source you trust.
3. Wait a few seconds. The app opens by itself when the install is finished.

The app is installed for your user only, so you do not need an administrator password. You will find a **Locked Timer** shortcut on your Desktop and in the Start menu.

---

## How to use

### Start a timer

1. Open **Locked Timer**.
2. Type the time you want in **Hours**, **Minutes** and **Seconds**.
3. Click **Start timer**.
4. The button changes to **"Tap again to confirm"**. Click it a second time to really start.

> **Be careful:** after the second click, you cannot stop the timer.

### While the timer runs

- The main window shows the time left and a progress bar.
- The widget shows the time in the corner of your screen.
- The taskbar icon shows a green progress bar. Hover over it to see the time left.
- If you close the main window, the app hides in the tray and keeps running. The timer never stops.

### When the time is up

- The main window opens and shows **"Time's up"** in green.
- Click **Set a new timer** to go back and start another one.

### Limits

| Setting | Allowed value |
|---|---|
| Hours | 0 to 9999 |
| Minutes | 0 to 59 |
| Seconds | 0 to 59 |
| Total time | Must be more than zero |

---

## The widget

The widget is a small box with the time in plain digits (`HH:MM:SS`). It always stays on top of other windows.

- **Move it:** click and drag it.
- **Resize it:** drag its edge or corner. It keeps its shape.
- **Dim text:** no timer is running.
- **Green text:** the time is up.

### The tray menu

Right-click the Locked Timer icon near the clock. (If you cannot see it, click the small `^` arrow on the taskbar.)

| Menu item | What it does |
|---|---|
| Open timer | Shows the main window |
| Move widget to | Puts the widget in a corner: top left, top right, bottom left or bottom right |
| Widget size | Small, Medium, Large or Extra large |
| Lock widget (click-through) | Mouse clicks go through the widget to the window behind it |
| Quit | Closes the app. **Only works when no timer is running.** |

---

## Open it in a web browser

While the app is running, open this address in any browser on the same computer:

```
http://localhost:8082
```

You see the same timer page. It does not work on other devices, because it only accepts connections from your own computer.

---

## Starts with Windows

The app starts automatically when you sign in to Windows. This helps the timer stay visible after a restart.

---

## Where is my data saved?

The end time of your timer is saved here:

```
%APPDATA%\Locked Timer\data\timer.json
```

To open this folder, press `Win + R`, paste `%APPDATA%\Locked Timer`, and press Enter.

The timer uses your computer clock. It keeps counting when the app is closed or the computer is off, because it saves the **end time**, not the time left.

---

## How to uninstall

1. Open **Settings → Apps → Installed apps**.
2. Find **Locked Timer** and click **Uninstall**.

Or use **Start menu → Locked Timer → Uninstall Locked Timer**.

Your saved timer file is kept, so a running timer is not lost if you reinstall.

---

## Troubleshooting

**The app does not open.**
Check if it is already running (look for the tray icon). Only one copy can run at a time.

**The web page does not load.**
The app must be running. Also check that no other program is using port 8082:
```
netstat -ano | findstr :8082
```

**I cannot see the widget.**
Right-click the tray icon, then choose **Move widget to** and pick a corner.

**The widget does not react to my mouse.**
"Lock widget (click-through)" is turned on. Turn it off in the tray menu.

**I cannot quit the app.**
This is on purpose. Quit only works when no timer is running.

**Windows blocks the installer.**
Click **More info**, then **Run anyway**.

---

## Important note

This is a **self-discipline tool, not a security tool**. A person who deletes the timer file, ends the app in Task Manager, or uninstalls the app can still break the lock. It works because you choose not to do these things.

---

## Contributing

This project is open to ideas and help. You can contribute to improve the app and add new features. Some ideas:

- Add sound or a notification when the time is up
- Add presets such as 25 minutes or 1 hour
- Add a dark and light theme choice for the widget
- Let the user choose the widget font and color
- Add a history of finished timers
- Support more languages
- Make an installer for Mac or Linux
- Add automatic tests

### How to contribute

1. Copy (fork) the project and make your own branch.
2. Make your change. Keep the code simple and easy to read.
3. Test it. Start a short timer and check that the lock still works.
4. Send your change (a pull request) and explain what you changed and why.

Found a bug or have an idea? Tell the project owner. Please include your Windows version, what you did, and what you expected to happen.

**One rule:** do not add any way to stop, pause or reset a running timer. That is the main purpose of this app.

---

## For developers

The project has two parts:

- `backend/` is a Spring Boot (Java 17) server. It has one endpoint, `/api/timer`. `GET` returns the timer state. `POST` starts a timer, and returns `409` while one is already running. There is no stop, pause or reset endpoint.
- `desktop/` is an Electron app. It starts the backend, shows the main window and the widget, and adds the tray icon.

### Run from the project folder (without the installer)

You need Java 17+, Node.js 18+ and an internet connection.

1. Run `setup-maven.bat`. It downloads Maven and builds `backend\target\locktimer.jar`.
2. In the `desktop` folder, run `npm install`.
3. Run `run-all.bat`.

Everything uses port **8082**. To change it, edit `server.port` in `backend/src/main/resources/application.properties` and `BASE` in `desktop/main.js`.

### Build the installer

1. Build the jar (step 1 above).
2. Put the jar in `resources/backend/` and a Windows Java 17 runtime in `resources/jre/`.
3. Run `npx electron-builder --win --x64`. The installer is created in the `dist` folder.
