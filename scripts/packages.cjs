const { copyFileSync, mkdirSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const { version } = require("../package.json");

const platform = process.argv[2];
const formats = {
    "windows-x64": { nsis: ".exe", msi: ".msi" },
    "linux-x64": { deb: ".deb", appimage: ".AppImage" },
    "macos-universal": { dmg: ".dmg" },
};
const target = platform === "macos-universal" ? "universal-apple-darwin" : "";
const bundle = join("src-tauri", "target", target, "release", "bundle");
mkdirSync("packages", { recursive: true });
for (const [folder, ext] of Object.entries(formats[platform])) {
    const dir = join(bundle, folder);
    const matches = readdirSync(dir).filter((file) => file.endsWith(ext));
    if (matches.length !== 1) throw new Error("Pacote ausente ou ambíguo em " + dir);
    copyFileSync(
        join(dir, matches[0]),
        join("packages", "Multi-Timer-" + version + "-" + platform + ext),
    );
}
