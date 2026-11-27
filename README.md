# Taskly — a simple todo app

**Live app: <https://samruddhi66.github.io/taskly-todo/>**

A tiny, phone-friendly todo list. It asks for your name the first time you open it
and then always greets you by that name.

## What it does

- Asks your name on first launch and remembers it
- Shows the greeting "Hi, <your name>" every time you open it
- Add a task, tap it (or its circle) to mark it done, delete it with ×
- Tasks and your name are saved on the device, so they are still there next time
- Works nicely on a phone — you can add it to your home screen from the browser menu

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The two screens: name login and the todo list |
| `styles.css` | Mobile-first styling |
| `app.js` | Name login, add / done / delete, saving to local storage |
| `logo.svg` | The app logo |
| `.github/workflows/pages.yml` | Publishes the app to GitHub Pages on every push to `main` |

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 4173
```

Then visit http://localhost:4173
