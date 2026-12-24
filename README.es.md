# Terminal de bolsillo

[English](README.md)

App de Android para aprender Linux y ciberseguridad desde el móvil, en ratos de pocos minutos: una terminal de Linux **simulada**, con botones para los símbolos que cuesta escribir, misiones cortas, ejercicios y repasos espaciados.

Funciona sin conexión, no tiene anuncios ni cuentas y no pide permiso de internet. Está en **español e inglés**.

<p>
<img src="docs/screenshots/home-es.png" width="260" alt="Pantalla de inicio con la siguiente misión, el repaso rápido y la racha">
<img src="docs/screenshots/terminal-es.png" width="260" alt="Una misión en la terminal simulada, después de escanear una máquina con nmap">
<img src="docs/screenshots/exercise-es.png" width="260" alt="Un ejercicio sobre la pila: cuántos bytes hay del buffer a la dirección de retorno">
</p>

La hice para aprender por mi cuenta.

## Qué trae

- **34 misiones** en la terminal: Linux, redes y seguridad web. Cada vez que abres una, la máquina es distinta.
- **32 tipos de ejercicio**: permisos, subredes, punteros, ensamblador x86-64, *crackmes*, pila y código web vulnerable.
- **86 preguntas** con repaso espaciado.
- **Terminal libre** para probar comandos, con un manual corto de casi todos.
- **Racha**: suma un día cada día que practicas y se pierde si pasan 24 horas desde la última vez.
- **Recordatorio** todos los días a las 15:00, hora canaria.

## Instalar

1. En el móvil, entra en la [última versión](https://github.com/d4vidrg07/pocket-terminal/releases/latest) y descarga `PocketTerminal.apk`.
2. Ábrelo y permite instalar desde el navegador si te lo pide.

Necesita Android 8 o posterior. Las versiones nuevas se instalan encima y conservan el progreso.

La primera vez, la app sale en español si el móvil está en español y, si no, en inglés. El botón del final de la pantalla **Hoy** lo cambia.

## Probarla en el ordenador

La app es una página web dentro de una `WebView`, así que también funciona en un navegador:

```bash
python3 -m http.server -d app/src/main/assets/web
```

Después abre <http://localhost:8000>.

## Cómo está hecho

No tiene dependencias: JavaScript sin más y dos clases de Java.

| Archivo | Qué hace |
| --- | --- |
| `assets/web/shell.js` | Intérprete de bash en JavaScript: tuberías, redirecciones, comodines, bucles, usuarios y permisos |
| `assets/web/comandos.js` | Más de 100 comandos: `find`, `grep`, `awk`, `sed`, `nmap`, `curl`, `ssh`… La red es de mentira |
| `assets/web/misiones.js` | Las misiones, generadas al azar a partir de una semilla |
| `assets/web/ejercicios.js` | Los generadores de ejercicios y un emulador pequeño de x86 |
| `assets/web/preguntas.js` | Las preguntas |
| `assets/web/app.js` | Pantallas, progreso y repasos |
| `assets/web/racha.js` | El cálculo de la racha |
| `assets/web/idioma.js` | Elige el idioma |
| `assets/web/en.js` | Los textos en inglés |
| `Recordatorio.java` | La notificación diaria |
| `MainActivity.java` | Una `WebView` que sirve esos archivos desde la propia app |

## Pruebas

```bash
node pruebas/misiones.js     # resuelve todas las misiones en 60 máquinas distintas
node pruebas/ejercicios.js   # compara los ejercicios de C y ensamblador con gcc
node pruebas/racha.js        # plazos de 24 horas de la racha
node pruebas/idioma.js       # que no falte ningún texto en inglés ni se cuele español
```

Con `IDIOMA=en` delante, las dos primeras se pasan en inglés. GitHub Actions las pasa todas en cada cambio. En `main`, además, firma el APK y publica la versión nueva.

## Licencia

[MIT](LICENSE). La letra es [Ubuntu](https://design.ubuntu.com/font), con [su propia licencia](app/src/main/assets/web/letra/LICENCIA-UBUNTU.txt).

Todo lo de seguridad ocurre dentro de la simulación, con fines educativos. Fuera de ella, prueba solo máquinas tuyas o para las que tengas permiso.
