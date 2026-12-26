# Multi Timer

**English** · [Português](README.pt-BR.md) · [Download v1.1.0](https://github.com/cesardainezi/multi-timer/releases/tag/v1.1.0)

Multi Timer runs a sequence of countdowns for routines such as focus sessions, exercise intervals and breaks. Give each alarm a name, a countdown and a sound duration. Run the sequence once or repeat it automatically.

## Downloads

Choose a package from the [latest release](https://github.com/cesardainezi/multi-timer/releases/latest). The **Source code** archives are for development.

| Platform | Installation | Run without an installer |
| --- | --- | --- |
| Windows x64 | `.exe` or `.msi` | Extract the entire Windows ZIP and open `Multi Timer.exe`. Keep any included DLLs next to it. |
| macOS, Intel and Apple Silicon | Universal `.dmg` | Extract the macOS ZIP and open `Multi Timer.app`. |
| Linux x64 | `.deb` | Make the `.AppImage` executable, then run it. |

The Windows ZIP requires the [Microsoft WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The Windows installers can download it if needed. The packages have no distribution signing certificate or Apple notarization, so your system may display a warning or block launch. Each release includes `SHA256SUMS.txt`.

To use the web version, open [index.html](index.html) with the `css` and `js` folders alongside it. No build step is required.

## Using Multi Timer

- Choose **+ Add** or the gear icon to set a name, minutes, seconds and sound duration.
- Drag the six-dot handle to reorder alarms. You can also select two handles or focus one and press ↑ or ↓. The current countdown keeps running.
- Use the center button to start, pause or resume. The side buttons reset the sequence or skip to the next alarm.
- Select **Repeat sequence** to restart after the last sound. Use the trash icon to reveal **Cancel** and **Confirm** under the alarm.
- Select English or Portuguese from the language menu. The initial language is Portuguese for `pt-BR` and `pt-PT`, and English otherwise. A manual choice takes priority.

Each sound is a separate timed stage. The default sequence lasts **22 minutes and 10 seconds**.

| Alarm | Countdown | Sound |
| --- | ---: | ---: |
| Alarm 1 | 16:00 | 5 s |
| Alarm 2 | 06:00 | 5 s |

The app saves alarms, order, language and repeat preferences locally. Desktop and browser storage are separate. Reopening starts at the first alarm. If the system suspends the app, it catches up on resume without replaying missed sounds.

## Implementation

The desktop app uses **Tauri 2** to package the same HTML, CSS and vanilla JavaScript used in the browser. The [timer](js/timer.js) calculates time from stage deadlines to avoid accumulating callback delays. The [audio module](js/audio.js) schedules beeps with the Web Audio API. [Rust](src-tauri/src/main.rs) handles native integration.

## Development

Install Node.js 24, stable Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. Run these commands from the project root.

```sh
npm ci
npm test
npm run dev
```

Run `npm run build` for local packages. [The frontend script](scripts/frontend.cjs) copies the page and its resources into `dist/` before development and builds. Edit the originals and restart the development process to refresh the copy.

## Releases

Run [Desktop](.github/workflows/release.yml) manually in GitHub Actions to collect artifacts without publishing. To publish, align the versions in `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` and the page header, update both lockfiles, then push the commit and matching `vMAJOR.MINOR.PATCH` tag. The workflow tests the app, builds on three operating systems and validates the packages before publishing.

## Author

[César Dainezi](https://github.com/cesardainezi)
