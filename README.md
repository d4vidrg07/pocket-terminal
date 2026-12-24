# Pocket Terminal

[Español](README.es.md)

An Android app to learn Linux and security from the phone, a few minutes at a time. It has a **simulated** Linux terminal with buttons for the symbols that are hard to type, short missions, exercises and spaced repetition.

It works offline, has no ads or accounts, and does not ask for the internet permission. The app is in **English and Spanish**.

<p>
<img src="docs/screenshots/home-en.png" width="260" alt="Home screen with the next mission, quick review and streak">
<img src="docs/screenshots/terminal-en.png" width="260" alt="A mission in the simulated terminal, after scanning a machine with nmap">
<img src="docs/screenshots/exercise-en.png" width="260" alt="An exercise about the stack: how many bytes from the buffer to the return address">
</p>

I made it to learn on my own.

## What it has

- **34 missions** in the terminal: Linux, networks and web security. The machine is different each time you open one.
- **32 types of exercise**: permissions, subnets, pointers, x86-64 assembly, crackmes, the stack and vulnerable web code.
- **86 questions** with spaced repetition.
- **Free terminal** to try commands, with a short manual for most of them.
- **Streak**: it adds one day for each day you practise, and is lost after 24 hours without practice.
- **Reminder** every day at 15:00, Canary Islands time.

## Install

1. On the phone, open the [latest release](https://github.com/d4vidrg07/pocket-terminal/releases/latest) and download `PocketTerminal.apk`.
2. Open it and allow installing from the browser if it asks.

It needs Android 8 or later. New versions install on top and keep your progress.

The first time, the app uses Spanish if the phone is in Spanish and English if not. The button at the end of the **Today** screen changes it.

## Try it on a computer

The app is a web page inside a `WebView`, so it also runs in a browser:

```bash
python3 -m http.server -d app/src/main/assets/web
```

Then open <http://localhost:8000>.

## How it is made

There are no dependencies: plain JavaScript and two Java classes. The code and its comments are in Spanish.

| File | What it does |
| --- | --- |
| `assets/web/shell.js` | Bash interpreter in JavaScript: pipes, redirections, wildcards, loops, users and permissions |
| `assets/web/comandos.js` | More than 100 commands: `find`, `grep`, `awk`, `sed`, `nmap`, `curl`, `ssh`… The network is fake |
| `assets/web/misiones.js` | The missions, generated at random from a seed |
| `assets/web/ejercicios.js` | The exercise generators and a small x86 emulator |
| `assets/web/preguntas.js` | The questions |
| `assets/web/app.js` | Screens, progress and reviews |
| `assets/web/racha.js` | Calculates the streak |
| `assets/web/idioma.js` | Chooses the language |
| `assets/web/en.js` | The English texts |
| `Recordatorio.java` | The daily notification |
| `MainActivity.java` | A `WebView` that serves those files from inside the app |

## Tests

```bash
node pruebas/misiones.js     # solves every mission on 60 different machines
node pruebas/ejercicios.js   # compares the C and assembly exercises with gcc
node pruebas/racha.js        # the 24-hour limits of the streak
node pruebas/idioma.js       # no English text is missing and no Spanish slips in
```

With `IDIOMA=en` before the command, the first two run in English. GitHub Actions runs them all on each change. On `main`, it also signs the APK and creates the release.

## Licence

[MIT](LICENSE). The font is [Ubuntu](https://design.ubuntu.com/font), with [its own licence](app/src/main/assets/web/letra/LICENCIA-UBUNTU.txt).

All the security content happens inside the simulation, for learning. Outside it, only test machines that are yours or that you have permission to test.
