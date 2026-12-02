# Taskly — a simple todo app

**Live app: <https://samruddhi66.github.io/taskly-todo/>**

**Download the Android APK: <https://github.com/Samruddhi66/taskly-todo/releases/latest/download/Taskly.apk>**

A tiny, phone-friendly todo list. It asks for your name the first time you open it
and then always greets you by that name.

## What it does

- Asks your name on first launch and remembers it
- Shows the greeting "Hi, <your name>" every time you open it
- Add a task, tap it (or its circle) to mark it done, delete it with ×
- **Focus timer** — a clock that counts how long you study; Start / Pause / Save & reset
- **Study history** — how much focus time you put in each day, kept day by day on the device
- **Study music** — calm sounds to study to (Lo-fi, Rain, Waves, Deep focus) with a volume slider;
  made on the phone itself, so there is nothing to download and it works offline
- **5 themes** — Indigo, Midnight (dark), Ocean, Sunset and Forest; pick one with the colour dots and it stays chosen
- Tasks and your name are saved on the device, so they are still there next time
- Works nicely on a phone — as a web page, or as the Android app

## Install the Android app

1. Tap the APK link above (or open **Releases** in this repo and download `Taskly.apk`)
2. Open the downloaded file on your phone
3. If Android asks, allow installing from this source, then tap **Install**

The APK is built automatically from this repo by GitHub Actions (see
`.github/workflows/android-release.yml`), so every push gets a fresh build.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The two screens: name login and the todo list |
| `styles.css` | Mobile-first styling plus the 5 colour themes (all colours come from CSS variables) |
| `app.js` | Name login, add / done / delete, themes, focus timer, daily study history, saving to local storage |
| `music.js` | Study music player: Lo-fi, Rain, Waves and Deep focus sounds made with the Web Audio API |
| `logo.svg` | The app logo |
| `android/` | Small Android (WebView) project that wraps the same web app |
| `.github/workflows/pages.yml` | Publishes the web app to GitHub Pages on every push to `main` |
| `.github/workflows/android-release.yml` | Builds `Taskly.apk` and attaches it to the `v1.0.0` release |

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 4173
```

Then visit http://localhost:4173
