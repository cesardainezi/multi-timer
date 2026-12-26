const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const scripts = Array.from(
    html.matchAll(/<script src="(js\/[^"]+)" defer><\/script>/g),
    ([, file]) =>
        new vm.Script(fs.readFileSync(require.resolve("../" + file), "utf8"), { filename: file }),
);

function setup(storage = { getItem: () => null, setItem() {} }, native) {
    const elements = [];
    function element() {
        const fields = new Map();
        const classes = new Set();
        const node = {
            checked: true,
            classList: {
                toggle(key, force = !classes.has(key)) {
                    if (force) classes.add(key);
                    else classes.delete(key);
                    return force;
                },
                add: (key) => classes.add(key),
                remove: (key) => classes.delete(key),
                contains: (key) => classes.has(key),
            },
            addEventListener(type, handler) {
                this[type] = handler;
            },
            querySelector(key) {
                if (!fields.has(key)) fields.set(key, element());
                return fields.get(key);
            },
            closest() {
                return this;
            },
            setCustomValidity(message) {
                this.error = message;
            },
            reportValidity() {},
            focus() {},
            select() {},
            before() {},
            setAttribute() {},
            append() {},
            appendChild() {},
            replaceChildren() {},
        };
        elements.push(node);
        return node;
    }
    const querySelectorAll = (selector) =>
        selector === ".alarm-editor.open"
            ? elements.filter((node) => node.classList.contains("open"))
            : [];
    const context = vm.createContext({
        __TAURI__: native,
        now: 0,
        sounds: [],
        confirm: () => true,
        document: { documentElement: {lang: "pt-BR"}, getElementById: element, createElement: element, querySelectorAll },
        localStorage: storage,
        setInterval: () => 1,
        clearInterval() {},
    });
    const run = (code) => vm.runInContext(code, context);
    for (const script of scripts) script.runInContext(context);
    run(`Date.now = () => now;
        timerAudio.prepare = () => {};
        timerAudio.start = seconds => sounds.push(seconds);
        startTimer();`);
    return run;
}

test("atrasos não deslocam o ciclo de 22min10s", () => {
    const run = setup();
    run("now = 962500; tick()");
    assert.equal(run("sounds[0]"), 2.5);
    run("now = 965300; tick()");
    assert.equal(run("remainingTime"), 359.7);
    assert.equal(run("endTime"), 1325000);
    run("now = 1330000; tick()");
    assert.equal(run("currentIndex"), 0);
    assert.equal(run("remainingTime"), 960);
});

test("ignora sinais vencidos mesmo após vários ciclos", () => {
    const run = setup();
    run("now = 1330000 * 100 + 990000; tick()");
    assert.equal(run("sounds.length"), 0);
    assert.equal(run("currentIndex"), 1);
    assert.equal(run("remainingTime"), 335);
});

test("pausa na transição e retoma apenas o som restante", () => {
    const run = setup();
    run("now = 961000; pauseTimer()");
    assert.match(run("currentAlarm.textContent"), /Pausado/);
    assert.equal(run("sounds.length"), 0);
    run("now += 30000; startTimer()");
    assert.equal(run("sounds[0]"), 4);
    run("now += 4000; tick()");
    assert.equal(run("remainingTime"), 360);
});

test("exclusão durante o sinal não transfere a fase sonora", () => {
    const run = setup();
    run("now = 960000; tick(); deleteAlarm(0); startTimer()");
    assert.equal(run("phase"), "countdown");
    assert.equal(run("sounds.length"), 1);
    assert.equal(run("remainingTime"), 360);
});

test("sem repetição, encerra após o último som", () => {
    const run = setup();
    run("repeat.checked = false; now = 1329000; tick()");
    assert.equal(run("sounds[0]"), 1);
    run("now += 1000; tick()");
    assert.equal(run("running"), false);
    assert.equal(run("remainingTime"), 0);
});

test("avanço manual e reinício interrompem a fase sonora", () => {
    const run = setup();
    run("now = 961000; tick(); advanceAlarm()");
    assert.equal(run("endTime"), 1321000);
    run("now = endTime; tick(); resetTimer()");
    assert.equal(run("phase"), "idle");
    assert.equal(run("remainingTime"), 960);
});

function submit(editor) {
    editor.querySelector("form").submit({ preventDefault() {} });
}

test("cancelar descarta o rascunho sem alterar a sequência", () => {
    const run = setup();
    const editor = run("addBtn.click(); addEditor");
    editor.querySelector(".input-name").value = "Rascunho";
    editor.querySelector(".cancel-btn").onclick();
    assert.equal(editor.inert, true);
    assert.equal(run("alarms.length"), 2);
    run("addBtn.click()");
    assert.equal(editor.querySelector(".input-name").value, "Alarme 3");
});

test("criação valida duração e preserva o timer em execução", () => {
    const run = setup();
    const editor = run("addBtn.click(); addEditor");
    editor.querySelector(".input-minutes").value = 0;
    submit(editor);
    assert.equal(run("alarms.length"), 2);
    editor.querySelector(".input-seconds").value = 42;
    editor.querySelector(".input-sound-duration").value = 7;
    editor.querySelector("form").input();
    submit(editor);
    assert.equal(run("alarms[2].duration"), 42);
    assert.equal(run("alarms[2].soundDuration"), 7);
    assert.equal(run("running"), true);
    assert.equal(run("endTime"), 960000);
    assert.equal(editor.inert, true);
});

test("primeiro cadastro inicializa a contagem parada", () => {
    const run = setup();
    submit(run("deleteAlarm(1); deleteAlarm(0); addBtn.click(); addEditor"));
    assert.equal(run("remainingTime"), 300);
    assert.equal(run("running"), false);
});

test("abrir edição fecha o cadastro e salvar atualiza apenas o item escolhido", () => {
    const run = setup();
    const editor = run(
        "addBtn.click(); const edit = createAlarmEditor(document.createElement('button'), 1); toggleEditor(edit); edit",
    );
    assert.equal(run("addEditor.inert"), true);
    assert.equal(editor.querySelector(".input-minutes").value, 6);
    editor.querySelector(".input-name").value = "Pausa";
    submit(editor);
    assert.equal(run("alarms[1].name"), "Pausa");
    assert.equal(run("alarms.length"), 2);
    assert.equal(run("running"), true);
});

function storedSettings(raw) {
    return {
        getItem(key) {
            return key === "multiTimer" ? raw : null;
        },
        setItem(key, value) {
            if (key === "multiTimer") raw = value;
        },
    };
}

test("recupera itens válidos e normaliza alarmes antigos", () => {
    const storage = storedSettings(
        JSON.stringify({
            repeat: false,
            alarms: [
                null,
                {},
                { name: " ", duration: 1 },
                { name: 3, duration: 60 },
                ...[0, -1, 1.5, "60", 600000].map((duration) => ({ name: "X", duration })),
                { name: "  Pausa  ", duration: 1, extra: true },
                { name: "A".repeat(100), duration: 599999, soundDuration: 300 },
                { name: "Fim", duration: 30, soundDuration: 301 },
            ],
        }),
    );
    const run = setup(storage);
    assert.equal(run("repeat.checked"), false);
    assert.deepEqual(JSON.parse(run("JSON.stringify(alarms)")), [
        { name: "Pausa", duration: 1, soundDuration: 5 },
        { name: "A".repeat(80), duration: 599999, soundDuration: 300 },
        { name: "Fim", duration: 30, soundDuration: 5 },
    ]);
});

test("dados ilegíveis ou sem itens válidos preservam os padrões e a gravação original", () => {
    for (const raw of ["{", "null", "{}", '{"alarms":42}', '{"alarms":[null],"repeat":"false"}']) {
        const storage = storedSettings(raw);
        const run = setup(storage);
        assert.equal(run("alarms[0].name"), "Alarme 1");
        assert.equal(run("repeat.checked"), true);
        assert.equal(storage.getItem("multiTimer"), raw);
    }
});

test("lista vazia e alterações persistem entre sessões", () => {
    const storage = storedSettings(null);
    setup(storage)("repeat.checked = false; repeat.change(); deleteAlarm(1); deleteAlarm(0)");
    const run = setup(storage);
    assert.equal(run("alarms.length"), 0);
    assert.equal(run("repeat.checked"), false);
    submit(run("addBtn.click(); addEditor"));
    assert.equal(setup(storage)("alarms[0].duration"), 300);
});

test("falhas de leitura e gravação não interrompem a interface", () => {
    const run = setup({
        getItem() {
            throw Error("Acesso bloqueado");
        },
        setItem() {
            throw Error("Sem espaço");
        },
    });
    const editor = run("addBtn.click(); addEditor");
    submit(editor);
    assert.equal(editor.inert, true);
    assert.equal(run("alarms.length"), 3);
    assert.equal(run("running"), true);
    run("deleteAlarm(2); deleteAlarm(1); repeat.checked = false; repeat.change()");
    assert.equal(run("nextAlarm.textContent"), "Último alarme");
});

test("controles conectam os botões às transições do timer", () => {
    const run = setup();
    run("now = 1000; playBtn.click()");
    assert.equal(run("running"), false);
    assert.equal(run("remainingTime"), 959);
    run("playBtn.click(); skipBtn.click()");
    assert.equal(run("currentIndex"), 1);
    assert.equal(run("remainingTime"), 360);
    run("resetBtn.click()");
    assert.equal(run("currentIndex"), 0);
    assert.equal(run("running"), false);
});

test("abrir e fechar o painel Sobre preserva a contagem", () => {
    const run = setup();
    run("aboutBtn.click()");
    assert.equal(run("about.inert"), false);
    run("aboutBtn.click()");
    assert.equal(run("about.inert"), true);
    assert.equal(run("running"), true);
    assert.equal(run("endTime"), 960000);
});

test("dez ticks atualizam a barra dez vezes e o texto uma vez, sem consultar a lista", () => {
    const run = setup();
    function countWrites(element, key) {
        let writes = 0;
        let value = element[key];
        Object.defineProperty(element, key, {
            get: () => value,
            set(next) {
                value = next;
                writes++;
            },
        });
        return () => writes;
    }

    const seconds = countWrites(run("countdown"), "textContent");
    const bar = countWrites(run("progress"), "value");
    const current = countWrites(run("currentAlarm"), "textContent");
    const next = countWrites(run("nextAlarm"), "textContent");
    run("document.querySelectorAll = () => { throw Error('Consulta inesperada'); }");
    for (let i = 0; i < 10; i++) run("now += 100; tick()");

    assert.equal(bar(), 10);
    assert.equal(seconds(), 1);
    assert.equal(current(), 0);
    assert.equal(next(), 0);
    assert.equal(run("countdown.textContent"), "15:59");
});

test("transições atualizam a fase, a barra e o destaque mesmo após reconstruir a lista", () => {
    const run = setup();
    const active = () => run('alarmItems.findIndex(item => item.classList.contains("active"))');
    assert.equal(active(), 0);
    run("now = 962500; tick()");
    assert.equal(run("progress.value"), 50);
    assert.equal(run('countdown.classList.contains("ringing")'), true);
    run("now = 965000; tick()");
    assert.equal(active(), 1);
    assert.equal(run("progress.value"), 100);
    assert.equal(run('countdown.classList.contains("ringing")'), false);
    run("deleteAlarm(0)");
    assert.equal(active(), 0);
    run("deleteAlarm(0)");
    assert.equal(active(), -1);
    assert.equal(run("progress.value"), 0);
    assert.equal(run("countdown.textContent"), "00:00");
});

test("Escape fecha o editor e o painel Sobre sem parar o timer", () => {
    const run = setup();
    run("addBtn.click(); addEditor.keydown({ key: 'Escape' })");
    assert.equal(run("addEditor.inert"), true);
    run("aboutBtn.click(); about.keydown({ key: 'Escape' })");
    assert.equal(run("about.inert"), true);
    assert.equal(run("running"), true);
});

test("o anúncio de estado não acompanha cada segundo da contagem", () => {
    const run = setup();
    const initial = run("timerStatus.textContent");
    run("now = 5000; tick()");
    assert.equal(run("timerStatus.textContent"), initial);
    run("now = endTime; tick()");
    assert.match(run("timerStatus.textContent"), /Tocando/);
    run("pauseTimer()");
    assert.match(run("timerStatus.textContent"), /Pausado/);
});

test("desktop confirma a exclusão e abre apenas o link do projeto", async () => {
    const calls = [];
    let accepted = false;
    const run = setup(undefined, {
        core: {
            async invoke(command) {
                calls.push(command);
                return accepted;
            },
        },
    });
    await run("deleteAlarm(0)");
    assert.equal(run("alarms.length"), 2);
    accepted = true;
    await run("deleteAlarm(0)");
    assert.equal(run("alarms.length"), 1);
    run('about.querySelector("a").click({preventDefault() {}})');
    assert.deepEqual(calls, ["confirm_delete", "confirm_delete", "open_repository"]);
});

test("uma confirmação pendente não exclui outro alarme no mesmo índice", async () => {
    let resolve;
    const run = setup(undefined, {
        core: { invoke: () => new Promise((done) => (resolve = done)) },
    });
    const pending = run("deleteAlarm(0)");
    run("saveAlarm(0, { name: 'Novo', duration: 60, soundDuration: 5 })");
    resolve(true);
    await pending;
    assert.equal(run("alarms[0].name"), "Novo");
});

test("a confirmação acompanha o idioma selecionado no desktop e na web", async () => {
    const languages = [];
    const desktopRun = setup(undefined, {
        core: { async invoke(command, params) {
            assert.equal(command, "confirm_delete");
            languages.push(params.language);
            return false;
        }},
    });
    const web = setup();
    web("const messages = []; confirm = message => {messages.push(message); return false;}");
    for (const lang of ["pt-BR", "pt-PT", "en"]) {
        for (const run of [desktopRun, web]) {
            await run("document.documentElement.lang = '" + lang + "'; deleteAlarm(0)");
            assert.equal(run("alarms.length"), 2);
        }
    }
    assert.deepEqual(languages, ["pt", "pt", "en"]);
    assert.deepEqual([...web("messages")], ["Excluir este alarme?", "Excluir este alarme?", "Delete this alarm?"]);
});
