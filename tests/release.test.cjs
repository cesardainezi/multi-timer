const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { version } = require("../package.json");

function run(script, args, cwd, env = {}) {
    return spawnSync(
        process.execPath,
        [require.resolve("../scripts/" + script + ".cjs"), ...args],
        {
            cwd,
            encoding: "utf8",
            env: { ...process.env, ...env },
        },
    );
}

test("a tag deve corresponder às versões do frontend, Tauri e Rust", () => {
    const check = (tag) =>
        run("check-release", [], process.cwd(), {
            GITHUB_EVENT_NAME: "push",
            GITHUB_REF_NAME: tag,
        });
    const valid = check("v" + version);
    assert.equal(valid.status, 0, valid.stderr);
    assert.notEqual(check("v0.0.0-invalida").status, 0);
});

test("a coleta exige os cinco pacotes e identifica sistema e arquitetura", (t) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "multi-timer-test-"));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    const files = [];
    for (const [platform, formats] of Object.entries({
        "windows-x64": ["nsis/exe", "msi/msi"],
        "linux-x64": ["deb/deb", "appimage/AppImage"],
        "macos-universal": ["dmg/dmg"],
    })) {
        const target = platform === "macos-universal" ? "universal-apple-darwin" : "";
        const bundle = path.join(cwd, "src-tauri/target", target, "release/bundle");
        assert.notEqual(run("packages", [platform], cwd).status, 0);
        for (const format of formats) {
            const [folder, ext] = format.split("/");
            fs.mkdirSync(path.join(bundle, folder), { recursive: true });
            fs.writeFileSync(path.join(bundle, folder, "Multi Timer." + ext), platform);
            files.push("Multi-Timer-" + version + "-" + platform + "." + ext);
        }
        const result = run("packages", [platform], cwd);
        assert.equal(result.status, 0, result.stderr);
    }
    assert.deepEqual(fs.readdirSync(path.join(cwd, "packages")).sort(), files.sort());
});
