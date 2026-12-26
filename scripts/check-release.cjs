const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { version } = require("../package.json");
const config = require("../src-tauri/tauri.conf.json");
const manifest = readFileSync("src-tauri/Cargo.toml", "utf8");

assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(config.version, version);
assert.equal(manifest.match(/^version = "([^"]+)"/m)?.[1], version);
if (process.env.GITHUB_EVENT_NAME === "push") {
    assert.equal(
        process.env.GITHUB_REF_NAME,
        "v" + version,
        "A tag deve corresponder à versão do aplicativo",
    );
}
