const { copyFileSync, mkdirSync, readFileSync } = require("node:fs");
const { dirname, join } = require("node:path");

// Empacota apenas os arquivos usados pela página, sem testes ou ferramentas.
const html = readFileSync("index.html", "utf8");
const resources = Array.from(
    html.matchAll(/(?:src|href)="((?:css|js|assets)\/[\w./-]+)"/g),
    (m) => m[1],
);
for (const file of ["index.html", ...resources]) {
    if (file.includes("..")) throw new Error("Caminho inválido: " + file);
    const target = join("dist", file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
}
